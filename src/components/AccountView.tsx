import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Globe,
  Keyboard,
  Mic,
  ShieldCheck,
  Square,
  User,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { SUBCUE_LANGUAGE_OPTIONS } from "../data/presets";
import {
  InterviewPrepContext,
  SubcueSettings,
  UserProfile,
} from "../types";
import { AccordionCard, scrollToSectionId } from "./MotionPrimitives";
import {
  AuthForm,
  CountryPicker,
  DurationPicker,
  MorphToggle,
  OtpSlots,
  PowerOffSlide,
  RevealText,
  ScrollRevealParagraph,
  SiriOrb,
  UnlockFaceId,
  UserAccountAvatar,
} from "./ui-kit";

interface AccountViewProps {
  user: UserProfile;
  settings: SubcueSettings;
  prep: InterviewPrepContext;
  onChangeUser: (next: UserProfile) => void;
  onChangeSettings: (next: SubcueSettings) => void;
  onChangePrep: (next: InterviewPrepContext) => void;
  onExportWorkspaceJson: () => void;
  onResetAllData: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  settings,
  prep,
  onChangeUser,
  onChangeSettings,
  onChangePrep,
  onExportWorkspaceJson,
  onResetAllData,
}) => {
  const [calibrating, setCalibrating] = useState(false);
  const [calSeconds, setCalSeconds] = useState(10);
  const [calLevel, setCalLevel] = useState(0);
  const [calError, setCalError] = useState<string | null>(null);
  const [pinCode, setPinCode] = useState("");
  const [privacyUnlocked, setPrivacyUnlocked] = useState(true);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    profile: true,
    voice: true,
    languages: false,
    hotkeys: false,
    privacy: false,
  });

  const allOpen = Object.values(openSections).every(Boolean);
  const toggleAll = () => {
    const next = !allOpen;
    setOpenSections({
      profile: next,
      voice: next,
      languages: next,
      hotkeys: next,
      privacy: next,
    });
  };

  const jumpToAccountSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: true }));
    requestAnimationFrame(() => scrollToSectionId(`account-${key}`));
  };

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const peakSamplesRef = useRef<number[]>([]);

  const stopCalibration = (saveResult: boolean) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    ctxRef.current?.close().catch(() => undefined);

    if (saveResult && peakSamplesRef.current.length > 0) {
      const sorted = [...peakSamplesRef.current].sort((a, b) => a - b);
      const medianNoiseFloor = sorted[Math.floor(sorted.length * 0.25)] || 4;
      const tunedThreshold = Math.max(
        5,
        Math.min(18, Math.round(medianNoiseFloor + 3))
      );
      onChangeSettings({
        ...settings,
        voiceCalibrated: true,
        voiceEnergyBaseline: tunedThreshold,
      });
    }

    setCalibrating(false);
    setCalLevel(0);
    setCalSeconds(10);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      ctxRef.current?.close().catch(() => undefined);
    };
  }, []);

  const startVoiceCalibration = async () => {
    setCalError(null);
    peakSamplesRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      ctxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const src = audioCtx.createMediaStreamSource(stream);
      src.connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);

      setCalibrating(true);
      setCalSeconds(10);

      const sample = () => {
        analyser.getByteTimeDomainData(buf);
        let sumSq = 0;
        for (let i = 0; i < buf.length; i++) {
          const n = (buf[i] - 128) / 128;
          sumSq += n * n;
        }
        const rms = Math.sqrt(sumSq / buf.length);
        const level = Math.min(100, Math.round(rms * 350));
        setCalLevel(level);
        peakSamplesRef.current.push(level);
        rafRef.current = requestAnimationFrame(sample);
      };
      sample();

      let left = 10;
      timerRef.current = window.setInterval(() => {
        left -= 1;
        setCalSeconds(left);
        if (left <= 0) {
          stopCalibration(true);
        }
      }, 1000);
    } catch (err) {
      setCalError(
        err instanceof Error
          ? err.message
          : "Microphone access required for voice calibration."
      );
    }
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
            <RevealText trigger="mount">Account</RevealText>
          </h2>
          <ScrollRevealParagraph
            trigger="mount"
            className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
            text="Manage your workspace profile, 31 Copilot & Voice Mock languages (plus 74-language live translation in Copilot), voice calibration, and local privacy backup."
          />
        </div>

        <button
          type="button"
          onClick={toggleAll}
          className="px-3 py-1.5 text-xs font-semibold text-[#4C4034] dark:text-[#EFE7DA] bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3E3125] hover:border-[#8C5E3C] rounded-lg cursor-pointer"
        >
          {allOpen ? "Collapse All" : "Expand All"}
        </button>
      </div>

      {/* Section-to-section quick jump bar */}
      <div className="flex flex-wrap items-center gap-2 pb-1">
        {[
          { key: "profile", label: "Profile" },
          { key: "voice", label: "Recognize My Voice" },
          { key: "languages", label: "Languages (31 + 74 Translate)" },
          { key: "hotkeys", label: "Triggers & Hotkeys" },
          { key: "privacy", label: "Export & Reset" },
        ].map((sec) => (
          <button
            key={sec.key}
            type="button"
            onClick={() => jumpToAccountSection(sec.key)}
            className="px-2.5 py-1 text-xs font-medium text-[#5C4D3F] dark:text-[#D5C6B5] bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] hover:border-[#8C5E3C] hover:text-[#754D30] dark:hover:text-[#E5C6A0] rounded-lg transition-colors cursor-pointer"
          >
            {sec.label}
          </button>
        ))}
      </div>

      {/* Profile Details Accordion Card */}
      <div id="account-profile" className="scroll-mt-20">
        <AccordionCard
          icon={<User className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
          title="Profile"
          subtitle={
            user.name.trim() ||
            user.email.trim() ||
            "Configure display name and email"
          }
          expanded={openSections.profile}
          onToggle={(next) => setOpenSections((p) => ({ ...p, profile: next }))}
        >
          <div className="space-y-4">
            <UserAccountAvatar name={user.name} email={user.email} />
            <AuthForm
              name={user.name}
              email={user.email}
              onSubmitProfile={(next) => onChangeUser(next)}
            />
          </div>
        </AccordionCard>
      </div>

      {/* Recognize My Voice Calibration */}
      <div id="account-voice" className="scroll-mt-20">
        <AccordionCard
          icon={<Mic className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
          title="Recognize My Voice & Mic Noise Floor"
          subtitle={
            settings.voiceCalibrated
              ? `Calibrated (Threshold: ${settings.voiceEnergyBaseline})`
              : "10-second calibration for clean interviewer pause detection"
          }
          expanded={openSections.voice}
          onToggle={(next) => setOpenSections((p) => ({ ...p, voice: next }))}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#5C4D3F] dark:text-[#B8A796] max-w-xl">
                Calibrate your microphone room noise and speaking energy for 10 seconds
                so Live Copilot detects interviewer pauses cleanly.
              </p>
              {settings.voiceCalibrated && (
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Calibrated (Threshold: {settings.voiceEnergyBaseline})</span>
                </span>
              )}
            </div>

            <AnimatePresence>
              {calError && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
                >
                  {calError}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {calibrating && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="p-4 rounded-lg bg-[#EFE3D2] dark:bg-[#2A2018] border border-[#D4C0A6] dark:border-[#4A3B2D] space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <SiriOrb level={calLevel} active size={38} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#5C3A21] dark:text-[#E5C6A0]">
                        <span>
                          Read naturally: “I’m preparing for my upcoming interview using
                          Ivrqelo.”
                        </span>
                        <span className="font-mono tabular-nums">{calSeconds}s</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-[#DFCEB8] dark:bg-[#3A2D22] rounded-full overflow-hidden">
                    <div
                      className="h-full w-full bg-[#8C5E3C] transition-transform duration-75"
                      style={{
                        transform: `scaleX(${Math.max(0.02, calLevel / 100)})`,
                        transformOrigin: "left",
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-3">
              {calibrating ? (
                <button
                  type="button"
                  onClick={() => stopCalibration(true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Finish Early</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startVoiceCalibration}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] rounded-lg hover:bg-[#3F3127] dark:hover:bg-[#A16E49] inline-flex items-center gap-2 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>
                    {settings.voiceCalibrated
                      ? "Recalibrate My Voice"
                      : "Start 10s Voice Calibration"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </AccordionCard>
      </div>

      {/* 31 Languages Configuration */}
      <div id="account-languages" className="scroll-mt-20">
        <AccordionCard
          icon={<Globe className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
          title="Languages (31 Copilot & Mock · 74 Live Translate)"
          subtitle={`${settings.uiLanguageCode} · Interviewer: ${settings.interviewerLanguage} → Responder: ${settings.responderLanguage}`}
          expanded={openSections.languages}
          onToggle={(next) => setOpenSections((p) => ({ ...p, languages: next }))}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 [&>*]:min-w-0">
              <div>
                <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1.5">
                  Workspace Language
                </label>
                <CountryPicker
                  options={SUBCUE_LANGUAGE_OPTIONS}
                  value={settings.uiLanguageCode}
                  onChange={(label) => {
                    const chosen = SUBCUE_LANGUAGE_OPTIONS.find(
                      (l) => l.label === label
                    );
                    if (!chosen) return;
                    onChangeSettings({
                      ...settings,
                      uiLanguageCode: chosen.code,
                      responderLanguage: chosen.label,
                    });
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1.5">
                  Interviewer Spoken Language
                </label>
                <CountryPicker
                  options={SUBCUE_LANGUAGE_OPTIONS}
                  value={settings.interviewerLanguage}
                  onChange={(label) =>
                    onChangeSettings({ ...settings, interviewerLanguage: label })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1.5">
                  Responder Answer Language
                </label>
                <CountryPicker
                  options={SUBCUE_LANGUAGE_OPTIONS}
                  value={settings.responderLanguage}
                  onChange={(label) =>
                    onChangeSettings({ ...settings, responderLanguage: label })
                  }
                />
              </div>
            </div>
            <p className="text-xs text-[#7A6A5B] dark:text-[#A89786]">
              Workspace audio transcription, AI Responder answers, Prepared Q&amp;A
              delivery, and Voice Mock Interviews support 31 languages. Inside Live
              Copilot, the Live Speech Translator supports 74 selectable languages and 5
              Studio Voices.
            </p>
          </div>
        </AccordionCard>
      </div>

      {/* Hotkeys & Auto-Cutoff */}
      <div id="account-hotkeys" className="scroll-mt-20">
        <AccordionCard
          icon={<Keyboard className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
          title="Copilot Triggers, Hotkeys & Answer Format"
          subtitle={`${settings.autoTrigger ? "Auto" : "Manual"} · ${(prep.silenceCutoffMs / 1000).toFixed(1)}s cutoff · ${settings.triggerHotkey}`}
          expanded={openSections.hotkeys}
          onToggle={(next) => setOpenSections((p) => ({ ...p, hotkeys: next }))}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796]">
                Auto-Trigger After Interviewer Pauses
              </div>
              <MorphToggle
                checked={settings.autoTrigger}
                onChange={(next) =>
                  onChangeSettings({ ...settings, autoTrigger: next })
                }
                label={
                  settings.autoTrigger
                    ? "Auto Mode (Silence Cutoff Active)"
                    : "Manual Hotkey Only"
                }
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1.5">
                Manual Trigger Hotkey
              </label>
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
                className="w-full px-3 py-2 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
              >
                <option value="RightShift">Right Shift (Ivrqelo Default)</option>
                <option value="AltG">Alt + G</option>
                <option value="Space">Ctrl + Enter</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1.5">
                Silence Cutoff Duration
              </label>
              <DurationPicker
                valueMs={prep.silenceCutoffMs}
                onChange={(ms) => onChangePrep({ ...prep, silenceCutoffMs: ms })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1.5">
                Default Answer Length
              </label>
              <select
                value={prep.responseStyle}
                onChange={(e) =>
                  onChangePrep({
                    ...prep,
                    responseStyle: e.target.value as
                      | "concise"
                      | "standard"
                      | "detailed",
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
              >
                <option value="concise">Concise (Quick glance bullets)</option>
                <option value="standard">Standard (Balanced talking points)</option>
                <option value="detailed">Detailed (Deep STAR & trade-offs)</option>
              </select>
            </div>
          </div>
        </AccordionCard>
      </div>

      {/* Export & Delete account */}
      <div id="account-privacy" className="scroll-mt-20">
        <AccordionCard
          icon={<ShieldCheck className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
          title="Data Export & Account Reset"
          subtitle="Download full workspace JSON backup or clear local storage"
          expanded={openSections.privacy}
          onToggle={(next) => setOpenSections((p) => ({ ...p, privacy: next }))}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#231B15] dark:text-[#FAF7F2]">
                  Export Workspace Backup
                </div>
                <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-0.5">
                  Download all resumes, extracted JSON, job descriptions, prepared answers,
                  and interview records.
                </p>
              </div>
              <button
                type="button"
                onClick={onExportWorkspaceJson}
                className="px-4 py-2 text-xs font-semibold text-[#2E241C] dark:text-[#FAF7F2] border border-[#DDD0BE] dark:border-[#3E3125] rounded-lg hover:bg-[#F2EAE0] dark:hover:bg-[#241C16] inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#E6DBCB] dark:border-[#2E241C] flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#231B15] dark:text-[#FAF7F2]">
                  Local Privacy PIN Check
                </div>
                <OtpSlots length={4} value={pinCode} onChange={setPinCode} />
              </div>
              <UnlockFaceId
                unlocked={privacyUnlocked}
                onToggle={() => setPrivacyUnlocked((p) => !p)}
              />
            </div>

            <div className="pt-4 border-t border-[#E6DBCB] dark:border-[#2E241C] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-red-700 dark:text-red-400">
                  Delete account
                </div>
                <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-0.5">
                  Permanently delete your local account data, saved resumes, job
                  descriptions, prepared answers, and records.
                </p>
              </div>

              <PowerOffSlide
                label="Click to reset all local data"
                onConfirm={onResetAllData}
              />
            </div>
          </div>
        </AccordionCard>
      </div>
    </div>
  );
};
