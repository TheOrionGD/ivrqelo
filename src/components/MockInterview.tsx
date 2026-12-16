import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Box, Radio } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  serializeDocsToText,
  serializeProjectsToText,
  serializeResumeToText,
  SUBCUE_LANGUAGE_OPTIONS,
} from "../data/presets";
import { apiUrl, wsUrl } from "../utils/apiClient";
import {
  AnalyzedDocument,
  InterviewPrepContext,
  JobTarget,
  MockTurn,
  ResumeProfile,
  SessionScorecard,
  SubcueSettings,
  WorkspaceTab,
} from "../types";
import { transcribeAudioBlob } from "../utils/audio";
import { LivePcmAudioEngine } from "../utils/liveAudio";
import { IvrqeloStage3D } from "./three/IvrqeloStage3D";
import {
  AgentAvatar,
  AiCitation,
  AiContextMeter,
  AiLoader,
  AiMessage,
  AiOrbFace,
  AiSuggestions,
  AnimatedStepper,
  AnimatedTags,
  DigitRoll,
  DynamicIsland,
  EmojiReaction,
  MotionLoader,
  RevealText,
  Scrubber,
  SharedAxisX,
  SwitchboardCard,
  TiltCard,
  VideoAmbient,
} from "./ui-kit";

interface MockInterviewProps {
  resume?: ResumeProfile;
  job?: JobTarget;
  prep?: InterviewPrepContext;
  docs?: AnalyzedDocument[];
  settings?: SubcueSettings;
  onScorecardCreated: (scorecard: SessionScorecard) => void;
  onNavigate?: (tab: WorkspaceTab) => void;
}

const VOICES = [
  { id: "Kore", label: "Kore (Executive)" },
  { id: "Puck", label: "Puck (Warm Conversational)" },
  { id: "Charon", label: "Charon (Calm Analytical)" },
  { id: "Fenrir", label: "Fenrir (Direct Technical)" },
  { id: "Zephyr", label: "Zephyr (Crisp Recruiter)" },
];

export const MockInterview: React.FC<MockInterviewProps> = ({
  resume,
  job,
  prep,
  docs = [],
  settings,
  onScorecardCreated,
  onNavigate,
}) => {
  const [role, setRole] = useState(job?.role || prep?.roleTitle || "");
  const [company, setCompany] = useState(job?.company || prep?.companyName || "");
  const [difficulty, setDifficulty] = useState("Senior");
  const [focus, setFocus] = useState("Mixed");
  const [voiceName, setVoiceName] = useState("Kore");
  const [language, setLanguage] = useState(settings?.responderLanguage || "English");
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  const [started, setStarted] = useState(false);
  const [turns, setTurns] = useState<MockTurn[]>([]);
  const [currentHint, setCurrentHint] = useState<string>("");
  const [showHint, setShowHint] = useState(false);
  const [latestFeedback, setLatestFeedback] = useState<string>("");
  const [answerInput, setAnswerInput] = useState("");
  const [turnScrubber, setTurnScrubber] = useState(0);

  const [isLoadingTurn, setIsLoadingTurn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isScoring, setIsScoring] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastAudioUrl, setLastAudioUrl] = useState<string | null>(null);

  const [voiceMode, setVoiceMode] = useState<"live" | "turn">("live");
  const [showStage3D, setShowStage3D] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);
  const [liveMicLevel, setLiveMicLevel] = useState(0);
  const [liveOutputLevel, setLiveOutputLevel] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(Date.now());
  const liveWsRef = useRef<WebSocket | null>(null);
  const liveEngineRef = useRef<LivePcmAudioEngine | null>(null);

  const stopLiveVoiceSession = () => {
    if (liveWsRef.current) {
      try {
        liveWsRef.current.close();
      } catch {
        // ignore
      }
      liveWsRef.current = null;
    }
    if (liveEngineRef.current) {
      liveEngineRef.current.stop();
      liveEngineRef.current = null;
    }
    setLiveConnected(false);
    setIsSpeaking(false);
    setLiveMicLevel(0);
    setLiveOutputLevel(0);
  };

  useEffect(() => {
    if (!started) {
      setRole(job?.role || prep?.roleTitle || "");
      setCompany(job?.company || prep?.companyName || "");
      if (settings?.responderLanguage) {
        setLanguage(settings.responderLanguage);
      }
    }
  }, [job, prep?.companyName, prep?.roleTitle, settings?.responderLanguage, started]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      stopLiveVoiceSession();
    };
  }, []);

  const toggleCamera = async () => {
    setCameraError(null);
    if (cameraOn) {
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setCameraOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      camStreamRef.current = stream;
      setCameraOn(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : "Camera permission unavailable."
      );
    }
  };

  const speakText = async (text: string) => {
    if (!voiceEnabled || !text.trim()) return;
    try {
      setIsSpeaking(true);
      const res = await fetch(apiUrl("/api/tts"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceName }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !data.audioBase64) {
        setIsSpeaking(false);
        return;
      }

      const url = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
      setLastAudioUrl(url);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      await audio.play();
    } catch {
      setIsSpeaking(false);
    }
  };

  const replayLastQuestion = () => {
    if (!lastAudioUrl) return;
    if (audioRef.current) audioRef.current.pause();
    const audio = new Audio(lastAudioUrl);
    audioRef.current = audio;
    setIsSpeaking(true);
    audio.onended = () => setIsSpeaking(false);
    audio.play().catch(() => setIsSpeaking(false));
  };

  const requestNextTurn = async (candidateAnswer?: string) => {
    setErrorMsg(null);
    setIsLoadingTurn(true);
    setShowHint(false);

    let updatedTurns = [...turns];
    if (candidateAnswer) {
      const candidateTurn: MockTurn = {
        id: `turn_cand_${Date.now()}`,
        speaker: "candidate",
        text: candidateAnswer,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      updatedTurns = [...updatedTurns, candidateTurn];
      setTurns(updatedTurns);
      setAnswerInput("");
    }

    try {
      const res = await fetch(apiUrl("/api/mock/turn"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: role.trim() || "Target Role",
          company: company.trim(),
          companySummary: prep?.companySummary || "",
          projectsText: serializeProjectsToText(prep?.projects || []),
          documentsText: serializeDocsToText(docs),
          difficulty,
          focus: `${focus}${language !== "English" ? ` (Conduct interview in ${language})` : ""}`,
          resumeText: serializeResumeToText(resume),
          jobDescription: job?.description || prep?.jobDescription || "",
          transcript: updatedTurns.map((t) => ({
            speaker: t.speaker,
            text: t.text,
          })),
          candidateAnswer,
        }),
      });
      const data = (await res.json()) as {
        feedbackOnLastAnswer?: string;
        nextQuestion?: string;
        questionCategory?: string;
        hint?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Failed to generate mock question.");

      if (data.feedbackOnLastAnswer) {
        setLatestFeedback(data.feedbackOnLastAnswer);
      }
      setCurrentHint(data.hint || "");

      const interviewerTurn: MockTurn = {
        id: `turn_int_${Date.now()}`,
        speaker: "interviewer",
        text: data.nextQuestion || "",
        category: data.questionCategory || focus,
        feedback: data.feedbackOnLastAnswer || undefined,
        hint: data.hint || undefined,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setTurns((prev) => {
        const next = [...prev, interviewerTurn];
        setTurnScrubber(next.length);
        return next;
      });
      if (data.nextQuestion) {
        await speakText(data.nextQuestion);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Mock turn error.");
    } finally {
      setIsLoadingTurn(false);
    }
  };

  const appendLiveTranscript = (speaker: "interviewer" | "candidate", textChunk: string) => {
    const clean = textChunk;
    if (!clean) return;
    setTurns((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        const updated = [
          ...prev.slice(0, -1),
          { ...last, text: `${last.text}${clean}` },
        ];
        setTurnScrubber(updated.length);
        return updated;
      }
      const nextTurn: MockTurn = {
        id: `live_${speaker}_${Date.now()}`,
        speaker,
        text: clean.trimStart(),
        category: speaker === "interviewer" ? focus : undefined,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      const updated = [...prev, nextTurn];
      setTurnScrubber(updated.length);
      return updated;
    });
  };

  const startLiveVoiceInterview = async () => {
    setErrorMsg(null);
    setIsLoadingTurn(true);
    try {
      const ws = new WebSocket(wsUrl("/ws/live-interview"));
      liveWsRef.current = ws;

      const engine = new LivePcmAudioEngine({
        onMicPcmBase64: (base64, level) => {
          setLiveMicLevel(level);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ audio: base64 }));
          }
        },
        onOutputLevel: (level, playing) => {
          setLiveOutputLevel(level);
          setIsSpeaking(playing);
        },
        onError: (err) => setErrorMsg(err.message),
      });
      liveEngineRef.current = engine;
      engine.setMutedOutput(!voiceEnabled);

      await engine.startCapture();

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: "start",
            role: role.trim() || "Target Role",
            company: company.trim(),
            companySummary: prep?.companySummary || "",
            projectsText: serializeProjectsToText(prep?.projects || []),
            documentsText: serializeDocsToText(docs),
            difficulty,
            focus,
            voiceName,
            language,
            resumeText: serializeResumeToText(resume),
            jobDescription: job?.description || prep?.jobDescription || "",
          })
        );
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data) as {
          ready?: boolean;
          audio?: string;
          inputTranscript?: string;
          outputTranscript?: string;
          interrupted?: boolean;
          error?: string;
        };
        if (msg.ready) {
          setLiveConnected(true);
          setIsLoadingTurn(false);
        }
        if (msg.audio) {
          engine.enqueuePcm24k(msg.audio);
        }
        if (msg.inputTranscript) {
          appendLiveTranscript("candidate", msg.inputTranscript);
        }
        if (msg.outputTranscript) {
          appendLiveTranscript("interviewer", msg.outputTranscript);
        }
        if (msg.interrupted) {
          engine.interruptPlayback();
        }
        if (msg.error) {
          setErrorMsg(msg.error);
          setIsLoadingTurn(false);
        }
      };

      ws.onerror = () => {
        setErrorMsg("Live voice socket connection interrupted.");
        setIsLoadingTurn(false);
      };

      ws.onclose = () => {
        setLiveConnected(false);
        setIsLoadingTurn(false);
      };
    } catch (err) {
      stopLiveVoiceSession();
      setIsLoadingTurn(false);
      setStarted(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Microphone access or Gemini Live setup failed."
      );
    }
  };

  const handleStartMock = async () => {
    if (!role.trim()) {
      setErrorMsg("Enter a target role before starting your mock interview.");
      return;
    }
    setStarted(true);
    setTurns([]);
    setLatestFeedback("");
    setCurrentHint("");
    setTurnScrubber(0);
    startTimeRef.current = Date.now();
    if (voiceMode === "live") {
      await startLiveVoiceInterview();
    } else {
      await requestNextTurn();
    }
  };

  const handleRecordAnswer = async () => {
    if (isRecording) {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 400) return;
        setIsTranscribing(true);
        try {
          const text = await transcribeAudioBlob(blob, "candidate", language);
          if (text) {
            await requestNextTurn(text);
          } else {
            setErrorMsg("No speech detected. Try speaking again or typing below.");
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : "Transcription failed.");
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Microphone access denied. You can type your response below."
      );
    }
  };

  const handleFinishAndScore = async () => {
    if (turns.length < 2) return;
    stopLiveVoiceSession();
    setIsScoring(true);
    setErrorMsg(null);
    audioRef.current?.pause();
    try {
      const transcript = turns.map((t) => ({
        speaker: t.speaker === "interviewer" ? "Interviewer" : "Candidate",
        text: t.text,
      }));
      const res = await fetch(apiUrl("/api/scorecard"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: role.trim(),
          company: company.trim(),
          companySummary: prep?.companySummary || "",
          documentsText: serializeDocsToText(docs),
          mode: "mock",
          resumeText: serializeResumeToText(resume),
          jobDescription: job?.description || prep?.jobDescription || "",
          transcript,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scorecard failed.");

      const elapsedSec = Math.max(
        10,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );
      const mins = Math.floor(elapsedSec / 60);
      const secs = elapsedSec % 60;
      const durationMinutes = Math.max(1, Math.round(elapsedSec / 60));

      const scorecard: SessionScorecard = {
        id: `sc_${Date.now()}`,
        title: `Mock Interview - ${company.trim() || "Practice"} (${role.trim()})`,
        date: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        mode: "mock",
        role: role.trim(),
        company: company.trim() || "Practice",
        durationMinutes,
        durationLabel: `${mins}m ${secs}s`,
        creditsUsed: 0,
        ...data,
        transcript,
      };
      onScorecardCreated(scorecard);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Scorecard error.");
    } finally {
      setIsScoring(false);
    }
  };

  const latestInterviewerTurn = [...turns]
    .reverse()
    .find((t) => t.speaker === "interviewer");

  const questionCount = turns.filter((t) => t.speaker === "interviewer").length;
  const visibleTurns = turns.slice(0, turnScrubber || turns.length);

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Top Callout Banner */}
      <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
            <RevealText trigger="mount" text="Voice &amp; Adaptive Mock Interviews" />
          </h2>
          <p className="text-xs text-[#5C4D3F] dark:text-[#B8A796] mt-0.5 leading-relaxed">
            Rehearse out loud in 31 languages using Gemini Live Full-Duplex Audio or Turn-by-Turn Coaching with 5 Studio Voices, grounded in your Resume JSON, Target JD, Company Brief, and Docs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate("overview")}
              className="px-3.5 py-2 text-xs font-semibold text-[#4C4034] dark:text-[#EFE7DA] border border-[#DDD0BE] dark:border-[#3E3125] rounded-lg hover:bg-[#F2EAE0] dark:hover:bg-[#241C16] whitespace-nowrap cursor-pointer"
            >
              Workspace Overview
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate("copilot")}
              className="px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] hover:bg-[#3F3127] dark:hover:bg-[#A16E49] rounded-lg whitespace-nowrap cursor-pointer"
            >
              Open Live Copilot
            </button>
          )}
        </div>
      </div>

      {/* Session Flow Stepper */}
      <AnimatedStepper
        steps={[
          { id: "role", label: role.trim() ? `${role.trim()}` : "Set Target Role", done: Boolean(role.trim()) },
          { id: "connect", label: started ? "Session Active" : "Start Voice / Turn", done: started },
          { id: "turns", label: `${questionCount} Prompt${questionCount === 1 ? "" : "s"} Asked`, done: turns.length >= 2 },
          { id: "score", label: isScoring ? "Scoring..." : "Finish & Score", done: false, action: turns.length >= 2 ? handleFinishAndScore : undefined },
        ]}
      />

      {/* Stage Grid: AI HOST & You */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* AI HOST Card */}
        <TiltCard className="h-full">
          <div className="bg-[#18120E] text-[#FAF7F2] border border-[#3E3125] rounded-xl p-5 flex flex-col justify-between min-h-[210px] h-full">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AgentAvatar active={isSpeaking || isLoadingTurn} label="AI" />
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#E5C6A0]">
                  AI HOST
                </div>
                <div className="text-base font-bold text-[#FAF7F2] mt-0.5">
                  AI Interviewer
                </div>
                <div className="text-xs text-[#A89786]">
                  Voice: {voiceName}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowStage3D((p) => !p)}
                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                  showStage3D
                    ? "bg-[#8C5E3C] text-[#FAF7F2]"
                    : "bg-white/10 hover:bg-white/20 text-[#EFE7DA]"
                }`}
                title="Toggle Interactive 3D Acoustic Stage"
              >
                <Box className="w-3.5 h-3.5" />
                <span>3D Stage</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.pause();
                  const next = !voiceEnabled;
                  liveEngineRef.current?.setMutedOutput(!next);
                  setVoiceEnabled(next);
                }}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-[#EFE7DA] cursor-pointer"
                title={voiceEnabled ? "Mute AI voice" : "Unmute AI voice"}
              >
                {voiceEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#E5C6A0]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#A89786]" />
                )}
              </button>
              {lastAudioUrl && (
                <button
                  type="button"
                  onClick={replayLastQuestion}
                  className="px-2.5 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-lg text-[#FAF7F2] cursor-pointer"
                >
                  Replay
                </button>
              )}
            </div>
          </div>

          <div className="my-4 flex items-center gap-4">
            <AiOrbFace speaking={isSpeaking} thinking={isLoadingTurn} size={74} />
            <div className="text-xs text-[#D5C6B5] leading-relaxed">
              {liveConnected
                ? isSpeaking
                  ? "Gemini Live Voice speaking — speak naturally anytime to interrupt or reply."
                  : "Gemini Live Voice active — listening on 16kHz PCM duplex stream."
                : isSpeaking
                ? "Speaking the interview question aloud..."
                : isLoadingTurn
                ? "Evaluating your answer and preparing the next follow-up..."
                : started
                ? `Active mock interview for ${role}${company ? ` at ${company}` : ""}.`
                : resume
                ? `Grounded in ${resume.fullName || resume.title}${company ? ` and ${company} job description` : ""}.`
                : "Enter your target role below and choose Gemini Live Voice or Turn-by-Turn."}
            </div>
          </div>

          <div className="text-[11px] text-[#A89786] font-mono tabular-nums flex flex-wrap items-center justify-between gap-2">
            <span>
              {started ? (
                <>
                  Question #<DigitRoll value={Math.max(1, questionCount)} /> ·{" "}
                  {difficulty} · {focus}
                </>
              ) : (
                `Mode: ${voiceMode === "live" ? "Gemini Live Voice" : "Turn-by-Turn"}`
              )}
            </span>
            <DynamicIsland
              active={liveConnected || isSpeaking || started}
              status={
                liveConnected
                  ? isSpeaking
                    ? "Live Speaking"
                    : "LIVE DUPLEX"
                  : isLoadingTurn
                  ? "Thinking"
                  : started
                  ? "Active"
                  : "Standby"
              }
              detail={voiceName}
            />
          </div>
          </div>
        </TiltCard>

        {/* YOU Card */}
        <TiltCard className="h-full">
          <div className="bg-[#231B15] text-[#FAF7F2] border border-[#3E3125] rounded-xl p-5 flex flex-col justify-between min-h-[210px] h-full">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-base font-bold text-[#FAF7F2]">You</div>
              <div className="text-xs font-mono text-[#A89786] tabular-nums">
                #<DigitRoll value={Math.max(1, questionCount)} /> ·{" "}
                {resume?.fullName || "Candidate"}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleCamera}
              className="px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-lg text-[#FAF7F2] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {cameraOn ? (
                <>
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Turn Camera Off</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  <span>Enable Camera</span>
                </>
              )}
            </button>
          </div>

          <VideoAmbient
            posterSrc="/src/assets/images/hero_interview_candidate_1797136302193.jpg"
            title="Candidate Camera Stage"
          >
            <div className="flex items-center justify-center rounded-lg bg-[#140F0B]/80 border border-white/10 overflow-hidden min-h-[100px]">
              {cameraOn ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-32 object-cover"
                />
              ) : (
                <div className="text-xs text-[#D5C6B5] flex items-center gap-2 py-6">
                  <CameraOff className="w-4 h-4" />
                  <span>{cameraError || "Camera is off"}</span>
                </div>
              )}
            </div>
          </VideoAmbient>

          <div className="text-[11px] text-[#A89786]">
            Camera stays on device · unlimited mock credits unlocked ($0).
          </div>
          </div>
        </TiltCard>
      </div>

      {/* Controls Bar */}
      <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto min-w-0">
            <input
              type="text"
              value={role}
              disabled={started}
              placeholder="Target role *"
              onChange={(e) => setRole(e.target.value)}
              aria-label="Target Role"
              className="w-full sm:w-44 min-w-0 max-w-full px-3 py-1.5 text-xs font-medium bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg disabled:opacity-60"
            />
            <input
              type="text"
              value={company}
              disabled={started}
              placeholder="Company (optional)"
              onChange={(e) => setCompany(e.target.value)}
              aria-label="Target Company"
              className="w-full sm:w-36 min-w-0 max-w-full px-3 py-1.5 text-xs font-medium bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg disabled:opacity-60"
            />
            <select
              value={language}
              disabled={started}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Interview Language"
              className="w-full sm:w-auto min-w-0 max-w-full px-2.5 py-1.5 text-xs font-medium bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg disabled:opacity-60"
            >
              {SUBCUE_LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang.code} value={lang.label}>
                  {lang.nativeLabel} ({lang.label})
                </option>
              ))}
            </select>
            <select
              value={difficulty}
              disabled={started}
              onChange={(e) => setDifficulty(e.target.value)}
              aria-label="Seniority"
              className="w-full sm:w-auto min-w-0 max-w-full px-2.5 py-1.5 text-xs font-medium bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg disabled:opacity-60"
            >
              <option value="Entry / Junior">Entry / Junior</option>
              <option value="Mid-Level">Mid-Level</option>
              <option value="Senior">Senior</option>
              <option value="Staff / Executive">Staff / Executive</option>
            </select>
            <select
              value={voiceName}
              disabled={started}
              onChange={(e) => setVoiceName(e.target.value)}
              aria-label="Host Voice"
              className="w-full sm:w-auto min-w-0 max-w-full px-2.5 py-1.5 text-xs font-medium bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg disabled:opacity-60"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            {!started ? (
              <button
                type="button"
                onClick={handleStartMock}
                className="px-5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {voiceMode === "live"
                    ? "Start Live Voice"
                    : "Start mock interview"}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current?.pause();
                    stopLiveVoiceSession();
                    setStarted(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-[#4C4034] dark:text-[#EFE7DA] border border-[#DDD0BE] dark:border-[#3E3125] rounded-lg hover:bg-[#F2EAE0] dark:hover:bg-[#241C16] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  disabled={turns.length < 2 || isScoring}
                  onClick={handleFinishAndScore}
                  className="px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isScoring ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isScoring ? "Scoring..." : "Finish & Score"}</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DBCB] dark:border-[#2E241C]">
          <AnimatedTags
            tags={["Mixed", "Behavioral", "System Design", "Product Strategy", "Leadership"]}
            activeTag={focus}
            onSelect={(t) => !started && setFocus(t)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EFE7DA] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125]">
              <button
                type="button"
                disabled={started}
                onClick={() => setVoiceMode("live")}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer disabled:opacity-60 ${
                  voiceMode === "live"
                    ? "bg-[#8C5E3C] text-[#FAF7F2]"
                    : "text-[#5C4D3F] dark:text-[#D5C6B5]"
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>Gemini Live Voice</span>
              </button>
              <button
                type="button"
                disabled={started}
                onClick={() => setVoiceMode("turn")}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer disabled:opacity-60 ${
                  voiceMode === "turn"
                    ? "bg-[#8C5E3C] text-[#FAF7F2]"
                    : "text-[#5C4D3F] dark:text-[#D5C6B5]"
                }`}
              >
                Turn-by-Turn
              </button>
            </div>
            <SwitchboardCard
              title="Spoken Host TTS"
              subtitle="Audio output"
              enabled={voiceEnabled}
              onToggle={(next) => {
                if (!next) audioRef.current?.pause();
                liveEngineRef.current?.setMutedOutput(!next);
                setVoiceEnabled(next);
              }}
            />
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E6DBCB] dark:border-[#2E241C] flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-0 sm:min-w-[260px]">
            <AiContextMeter
              segments={[
                { label: "Resume JSON", active: Boolean(resume) },
                { label: "Target JD", active: Boolean(job?.description || prep?.jobDescription?.trim()) },
                { label: "Company Brief", active: Boolean(prep?.companySummary?.trim()) },
                { label: "Projects", active: (prep?.projects?.length || 0) > 0 },
                { label: "Docs & Files", active: docs.length > 0 },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {docs.length > 0 && <AiCitation label={`${docs.length} Docs`} />}
            <span className="text-[11px] font-mono text-[#7A6A5B] dark:text-[#A89786]">
              {voiceMode === "live"
                ? "16kHz Duplex Gemini Live Audio"
                : "Turn-by-Turn Coach + Gemini 3.8 TTS"}
            </span>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showStage3D && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <IvrqeloStage3D
              audioLevel={Math.max(liveOutputLevel, liveMicLevel)}
              speaking={isSpeaking}
              listening={liveConnected || isRecording}
              mode="mock"
              compact
              heightClass="h-[260px]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
          >
            {errorMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Split Interviewer & You Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Interviewer Questions */}
        <div className="lg:col-span-6 min-w-0 bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6DBCB] dark:border-[#2E241C]">
              <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                Interviewer
              </h3>
              {latestInterviewerTurn?.category && (
                <span className="text-xs font-mono text-[#8C5E3C] dark:text-[#E5C6A0]">
                  {latestInterviewerTurn.category}
                </span>
              )}
            </div>

            {!started ? (
              <p className="text-sm text-[#7A6A5B] dark:text-[#A89786] py-6">
                The interviewer&apos;s questions will appear here
              </p>
            ) : isLoadingTurn && !latestInterviewerTurn ? (
              <div className="py-6 space-y-2">
                <AiLoader label="Preparing opening question..." />
                <MotionLoader size="sm" label="Calibrating rubric..." />
              </div>
            ) : (
              latestInterviewerTurn && (
                <SharedAxisX stepKey={latestInterviewerTurn.id} className="space-y-3">
                  <AiMessage
                    role="interviewer"
                    label={latestInterviewerTurn.category || focus}
                    timestamp={latestInterviewerTurn.timestamp}
                  >
                    <p className="text-sm font-medium text-[#FAF7F2] leading-relaxed">
                      “{latestInterviewerTurn.text}”
                    </p>
                  </AiMessage>
                  {currentHint && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowHint((p) => !p)}
                        className="text-xs font-semibold text-[#8C5E3C] dark:text-[#E5C6A0] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>{showHint ? "Hide hint" : "Show coach hint"}</span>
                      </button>
                      <AnimatePresence>
                        {showHint && (
                          <motion.p
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="mt-2 p-3 rounded-lg bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-xs text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed"
                          >
                            {currentHint}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </SharedAxisX>
              )
            )}

            <AnimatePresence>
              {latestFeedback && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2"
                >
                  <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    Coach Note on Your Last Answer
                  </div>
                  <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                    {latestFeedback}
                  </p>
                  <EmojiReaction />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {turns.length > 0 && (
            <div className="pt-4 border-t border-[#E6DBCB] dark:border-[#2E241C] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-[11px] font-semibold text-[#7A6A5B] uppercase tracking-wider">
                  Session Transcript
                </div>
                <div className="w-full sm:w-40">
                  <Scrubber
                    value={turnScrubber || turns.length}
                    max={turns.length}
                    onChange={setTurnScrubber}
                  />
                </div>
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {visibleTurns.map((turn) => (
                  <div key={turn.id} className="text-xs leading-relaxed">
                    <span
                      className={`font-semibold ${
                        turn.speaker === "interviewer"
                          ? "text-[#754D30] dark:text-[#E5C6A0]"
                          : "text-[#231B15] dark:text-[#FAF7F2]"
                      }`}
                    >
                      {turn.speaker === "interviewer" ? "Interviewer" : "You"}:{" "}
                    </span>
                    <span className="text-[#4C4034] dark:text-[#D5C6B5]">
                      {turn.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: You (Answer Input + Voice Mic + Next Question) */}
        <div className="lg:col-span-6 min-w-0 bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6DBCB] dark:border-[#2E241C]">
              <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                You
              </h3>
              <button
                type="button"
                disabled={!started || isLoadingTurn || isTranscribing}
                onClick={handleRecordAnswer}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                  isRecording
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-[#2C221B] dark:bg-[#8C5E3C] text-[#FAF7F2] hover:bg-[#3F3127] dark:hover:bg-[#A16E49]"
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop & Submit Voice</span>
                  </>
                ) : isTranscribing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Transcribing...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" />
                    <span>Speak Answer</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              rows={6}
              disabled={!started || isLoadingTurn || isTranscribing}
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && started) {
                  e.preventDefault();
                  void requestNextTurn(answerInput.trim() || undefined);
                }
              }}
              placeholder="Speak or type your answer, then go to the next question. Cmd/Ctrl+Enter advances."
              className="w-full p-3 text-sm leading-relaxed bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C] disabled:opacity-60"
            />

            {started && !isLoadingTurn && (
              <AiSuggestions
                items={[
                  "Structure with STAR",
                  "Cite concrete metrics",
                  "Ask clarifying question",
                ]}
                onSelect={(cue) =>
                  setAnswerInput((prev) =>
                    prev ? `${prev} (${cue})` : `${cue}: `
                  )
                }
              />
            )}
          </div>

          <div className="pt-3 border-t border-[#E6DBCB] dark:border-[#2E241C] flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#5C4D3F] dark:text-[#B8A796]">
              <span className="font-medium text-[#7A6A5B]">Credits:</span>{" "}
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                Unlimited
              </span>
            </div>

            <button
              type="button"
              disabled={!started || isLoadingTurn || isTranscribing}
              onClick={() => {
                if (liveConnected && liveWsRef.current?.readyState === WebSocket.OPEN && answerInput.trim()) {
                  const text = answerInput.trim();
                  setAnswerInput("");
                  appendLiveTranscript("candidate", text);
                  liveWsRef.current.send(JSON.stringify({ text }));
                } else {
                  void requestNextTurn(answerInput.trim() || undefined);
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isLoadingTurn ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{liveConnected ? "Send text turn" : "Next question"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
