import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Headphones,
  Languages,
  Loader2,
  Maximize2,
  Mic,
  Minimize2,
  Monitor,
  Move,
  Pin,
  Play,
  Send,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  serializeDocsToText,
  serializeProjectsToText,
  serializeResumeToText,
} from "../data/presets";
import { LIVE_TRANSLATION_LANGUAGES } from "../data/translationLanguages";
import { apiUrl, wsUrl } from "../utils/apiClient";
import {
  CopilotFloatingWindowHandle,
  isDocumentPipSupported,
  openAlwaysOnTopCopilotWindow,
} from "../utils/copilotWindow";
import {
  AnalyzedDocument,
  CopilotEntry,
  CopilotOperatingMode,
  InterviewPrepContext,
  ResumeProfile,
  SessionScorecard,
  SubcueSettings,
  WorkspaceTab,
} from "../types";
import { transcribeAudioBlob } from "../utils/audio";
import { LivePcmAudioEngine } from "../utils/liveAudio";
import {
  extractSpeakableSegments,
  isEchoOfRecentSpeech,
  RecentSpokenItem,
  StreamingTtsPlayer,
} from "../utils/streamingTtsPlayer";
import { CueMarkdown } from "./CueMarkdown";
import { IvrqeloStage3D } from "./three/IvrqeloStage3D";
import {
  AiBranch,
  AiCitation,
  AiContextMeter,
  AiConversation,
  AiLoader,
  AiMessage,
  AiResponse,
  AiSuggestions,
  BorderBeam,
  ButtonCopy,
  DurationPicker,
  DynamicIsland,
  GlassCard,
  MorphToggle,
  Orb,
  SiriOrb,
} from "./ui-kit";

interface LiveCopilotProps {
  resume?: ResumeProfile;
  prep: InterviewPrepContext;
  docs?: AnalyzedDocument[];
  settings: SubcueSettings;
  onChangePrep: (next: InterviewPrepContext) => void;
  onChangeSettings: (next: SubcueSettings) => void;
  onEditPrep: () => void;
  onScorecardCreated: (scorecard: SessionScorecard) => void;
  onNavigate?: (tab: WorkspaceTab) => void;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const LANG_BCP47: Record<string, string> = {
  English: "en-US",
  Spanish: "es-ES",
  French: "fr-FR",
  German: "de-DE",
  Portuguese: "pt-BR",
  Italian: "it-IT",
  Dutch: "nl-NL",
  Polish: "pl-PL",
  Russian: "ru-RU",
  Ukrainian: "uk-UA",
  Turkish: "tr-TR",
  Arabic: "ar-SA",
  Hindi: "hi-IN",
  Japanese: "ja-JP",
  Korean: "ko-KR",
  "Mandarin Chinese": "zh-CN",
  "Traditional Chinese": "zh-TW",
  Vietnamese: "vi-VN",
  Indonesian: "id-ID",
  Swedish: "sv-SE",
  Thai: "th-TH",
  Filipino: "fil-PH",
  Romanian: "ro-RO",
  Greek: "el-GR",
  Czech: "cs-CZ",
  Hungarian: "hu-HU",
  Urdu: "ur-PK",
  Hebrew: "he-IL",
  Finnish: "fi-FI",
  Danish: "da-DK",
  Norwegian: "nb-NO",
};

interface CopilotEntryWithTiming extends CopilotEntry {
  latencySec?: string;
}

function formatTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

const EqualizerBars: React.FC<{
  level: number;
  active: boolean;
  colorClass: string;
}> = ({ level, active, colorClass }) => {
  const multipliers = [0.45, 0.85, 1.0, 0.72, 0.5];
  return (
    <div className="flex items-center gap-[2px] h-4" aria-hidden="true">
      {multipliers.map((mult, idx) => {
        const pct = active
          ? Math.max(22, Math.min(100, Math.round(level * mult + 18)))
          : 22;
        return (
          <span
            key={idx}
            className={`w-[2.5px] rounded-full transition-all duration-75 ${
              active ? colorClass : "bg-[#C7B6A1] dark:bg-[#5A493A]"
            }`}
            style={{ height: `${pct}%` }}
          />
        );
      })}
    </div>
  );
};

export const LiveCopilot: React.FC<LiveCopilotProps> = ({
  resume,
  prep,
  docs = [],
  settings,
  onChangePrep,
  onChangeSettings,
  onEditPrep,
  onScorecardCreated,
  onNavigate,
}) => {
  const [audioSource, setAudioSource] = useState<"mic" | "tab">("mic");
  const [isListening, setIsListening] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveCaption, setLiveCaption] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [speechDetected, setSpeechDetected] = useState(false);
  const [manualInput, setManualInput] = useState("");

  const [entries, setEntries] = useState<CopilotEntryWithTiming[]>([]);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [streamingEntryId, setStreamingEntryId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isScoring, setIsScoring] = useState(false);

  // Always-On-Top Floating Widget (Document PiP + Detached Resizable HUD fallback)
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [widgetMinimized, setWidgetMinimized] = useState(false);
  const [pipMountNode, setPipMountNode] = useState<HTMLElement | null>(null);
  const [isPipActive, setIsPipActive] = useState(false);
  const [stealthOpacity, setStealthOpacity] = useState(0.97);
  const [overlayPos, setOverlayPos] = useState({ x: 32, y: 110 });
  const [hudSize, setHudSize] = useState({ width: 460, height: 540 });
  const pipHandleRef = useRef<CopilotFloatingWindowHandle | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const resizeRef = useRef<{
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  // Continuous Auto-VAD Pipeline Refs
  const isListeningRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Live Translation (74 Languages) & 3D Stage
  const [translateEnabled, setTranslateEnabled] = useState(false);
  const [translateLangCode, setTranslateLangCode] = useState("es");
  const [translateVoiceName, setTranslateVoiceName] = useState("Kore");
  const [translateSpokenAudio, setTranslateSpokenAudio] = useState(false);
  const [translateReady, setTranslateReady] = useState(false);
  const [translatedSourceText, setTranslatedSourceText] = useState("");
  const [translatedTargetText, setTranslatedTargetText] = useState("");
  const [showStage3D, setShowStage3D] = useState(false);
  const translateWsRef = useRef<WebSocket | null>(null);
  const translateEngineRef = useRef<LivePcmAudioEngine | null>(null);

  // Screen-Invisible Audio Mode & Isolated Input/Output Device Routing
  const copilotMode: CopilotOperatingMode =
    settings.copilotMode === "screen-invisible"
      ? "screen-invisible"
      : "screen-visible";
  const selectedInputDeviceId = settings.audioInputDeviceId || "";
  const selectedOutputDeviceId = settings.audioOutputDeviceId || "";
  const ttsVoiceName = settings.ttsVoiceName || "Kore";
  const echoGuardEnabled = settings.echoGuardEnabled !== false;

  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [sinkSelectionSupported, setSinkSelectionSupported] = useState(true);
  const [sinkWarning, setSinkWarning] = useState<string | null>(null);
  const [deviceNotice, setDeviceNotice] = useState<string | null>(null);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);
  const [ttsMuted, setTtsMuted] = useState(false);
  const [ttsLevel, setTtsLevel] = useState(0);
  const [currentSpokenPhrase, setCurrentSpokenPhrase] = useState("");

  const ttsPlayerRef = useRef<StreamingTtsPlayer | null>(null);
  const recentSpokenRef = useRef<RecentSpokenItem[]>([]);
  const isAiSpeakingRef = useRef(false);
  const lastAiSpeechEndedAtRef = useRef(0);
  const copilotModeRef = useRef<CopilotOperatingMode>(copilotMode);
  const ttsMutedRef = useRef(false);
  const ttsVoiceRef = useRef(ttsVoiceName);
  const responderLangRef = useRef(settings.responderLanguage);
  const echoGuardRef = useRef(echoGuardEnabled);
  const audioSourceRef = useRef(audioSource);
  const settingsRef = useRef(settings);

  const liveCaptionRef = useRef("");
  const speechActiveRef = useRef(false);
  const lastVoiceTimeRef = useRef(0);
  const utteranceStartRef = useRef(0);
  const committingRef = useRef(false);
  const resettingRecorderRef = useRef(false);
  const entriesRef = useRef<CopilotEntryWithTiming[]>([]);
  const sessionStartRef = useRef<number>(Date.now());
  const autoTriggerRef = useRef(settings.autoTrigger);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  useEffect(() => {
    autoTriggerRef.current = settings.autoTrigger;
    settingsRef.current = settings;
    copilotModeRef.current = copilotMode;
    ttsVoiceRef.current = ttsVoiceName;
    responderLangRef.current = settings.responderLanguage;
    echoGuardRef.current = echoGuardEnabled;
  }, [settings, copilotMode, ttsVoiceName, echoGuardEnabled]);

  useEffect(() => {
    ttsMutedRef.current = ttsMuted;
    ttsPlayerRef.current?.setMuted(ttsMuted);
  }, [ttsMuted]);

  useEffect(() => {
    audioSourceRef.current = audioSource;
  }, [audioSource]);

  const closeFloatingWidget = useCallback(() => {
    pipHandleRef.current?.close();
    pipHandleRef.current = null;
    setPipMountNode(null);
    setIsPipActive(false);
    setWidgetMinimized(false);
    setWidgetOpen(false);
  }, []);

  const toggleMinimizeWidget = useCallback(() => {
    setWidgetMinimized((prev) => {
      const next = !prev;
      if (pipHandleRef.current && !pipHandleRef.current.pipWindow.closed) {
        if (next) {
          pipHandleRef.current.resizeWindow(360, 56);
        } else {
          pipHandleRef.current.resizeWindow(460, 560);
        }
      }
      return next;
    });
  }, []);

  const dispatchFloatingWidget = useCallback(async (preferPip = true) => {
    setWidgetOpen(true);
    setWidgetMinimized(false);

    if (pipHandleRef.current && !pipHandleRef.current.pipWindow.closed) {
      pipHandleRef.current.resizeWindow(460, 560);
      pipHandleRef.current.focusWindow();
      return;
    }

    if (!preferPip || !isDocumentPipSupported()) {
      setIsPipActive(false);
      setPipMountNode(null);
      return;
    }

    const handle = await openAlwaysOnTopCopilotWindow({
      width: 460,
      height: 560,
      title:
        copilotModeRef.current === "screen-invisible"
          ? "Ivrqelo · Screen-Invisible Audio Window"
          : "Ivrqelo · Live Copilot Window",
      onExternalClose: () => {
        pipHandleRef.current = null;
        setPipMountNode(null);
        setIsPipActive(false);
        setWidgetMinimized(false);
        setWidgetOpen(false);
      },
    });

    if (handle) {
      pipHandleRef.current = handle;
      setPipMountNode(handle.mountNode);
      setIsPipActive(true);
    } else {
      pipHandleRef.current = null;
      setPipMountNode(null);
      setIsPipActive(false);
    }
  }, []);

  useEffect(() => {
    if (pipHandleRef.current && !pipHandleRef.current.pipWindow.closed) {
      pipHandleRef.current.pipWindow.document.title =
        copilotMode === "screen-invisible"
          ? "Ivrqelo · Screen-Invisible Audio Widget"
          : "Ivrqelo · Live Copilot Widget";
    }
  }, [copilotMode]);

  useEffect(() => {
    return () => {
      pipHandleRef.current?.close();
      pipHandleRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isListening) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isListening]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length, liveCaption]);

  // Isolated 24kHz Streaming TTS Player Lifecycle (completely separate from input mic AudioContext)
  useEffect(() => {
    const player = new StreamingTtsPlayer({
      onSpeakingChange: (speaking, phrase) => {
        const wasSpeaking = isAiSpeakingRef.current;
        isAiSpeakingRef.current = speaking;
        setIsTtsSpeaking(speaking);
        if (phrase) {
          setCurrentSpokenPhrase(phrase);
        } else if (!speaking) {
          setCurrentSpokenPhrase("");
        }

        if (wasSpeaking && !speaking) {
          lastAiSpeechEndedAtRef.current = Date.now();
          // Flush idle MediaRecorder buffer after AI finishes speaking so bleed never enters next question
          const rec = recorderRef.current;
          if (
            isListeningRef.current &&
            audioSourceRef.current === "mic" &&
            echoGuardRef.current &&
            !speechActiveRef.current &&
            !committingRef.current &&
            rec &&
            rec.state === "recording"
          ) {
            resettingRecorderRef.current = true;
            rec.onstop = () => {
              resettingRecorderRef.current = false;
              chunksRef.current = [];
              if (isListeningRef.current && streamRef.current) {
                const fresh = new MediaRecorder(streamRef.current);
                recorderRef.current = fresh;
                fresh.ondataavailable = (ev) => {
                  if (ev.data.size > 0) chunksRef.current.push(ev.data);
                };
                fresh.start(250);
              }
            };
            try {
              rec.stop();
            } catch {
              resettingRecorderRef.current = false;
            }
          }
        }
      },
      onOutputLevel: (lvl) => setTtsLevel(lvl),
      onSpokenSegment: (text) => {
        const now = Date.now();
        recentSpokenRef.current = [
          ...recentSpokenRef.current.filter((item) => now - item.at <= 25000),
          { text, at: now },
        ];
      },
      onSinkWarning: (warning) => setSinkWarning(warning),
      onError: (message) => setErrorMsg(message),
    });

    ttsPlayerRef.current = player;
    setSinkSelectionSupported(player.isSinkSelectionSupported());
    if (settingsRef.current.audioOutputDeviceId) {
      void player.setOutputDevice(settingsRef.current.audioOutputDeviceId);
    }

    return () => {
      player.dispose();
      ttsPlayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    void ttsPlayerRef.current?.setOutputDevice(selectedOutputDeviceId);
  }, [selectedOutputDeviceId]);

  const speakMarkdownIncrementally = useCallback((markdownText: string) => {
    const player = ttsPlayerRef.current;
    if (!player || ttsMutedRef.current) return;
    player.interrupt();
    player.unlockAudio();

    let offset = 0;
    let spokeFirst = false;
    while (offset < markdownText.length) {
      const { segments, nextOffset } = extractSpeakableSegments(
        markdownText,
        offset,
        false,
        spokeFirst
      );
      if (nextOffset === offset) break;
      offset = nextOffset;
      for (const seg of segments) {
        spokeFirst = true;
        player.enqueueSegment(seg, ttsVoiceRef.current, responderLangRef.current);
      }
    }
    const tail = extractSpeakableSegments(markdownText, offset, true, spokeFirst);
    for (const seg of tail.segments) {
      player.enqueueSegment(seg, ttsVoiceRef.current, responderLangRef.current);
    }
  }, []);

  const streamAnswerForQuestion = useCallback(
    async (questionText: string, refinement?: string) => {
      const trimmed = questionText.trim();
      if (!trimmed) return;

      setErrorMsg(null);
      if (copilotModeRef.current === "screen-invisible") {
        ttsPlayerRef.current?.interrupt();
        if (!ttsMutedRef.current) {
          ttsPlayerRef.current?.unlockAudio();
        }
      }

      const id = `cue_${Date.now()}`;
      const startMs = performance.now();
      const timestamp = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      const modelMode =
        prep.responseStyle === "concise"
          ? "concise"
          : prep.responseStyle === "detailed"
          ? "expert"
          : "fast";

      const newEntry: CopilotEntryWithTiming = {
        id,
        timestamp,
        question: refinement ? `${trimmed} (${refinement})` : trimmed,
        answer: "",
        modelMode,
      };

      setEntries((prev) => {
        const next = [...prev, newEntry];
        setActiveCardIndex(next.length - 1);
        return next;
      });
      setStreamingEntryId(id);

      const projectsText = serializeProjectsToText(prep.projects);
      const documentsText = serializeDocsToText(docs);

      const preparedQAsText = prep.preparedQAs
        .map(
          (q) =>
            `Q: ${q.question}\nPrepared Talking Points: ${q.talkingPoints}`
        )
        .join("\n\n");

      try {
        const response = await fetch(apiUrl("/api/copilot/stream"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: trimmed,
            resumeJson: resume || null,
            resumeText: serializeResumeToText(resume),
            jobDescription: `${prep.roleTitle} ${
              prep.companyName ? `at ${prep.companyName}` : ""
            }\n${prep.jobDescription}`.trim(),
            companyName: prep.companyName,
            companySummary: prep.companySummary,
            projectsText,
            preparedQAsText,
            documentsText,
            responseStyle: prep.responseStyle,
            responderLanguage: settings.responderLanguage,
            modelMode,
            history: entriesRef.current
              .slice(-3)
              .map((e) => ({ question: e.question, answer: e.answer })),
            refinement,
          }),
        });

        if (!response.ok || !response.body) {
          throw new Error("Failed to stream AI answer.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullMarkdown = "";
        let ttsOffset = 0;
        let spokeFirstSegment = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payload = JSON.parse(line.slice(6)) as {
              chunk?: string;
              error?: string;
            };
            if (payload.error) {
              setErrorMsg(payload.error);
            }
            if (payload.chunk) {
              fullMarkdown += payload.chunk;
              setEntries((prev) =>
                prev.map((item) =>
                  item.id === id
                    ? { ...item, answer: item.answer + payload.chunk }
                    : item
                )
              );

              if (
                copilotModeRef.current === "screen-invisible" &&
                !ttsMutedRef.current
              ) {
                const { segments, nextOffset } = extractSpeakableSegments(
                  fullMarkdown,
                  ttsOffset,
                  false,
                  spokeFirstSegment
                );
                ttsOffset = nextOffset;
                for (const seg of segments) {
                  spokeFirstSegment = true;
                  ttsPlayerRef.current?.enqueueSegment(
                    seg,
                    ttsVoiceRef.current,
                    responderLangRef.current
                  );
                }
              }
            }
          }
        }

        if (
          copilotModeRef.current === "screen-invisible" &&
          !ttsMutedRef.current &&
          fullMarkdown.length > ttsOffset
        ) {
          const { segments } = extractSpeakableSegments(
            fullMarkdown,
            ttsOffset,
            true,
            spokeFirstSegment
          );
          for (const seg of segments) {
            ttsPlayerRef.current?.enqueueSegment(
              seg,
              ttsVoiceRef.current,
              responderLangRef.current
            );
          }
        }

        const elapsed = ((performance.now() - startMs) / 1000).toFixed(2);
        setEntries((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, latencySec: `${elapsed}s` } : item
          )
        );
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Streaming error.");
      } finally {
        setStreamingEntryId(null);
      }
    },
    [docs, prep, resume, settings.responderLanguage]
  );

  const stopTranslateStream = useCallback(() => {
    if (translateWsRef.current) {
      try {
        translateWsRef.current.close();
      } catch {
        // ignore
      }
      translateWsRef.current = null;
    }
    if (translateEngineRef.current) {
      translateEngineRef.current.stop();
      translateEngineRef.current = null;
    }
    setTranslateReady(false);
  }, []);

  const startTranslateStream = useCallback(
    async (
      captureStream: MediaStream,
      langCode: string,
      playAudio: boolean,
      voice: string = "Kore"
    ) => {
      stopTranslateStream();
      try {
        const ws = new WebSocket(wsUrl("/ws/live-translate"));
        translateWsRef.current = ws;

        // Clone audio tracks so stopping translation engine never stops primary VAD stream
        const clonedStream = new MediaStream(
          captureStream.getAudioTracks().map((t) => t.clone())
        );

        const engine = new LivePcmAudioEngine({
          onMicPcmBase64: (base64) => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ audio: base64 }));
            }
          },
          onError: (err) => setErrorMsg(err.message),
        });
        engine.setMutedOutput(!playAudio);
        translateEngineRef.current = engine;
        await engine.startCapture(clonedStream);

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: "start",
              targetLanguageCode: langCode,
              voiceName: voice,
            })
          );
        };

        ws.onmessage = (event) => {
          const msg = JSON.parse(event.data) as {
            ready?: boolean;
            inputTranscript?: string;
            outputTranscript?: string;
            audio?: string;
            error?: string;
          };
          if (msg.ready) setTranslateReady(true);
          if (msg.inputTranscript) {
            setTranslatedSourceText((prev) => `${prev}${msg.inputTranscript}`.slice(-500));
          }
          if (msg.outputTranscript) {
            setTranslatedTargetText((prev) => `${prev}${msg.outputTranscript}`.slice(-600));
          }
          if (msg.audio) {
            engine.enqueuePcm24k(msg.audio);
          }
          if (msg.error) {
            setErrorMsg(msg.error);
          }
        };

        ws.onclose = () => {
          setTranslateReady(false);
        };
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Live translation setup failed."
        );
      }
    },
    [stopTranslateStream]
  );

  const stopCapturePipelineOnly = useCallback(() => {
    stopTranslateStream();

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      } catch {
        // ignore
      }
      recorderRef.current = null;
    }

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    audioCtxRef.current?.close().catch(() => undefined);
    audioCtxRef.current = null;
  }, [stopTranslateStream]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    setSpeechDetected(false);
    setAudioLevel(0);
    ttsPlayerRef.current?.interrupt();
    stopCapturePipelineOnly();
  }, [stopCapturePipelineOnly]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  const startSegmentRecorder = useCallback((stream: MediaStream) => {
    if (!isListeningRef.current) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.start(250);
  }, []);

  const commitUtterance = useCallback(async () => {
    if (committingRef.current) return;

    const capturedCaption = liveCaptionRef.current.trim();
    const activeRecorder = recorderRef.current;
    const stream = streamRef.current;

    if (!isListeningRef.current && !capturedCaption) {
      return;
    }

    committingRef.current = true;
    speechActiveRef.current = false;
    setSpeechDetected(false);
    liveCaptionRef.current = "";
    setLiveCaption("");

    const finalizeAndTrigger = async (audioBlob: Blob | null) => {
      try {
        let finalQuestion = capturedCaption;
        if (!finalQuestion && audioBlob && audioBlob.size > 1200) {
          setIsTranscribing(true);
          finalQuestion = await transcribeAudioBlob(
            audioBlob,
            "interviewer",
            settings.interviewerLanguage
          );
          setIsTranscribing(false);
        }

        if (
          finalQuestion &&
          echoGuardRef.current &&
          audioSourceRef.current === "mic" &&
          isEchoOfRecentSpeech(finalQuestion, recentSpokenRef.current)
        ) {
          return;
        }

        if (finalQuestion && finalQuestion.split(/\s+/).length >= 2) {
          await streamAnswerForQuestion(finalQuestion);
        }
      } catch (err) {
        setIsTranscribing(false);
        setErrorMsg(
          err instanceof Error ? err.message : "Auto-transcription failed."
        );
      } finally {
        committingRef.current = false;
      }
    };

    if (
      activeRecorder &&
      activeRecorder.state !== "inactive" &&
      !resettingRecorderRef.current &&
      stream
    ) {
      activeRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: activeRecorder.mimeType || "audio/webm",
        });
        if (isListeningRef.current && streamRef.current) {
          startSegmentRecorder(streamRef.current);
        }
        void finalizeAndTrigger(blob);
      };
      activeRecorder.stop();
    } else if (capturedCaption) {
      await finalizeAndTrigger(null);
    } else {
      committingRef.current = false;
    }
  }, [
    settings.interviewerLanguage,
    startSegmentRecorder,
    streamAnswerForQuestion,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (e.altKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        if (widgetOpen) {
          closeFloatingWidget();
        } else {
          void dispatchFloatingWidget(false);
        }
        return;
      }

      const isTrigger =
        (settings.triggerHotkey === "RightShift" && e.code === "ShiftRight") ||
        (settings.triggerHotkey === "AltG" &&
          e.altKey &&
          e.key.toLowerCase() === "g") ||
        (settings.triggerHotkey === "Space" &&
          e.ctrlKey &&
          e.key === "Enter");

      if (isTrigger && isListeningRef.current) {
        e.preventDefault();
        void commitUtterance();
        return;
      }

      if (!isTyping && entriesRef.current.length > 1) {
        if (e.key === "ArrowLeft") {
          setActiveCardIndex((prev) => Math.max(0, prev - 1));
        } else if (e.key === "ArrowRight") {
          setActiveCardIndex((prev) =>
            Math.min(entriesRef.current.length - 1, prev + 1)
          );
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeFloatingWidget, commitUtterance, dispatchFloatingWidget, settings.triggerHotkey, widgetOpen]);

  const shouldSuppressMicEcho = useCallback(() => {
    if (!echoGuardRef.current || audioSourceRef.current !== "mic") return false;
    return (
      isAiSpeakingRef.current ||
      Date.now() - lastAiSpeechEndedAtRef.current < 380
    );
  }, []);

  const acquireMicStream = useCallback(async (deviceId: string) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone capture is not supported in this browser.");
    }
    const baseConstraints: MediaTrackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: deviceId
          ? { ...baseConstraints, deviceId: { exact: deviceId } }
          : baseConstraints,
      });
    } catch (err) {
      const name = (err as DOMException)?.name;
      if (deviceId && (name === "OverconstrainedError" || name === "NotFoundError")) {
        setDeviceNotice(
          "Selected microphone unavailable — switched to default microphone."
        );
        onChangeSettings({ ...settingsRef.current, audioInputDeviceId: "" });
        return await navigator.mediaDevices.getUserMedia({
          audio: baseConstraints,
        });
      }
      throw err;
    }
  }, [onChangeSettings]);

  const attachCapturePipeline = useCallback(
    async (stream: MediaStream, sourceKind: "mic" | "tab") => {
      streamRef.current = stream;

      const SpeechRecCtor =
        (
          window as unknown as {
            SpeechRecognition?: new () => SpeechRecognitionLike;
            webkitSpeechRecognition?: new () => SpeechRecognitionLike;
          }
        ).SpeechRecognition ||
        (
          window as unknown as {
            webkitSpeechRecognition?: new () => SpeechRecognitionLike;
          }
        ).webkitSpeechRecognition;

      if (sourceKind === "mic" && SpeechRecCtor) {
        const recognition = new SpeechRecCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang =
          LANG_BCP47[settingsRef.current.interviewerLanguage] || "en-US";

        let finalizedSessionBuffer = "";

        recognition.onresult = (event) => {
          if (shouldSuppressMicEcho()) {
            finalizedSessionBuffer = "";
            return;
          }

          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const transcript = res[0]?.transcript || "";
            if (res.isFinal) {
              finalizedSessionBuffer += `${transcript} `;
            } else {
              interim += transcript;
            }
          }
          const combined = (finalizedSessionBuffer + interim).trim();
          if (
            combined &&
            (!echoGuardRef.current ||
              !isEchoOfRecentSpeech(combined, recentSpokenRef.current))
          ) {
            liveCaptionRef.current = combined;
            setLiveCaption(combined);
            speechActiveRef.current = true;
            setSpeechDetected(true);
            lastVoiceTimeRef.current = performance.now();
            if (!utteranceStartRef.current) {
              utteranceStartRef.current = performance.now();
            }
          }
        };

        recognition.onend = () => {
          finalizedSessionBuffer = "";
          if (isListeningRef.current && recognitionRef.current) {
            try {
              recognition.start();
            } catch {
              // ignore
            }
          }
        };

        recognition.onerror = () => {
          // Fallback to VAD + Gemini transcription
        };

        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          // ignore
        }
      }

      startSegmentRecorder(stream);

      if (translateEnabled) {
        void startTranslateStream(
          stream,
          translateLangCode,
          translateSpokenAudio,
          translateVoiceName
        );
      }

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const sourceNode = audioCtx.createMediaStreamSource(stream);
      sourceNode.connect(analyser);
      const timeDomain = new Uint8Array(analyser.fftSize);
      const vadThreshold = settingsRef.current.voiceEnergyBaseline || 6;

      const monitorVad = () => {
        if (!isListeningRef.current) return;

        analyser.getByteTimeDomainData(timeDomain);
        let sumSq = 0;
        for (let i = 0; i < timeDomain.length; i++) {
          const norm = (timeDomain[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeDomain.length);
        const level = Math.min(100, Math.round(rms * 350));
        setAudioLevel(level);

        const now = performance.now();
        const suppressed = shouldSuppressMicEcho();

        if (!suppressed && level >= vadThreshold) {
          if (!speechActiveRef.current) {
            speechActiveRef.current = true;
            setSpeechDetected(true);
            utteranceStartRef.current = now;
          }
          lastVoiceTimeRef.current = now;
        } else if (
          autoTriggerRef.current &&
          speechActiveRef.current &&
          !committingRef.current &&
          now - lastVoiceTimeRef.current >= prep.silenceCutoffMs &&
          now - utteranceStartRef.current >= 650
        ) {
          utteranceStartRef.current = 0;
          void commitUtterance();
        }

        rafRef.current = requestAnimationFrame(monitorVad);
      };

      monitorVad();
    },
    [
      commitUtterance,
      prep.silenceCutoffMs,
      shouldSuppressMicEcho,
      startSegmentRecorder,
      startTranslateStream,
      translateEnabled,
      translateLangCode,
      translateSpokenAudio,
      translateVoiceName,
    ]
  );

  const switchInputMicDuringSession = useCallback(
    async (nextDeviceId: string) => {
      if (!isListeningRef.current || audioSourceRef.current !== "mic") return;
      try {
        const nextStream = await acquireMicStream(nextDeviceId);
        stopCapturePipelineOnly();
        await attachCapturePipeline(nextStream, "mic");
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not switch microphone device."
        );
      }
    },
    [acquireMicStream, attachCapturePipeline, stopCapturePipelineOnly]
  );

  const refreshAudioDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === "audioinput");
      const outputs = devices.filter((d) => d.kind === "audiooutput");
      setAudioInputs(inputs);
      setAudioOutputs(outputs);

      const curOut = settingsRef.current.audioOutputDeviceId || "";
      if (curOut && outputs.length > 0 && !outputs.some((d) => d.deviceId === curOut)) {
        onChangeSettings({ ...settingsRef.current, audioOutputDeviceId: "" });
        void ttsPlayerRef.current?.setOutputDevice("");
        setSinkWarning(
          "Previous audio output disconnected — switched to system default output."
        );
      }

      const curIn = settingsRef.current.audioInputDeviceId || "";
      if (curIn && inputs.length > 0 && !inputs.some((d) => d.deviceId === curIn)) {
        onChangeSettings({ ...settingsRef.current, audioInputDeviceId: "" });
        setDeviceNotice(
          "Previous microphone disconnected — switched to default microphone."
        );
        if (isListeningRef.current && audioSourceRef.current === "mic") {
          void switchInputMicDuringSession("");
        }
      }
    } catch {
      // ignore enumeration errors on restricted environments
    }
  }, [onChangeSettings, switchInputMicDuringSession]);

  useEffect(() => {
    void refreshAudioDevices();
    const md = navigator.mediaDevices;
    if (!md?.addEventListener) return;
    const handleChange = () => {
      void refreshAudioDevices();
    };
    md.addEventListener("devicechange", handleChange);
    return () => md.removeEventListener("devicechange", handleChange);
  }, [refreshAudioDevices]);

  const startAutoListening = async () => {
    setErrorMsg(null);
    setDeviceNotice(null);
    if (copilotModeRef.current === "screen-invisible" && !ttsMutedRef.current) {
      ttsPlayerRef.current?.unlockAudio();
    }

    try {
      let stream: MediaStream;
      if (audioSource === "mic") {
        stream = await acquireMicStream(selectedInputDeviceId);
      } else {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          audio: true,
          video: true,
        });
        const audioTracks = displayStream.getAudioTracks();
        if (audioTracks.length === 0) {
          displayStream.getTracks().forEach((t) => t.stop());
          setErrorMsg(
            "No tab audio detected. Select your Zoom/Meet tab and enable 'Share tab audio'."
          );
          return;
        }
        stream = new MediaStream(audioTracks);
        displayStream.getVideoTracks().forEach((t) => t.stop());
      }

      void refreshAudioDevices();
      isListeningRef.current = true;
      sessionStartRef.current = Date.now();
      setElapsedSec(0);
      setIsListening(true);
      liveCaptionRef.current = "";
      setLiveCaption("");
      speechActiveRef.current = false;

      await attachCapturePipeline(stream, audioSource);
      if (!widgetOpen) {
        void dispatchFloatingWidget(true);
      }
    } catch (err) {
      stopListening();
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Audio permission denied. Check microphone/tab permissions."
      );
    }
  };

  const handleGenerateScorecard = async () => {
    if (entries.length === 0) return;
    stopListening();
    setIsScoring(true);
    setErrorMsg(null);
    try {
      const transcript = entries.flatMap((e) => [
        { speaker: "Interviewer", text: e.question },
        { speaker: "Responder Cue", text: e.answer },
      ]);

      const res = await fetch(apiUrl("/api/scorecard"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: prep.roleTitle || "Live Interview",
          company: prep.companyName || "Target Company",
          companySummary: prep.companySummary,
          documentsText: serializeDocsToText(docs),
          mode: "live",
          resumeText: serializeResumeToText(resume),
          jobDescription: prep.jobDescription,
          transcript,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scorecard failed.");

      const totalSec = Math.max(
        10,
        elapsedSec || Math.round((Date.now() - sessionStartRef.current) / 1000)
      );
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      const durationMinutes = Math.max(1, Math.round(totalSec / 60));

      onScorecardCreated({
        id: `sc_${Date.now()}`,
        title: `Interview - ${prep.companyName || "Session"} (${
          prep.roleTitle || "Live Copilot"
        })`,
        date: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        mode: "live",
        role: prep.roleTitle || "Live Interview",
        company: prep.companyName || "Target Company",
        durationMinutes,
        durationLabel: `${mins}m ${secs}s`,
        creditsUsed: 0,
        ...data,
        transcript,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Scorecard error.");
    } finally {
      setIsScoring(false);
    }
  };

  const activeEntry = entries[activeCardIndex] || entries[entries.length - 1];

  const startDrag = (e: React.MouseEvent) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: overlayPos.x,
      origY: overlayPos.y,
    };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      setOverlayPos({
        x: Math.min(
          Math.max(8, dragRef.current.origX + (ev.clientX - dragRef.current.startX)),
          Math.max(8, window.innerWidth - 260)
        ),
        y: Math.min(
          Math.max(8, dragRef.current.origY + (ev.clientY - dragRef.current.startY)),
          Math.max(8, window.innerHeight - 100)
        ),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const startResizeHud = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: hudSize.width,
      origH: hudSize.height,
    };
    const onMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      const maxW = Math.max(360, window.innerWidth - overlayPos.x - 16);
      const maxH = Math.max(300, window.innerHeight - overlayPos.y - 16);
      setHudSize({
        width: Math.min(Math.max(340, resizeRef.current.origW + (ev.clientX - resizeRef.current.startX)), maxW),
        height: Math.min(Math.max(280, resizeRef.current.origH + (ev.clientY - resizeRef.current.startY)), maxH),
      });
    };
    const onUp = () => {
      resizeRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const handleManualGenerate = () => {
    if (copilotModeRef.current === "screen-invisible" && !ttsMutedRef.current) {
      ttsPlayerRef.current?.unlockAudio();
    }
    if (manualInput.trim()) {
      const q = manualInput.trim();
      setManualInput("");
      void streamAnswerForQuestion(q);
      return;
    }
    if (isListening) {
      void commitUtterance();
    }
  };

  const handleSelectMode = (nextMode: CopilotOperatingMode, launchDetached = true) => {
    const changed = nextMode !== copilotMode;
    copilotModeRef.current = nextMode;
    if (nextMode === "screen-visible") {
      ttsPlayerRef.current?.interrupt();
    } else {
      if (!ttsMutedRef.current) {
        ttsPlayerRef.current?.unlockAudio();
      }
    }
    if (changed) {
      onChangeSettings({ ...settings, copilotMode: nextMode });
    }
    if (launchDetached) {
      void dispatchFloatingWidget(true);
    }
  };

  const shortcutNav: Array<{ label: string; tab: WorkspaceTab }> = [
    { label: "RECORDS", tab: "records" },
    { label: "RESUME", tab: "resumes" },
    { label: "JD", tab: "jds" },
    { label: "BILLING", tab: "billing" },
    { label: "SETTINGS", tab: "account" },
  ];

  const renderFloatingWidgetContent = (inPip: boolean) => {
    const outputDeviceLabel =
      audioOutputs.find((d) => d.deviceId === selectedOutputDeviceId)?.label ||
      "Default Headset / Speakers";

    const statusLabel = isTtsSpeaking
      ? "Speaking"
      : streamingEntryId
      ? "Generating"
      : isTranscribing
      ? "Transcribing"
      : isListening
      ? speechDetected
        ? "Speech"
        : "Listening"
      : "Standby";

    return (
      <div
        className={`relative flex flex-col bg-[#1F1812] text-[#F5EFE6] ${
          inPip
            ? "h-full w-full"
            : "w-full h-full rounded-2xl border border-[#4A3B2D] shadow-2xl overflow-hidden"
        }`}
      >
        {/* Windows-Style Detached Title Bar */}
        <div
          onMouseDown={inPip ? undefined : startDrag}
          className={`px-3 py-2 bg-[#2A2018] border-b border-[#46382B] flex items-center justify-between gap-2 select-none shrink-0 ${
            inPip ? "" : "cursor-move"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {!inPip && <Move className="w-3.5 h-3.5 text-[#C89F72] shrink-0" />}
            {copilotMode === "screen-invisible" ? (
              <Headphones className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <Monitor className="w-3.5 h-3.5 text-[#C89F72] shrink-0" />
            )}
            <span className="text-xs font-semibold text-[#FAF7F2] truncate">
              {copilotMode === "screen-invisible" ? "Audio Copilot" : "Live Copilot"}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#3A2D22] border border-[#564434] text-[10px] font-mono text-[#E7D8C3] whitespace-nowrap">
              {inPip ? "Always-on-Top PiP" : "Detached Window"}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Two-Mode Switch inside Detached Window */}
            <div className="flex items-center p-0.5 rounded-md bg-[#19130E] border border-[#45372A]">
              <button
                type="button"
                onClick={() => handleSelectMode("screen-visible", false)}
                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded cursor-pointer transition-colors ${
                  copilotMode === "screen-visible"
                    ? "bg-[#8C5E3C] text-[#FAF7F2]"
                    : "text-[#B8A592] hover:text-[#FAF7F2]"
                }`}
              >
                Visible
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode("screen-invisible", false)}
                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded cursor-pointer transition-colors ${
                  copilotMode === "screen-invisible"
                    ? "bg-emerald-600 text-white"
                    : "text-[#B8A592] hover:text-[#FAF7F2]"
                }`}
              >
                Audio
              </button>
            </div>

            {!widgetMinimized && entries.length > 1 && (
              <div className="flex items-center gap-0.5 text-[10px] font-mono text-[#DECDB8]">
                <button
                  type="button"
                  disabled={activeCardIndex <= 0}
                  onClick={() => setActiveCardIndex((p) => Math.max(0, p - 1))}
                  className="p-0.5 hover:bg-white/10 rounded disabled:opacity-30 cursor-pointer"
                  aria-label="Previous question"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="tabular-nums">
                  {activeCardIndex + 1}/{entries.length}
                </span>
                <button
                  type="button"
                  disabled={activeCardIndex >= entries.length - 1}
                  onClick={() =>
                    setActiveCardIndex((p) => Math.min(entries.length - 1, p + 1))
                  }
                  className="p-0.5 hover:bg-white/10 rounded disabled:opacity-30 cursor-pointer"
                  aria-label="Next question"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {!inPip && isDocumentPipSupported() && !widgetMinimized && (
              <button
                type="button"
                onClick={() => void dispatchFloatingWidget(true)}
                title="Pop out into OS-level Always-On-Top PiP window"
                className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-[#8C5E3C] hover:bg-[#A06D47] text-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
              >
                <ExternalLink className="w-2.5 h-2.5" />
                <span>On-Top</span>
              </button>
            )}

            {!inPip && !widgetMinimized && (
              <input
                type="range"
                min={0.65}
                max={1}
                step={0.05}
                value={stealthOpacity}
                onChange={(e) => setStealthOpacity(parseFloat(e.target.value))}
                aria-label="Window opacity"
                className="w-10 accent-[#C89F72]"
              />
            )}

            {/* Minimize / Restore Control */}
            <button
              type="button"
              onClick={toggleMinimizeWidget}
              aria-label={widgetMinimized ? "Restore Floating Widget" : "Minimize Floating Widget"}
              title={widgetMinimized ? "Restore Window" : "Minimize Window"}
              className="p-1 rounded-md bg-[#3B2E23] hover:bg-[#524031] text-[#F5EFE6] cursor-pointer"
            >
              {widgetMinimized ? (
                <Maximize2 className="w-3 h-3" />
              ) : (
                <Minimize2 className="w-3 h-3" />
              )}
            </button>

            {/* Close Control (Preserves Live Session in Main App) */}
            <button
              type="button"
              onClick={closeFloatingWidget}
              aria-label="Close Floating Widget"
              title="Close Window (keeps interview session active)"
              className="p-1 rounded-md bg-[#3B2E23] hover:bg-red-700/80 text-[#F5EFE6] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Minimized Compact Strip */}
        {widgetMinimized ? (
          <div className="px-3 py-1.5 bg-[#1B1510] flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <EqualizerBars
                level={isTtsSpeaking ? ttsLevel : audioLevel}
                active={isListening || isTtsSpeaking}
                colorClass={
                  copilotMode === "screen-invisible" ? "bg-emerald-400" : "bg-[#C89F72]"
                }
              />
              <span className="font-mono text-[#E5C6A0] truncate">{statusLabel}</span>
            </div>
            <span className="font-mono text-[#B9A795] tabular-nums shrink-0">
              {formatTimer(elapsedSec)}
            </span>
          </div>
        ) : (
          <>
            {/* Section C: Minimal Live Session Status Bar */}
            <div className="px-3.5 py-1.5 bg-[#1A140F] border-b border-[#3A2D22] flex items-center justify-between gap-2 text-[10px] font-mono shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#C89F72]">
                  {audioSource === "tab" ? "Tab Audio" : "Mic"}:{" "}
                  <strong className={isListening ? "text-emerald-400" : "text-[#D5C6B5]"}>
                    {isListening ? "Active" : "Ready"}
                  </strong>
                </span>
                <EqualizerBars
                  level={isTtsSpeaking ? Math.max(audioLevel, ttsLevel) : audioLevel}
                  active={isListening || isTtsSpeaking}
                  colorClass={isTtsSpeaking ? "bg-emerald-400" : "bg-[#D6B892]"}
                />
              </div>
              <div className="flex items-center gap-2.5 shrink-0 text-[#CBBAA6]">
                <span>
                  AI:{" "}
                  <strong
                    className={
                      streamingEntryId || isTtsSpeaking ? "text-[#E5C6A0]" : "text-[#CBBAA6]"
                    }
                  >
                    {statusLabel}
                  </strong>
                </span>
                <span className="tabular-nums text-[#B9A795]">{formatTimer(elapsedSec)}</span>
              </div>
            </div>

            {/* Widget Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
              {/* Section A: Interviewer – Live Transcription */}
              <div className="rounded-xl bg-[#271F17] border border-[#443629] px-3 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#C89F72]">
                    Interviewer · Live Transcription
                  </span>
                  <span className="text-[10px] font-mono text-[#B9A795]">
                    {audioSource === "tab" ? "Browser Tab" : "Microphone"}
                  </span>
                </div>
                <p className="text-xs text-[#FAF7F2] leading-snug">
                  {liveCaption ||
                    activeEntry?.question ||
                    (isListening
                      ? audioSource === "tab"
                        ? "Listening to shared Zoom / Meet tab audio..."
                        : "Listening for interviewer question..."
                      : "Press Listen below or type an interviewer question.")}
                </p>
                {liveCaption && activeEntry?.question && activeEntry.question !== liveCaption && (
                  <div className="pt-1 border-t border-[#3E3125] text-[11px] text-[#CBBAA6]">
                    Last Q: {activeEntry.question}
                  </div>
                )}
              </div>

              {copilotMode === "screen-invisible" ? (
                <>
                  {/* Screen-Invisible Mode: Audio Delivery & Isolated Output Controls */}
                  <div className="rounded-xl bg-[#18221B] border border-emerald-500/30 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <EqualizerBars
                          level={ttsLevel}
                          active={isTtsSpeaking && !ttsMuted}
                          colorClass="bg-emerald-400"
                        />
                        <span className="text-[11px] font-semibold text-emerald-300">
                          {ttsMuted
                            ? "Output Muted"
                            : isTtsSpeaking
                            ? "Speaking to Headset..."
                            : streamingEntryId
                            ? "Streaming Audio..."
                            : "Audio Output Isolated & Ready"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSettings({
                            ...settings,
                            echoGuardEnabled: !echoGuardEnabled,
                          })
                        }
                        className={`px-2 py-0.5 text-[10px] font-medium rounded border inline-flex items-center gap-1 cursor-pointer ${
                          echoGuardEnabled
                            ? "bg-emerald-500/15 text-emerald-200 border-emerald-500/35"
                            : "bg-[#2C231B] text-[#E6D8C6] border-[#4A3B2D]"
                        }`}
                      >
                        {echoGuardEnabled ? (
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <ShieldOff className="w-3 h-3 text-amber-400" />
                        )}
                        <span>{echoGuardEnabled ? "Echo Guard" : "Barge-In"}</span>
                      </button>
                    </div>

                    <div className="text-[10px] font-mono text-[#B9A795] truncate">
                      Output: {outputDeviceLabel}
                    </div>

                    {currentSpokenPhrase && isTtsSpeaking && (
                      <div className="text-[11px] text-emerald-200 bg-emerald-950/50 border border-emerald-500/20 rounded-lg px-2.5 py-1.5">
                        {currentSpokenPhrase}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setTtsMuted((prev) => !prev)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                          ttsMuted
                            ? "bg-red-500/15 text-red-200 border-red-500/35"
                            : "bg-[#261E17] text-[#F5EFE6] border-[#4A3B2D]"
                        }`}
                      >
                        {ttsMuted ? (
                          <VolumeX className="w-3 h-3 text-red-300" />
                        ) : (
                          <Volume2 className="w-3 h-3 text-emerald-400" />
                        )}
                        <span>{ttsMuted ? "Unmute" : "Mute"}</span>
                      </button>

                      {isTtsSpeaking && (
                        <button
                          type="button"
                          onClick={() => ttsPlayerRef.current?.interrupt()}
                          className="px-2.5 py-1 text-[11px] font-semibold text-amber-200 bg-amber-500/15 border border-amber-500/35 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Square className="w-2.5 h-2.5 fill-current" />
                          <span>Stop Audio</span>
                        </button>
                      )}

                      {activeEntry?.answer && !isTtsSpeaking && (
                        <button
                          type="button"
                          onClick={() => {
                            setTtsMuted(false);
                            ttsPlayerRef.current?.setMuted(false);
                            speakMarkdownIncrementally(activeEntry.answer);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium text-emerald-200 bg-emerald-500/15 border border-emerald-500/35 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>Replay</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {activeEntry && (
                    <div className="rounded-xl bg-[#271F17] border border-[#443629] p-3 space-y-1.5">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#C89F72]">
                        Spoken Answer Cue
                      </div>
                      {activeEntry.answer ? (
                        <div className="max-h-40 overflow-y-auto pr-1">
                          <CueMarkdown content={activeEntry.answer} compact dark />
                        </div>
                      ) : (
                        <AiLoader dark label="Synthesizing spoken answer..." />
                      )}
                    </div>
                  )}
                </>
              ) : (
                /* Section B (Screen-Visible): Concise Interview-Ready AI Answer */
                <div className="rounded-xl bg-[#241C15] border border-[#4A3B2D] px-3.5 py-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#D6B892] inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#C89F72]" />
                      AI Answer
                    </span>
                    {activeEntry?.answer && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            streamAnswerForQuestion(activeEntry.question, "Shorter")
                          }
                          className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#362A1F] hover:bg-[#47382B] text-[#F5EFE6] border border-[#544333] cursor-pointer"
                        >
                          Shorter
                        </button>
                        <ButtonCopy
                          value={activeEntry.answer}
                          label="Copy"
                          className="!px-2 !py-0.5 !text-[10px] border-[#544333] bg-[#362A1F] text-[#F5EFE6] hover:bg-[#47382B]"
                        />
                      </div>
                    )}
                  </div>

                  {activeEntry ? (
                    activeEntry.answer ? (
                      <CueMarkdown content={activeEntry.answer} compact dark />
                    ) : (
                      <AiLoader dark label="Generating interview answer..." />
                    )
                  ) : (
                    <p className="text-xs text-[#CBBAA6] leading-relaxed">
                      Direct, technically accurate first-person interview answers will
                      stream here immediately once a question is detected or entered.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Widget Footer Controls */}
            <div className="px-3.5 py-2.5 bg-[#261E17] border-t border-[#46382B] flex items-center gap-2 shrink-0">
              {isListening ? (
                <button
                  type="button"
                  onClick={stopListening}
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>End</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startAutoListening}
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Mic className="w-3 h-3" />
                  <span>Listen</span>
                </button>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualInput.trim()) return;
                  if (copilotModeRef.current === "screen-invisible" && !ttsMutedRef.current) {
                    ttsPlayerRef.current?.unlockAudio();
                  }
                  const q = manualInput.trim();
                  setManualInput("");
                  void streamAnswerForQuestion(q);
                }}
                className="flex-1 flex items-center gap-1.5 bg-[#19130E] border border-[#46382B] rounded-lg px-2 py-1"
              >
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Ask or paste question..."
                  className="flex-1 min-w-0 bg-transparent text-[11px] text-[#FAF7F2] placeholder:text-[#8E7D6B] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!manualInput.trim() || streamingEntryId !== null}
                  aria-label="Send question from widget"
                  className="p-1 rounded bg-[#8C5E3C] hover:bg-[#754D30] text-[#FAF7F2] disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-3 h-3" />
                </button>
              </form>

              {!inPip && (
                <div
                  onMouseDown={startResizeHud}
                  title="Drag to resize window"
                  className="w-4 h-4 -mr-1.5 -mb-1.5 flex items-end justify-end cursor-nwse-resize text-[#8E7D6B] hover:text-[#E5C6A0] select-none"
                  aria-label="Resize Floating Widget"
                >
                  <svg viewBox="0 0 12 12" className="w-3 h-3 fill-none stroke-current stroke-[1.5]">
                    <path d="M4 11L11 4M8 11L11 8" />
                  </svg>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Main Ivrqelo Warm Beige & Espresso Copilot Studio */}
      <BorderBeam active={isListening || streamingEntryId !== null}>
        <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#1B1510] text-[#231B15] dark:text-[#F5EFE6] border border-[#DDD0BE] dark:border-[#3D3025] shadow-xl overflow-hidden">
          {/* Top Integrated Tab Strip */}
          <div className="px-4 py-2.5 bg-[#F1E9DC] dark:bg-[#241C16] border-b border-[#DFD2C0] dark:border-[#3A2D22] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 overflow-x-auto">
              <span className="px-3 py-1 rounded-md bg-[#2C221B] dark:bg-[#8C5E3C] text-[#FAF7F2] text-[11px] font-semibold tracking-wider">
                SESSION
              </span>
              {shortcutNav.map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => (onNavigate ? onNavigate(item.tab) : onEditPrep())}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium tracking-wider text-[#6D5D4E] dark:text-[#BFB09E] hover:text-[#231B15] dark:hover:text-[#FAF7F2] hover:bg-[#E5D9C7]/70 dark:hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Two-Mode Operating Selector */}
              <div
                role="group"
                aria-label="Copilot Operating Mode"
                className="flex items-center gap-0.5 p-0.5 bg-[#E6DAC8] dark:bg-[#17120E] border border-[#D4C3AD] dark:border-[#3B2E23] rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => handleSelectMode("screen-visible")}
                  aria-pressed={copilotMode === "screen-visible"}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    copilotMode === "screen-visible"
                      ? "bg-[#8C5E3C] text-[#FAF7F2] shadow-sm"
                      : "text-[#6D5D4E] dark:text-[#BFB09E] hover:text-[#231B15] dark:hover:text-[#FAF7F2]"
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  <span>Screen-Visible</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode("screen-invisible")}
                  aria-pressed={copilotMode === "screen-invisible"}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    copilotMode === "screen-invisible"
                      ? "bg-emerald-700 dark:bg-emerald-600 text-white shadow-sm"
                      : "text-[#6D5D4E] dark:text-[#BFB09E] hover:text-[#231B15] dark:hover:text-[#FAF7F2]"
                  }`}
                >
                  <Headphones className="w-3 h-3" />
                  <span>Screen-Invisible</span>
                </button>
              </div>

              {/* Response length selector */}
              <div className="hidden sm:flex items-center gap-0.5 p-0.5 bg-[#E6DAC8] dark:bg-[#17120E] border border-[#D4C3AD] dark:border-[#3B2E23] rounded-lg">
                {(["concise", "standard", "detailed"] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onChangePrep({ ...prep, responseStyle: style })}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-md capitalize cursor-pointer ${
                      prep.responseStyle === style
                        ? "bg-[#2C221B] dark:bg-[#49382B] text-[#FAF7F2]"
                        : "text-[#6D5D4E] dark:text-[#BFB09E] hover:text-[#231B15] dark:hover:text-[#FAF7F2]"
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !translateEnabled;
                  setTranslateEnabled(next);
                  if (next && isListening && streamRef.current) {
                    void startTranslateStream(
                      streamRef.current,
                      translateLangCode,
                      translateSpokenAudio,
                      translateVoiceName
                    );
                  } else if (!next) {
                    stopTranslateStream();
                  }
                }}
                title="Toggle Real-Time Speech Translation (74 Languages)"
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                  translateEnabled
                    ? "bg-[#8C5E3C]/15 text-[#754D30] dark:text-[#E5C6A0] border-[#8C5E3C]/40"
                    : "bg-[#FAF7F2] dark:bg-[#2B221B] text-[#5C4D3F] dark:text-[#D8C9B7] border-[#D4C3AD] dark:border-[#3D3025] hover:text-[#231B15] dark:hover:text-white"
                }`}
              >
                <Languages className="w-3 h-3" />
                <span>Translate</span>
              </button>

              <button
                type="button"
                onClick={() => setShowStage3D((p) => !p)}
                title="Toggle Interactive 3D Acoustic Stage"
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                  showStage3D
                    ? "bg-[#8C5E3C]/15 text-[#754D30] dark:text-[#E5C6A0] border-[#8C5E3C]/40"
                    : "bg-[#FAF7F2] dark:bg-[#2B221B] text-[#5C4D3F] dark:text-[#D8C9B7] border-[#D4C3AD] dark:border-[#3D3025] hover:text-[#231B15] dark:hover:text-white"
                }`}
              >
                <Box className="w-3 h-3" />
                <span>3D</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (widgetOpen) {
                    closeFloatingWidget();
                  } else {
                    void dispatchFloatingWidget(true);
                  }
                }}
                title="Dispatch Always-On-Top Floating Widget (Works in both Screen-Visible & Screen-Invisible modes)"
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                  widgetOpen
                    ? "bg-[#8C5E3C] text-[#FAF7F2] border-[#8C5E3C]"
                    : "bg-[#FAF7F2] dark:bg-[#2B221B] text-[#5C4D3F] dark:text-[#D8C9B7] border-[#D4C3AD] dark:border-[#3D3025] hover:text-[#231B15] dark:hover:text-white"
                }`}
              >
                {widgetOpen ? (
                  <Eye className="w-3 h-3" />
                ) : (
                  <Pin className="w-3 h-3" />
                )}
                <span>{widgetOpen ? "Widget Active" : "Floating Widget"}</span>
              </button>
            </div>
          </div>

          {/* Live Recording Status & SiriOrb + DynamicIsland Control Bar */}
          <div className="px-5 py-3 bg-[#F5EFE5] dark:bg-[#1E1712] border-b border-[#E2D6C5] dark:border-[#3A2D22] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SiriOrb
                level={isTtsSpeaking ? Math.max(audioLevel, ttsLevel) : audioLevel}
                active={isListening || streamingEntryId !== null || isTtsSpeaking}
                size={34}
              />
              <DynamicIsland
                active={isListening || isTtsSpeaking}
                status={
                  isTtsSpeaking
                    ? "Speaking Audio"
                    : isTranscribing
                    ? "Transcribing"
                    : isListening
                    ? speechDetected
                      ? "Voice Active"
                      : "Recording live"
                    : "Ready"
                }
                detail={
                  copilotMode === "screen-invisible"
                    ? `Audio-First · ${
                        audioOutputs.find((d) => d.deviceId === selectedOutputDeviceId)
                          ?.label || "Default Output"
                      }`
                    : prep.companyName
                    ? `${prep.companyName}${prep.roleTitle ? ` · ${prep.roleTitle}` : ""}`
                    : `${settings.interviewerLanguage} → ${settings.responderLanguage}`
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Audio Source & Dual Equalizers */}
              <div className="flex items-center gap-2.5 px-2.5 py-1 rounded-lg bg-[#EBE1D2] dark:bg-[#292019] border border-[#D6C6B0] dark:border-[#3D3025]">
                <button
                  type="button"
                  disabled={isListening}
                  onClick={() => setAudioSource("tab")}
                  title="Capture Browser Tab Audio (Zoom / Meet / Teams)"
                  className={`inline-flex items-center gap-1.5 text-xs cursor-pointer disabled:cursor-default ${
                    audioSource === "tab"
                      ? "text-[#8C5E3C] dark:text-[#D6B892]"
                      : "text-[#8A7968] hover:text-[#231B15] dark:hover:text-[#F5EFE6]"
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <EqualizerBars
                    level={audioLevel}
                    active={isListening && audioSource === "tab"}
                    colorClass="bg-[#8C5E3C] dark:bg-[#D6B892]"
                  />
                </button>

                <span className="text-[#C7B6A1] dark:text-[#544334] text-xs">|</span>

                <button
                  type="button"
                  disabled={isListening}
                  onClick={() => setAudioSource("mic")}
                  title="Capture Microphone Audio"
                  className={`inline-flex items-center gap-1.5 text-xs cursor-pointer disabled:cursor-default ${
                    audioSource === "mic"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-[#8A7968] hover:text-[#231B15] dark:hover:text-[#F5EFE6]"
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <EqualizerBars
                    level={audioLevel}
                    active={isListening && audioSource === "mic"}
                    colorClass="bg-amber-600 dark:bg-amber-400"
                  />
                </button>
              </div>

              <span className="font-mono text-xs text-[#231B15] dark:text-[#F5EFE6] tabular-nums">
                {formatTimer(elapsedSec)}
              </span>

              {isListening ? (
                <button
                  type="button"
                  onClick={stopListening}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>End</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startAutoListening}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Start Listening</span>
                </button>
              )}

              <button
                type="button"
                disabled={entries.length === 0 || isScoring}
                onClick={handleGenerateScorecard}
                className="px-3 py-1.5 text-xs font-medium text-[#231B15] dark:text-[#F5EFE6] bg-[#EFE6D8] hover:bg-[#E4D7C3] dark:bg-[#2B221B] dark:hover:bg-[#382C23] border border-[#D4C3AD] dark:border-[#443629] disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isScoring ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>Score</span>
              </button>
            </div>
          </div>

          {/* Grounding Context Meter & Silence Cutoff Strip */}
          <div className="px-5 py-2.5 bg-[#F7F1E7] dark:bg-[#19130E] border-b border-[#E2D6C5] dark:border-[#3A2D22] flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-0 sm:min-w-[220px]">
              <AiContextMeter
                segments={[
                  { label: "Resume JSON", active: Boolean(resume) },
                  { label: "Job Description", active: Boolean(prep.jobDescription.trim()) },
                  { label: "Prepared Q&A", active: prep.preparedQAs.length > 0 },
                  { label: "Projects", active: prep.projects.length > 0 },
                  { label: "Docs & Files", active: docs.length > 0 },
                ]}
              />
            </div>
            <DurationPicker
              valueMs={prep.silenceCutoffMs}
              onChange={(ms) => onChangePrep({ ...prep, silenceCutoffMs: ms })}
            />
          </div>

          <AnimatePresence>
            {copilotMode === "screen-invisible" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden border-b border-emerald-600/25 bg-[#EEF4EE] dark:bg-[#121B15]"
              >
                <div className="px-5 py-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-600/15 border border-emerald-600/35 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold">
                        <Headphones className="w-3.5 h-3.5" />
                        <span>Screen-Invisible Audio Mode</span>
                      </span>
                      <div className="flex items-center gap-2 text-xs text-[#4C4034] dark:text-[#D5C6B5]">
                        <EqualizerBars
                          level={ttsLevel}
                          active={isTtsSpeaking && !ttsMuted}
                          colorClass="bg-emerald-600 dark:bg-emerald-400"
                        />
                        <span className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300/90">
                          {ttsMuted
                            ? "Output Muted"
                            : isTtsSpeaking
                            ? "Streaming voice to headset..."
                            : streamingEntryId
                            ? "Synthesizing speech..."
                            : "Live real-time voice ready"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSettings({
                            ...settings,
                            echoGuardEnabled: !echoGuardEnabled,
                          })
                        }
                        title="Isolates output speech from microphone capture to prevent feedback loops and self-transcription"
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                          echoGuardEnabled
                            ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200 border-emerald-600/35"
                            : "bg-[#FAF7F2] dark:bg-[#292019] text-[#5C4D3F] dark:text-[#D5C6B5] border-[#D4C3AD] dark:border-[#3D3025]"
                        }`}
                      >
                        {echoGuardEnabled ? (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <ShieldOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        )}
                        <span>
                          {echoGuardEnabled ? "Echo Guard On" : "Headset Barge-In"}
                        </span>
                      </button>

                      {isTtsSpeaking && (
                        <button
                          type="button"
                          onClick={() => ttsPlayerRef.current?.interrupt()}
                          className="px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Square className="w-2.5 h-2.5 fill-current" />
                          <span>Stop Audio</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setTtsMuted((prev) => !prev)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                          ttsMuted
                            ? "bg-red-500/15 text-red-700 dark:text-red-200 border-red-500/35"
                            : "bg-[#FAF7F2] dark:bg-[#292019] text-[#231B15] dark:text-[#F5EFE6] border-[#D4C3AD] dark:border-[#3D3025]"
                        }`}
                      >
                        {ttsMuted ? (
                          <VolumeX className="w-3.5 h-3.5 text-red-500 dark:text-red-300" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <span>{ttsMuted ? "Unmute" : "Mute"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <label className="space-y-1">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[#6D5D4E] dark:text-[#B9A795]">
                        Input Device (Interviewer)
                      </span>
                      <select
                        value={
                          audioSource === "tab" ? "__tab__" : selectedInputDeviceId
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "__tab__") {
                            if (!isListening) setAudioSource("tab");
                            return;
                          }
                          if (audioSource !== "mic" && !isListening) {
                            setAudioSource("mic");
                          }
                          onChangeSettings({
                            ...settings,
                            audioInputDeviceId: val,
                          });
                          if (isListening && audioSource === "mic") {
                            void switchInputMicDuringSession(val);
                          }
                        }}
                        aria-label="Audio Input Device"
                        className="w-full px-2.5 py-1.5 text-[11px] font-medium bg-[#FAF7F2] dark:bg-[#1E1712] border border-[#D4C3AD] dark:border-[#3D3025] text-[#231B15] dark:text-[#F5EFE6] rounded-lg focus:outline-none"
                      >
                        <option value="">Default Microphone</option>
                        {audioInputs.map((dev, idx) => (
                          <option key={dev.deviceId || idx} value={dev.deviceId}>
                            {dev.label || `Microphone ${idx + 1}`}
                          </option>
                        ))}
                        <option value="__tab__" disabled={isListening && audioSource === "mic"}>
                          Browser Tab Audio (Zoom / Meet)
                        </option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[#6D5D4E] dark:text-[#B9A795]">
                        Output Device (AI Headset)
                      </span>
                      <select
                        value={selectedOutputDeviceId}
                        disabled={!sinkSelectionSupported}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setSinkWarning(null);
                          onChangeSettings({
                            ...settings,
                            audioOutputDeviceId: nextId,
                          });
                        }}
                        aria-label="Audio Output Device"
                        className="w-full px-2.5 py-1.5 text-[11px] font-medium bg-[#FAF7F2] dark:bg-[#1E1712] border border-[#D4C3AD] dark:border-[#3D3025] text-[#231B15] dark:text-[#F5EFE6] rounded-lg focus:outline-none disabled:opacity-60"
                      >
                        <option value="">
                          {sinkSelectionSupported
                            ? "System Default Output (Headphones / Speakers)"
                            : "System Default Output (Browser Managed)"}
                        </option>
                        {audioOutputs.map((dev, idx) => (
                          <option key={dev.deviceId || idx} value={dev.deviceId}>
                            {dev.label || `Audio Output ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-[#6D5D4E] dark:text-[#B9A795]">
                        AI Spoken Voice
                      </span>
                      <select
                        value={ttsVoiceName}
                        onChange={(e) =>
                          onChangeSettings({
                            ...settings,
                            ttsVoiceName: e.target.value,
                          })
                        }
                        aria-label="AI Spoken Voice"
                        className="w-full px-2.5 py-1.5 text-[11px] font-medium bg-[#FAF7F2] dark:bg-[#1E1712] border border-[#D4C3AD] dark:border-[#3D3025] text-[#231B15] dark:text-[#F5EFE6] rounded-lg focus:outline-none"
                      >
                        {["Kore", "Puck", "Charon", "Fenrir", "Zephyr"].map((v) => (
                          <option key={v} value={v}>
                            {v} · Low-Latency Interview Voice
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {currentSpokenPhrase && isTtsSpeaking && (
                    <div className="text-[11px] text-emerald-900 dark:text-emerald-200 bg-emerald-500/15 dark:bg-emerald-950/35 border border-emerald-600/25 rounded-lg px-3 py-1.5 truncate">
                      <span className="font-mono text-[10px] uppercase text-emerald-700 dark:text-emerald-400 mr-2">
                        Speaking:
                      </span>
                      {currentSpokenPhrase}
                    </div>
                  )}

                  {(sinkWarning || deviceNotice) && (
                    <div className="text-[11px] text-amber-900 dark:text-amber-200 bg-amber-500/15 dark:bg-amber-950/40 border border-amber-500/30 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
                      <span>{sinkWarning || deviceNotice}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSinkWarning(null);
                          setDeviceNotice(null);
                        }}
                        className="underline cursor-pointer shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mx-5 mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-500/40 text-xs text-red-800 dark:text-red-200 flex items-center justify-between gap-4"
              >
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="underline cursor-pointer"
                >
                  Dismiss
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showStage3D && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="px-4 sm:px-5 pt-4">
                  <IvrqeloStage3D
                    audioLevel={audioLevel}
                    speaking={streamingEntryId !== null}
                    listening={isListening}
                    mode={translateEnabled ? "translate" : "live"}
                    compact
                    heightClass="h-[240px]"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {translateEnabled && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="mx-4 sm:mx-5 mt-4 rounded-xl bg-[#F3EADF] dark:bg-[#241C16] border border-[#C89F72]/50 p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#754D30] dark:text-[#D6B892]">
                    <Languages className="w-3.5 h-3.5" />
                    <span>Live Speech Translation (74 Languages)</span>
                    {translateReady ? (
                      <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
                        LIVE
                      </span>
                    ) : (
                      isListening && <AiLoader label="Connecting..." />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={translateLangCode}
                      onChange={(e) => {
                        const nextCode = e.target.value;
                        setTranslateLangCode(nextCode);
                        if (isListening && streamRef.current) {
                          void startTranslateStream(
                            streamRef.current,
                            nextCode,
                            translateSpokenAudio,
                            translateVoiceName
                          );
                        }
                      }}
                      aria-label="Target Translation Language"
                      className="px-2 py-1 text-[11px] font-medium bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#D4C3AD] dark:border-[#3D3025] text-[#231B15] dark:text-[#F5EFE6] rounded-md"
                    >
                      {LIVE_TRANSLATION_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.name} ({l.nativeName})
                        </option>
                      ))}
                    </select>

                    <select
                      value={translateVoiceName}
                      onChange={(e) => {
                        const nextVoice = e.target.value;
                        setTranslateVoiceName(nextVoice);
                        if (isListening && streamRef.current && translateSpokenAudio) {
                          void startTranslateStream(
                            streamRef.current,
                            translateLangCode,
                            translateSpokenAudio,
                            nextVoice
                          );
                        }
                      }}
                      aria-label="Translation Voice"
                      className="px-2 py-1 text-[11px] font-medium bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#D4C3AD] dark:border-[#3D3025] text-[#231B15] dark:text-[#F5EFE6] rounded-md"
                    >
                      {["Kore", "Puck", "Charon", "Fenrir", "Zephyr"].map((v) => (
                        <option key={v} value={v}>
                          Voice: {v}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !translateSpokenAudio;
                        setTranslateSpokenAudio(next);
                        translateEngineRef.current?.setMutedOutput(!next);
                      }}
                      className="px-2 py-1 text-[11px] bg-[#FAF7F2] dark:bg-[#2B221B] border border-[#D4C3AD] dark:border-[#3D3025] text-[#231B15] dark:text-[#F5EFE6] rounded-md inline-flex items-center gap-1 cursor-pointer"
                      title="Toggle spoken translated audio playback"
                    >
                      {translateSpokenAudio ? (
                        <Volume2 className="w-3 h-3 text-[#8C5E3C] dark:text-[#D6B892]" />
                      ) : (
                        <VolumeX className="w-3 h-3 text-[#8A7968]" />
                      )}
                      <span>{translateSpokenAudio ? "Audio On" : "Silent Text"}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#1A1410] border border-[#DFD2C0] dark:border-[#3A2D22]">
                    <div className="text-[10px] font-mono uppercase text-[#7A6A5B] dark:text-[#A89786] mb-1">
                      Heard Audio
                    </div>
                    <p className="text-[#4C4034] dark:text-[#D6C8B8] leading-relaxed min-h-[2rem]">
                      {translatedSourceText ||
                        (isListening
                          ? "Listening for spoken speech to translate..."
                          : "Click Start Listening to stream speech translation.")}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#1A1410] border border-[#C89F72]/50">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-mono uppercase text-[#8C5E3C] dark:text-[#D6B892]">
                        Translated Output
                      </span>
                      {translatedTargetText.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            const q = translatedTargetText.trim();
                            setTranslatedSourceText("");
                            setTranslatedTargetText("");
                            void streamAnswerForQuestion(q);
                          }}
                          className="text-[10px] font-semibold text-[#8C5E3C] dark:text-[#D6B892] hover:underline cursor-pointer"
                        >
                          Send to Responder →
                        </button>
                      )}
                    </div>
                    <p className="text-[#231B15] dark:text-[#FAF7F2] font-medium leading-relaxed min-h-[2rem]">
                      {translatedTargetText || "Live translation will stream here..."}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Stacked Ivrqelo Panels: Interviewer (Top) + AI Answer (Bottom) */}
          <div className="p-4 sm:p-5 space-y-3">
            {/* PANEL 1: INTERVIEWER */}
            <section className="rounded-xl bg-[#FFFDF9] dark:bg-[#231B15] border border-[#DFD2C0] dark:border-[#3B2E23] overflow-hidden">
              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-[#EAE0D2] dark:border-[#35291F]">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#EDE1D0] dark:bg-[#3A2D22] text-[#6E462A] dark:text-[#E7D5BE] text-xs font-semibold">
                    Interviewer
                  </span>
                  <Orb size={18} active={speechDetected || isListening} />
                </div>
                <span className="text-[11px] font-mono text-[#7A6A5B] dark:text-[#B9A795] tabular-nums">
                  {speechDetected
                    ? settings.autoTrigger
                      ? `Speech active · ${(prep.silenceCutoffMs / 1000).toFixed(1)}s auto-cutoff`
                      : `Press ${settings.triggerHotkey}`
                    : `${settings.interviewerLanguage} → ${settings.responderLanguage}`}
                </span>
              </div>

              <AiConversation className="px-4 py-3 max-h-[210px] text-sm">
                {entries.length === 0 && !liveCaption && !isListening && (
                  <p className="text-xs text-[#6D5D4E] dark:text-[#B9A795] py-3">
                    Click <strong className="text-[#231B15] dark:text-[#FAF7F2]">Start Listening</strong> to
                    capture live interviewer audio automatically—or type a question below.
                  </p>
                )}

                {entries.map((entry, idx) => {
                  const isLatest = idx === entries.length - 1 && !liveCaption;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setActiveCardIndex(idx)}
                      className="block w-full text-left cursor-pointer"
                    >
                      <AiMessage
                        role="interviewer"
                        label={`Q${idx + 1}`}
                        timestamp={entry.timestamp}
                      >
                        <span
                          className={
                            isLatest || idx === activeCardIndex
                              ? "text-[#231B15] dark:text-[#FAF7F2] font-semibold"
                              : "text-[#7A6A5B] dark:text-[#A89786] font-normal"
                          }
                        >
                          {entry.question}
                        </span>
                      </AiMessage>
                    </button>
                  );
                })}

                {(isListening || liveCaption) && (
                  <p className="text-[#231B15] dark:text-[#FAF7F2] font-semibold pt-1">
                    {liveCaption ||
                      (audioSource === "tab"
                        ? "Listening to browser tab audio..."
                        : "Listening for interviewer question...")}
                  </p>
                )}
                <div ref={transcriptEndRef} />
              </AiConversation>

              {/* Quick question entry */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualInput.trim()) return;
                  if (copilotModeRef.current === "screen-invisible" && !ttsMutedRef.current) {
                    ttsPlayerRef.current?.unlockAudio();
                  }
                  const q = manualInput.trim();
                  setManualInput("");
                  void streamAnswerForQuestion(q);
                }}
                className="px-3 py-2 border-t border-[#EAE0D2] dark:border-[#35291F] bg-[#F5EFE5] dark:bg-[#1D1611] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="Type an interviewer question or let Auto-VAD capture live speech..."
                  className="flex-1 min-w-0 bg-transparent px-2 py-1 text-xs text-[#231B15] dark:text-[#F5EFE6] placeholder:text-[#8A7968] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!manualInput.trim() || streamingEntryId !== null}
                  aria-label="Send question"
                  className="p-1.5 text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] disabled:opacity-40 rounded-md cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </section>

            {/* Subtle Divider Handle */}
            <div className="flex justify-center py-0.5" aria-hidden="true">
              <div className="w-9 h-1 rounded-full bg-[#D9CBB7] dark:bg-[#443629]" />
            </div>

            {/* PANEL 2: AI ANSWER (RESPONDER) */}
            <section className="rounded-xl bg-[#FFFDF9] dark:bg-[#211913] border border-[#DFD2C0] dark:border-[#3B2E23] p-4 sm:p-5 flex flex-col justify-between min-h-[250px] space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#EFE1CE] dark:bg-[#3A2D22] text-[#754D30] dark:text-[#E5C6A0] text-xs font-semibold inline-flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#8C5E3C] dark:text-[#C89F72]" />
                      <span>AI Answer</span>
                    </span>
                    {resume && (
                      <AiCitation
                        label="Resume JSON"
                        detail={resume.fullName || resume.title}
                      />
                    )}
                    {prep.companyName && <AiCitation label={prep.companyName} />}
                    {docs.length > 0 && <AiCitation label={`${docs.length} Docs`} />}
                  </div>

                  <div className="flex items-center gap-2">
                    {copilotMode === "screen-invisible" && activeEntry?.answer && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isTtsSpeaking) {
                            ttsPlayerRef.current?.interrupt();
                          } else {
                            setTtsMuted(false);
                            ttsPlayerRef.current?.setMuted(false);
                            speakMarkdownIncrementally(activeEntry.answer);
                          }
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-emerald-600/35 bg-emerald-600/15 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-600/25 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {isTtsSpeaking ? (
                          <>
                            <Square className="w-2.5 h-2.5 fill-current" />
                            <span>Stop Audio</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>Replay Cue</span>
                          </>
                        )}
                      </button>
                    )}
                    {activeEntry?.answer && (
                      <ButtonCopy
                        value={activeEntry.answer}
                        label="Copy Cue"
                        className="border-[#D4C3AD] dark:border-[#4A3B2D] bg-[#F5EFE5] dark:bg-[#2B221B] text-[#231B15] dark:text-[#F5EFE6] hover:bg-[#EAE0D0] dark:hover:bg-[#372B22]"
                      />
                    )}
                    <span className="text-xs font-mono text-[#7A6A5B] dark:text-[#B9A795] tabular-nums">
                      {activeEntry?.id === streamingEntryId
                        ? "Streaming..."
                        : activeEntry?.latencySec ||
                          (resume ? "Resume JSON ready" : "Live Copilot")}
                    </span>
                  </div>
                </div>

                {!activeEntry ? (
                  <div className="py-9 text-center text-xs text-[#6D5D4E] dark:text-[#B9A795] max-w-md mx-auto leading-relaxed">
                    Concise, natural first-person spoken answers grounded in your Resume JSON,
                    Target Job Description, Company Brief, Analyzed Docs, and Prepared Answers
                    will stream here automatically.
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeEntry.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-3"
                    >
                      {activeEntry.answer ? (
                        <AiResponse streaming={activeEntry.id === streamingEntryId} dark={false}>
                          <CueMarkdown content={activeEntry.answer} />
                        </AiResponse>
                      ) : (
                        <AiLoader label="Generating answer..." />
                      )}

                      {activeEntry.id !== streamingEntryId && activeEntry.answer && (
                        <div className="pt-3 border-t border-[#EAE0D2] dark:border-[#35291F]">
                          <AiSuggestions
                            items={["Shorter", "More Technical", "Add STAR Metrics"]}
                            onSelect={(chip) =>
                              streamAnswerForQuestion(activeEntry.question, chip)
                            }
                          />
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>

              {/* Centered Pagination Branch Pill < 1 / 2 > */}
              <div className="flex justify-center pt-1">
                <AiBranch
                  index={activeCardIndex}
                  total={entries.length}
                  onPrev={() => setActiveCardIndex((p) => Math.max(0, p - 1))}
                  onNext={() =>
                    setActiveCardIndex((p) =>
                      Math.min(entries.length - 1, p + 1)
                    )
                  }
                />
              </div>
            </section>
          </div>

          {/* Bottom Footer Bar: Credits (Unlimited) | Auto | Trigger | Generate */}
          <div className="px-5 py-3 bg-[#F1E9DC] dark:bg-[#19130E] border-t border-[#DFD2C0] dark:border-[#3A2D22] flex flex-wrap items-center justify-between gap-4">
            <div className="w-44 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6D5D4E] dark:text-[#B9A795] font-medium">Credits</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  Unlimited
                </span>
              </div>
              <div className="h-1 w-full bg-[#DFD2C0] dark:bg-[#3A2D22] rounded-full overflow-hidden">
                <div className="h-full w-full bg-emerald-600 dark:bg-emerald-400 rounded-full" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <MorphToggle
                checked={settings.autoTrigger}
                onChange={(next) =>
                  onChangeSettings({ ...settings, autoTrigger: next })
                }
                label={`Auto: ${settings.autoTrigger ? "On" : "Off"}`}
              />

              <div className="flex items-center gap-1.5 text-xs text-[#6D5D4E] dark:text-[#B9A795]">
                <span>Trigger</span>
                <select
                  value={settings.triggerHotkey}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      triggerHotkey: e.target.value as
                        | "RightShift"
                        | "Space"
                        | "AltG",
                    })
                  }
                  aria-label="Trigger Hotkey"
                  className="px-2.5 py-1.5 text-xs font-medium text-[#231B15] dark:text-[#F5EFE6] bg-[#FAF7F2] dark:bg-[#292019] border border-[#D4C3AD] dark:border-[#3D3025] rounded-lg focus:outline-none cursor-pointer"
                >
                  <option value="RightShift">Right Shift ⇧</option>
                  <option value="AltG">Alt + G</option>
                  <option value="Space">Ctrl + Enter</option>
                </select>
              </div>

              <button
                type="button"
                disabled={
                  streamingEntryId !== null || (!isListening && !manualInput.trim())
                }
                onClick={handleManualGenerate}
                className="px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-gradient-to-r from-[#8C5E3C] to-[#6E462A] hover:from-[#9D6C47] hover:to-[#7D5132] disabled:opacity-45 rounded-lg inline-flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Generate</span>
              </button>
            </div>
          </div>
        </div>
      </BorderBeam>

      {/* Dispatched Always-On-Top Document PiP Widget Portal */}
      {isPipActive && pipMountNode && createPortal(renderFloatingWidgetContent(true), pipMountNode)}

      {/* Pinned Detached Floating Window HUD Fallback (draggable, resizable, minimizes & closes only via controls) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {widgetOpen && !isPipActive && (
              <motion.div
                key="pinned-floating-widget-hud"
                initial={{ opacity: 0, scale: 0.94, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                style={{
                  left: `${Math.max(
                    12,
                    Math.min(
                      overlayPos.x,
                      typeof window !== "undefined"
                        ? Math.max(12, window.innerWidth - (widgetMinimized ? 356 : hudSize.width) - 12)
                        : overlayPos.x
                    )
                  )}px`,
                  top: `${Math.max(
                    12,
                    Math.min(
                      overlayPos.y,
                      typeof window !== "undefined"
                        ? Math.max(12, window.innerHeight - (widgetMinimized ? 84 : 220))
                        : overlayPos.y
                    )
                  )}px`,
                  width: widgetMinimized
                    ? "340px"
                    : `${Math.min(hudSize.width, typeof window !== "undefined" ? window.innerWidth - 24 : hudSize.width)}px`,
                  height: widgetMinimized
                    ? "auto"
                    : `${Math.min(hudSize.height, typeof window !== "undefined" ? window.innerHeight - 24 : hudSize.height)}px`,
                  opacity: stealthOpacity,
                }}
                className="fixed z-50 max-w-[calc(100vw-24px)]"
              >
                <GlassCard dark className="w-full h-full rounded-2xl overflow-hidden shadow-2xl">
                  {renderFloatingWidgetContent(false)}
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
