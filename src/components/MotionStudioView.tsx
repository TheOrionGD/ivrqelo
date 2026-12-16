import React, { useMemo, useState } from "react";
import {
  LayoutDashboard,
  Mic,
  Radio,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { SUBCUE_LANGUAGE_OPTIONS } from "../data/presets";
import {
  InterviewPrepContext,
  JobTarget,
  ResumeProfile,
  SessionScorecard,
  SubcueSettings,
  UserProfile,
  WorkspaceTab,
} from "../types";
import { IvrqeloStage3D } from "./three/IvrqeloStage3D";
import {
  AgentAvatar,
  AiApproval,
  AiArtifact,
  AiBranch,
  AiCitation,
  AiContextMeter,
  AiConversation,
  AiDiff,
  AiLoader,
  AiMessage,
  AiOrbFace,
  AiPromptInput,
  AiReasoning,
  AiResponse,
  AiSources,
  AiSuggestions,
  AiTaskList,
  AiToolCall,
  AnimatedAvatarGroup,
  AnimatedFileUpload,
  AnimatedList,
  AnimatedStepper,
  AnimatedTags,
  AppDownloadStack,
  AppleInvites,
  ArcadePixel,
  AsciiRender,
  AuroraCurtain,
  AuthForm,
  BlurOutUp,
  Book,
  BorderBeam,
  BottomUpLetters,
  BreakableVinyl,
  BreakpointIndicator,
  ButtonCopy,
  CardSwipeDeck,
  ClipCornersButton,
  ContentSkeleton,
  ContributionGraph,
  CountBadge,
  CountryPicker,
  CoverflowCarousel,
  CursorImageTrail,
  DepthParallaxWords,
  DigitRoll,
  DitherChart,
  DitherImage,
  Dock,
  DotMorphButton,
  DurationPicker,
  EmbossSurface,
  EmojiReaction,
  ExpandableCards,
  ExpandableNavbar,
  ExposureSlider,
  FadeThrough,
  FaviconSearch,
  FigmaComment,
  FileTree,
  FloatInput,
  FluidHoverHighlight,
  FocusBlurResolve,
  FolderReveal,
  GitHubStarsAnimation,
  GlassCard,
  GlowHoverCards,
  GooeyPopover,
  GravityLetters,
  GravityStars,
  GridLoader,
  HolographicFoil,
  HoverExpand,
  HoverImageList,
  ImageGenerationPanel,
  ImageMetadataPreview,
  InfiniteSlider,
  InlineTestimonials,
  InteractiveImageSelector,
  JobListingComponent,
  KineticCenterBuild,
  KineticTypeScroll,
  LineByLineSlide,
  LiquidMetal,
  MacTerminal,
  MagneticButton,
  MagneticField,
  MaskRevealUp,
  MicroScaleFade,
  MorphIcon,
  MorphSurface,
  MorphToggle,
  MotionLoader,
  MusicToggle,
  NumberFlow,
  Orb,
  OrbitalImageWheel,
  OtpSlots,
  PagePreloader,
  ParallaxLayers,
  PeelableSticker,
  PerCharacterRise,
  PerWordCrossfade,
  PerspectiveText3D,
  PhotoStack,
  Phototab,
  PinnedList,
  PixelBrushCanvas,
  PixelFlowField,
  PowerOffSlide,
  PriceFlow,
  ProductCard,
  ProgressiveBlur,
  RansomNote,
  ResponsiveCombobox,
  RevealText,
  ReviewsCarousel,
  RichPopover,
  RollingText,
  ScaleDownFade,
  ScrambleHover,
  ScrollImageReveal,
  ScrollRevealParagraph,
  ScrollableCardStack,
  Scrubber,
  ShaderTint,
  SharedAxisX,
  SharedAxisZ,
  ShimmerSweep,
  ShineText,
  ShortSlideDown,
  ShortSlideRight,
  SiriOrb,
  SocialHoverCard,
  SocialSelector,
  SoftBlurIn,
  SpringScaleIn,
  Squircle,
  StageTransition,
  StaggerFromCenter,
  StaggerFromEdges,
  SvgClipMask,
  SvgDrawOnScroll,
  SwapPanel,
  SwitchboardCard,
  TRANSITION_VARIANTS,
  TextMorph,
  ThemeToggle,
  TiltCard,
  TimeMachineStack,
  TopDownLetters,
  TransitionVariantName,
  TweetCard,
  TypewriterText,
  UnlockFaceId,
  UserAccountAvatar,
  VectorEditorToolbar,
  VideoAmbient,
  VideoModal,
  WalletCard,
  WaveText,
  WordCutStaircase,
} from "./ui-kit";

interface MotionStudioViewProps {
  user: UserProfile;
  resumes: ResumeProfile[];
  jobs: JobTarget[];
  prep: InterviewPrepContext;
  scorecards: SessionScorecard[];
  settings: SubcueSettings;
  darkMode: boolean;
  onToggleDark: (next: boolean) => void;
  transitionVariant: TransitionVariantName;
  onChangeTransitionVariant: (next: TransitionVariantName) => void;
  drawingCursor: boolean;
  onToggleDrawingCursor: (next: boolean) => void;
  cursorFollow: boolean;
  onToggleCursorFollow: (next: boolean) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

const CATEGORIES = [
  "Text",
  "Buttons & Nav",
  "Patterns",
  "AI · Chat & Agent",
  "Transitions & Loaders",
  "Surfaces & Shaders",
  "Media, Scroll & Pointer",
  "Cards & Experiments",
] as const;

type LabCategory = (typeof CATEGORIES)[number];

export const MotionStudioView: React.FC<MotionStudioViewProps> = ({
  user,
  resumes,
  jobs,
  prep,
  scorecards,
  settings,
  darkMode,
  onToggleDark,
  transitionVariant,
  onChangeTransitionVariant,
  drawingCursor,
  onToggleDrawingCursor,
  cursorFollow,
  onToggleCursorFollow,
  onNavigate,
}) => {
  const [cat, setCat] = useState<LabCategory>("Text");
  const [demoStep, setDemoStep] = useState(0);
  const [samplePrompt, setSamplePrompt] = useState(
    prep.preparedQAs[0]?.question || "How do you prioritize high-impact engineering work?"
  );
  const [selectedLang, setSelectedLang] = useState(settings.responderLanguage);
  const [demoUrl, setDemoUrl] = useState(prep.companyUrl || "");
  const [demoFloat, setDemoFloat] = useState(prep.roleTitle || "");
  const [demoOtp, setDemoOtp] = useState("");
  const [demoDuration, setDemoDuration] = useState(prep.silenceCutoffMs);
  const [demoToggle, setDemoToggle] = useState(settings.autoTrigger);
  const [demoSlider, setDemoSlider] = useState(72);
  const [demoComboval, setDemoComboval] = useState(resumes[0]?.id || "");
  const [selectedGalleryId, setSelectedGalleryId] = useState("hero");
  const [previewPreloader, setPreviewPreloader] = useState(false);
  const [unlocked, setUnlocked] = useState(true);
  const [social, setSocial] = useState("Zoom");
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [replayKey, setReplayKey] = useState(0);

  const primaryLabel =
    resumes[0]?.headline ||
    prep.roleTitle ||
    (user.name.trim() ? `${user.name.trim()} Workspace` : "Ivrqelo Live Workspace");

  const secondaryLine =
    prep.companyName ||
    jobs[0]?.company ||
    "Unlimited credits & real-time interview cues";

  const mediaItems = useMemo(
    () => [
      {
        id: "hero",
        title: "Live Interview Stage",
        subtitle: "Dual Audio & Stealth Overlay",
        src: "/src/assets/images/hero_interview_candidate_1797136302193.jpg",
      },
      {
        id: "mock",
        title: "Voice Mock Interviewer",
        subtitle: "5 Studio Voices · Adaptive Follow-Ups",
        src: "/src/assets/images/mock_interviewer_portrait_1797136300523.jpg",
      },
      {
        id: "overlay",
        title: "Desktop & Mobile Web Session",
        subtitle: "Mobile Web · Desktop Web · Website Only",
        src: "/assets/aistudio/unnamed_2a01b9d4.png",
      },
    ],
    []
  );

  const fileTreeNodes = useMemo(
    () => [
      {
        name: "workspace.json",
        children: [
          { name: "resumes", value: `${resumes.length} files` },
          { name: "jobTargets", value: `${jobs.length} targets` },
          { name: "preparedQAs", value: `${prep.preparedQAs.length} scripts` },
          { name: "scorecards", value: `${scorecards.length} records` },
        ],
      },
    ],
    [jobs.length, prep.preparedQAs.length, resumes.length, scorecards.length]
  );

  const ditherData = useMemo(() => {
    const latest = scorecards[0];
    if (latest) {
      return [
        { label: "Overall", value: latest.overallScore },
        { label: "Clarity", value: latest.clarityScore },
        { label: "Technical", value: latest.technicalScore },
        { label: "STAR", value: latest.starScore },
      ];
    }
    return [
      { label: "Resumes Loaded", value: Math.min(100, resumes.length * 25) },
      { label: "Job Targets", value: Math.min(100, jobs.length * 25) },
      { label: "Prepared Q&As", value: Math.min(100, prep.preparedQAs.length * 20) },
      { label: "Interview Records", value: Math.min(100, scorecards.length * 25) },
    ];
  }, [jobs.length, prep.preparedQAs.length, resumes.length, scorecards]);

  const pinItems = useMemo(() => {
    if (jobs.length > 0) {
      return jobs.map((j) => ({
        id: j.id,
        title: j.role,
        subtitle: j.company,
        pinned: pinnedIds.includes(j.id),
      }));
    }
    return [
      {
        id: "prep-slot",
        title: prep.roleTitle || "Add a Job Description to pin priority roles",
        subtitle: prep.companyName || "Live Workspace",
        pinned: pinnedIds.includes("prep-slot"),
      },
    ];
  }, [jobs, pinnedIds, prep.companyName, prep.roleTitle]);

  return (
    <div className="space-y-6 max-w-6xl">
      <PagePreloader visible={previewPreloader} label="Ivrqelo Transitions" />

      {/* Global Client Motion Controls */}
      <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#231B15] dark:text-[#FAF7F2]">
              <RevealText trigger="mount">
                Client Motion, Shaders &amp; Component System
              </RevealText>
            </h2>
            <ScrollRevealParagraph
              trigger="mount"
              className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5] mt-0.5"
              text="Every text effect, AI widget, shader surface, and transition wired live across your client workspace."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <BreakpointIndicator />
            <ThemeToggle dark={darkMode} onToggle={onToggleDark} />
            <MorphToggle
              checked={drawingCursor}
              onChange={onToggleDrawingCursor}
              label="Drawing Cursor"
            />
            <MorphToggle
              checked={cursorFollow}
              onChange={onToggleCursorFollow}
              label="Cursor Follow"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[#E6DBCB] dark:border-[#2E241C] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs min-w-0 max-w-full">
            <span className="font-semibold text-[#4C4034] dark:text-[#EFE7DA]">
              Active Route & Tab Transition:
            </span>
            <select
              value={transitionVariant}
              onChange={(e) =>
                onChangeTransitionVariant(e.target.value as TransitionVariantName)
              }
              className="max-w-full min-w-0 px-3 py-1.5 text-xs font-medium bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
            >
              {TRANSITION_VARIANTS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <FluidHoverHighlight
            items={CATEGORIES.map((c) => ({
              id: c,
              label: c,
              onClick: () => setCat(c),
            }))}
            activeId={cat}
          />
        </div>
      </div>

      <StageTransition transitionKey={cat} variant={transitionVariant}>
        {cat === "Text" && (
          <div className="space-y-4">
            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
                  35 Text Effect Primitives Active
                </div>
                <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
                  Every text effect mounts and animates immediately with reduced-motion support.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReplayKey((k) => k + 1)}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay All Text Animations</span>
              </button>
            </div>

            <div
              key={replayKey}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {[
                ["Blur Out Up", <BlurOutUp key="1" trigger="mount" text={primaryLabel} />],
                ["Bottom Up Letters", <BottomUpLetters key="2" trigger="mount" text={primaryLabel} />],
                ["Depth Parallax Words", <DepthParallaxWords key="3" trigger="mount" text={secondaryLine} />],
                ["Focus Blur Resolve", <FocusBlurResolve key="4" trigger="mount" text={primaryLabel} />],
                ["Gravity Letters", <GravityLetters key="5" trigger="mount" text="Ivrqelo Live" />],
                ["Kinetic Center Build", <KineticCenterBuild key="6" trigger="mount" text={primaryLabel} />],
                ["Kinetic Type Scroll", <KineticTypeScroll key="7" trigger="mount" text={secondaryLine} />],
                ["Line-by-Line Slide", <LineByLineSlide key="8" trigger="mount" lines={[primaryLabel, secondaryLine]} />],
                ["Mask Reveal Up", <MaskRevealUp key="9" trigger="mount" text={primaryLabel} />],
                ["Micro Scale Fade", <MicroScaleFade key="10" trigger="mount" text={secondaryLine} />],
                ["Per Character Rise", <PerCharacterRise key="11" trigger="mount" text={primaryLabel} />],
                ["Per Word Crossfade", <PerWordCrossfade key="12" trigger="mount" text={secondaryLine} />],
                ["Perspective Text 3D", <PerspectiveText3D key="13" trigger="mount" text={primaryLabel} />],
                ["Reveal Text", <RevealText key="14" trigger="mount" text={primaryLabel} />],
                ["Rolling Text", <RollingText key="15" text="Hover Rolling Label" />],
                ["Scale Down Fade", <ScaleDownFade key="16" trigger="mount" text={primaryLabel} />],
                ["Scramble Hover", <ScrambleHover key="17" text={primaryLabel} />],
                ["Scroll Reveal Paragraph", <ScrollRevealParagraph key="18" trigger="mount" text={secondaryLine} />],
                ["Word Cut Staircase", <WordCutStaircase key="19" trigger="mount" text={primaryLabel} />],
                ["Shimmer Sweep", <ShimmerSweep key="20" text={primaryLabel} />],
                ["Shine Text", <ShineText key="21" text="Unlimited Pro Edition" />],
                ["Short Slide Down", <ShortSlideDown key="22" trigger="mount" text={primaryLabel} />],
                ["Short Slide Right", <ShortSlideRight key="23" trigger="mount" text={secondaryLine} />],
                ["Soft Blur In", <SoftBlurIn key="24" trigger="mount" text={primaryLabel} />],
                ["Spring Scale In", <SpringScaleIn key="25" trigger="mount" text={primaryLabel} />],
                ["Stagger From Center", <StaggerFromCenter key="26" trigger="mount" text={primaryLabel} />],
                ["Stagger From Edges", <StaggerFromEdges key="27" trigger="mount" text={primaryLabel} />],
                ["Text Morph", <TextMorph key="28" words={["Live Copilot", "Resume JSON", "Voice Mock"]} />],
                ["Top Down Letters", <TopDownLetters key="29" trigger="mount" text={primaryLabel} />],
                ["Typewriter Text", <TypewriterText key="30" text={secondaryLine} />],
                ["Wave Text", <WaveText key="31" text="Ivrqelo Ready" />],
              ].map(([name, el], i) => (
                <div
                  key={i}
                  className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 space-y-2"
                >
                  <div className="text-[11px] font-mono text-[#7A6A5B]">{name}</div>
                  <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                    {el}
                  </div>
                </div>
              ))}

              <div className="md:col-span-2 lg:col-span-3 bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-[#7A6A5B]">
                    FadeThrough · SharedAxisX · SharedAxisZ
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <FadeThrough triggerKey={demoStep} className="text-xs font-bold">
                      Fade Step #{demoStep + 1}: {primaryLabel}
                    </FadeThrough>
                    <SharedAxisX stepKey={demoStep} className="text-xs font-bold">
                      Axis X #{demoStep + 1}: {secondaryLine}
                    </SharedAxisX>
                    <SharedAxisZ stepKey={demoStep} className="text-xs font-bold">
                      Axis Z #{demoStep + 1}: Unlimited Credits
                    </SharedAxisZ>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoStep((s) => s + 1)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] rounded-lg cursor-pointer"
                >
                  Trigger Axis Step
                </button>
              </div>
            </div>
          </div>
        )}

        {cat === "Buttons & Nav" && (
          <div className="space-y-5">
            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 flex flex-wrap items-center gap-4">
              <ButtonCopy value={primaryLabel} label="Copy Headline" />
              <ClipCornersButton onClick={() => onNavigate("copilot")}>
                Clip Corners Launch
              </ClipCornersButton>
              <DotMorphButton onClick={() => onNavigate("mock")}>
                Dot Morph Mock
              </DotMorphButton>
              <MagneticButton
                onClick={() => onNavigate("resumes")}
                className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] rounded-lg cursor-pointer"
              >
                Magnetic Button
              </MagneticButton>
              <MorphIcon
                active={demoToggle}
                iconA={<Mic className="w-4 h-4 text-[#8C5E3C] dark:text-[#E5C6A0]" />}
                iconB={<Sparkles className="w-4 h-4 text-[#A16E49] dark:text-[#D6B892]" />}
              />
            </div>

            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-5">
              <ExpandableNavbar
                items={[
                  {
                    id: "copilot",
                    label: "Live Copilot",
                    summary: "Real-time audio captions + Responder cues",
                    onAction: () => onNavigate("copilot"),
                  },
                  {
                    id: "resumes",
                    label: "Resumes",
                    summary: `${resumes.length} stored Resume JSON profiles`,
                    onAction: () => onNavigate("resumes"),
                  },
                  {
                    id: "jds",
                    label: "Job Briefs",
                    summary: `${jobs.length} target jobs prepared`,
                    onAction: () => onNavigate("jds"),
                  },
                ]}
              />
              <div>
                <Dock
                  items={[
                    {
                      id: "ov",
                      label: "Overview",
                      icon: <LayoutDashboard className="w-4 h-4" />,
                      onClick: () => onNavigate("overview"),
                    },
                    {
                      id: "cp",
                      label: "Live Copilot",
                      icon: <Radio className="w-4 h-4" />,
                      active: true,
                      onClick: () => onNavigate("copilot"),
                    },
                    {
                      id: "mk",
                      label: "Mock Interview",
                      icon: <Mic className="w-4 h-4" />,
                      onClick: () => onNavigate("mock"),
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        )}

        {cat === "Patterns" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4">
              <AnimatedStepper
                steps={[
                  { id: "r", label: "Resume", done: resumes.length > 0, action: () => onNavigate("resumes") },
                  { id: "j", label: "Target JD", done: jobs.length > 0, action: () => onNavigate("jds") },
                  { id: "p", label: "Prepared", done: prep.preparedQAs.length > 0, action: () => onNavigate("prepared") },
                  { id: "l", label: "Records", done: scorecards.length > 0, action: () => onNavigate("records") },
                ]}
              />
              <AnimatedFileUpload
                label="Upload Resume or JD file"
                onFileSelected={() => onNavigate("resumes")}
              />
              <div className="flex flex-wrap items-center gap-3">
                <CountBadge count={resumes.length + jobs.length} />
                <DigitRoll value={scorecards[0]?.overallScore ?? 100} />
                <DurationPicker valueMs={demoDuration} onChange={setDemoDuration} />
                <MorphToggle checked={demoToggle} onChange={setDemoToggle} label="Auto-Cutoff" />
              </div>
              <ContentSkeleton rows={2} />
            </div>

            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4">
              <AuthForm
                name={user.name}
                email={user.email}
                onSubmitProfile={() => onNavigate("account")}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FloatInput
                  label="Target Role"
                  value={demoFloat}
                  onChange={(e) => setDemoFloat(e.target.value)}
                />
                <FaviconSearch url={demoUrl} onChangeUrl={setDemoUrl} />
              </div>
              <CountryPicker
                options={SUBCUE_LANGUAGE_OPTIONS}
                value={selectedLang}
                onChange={setSelectedLang}
              />
              <ResponsiveCombobox
                options={
                  resumes.length > 0
                    ? resumes.map((r) => ({ value: r.id, label: r.title || r.fullName || "Resume" }))
                    : [{ value: "none", label: "Upload a resume in Resumes tab" }]
                }
                value={demoComboval}
                onChange={setDemoComboval}
              />
              <OtpSlots value={demoOtp} onChange={setDemoOtp} />
              <FileTree nodes={fileTreeNodes} />
              <PinnedList
                items={pinItems}
                onTogglePin={(id) =>
                  setPinnedIds((p) =>
                    p.includes(id) ? p.filter((x) => x !== id) : [...p, id]
                  )
                }
              />
              <AnimatedList>
                <TweetCard
                  author={user.name.trim() || "Candidate Session"}
                  handle={user.email.trim() || "Local Workspace"}
                  content={`Active grounding: ${resumes.length} resumes · ${jobs.length} job targets · ${prep.preparedQAs.length} prepared scripts`}
                  timestamp="Live"
                />
              </AnimatedList>
            </div>
          </div>
        )}

        {cat === "AI · Chat & Agent" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#18120E] border border-[#3A2D22] text-[#FAF7F2] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <SiriOrb active level={26} />
                  <AiOrbFace speaking={demoToggle} />
                  <AgentAvatar active label="AI" />
                </div>
                <AiBranch
                  index={cardIndex}
                  total={2}
                  onPrev={() => setCardIndex(0)}
                  onNext={() => setCardIndex(1)}
                />
              </div>

              <AiContextMeter
                dark
                segments={[
                  { label: "Resume JSON", active: resumes.length > 0 },
                  { label: "Target JD", active: jobs.length > 0 },
                  { label: "Prepared Q&As", active: prep.preparedQAs.length > 0 },
                ]}
              />

              <AiConversation>
                <AiMessage role="interviewer" label="Interviewer" timestamp="Live">
                  {samplePrompt}
                </AiMessage>
                <AiMessage role="assistant" label="AI Answer">
                  <AiResponse streaming={demoToggle}>
                    Grounded directly in your uploaded Resume JSON and target JD without invented claims.
                  </AiResponse>
                </AiMessage>
              </AiConversation>

              <AiSuggestions
                dark
                items={["Shorter", "More Technical", "Add STAR Metrics"]}
                onSelect={(chip) => setSamplePrompt(`${samplePrompt} (${chip})`)}
              />
              <AiPromptInput
                dark
                value={samplePrompt}
                onChange={setSamplePrompt}
                onSubmit={() => setDemoToggle((p) => !p)}
              />
              <div className="flex items-center justify-between gap-2">
                <AiLoader dark label="Streaming cue..." />
                <AiCitation label="Resume JSON" />
              </div>
              <AiSources sources={prep.researchSources || []} />
            </div>

            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4">
              <AiToolCall toolName="parseUploadedResumeFile" status="done" detail="Structured JSON" />
              <AiReasoning
                steps={[
                  "Matched uploaded Resume JSON experience & projects",
                  "Applied active Job Description & Prepared Answers",
                ]}
                defaultOpen
              />
              <AiTaskList
                tasks={[
                  { label: "Capture live audio cutoff", state: "done" },
                  { label: "Stream first-person answer", state: "active" },
                  { label: "Generate rubric scorecard", state: "pending" },
                ]}
              />
              <AiDiff
                before="Handled engineering tasks across services."
                after="Architected low-latency streaming pipeline grounded in Resume JSON metrics."
              />
              <AiApproval
                title="Apply AI Enhancement?"
                onApprove={() => onNavigate("resumes")}
                onReject={() => setDemoToggle(false)}
              />
              <AiArtifact title="Active Prep State" subtitle="JSON">
                <pre className="text-[11px] font-mono text-[#EFE7DA] overflow-x-auto">
                  {JSON.stringify(
                    {
                      resumes: resumes.length,
                      jobs: jobs.length,
                      preparedQAs: prep.preparedQAs.length,
                      silenceCutoffMs: prep.silenceCutoffMs,
                    },
                    null,
                    2
                  )}
                </pre>
              </AiArtifact>
              <ImageGenerationPanel
                title="Workspace Visual Assets"
                previewSrc="/src/assets/images/mock_interviewer_portrait_1797136300523.jpg"
                caption="Adaptive host portrait & stealth stage rendered locally."
              />
            </div>
          </div>
        )}

        {cat === "Transitions & Loaders" && (
          <div className="space-y-4">
            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {TRANSITION_VARIANTS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        onChangeTransitionVariant(v.id);
                        setDemoStep((s) => s + 1);
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                        transitionVariant === v.id
                          ? "bg-[#8C5E3C] text-[#FAF7F2] border-[#8C5E3C]"
                          : "bg-[#F2EAE0] dark:bg-[#241C16] border-[#DDD0BE] dark:border-[#3E3125] text-[#4C4034] dark:text-[#D5C6B5]"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewPreloader(true);
                    window.setTimeout(() => setPreviewPreloader(false), 1200);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] rounded-lg cursor-pointer"
                >
                  Trigger PagePreloader
                </button>
              </div>

              <StageTransition transitionKey={`${transitionVariant}-${demoStep}`} variant={transitionVariant}>
                <div className="rounded-xl p-6 bg-[#18120E] text-[#FAF7F2] border border-[#3A2D22] space-y-2">
                  <div className="text-xs font-mono text-[#E5C6A0]">
                    Active Transition: {transitionVariant}
                  </div>
                  <div className="text-base font-bold">{primaryLabel}</div>
                  <p className="text-xs text-[#D5C6B5]">{secondaryLine}</p>
                </div>
              </StageTransition>

              <div className="flex items-center gap-6 pt-2">
                <MotionLoader label="MotionLoader active" />
                <GridLoader />
              </div>
            </div>
          </div>
        )}

        {cat === "Surfaces & Shaders" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AuroraCurtain className="rounded-xl border border-[#3A2D22] bg-[#16110D] p-5 text-[#FAF7F2]">
              <div className="text-xs font-bold">AuroraCurtain</div>
              <p className="text-xs text-[#D5C6B5] mt-1">{primaryLabel}</p>
            </AuroraCurtain>

            <BorderBeam>
              <div className="p-5 space-y-1">
                <div className="text-xs font-bold">BorderBeam</div>
                <p className="text-xs text-[#7A6A5B] dark:text-[#A89786]">{secondaryLine}</p>
              </div>
            </BorderBeam>

            <GlassCard className="p-5">
              <div className="text-xs font-bold">GlassCard</div>
              <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">Frosted backdrop surface</p>
            </GlassCard>

            <HolographicFoil className="p-5">
              <div className="text-xs font-bold">HolographicFoil</div>
              <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">Move cursor for chromatic reflection</p>
            </HolographicFoil>

            <LiquidMetal>
              <div className="p-5">
                <div className="text-xs font-bold">LiquidMetal</div>
                <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">Metallic rim casing</p>
              </div>
            </LiquidMetal>

            <EmbossSurface className="p-5">
              <div className="text-xs font-bold">EmbossSurface</div>
              <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">Soft tactile inset surface</p>
            </EmbossSurface>

            <Squircle>
              <ShaderTint className="p-5 bg-[#EFE3D2] dark:bg-[#261E17]">
                <div className="text-xs font-bold">Squircle + ShaderTint</div>
                <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">Superellipse SVG clip path</p>
              </ShaderTint>
            </Squircle>

            <div className="flex items-center justify-center p-5 rounded-xl border border-[#3A2D22] bg-[#16110D]">
              <Orb />
            </div>

            <AsciiRender />
            <GravityStars />
            <PixelFlowField />
            <DitherImage
              src="/src/assets/images/hero_interview_candidate_1797136302193.jpg"
              alt="Dithered interview canvas"
              className="h-32"
            />
            <ProgressiveBlur className="max-h-28 overflow-y-auto rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] p-4 bg-[#FAF7F2] dark:bg-[#1B1510]">
              <div className="text-xs font-bold">ProgressiveBlur Container</div>
              <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">
                Scroll this region to see the progressive bottom blur mask fade gracefully over dense interview notes and transcripts.
              </p>
            </ProgressiveBlur>
            <div className="md:col-span-2">
              <DitherChart data={ditherData} title="Live Workspace & Scorecard DitherChart" />
            </div>
            <div className="md:col-span-2 lg:col-span-3 space-y-2">
              <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
                Interactive Three.js 3D Acoustic Neural Core
              </div>
              <IvrqeloStage3D audioLevel={demoSlider} speaking mode="stage" />
            </div>
          </div>
        )}

        {cat === "Media, Scroll & Pointer" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <TiltCard className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1B1510] p-5">
                <div className="text-xs font-bold">TiltCard · 3D Perspective</div>
                <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">
                  Move pointer over this card to tilt along X and Y axes.
                </p>
              </TiltCard>
              <MagneticField className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1B1510] p-5">
                <div className="text-xs font-bold">MagneticField</div>
                <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1">
                  Pulls subtly toward pointer position inside container bounds.
                </p>
              </MagneticField>
            </div>

            <CoverflowCarousel items={mediaItems} />
            <HoverExpand items={mediaItems} />
            <HoverImageList items={mediaItems} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <OrbitalImageWheel items={mediaItems} />
              <CursorImageTrail images={mediaItems.map((m) => m.src)} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <TimeMachineStack
                cards={mediaItems.map((m) => ({
                  id: m.id,
                  title: m.title,
                  subtitle: m.subtitle,
                }))}
              />
              <VideoAmbient
                posterSrc="/assets/aistudio/unnamed_2a01b9d4.png"
                title="Video Ambient Backdrop"
              >
                <div className="text-white space-y-2">
                  <div className="text-xs font-bold">VideoAmbient + VideoModal</div>
                  <VideoModal
                    title="Ivrqelo Live Session Preview"
                    thumbnailSrc="/assets/aistudio/unnamed_2a01b9d4.png"
                    description="Hands-free dual audio capture with stacked Interviewer and AI Answer cards."
                  />
                </div>
              </VideoAmbient>
            </div>

            <ParallaxLayers
              background={<div className="h-12 bg-gradient-to-r from-[#8C5E3C]/15 to-[#C5A47E]/15 rounded-xl" />}
              foreground={
                <div className="p-4 rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1B1510] space-y-3">
                  <SvgDrawOnScroll />
                  <SvgClipMask>
                    <ScrollImageReveal
                      src="/src/assets/images/hero_interview_candidate_1797136302193.jpg"
                      alt="Scroll image reveal"
                      className="h-32 rounded-xl"
                    />
                  </SvgClipMask>
                </div>
              }
            />

            <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <ArcadePixel label="ARCADE MODE" />
              <RansomNote text="Live Copilot Grounded" />
              <VectorEditorToolbar />
              <div className="w-full sm:w-64">
                <PixelBrushCanvas />
              </div>
            </div>
          </div>
        )}

        {cat === "Cards & Experiments" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <WalletCard
                title="Ivrqelo Unlimited Pass"
                balance="Unlimited"
                tier="All Starter, Pro & Premium unlocked at $0"
              />
              <AppleInvites
                title={primaryLabel}
                subtitle={secondaryLine}
                ctaLabel="Launch Copilot"
                onCta={() => onNavigate("copilot")}
              />
              <AppDownloadStack
                platforms={[
                  { id: "web", name: "Website Only", spec: "Zero Downloads", onClick: () => onNavigate("copilot") },
                  { id: "desktop", name: "Desktop Web", spec: "Chrome · Edge · Safari", onClick: () => onNavigate("copilot") },
                  { id: "mobile", name: "Mobile Web", spec: "Mobile Browsers", onClick: () => onNavigate("copilot") },
                  { id: "widget", name: "Web Widget", spec: "Always-on-Top PiP", onClick: () => onNavigate("copilot") },
                ]}
              />
              <ContributionGraph values={scorecards.map(() => 1)} />
              <MacTerminal
                lines={[
                  `{`,
                  `  "resumes": ${resumes.length},`,
                  `  "jobs": ${jobs.length},`,
                  `  "preparedQAs": ${prep.preparedQAs.length},`,
                  `  "credits": "Unlimited"`,
                  `}`,
                ]}
              />
              <div className="flex flex-wrap items-center gap-4">
                <BreakableVinyl />
                <PeelableSticker />
                <UnlockFaceId unlocked={unlocked} onToggle={() => setUnlocked((p) => !p)} />
                <MusicToggle active={demoToggle} onToggle={() => setDemoToggle((p) => !p)} />
              </div>
            </div>

            <div className="space-y-4">
              <ProductCard
                title="Unlimited Edition"
                subtitle="Full Pro & Premium access"
                price="$0"
                actionLabel="Open Subscription"
                onAction={() => onNavigate("subscription")}
              />
              <ExpandableCards
                cards={[
                  {
                    id: "c1",
                    title: "Auto-Cutoff Detection",
                    subtitle: `${(prep.silenceCutoffMs / 1000).toFixed(1)}s silence window`,
                    body: "Triggers Responder cues right after the interviewer finishes speaking.",
                  },
                  {
                    id: "c2",
                    title: "Resume JSON Context",
                    subtitle: `${resumes.length} resume(s) loaded`,
                    body: "Every cue grounds directly in your extracted structured resume JSON.",
                  },
                ]}
              />
              <Book
                title="Interview Grounding Guide"
                subtitle="4 steps to zero-hesitation answers"
                pages={[
                  "Upload resume PDF, Word, Excel, Slides, or text into structured JSON",
                  "Add Google Search company brief and target job description",
                  "Auto-generate or store word-for-word Prepared Answers & Docs",
                  "Start Listening in Live Copilot or run Voice Mock drills",
                ]}
              />
              <FolderReveal title="Saved Context Overview" subtitle="Live workspace counts">
                <div className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5]">
                  {resumes.length} resumes · {jobs.length} JDs · {prep.preparedQAs.length} prepared answers
                </div>
              </FolderReveal>
              <GlowHoverCards className="p-4 space-y-3 bg-[#FAF7F2] dark:bg-[#1B1510]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <AnimatedAvatarGroup
                    items={[
                      { initials: "IV", label: "Ivrqelo Copilot", color: "bg-[#8C5E3C]" },
                      { initials: "AI", label: "Responder", color: "bg-[#6E492D]" },
                      { initials: "JS", label: "Resume JSON", color: "bg-emerald-600" },
                    ]}
                  />
                  <GitHubStarsAnimation count={resumes.length + scorecards.length} />
                  <FigmaComment author="Coach Hint" note="Use STAR structure with measurable metrics." />
                </div>
                <AnimatedTags
                  tags={["Behavioral", "System Design", "Leadership"]}
                  activeTag="Behavioral"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <UserAccountAvatar name={user.name} email={user.email} />
                  <RichPopover trigger={<button type="button" className="text-xs text-[#8C5E3C] dark:text-[#E5C6A0] underline cursor-pointer">RichPopover</button>}>
                    <div className="text-xs">Grounded workspace state at $0.</div>
                  </RichPopover>
                  <GooeyPopover triggerLabel="GooeyPopover">
                    <div className="text-xs">74 translation &amp; 31 copilot languages enabled.</div>
                  </GooeyPopover>
                  <SocialHoverCard
                    label="SocialHoverCard"
                    title="Platform Support"
                    description="Works with Zoom, Meet, Teams, and WebEx."
                  />
                </div>
                <ExposureSlider
                  label="Overlay Opacity"
                  value={demoSlider}
                  onChange={setDemoSlider}
                />
                <Scrubber value={cardIndex} max={3} onChange={setCardIndex} />
                <SwitchboardCard
                  title="Local Privacy Mode"
                  subtitle="Keep workspace JSON on device"
                  enabled={settings.localPrivacyMode}
                  onToggle={() => onNavigate("account")}
                />
                <EmojiReaction />
                <SocialSelector
                  platforms={["Zoom", "Meet", "Teams", "WebEx"]}
                  selected={social}
                  onSelect={setSocial}
                />
              </GlowHoverCards>

              <InteractiveImageSelector
                items={mediaItems.map((m) => ({
                  id: m.id,
                  label: m.title,
                  src: m.src,
                }))}
                selectedId={selectedGalleryId}
                onSelect={setSelectedGalleryId}
              />
              <PhotoStack
                images={mediaItems.map((m) => ({ src: m.src, alt: m.title }))}
              />
              <ImageMetadataPreview
                src="/assets/aistudio/unnamed_2a01b9d4.png"
                title="Live Session Overlay"
                meta="Stealth · Unlimited"
              />
              <Phototab
                tabs={[
                  { id: "a", label: "Builder" },
                  { id: "b", label: "JSON" },
                ]}
                activeId={cardIndex % 2 === 0 ? "a" : "b"}
                onChange={(id) => setCardIndex(id === "a" ? 0 : 1)}
              />
              <SwapPanel panelKey={cardIndex}>
                <JobListingComponent
                  role={jobs[0]?.role || "Target Role Slot"}
                  company={jobs[0]?.company || "Target Company"}
                  summary={jobs[0]?.description || "Add a job description to see it here."}
                />
              </SwapPanel>
              <CardSwipeDeck
                cards={[
                  { id: "d1", title: "Step 1: Resume JSON", detail: "Parse PDF/Word/Slides/Excel/TXT into JSON." },
                  { id: "d2", title: "Step 2: Live Copilot", detail: "Auto-cutoff triggers AI Answer cards & 74-lang translate." },
                ]}
              />
              <ScrollableCardStack
                cards={[
                  { id: "s1", title: "Unlimited Credits", body: "Zero per-minute limits." },
                  { id: "s2", title: "31 Copilot + 74 Translate", body: "Real-time cross-language cues & voice translation." },
                ]}
              />
              <InfiniteSlider items={["Zoom", "Google Meet", "Microsoft Teams", "WebEx", "Desktop Web", "Mobile Web", "Website Only"]} />
              <PriceFlow amount="$0" period="/ unlimited" />
              <ReviewsCarousel
                items={[
                  {
                    author: user.name.trim() || "Workspace User",
                    role: primaryLabel,
                    quote: "Real-time cues and structured Resume JSON keep answers crisp and natural.",
                  },
                ]}
              />
              <InlineTestimonials
                items={[
                  {
                    name: "Live Copilot Engine",
                    title: "Auto-Cutoff Mode",
                    quote: `Triggers within ${(prep.silenceCutoffMs / 1000).toFixed(1)}s after interviewer pauses.`,
                  },
                  {
                    name: "Voice Mock Stage",
                    title: "Adaptive Practice",
                    quote: "Evaluates Clarity, Technical Depth, STAR Structure, and Role Alignment.",
                  },
                ]}
              />
              <MorphSurface title="MorphSurface Inspector">
                <PowerOffSlide
                  label="Reset Demo State"
                  onConfirm={() => setDemoStep((s) => s + 1)}
                />
              </MorphSurface>
            </div>
          </div>
        )}
      </StageTransition>
    </div>
  );
};
