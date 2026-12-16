import { apiUrl } from "./apiClient";
import { base64ToPcm16Float32 } from "./liveAudio";

type AudioContextWithSinkId = AudioContext & {
  setSinkId?: (sinkId: string) => Promise<void>;
  sinkId?: string | { type: string };
};

type HTMLAudioElementWithSinkId = HTMLAudioElement & {
  setSinkId?: (sinkId: string) => Promise<void>;
};

export interface RecentSpokenItem {
  text: string;
  at: number;
}

/**
 * Strips Markdown formatting and standalone Cue section labels so streaming TTS
 * reads cleanly like first-person spoken interview prose.
 */
export function stripMarkdownForSpeech(markdown: string): string {
  return markdown
    .replace(/\r/g, "")
    .replace(/^\s*\*\*(?:Direct Answer|Key Talking Points|Project\s*\/\s*Resume Proof)\*\*\s*$/gim, "")
    .replace(/^\s*#{1,6}\s+(?:Direct Answer|Key Talking Points|Project\s*\/\s*Resume Proof)\s*$/gim, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/[*_~>#]/g, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Extracts incremental speakable segments from raw streaming Markdown without waiting
 * for the full LLM response to complete.
 */
export function extractSpeakableSegments(
  rawMarkdown: string,
  flushedOffset: number,
  isFinal: boolean,
  hasSpokenFirstSegment: boolean
): { segments: string[]; nextOffset: number } {
  const segments: string[] = [];
  let cursor = flushedOffset;

  while (cursor < rawMarkdown.length) {
    const remaining = rawMarkdown.slice(cursor);

    if (isFinal) {
      const cleaned = stripMarkdownForSpeech(remaining);
      if (cleaned && /[\p{L}\p{N}]/u.test(cleaned)) {
        segments.push(cleaned);
      }
      cursor = rawMarkdown.length;
      break;
    }

    // Look for natural sentence ending in the raw buffer
    const sentenceMatch = /[.!?。！？](?=\s|$)|\n/.exec(remaining);
    const minSliceLen = hasSpokenFirstSegment || segments.length > 0 ? 34 : 22;

    if (sentenceMatch && sentenceMatch.index >= minSliceLen) {
      const endPos = cursor + sentenceMatch.index + sentenceMatch[0].length;
      const rawSlice = rawMarkdown.slice(cursor, endPos);
      const cleaned = stripMarkdownForSpeech(rawSlice);
      cursor = endPos;
      if (cleaned && /[\p{L}\p{N}]/u.test(cleaned)) {
        segments.push(cleaned);
      }
      continue;
    }

    // If first sentence is long, break early at a clause boundary so voice starts fast
    const clauseThreshold = hasSpokenFirstSegment || segments.length > 0 ? 150 : 75;
    if (remaining.length >= clauseThreshold) {
      const searchWindow = remaining.slice(0, clauseThreshold + 30);
      const commaIdx = Math.max(
        searchWindow.lastIndexOf(", "),
        searchWindow.lastIndexOf("; "),
        searchWindow.lastIndexOf(" — "),
        searchWindow.lastIndexOf(" - ")
      );
      if (commaIdx >= 36) {
        const endPos = cursor + commaIdx + 2;
        const rawSlice = rawMarkdown.slice(cursor, endPos);
        const cleaned = stripMarkdownForSpeech(rawSlice);
        cursor = endPos;
        if (cleaned && /[\p{L}\p{N}]/u.test(cleaned)) {
          segments.push(cleaned);
        }
        continue;
      }
    }

    // Wait for more tokens unless there's a standalone header line we can skip immediately
    if (sentenceMatch && sentenceMatch.index < minSliceLen) {
      const rawSlice = rawMarkdown.slice(cursor, cursor + sentenceMatch.index + 1);
      const cleaned = stripMarkdownForSpeech(rawSlice);
      if (!cleaned) {
        cursor += sentenceMatch.index + 1;
        continue;
      }
    }
    break;
  }

  return { segments, nextOffset: cursor };
}

/**
 * Prevents acoustic bleed / self-transcription feedback loops by checking if a
 * recognized transcript closely mirrors recently spoken AI TTS audio.
 */
export function isEchoOfRecentSpeech(
  candidateTranscript: string,
  recentSpoken: RecentSpokenItem[],
  nowMs = Date.now()
): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();

  const incoming = norm(candidateTranscript);
  if (!incoming) return false;

  const incomingWords = incoming.split(" ").filter((w) => w.length >= 2);
  if (incomingWords.length < 3) return false;

  const activeItems = recentSpoken.filter((item) => nowMs - item.at <= 20000);
  if (activeItems.length === 0) return false;

  const combinedSpoken = norm(activeItems.map((i) => i.text).join(" "));
  if (incoming.length >= 16 && combinedSpoken.includes(incoming)) {
    return true;
  }

  const spokenWordSet = new Set(combinedSpoken.split(" ").filter((w) => w.length >= 2));
  let matched = 0;
  for (const w of incomingWords) {
    if (spokenWordSet.has(w)) matched += 1;
  }
  const ratio = matched / incomingWords.length;
  return incomingWords.length >= 4 && ratio >= 0.62;
}

export interface StreamingTtsCallbacks {
  onSpeakingChange?: (speaking: boolean, currentPhrase?: string) => void;
  onOutputLevel?: (level: number) => void;
  onSpokenSegment?: (text: string) => void;
  onSinkWarning?: (warning: string | null) => void;
  onError?: (errorMessage: string) => void;
}

interface TtsSegmentJob {
  seq: number;
  text: string;
  voiceName: string;
  language: string;
  chunks: string[];
  done: boolean;
  failed: boolean;
  abortController: AbortController;
  startedFetch: boolean;
  notifyWaiter?: () => void;
}

/**
 * Isolated 24kHz PCM streaming TTS player designed strictly for the output channel.
 * Never shares AudioContext or MediaStream nodes with microphone / interviewer capture.
 */
export class StreamingTtsPlayer {
  private outputCtx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;
  private bridgeAudioEl: HTMLAudioElement | null = null;
  private outputDeviceId = "";
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private muted = false;
  private closed = false;

  private generationId = 0;
  private jobs: TtsSegmentJob[] = [];
  private nextSeq = 0;
  private pumpRunning = false;
  private callbacks: StreamingTtsCallbacks;

  constructor(callbacks: StreamingTtsCallbacks = {}) {
    this.callbacks = callbacks;
  }

  public isSinkSelectionSupported(): boolean {
    if (typeof window === "undefined") return false;
    const ctxProto = (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)?.prototype as
      | AudioContextWithSinkId
      | undefined;
    if (ctxProto && typeof ctxProto.setSinkId === "function") return true;
    const audioEl = document.createElement("audio") as HTMLAudioElementWithSinkId;
    return typeof audioEl.setSinkId === "function";
  }

  private ensureOutputGraph(): AudioContext {
    if (!this.outputCtx) {
      const ctx = new AudioContext({ sampleRate: 24000 });
      this.outputCtx = ctx;

      const gain = ctx.createGain();
      gain.gain.value = this.muted ? 0 : 1;
      this.gainNode = gain;

      const ctxWithSink = ctx as AudioContextWithSinkId;
      if (typeof ctxWithSink.setSinkId === "function") {
        gain.connect(ctx.destination);
      } else {
        // Fallback routing via MediaStreamDestination -> HTMLAudioElement for browsers
        // exposing HTMLMediaElement.setSinkId but not AudioContext.setSinkId
        const audioEl = document.createElement("audio") as HTMLAudioElementWithSinkId;
        if (typeof audioEl.setSinkId === "function") {
          const dest = ctx.createMediaStreamDestination();
          gain.connect(dest);
          audioEl.srcObject = dest.stream;
          audioEl.autoplay = true;
          this.mediaDest = dest;
          this.bridgeAudioEl = audioEl;
          audioEl.play().catch(() => undefined);
        } else {
          gain.connect(ctx.destination);
        }
      }

      if (this.outputDeviceId) {
        void this.applySinkId(this.outputDeviceId);
      }
    }

    if (this.outputCtx.state === "suspended") {
      this.outputCtx.resume().catch(() => undefined);
    }
    return this.outputCtx;
  }

  public unlockAudio(): void {
    if (this.closed) return;
    const ctx = this.ensureOutputGraph();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => undefined);
    }
    if (this.bridgeAudioEl && this.bridgeAudioEl.paused) {
      this.bridgeAudioEl.play().catch(() => undefined);
    }
  }

  public async setOutputDevice(deviceId: string): Promise<void> {
    this.outputDeviceId = deviceId || "";
    if (!this.outputCtx) return;
    await this.applySinkId(this.outputDeviceId);
  }

  private async applySinkId(deviceId: string): Promise<void> {
    if (!this.outputCtx) return;
    const ctxWithSink = this.outputCtx as AudioContextWithSinkId;
    const audioEl = this.bridgeAudioEl as HTMLAudioElementWithSinkId | null;

    try {
      if (typeof ctxWithSink.setSinkId === "function") {
        await ctxWithSink.setSinkId(deviceId || "");
        this.callbacks.onSinkWarning?.(null);
        return;
      }
      if (audioEl && typeof audioEl.setSinkId === "function") {
        await audioEl.setSinkId(deviceId || "");
        this.callbacks.onSinkWarning?.(null);
        return;
      }
      if (deviceId) {
        this.callbacks.onSinkWarning?.(
          "This browser routes audio through your system default output device."
        );
      }
    } catch {
      // Fallback safely to default output without interrupting active speech or capture
      this.outputDeviceId = "";
      try {
        if (typeof ctxWithSink.setSinkId === "function") {
          await ctxWithSink.setSinkId("");
        } else if (audioEl && typeof audioEl.setSinkId === "function") {
          await audioEl.setSinkId("");
        }
      } catch {
        // ignore fallback error
      }
      this.callbacks.onSinkWarning?.(
        "Selected audio output disconnected or unavailable — using system default output."
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.gainNode && this.outputCtx) {
      this.gainNode.gain.setValueAtTime(muted ? 0 : 1, this.outputCtx.currentTime);
    }
    if (muted) {
      this.interrupt();
    }
  }

  public enqueueSegment(text: string, voiceName: string, language: string): void {
    if (this.closed || this.muted) return;
    const clean = text.trim();
    if (!clean) return;

    this.unlockAudio();

    const job: TtsSegmentJob = {
      seq: this.nextSeq++,
      text: clean,
      voiceName,
      language,
      chunks: [],
      done: false,
      failed: false,
      abortController: new AbortController(),
      startedFetch: false,
    };

    this.jobs.push(job);
    this.callbacks.onSpokenSegment?.(clean);

    // Start pipelining immediately (up to 2 concurrent lookahead streams for zero inter-sentence gap)
    this.schedulePrefetch(this.generationId);
    if (!this.pumpRunning) {
      void this.runPlaybackPump(this.generationId);
    }
  }

  private schedulePrefetch(genId: number): void {
    if (genId !== this.generationId || this.closed || this.muted) return;
    const activeFetches = this.jobs.filter((j) => j.startedFetch && !j.done && !j.failed).length;
    if (activeFetches >= 2) return;

    const nextToFetch = this.jobs.find((j) => !j.startedFetch && !j.done && !j.failed);
    if (nextToFetch) {
      nextToFetch.startedFetch = true;
      void this.fetchSegmentStream(nextToFetch, genId);
      if (activeFetches + 1 < 2) {
        this.schedulePrefetch(genId);
      }
    }
  }

  private async fetchSegmentStream(job: TtsSegmentJob, genId: number): Promise<void> {
    try {
      const res = await fetch(apiUrl("/api/tts/stream"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: job.text,
          voiceName: job.voiceName,
          language: job.language,
        }),
        signal: job.abortController.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error("Streaming speech synthesis failed.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        if (genId !== this.generationId || this.closed) break;
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const ev of events) {
          if (!ev.startsWith("data: ")) continue;
          const payload = JSON.parse(ev.slice(6)) as {
            pcm24k?: string;
            done?: boolean;
            error?: string;
          };
          if (payload.error) {
            throw new Error(payload.error);
          }
          if (payload.pcm24k) {
            job.chunks.push(payload.pcm24k);
            job.notifyWaiter?.();
          }
          if (payload.done) {
            job.done = true;
            job.notifyWaiter?.();
          }
        }
      }

      job.done = true;
      job.notifyWaiter?.();
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        job.done = true;
        job.failed = true;
        job.notifyWaiter?.();
        return;
      }
      job.failed = true;
      job.done = true;
      job.notifyWaiter?.();
      if (genId === this.generationId) {
        this.callbacks.onError?.(
          err instanceof Error ? err.message : "Speech streaming error."
        );
      }
    } finally {
      if (genId === this.generationId) {
        this.schedulePrefetch(genId);
      }
    }
  }

  private async runPlaybackPump(genId: number): Promise<void> {
    if (this.pumpRunning) return;
    this.pumpRunning = true;

    try {
      while (genId === this.generationId && !this.closed && !this.muted) {
        const job = this.jobs.shift();
        if (!job) break;

        this.callbacks.onSpeakingChange?.(true, job.text);

        let chunkIdx = 0;
        while (genId === this.generationId && !this.closed && !this.muted) {
          if (chunkIdx < job.chunks.length) {
            this.schedulePcm24k(job.chunks[chunkIdx]);
            chunkIdx += 1;
            continue;
          }
          if (job.done) break;

          await new Promise<void>((resolve) => {
            job.notifyWaiter = resolve;
          });
          job.notifyWaiter = undefined;
        }
      }
    } finally {
      this.pumpRunning = false;
      if (this.activeSources.size === 0 && genId === this.generationId) {
        this.callbacks.onSpeakingChange?.(false);
        this.callbacks.onOutputLevel?.(0);
      }
    }
  }

  private schedulePcm24k(base64: string): void {
    if (this.closed || this.muted || !base64) return;
    const ctx = this.ensureOutputGraph();
    const { float32, rms } = base64ToPcm16Float32(base64);
    if (float32.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.gainNode || ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.015;
    }

    const startAt = this.nextStartTime;
    this.nextStartTime += audioBuffer.duration;

    this.activeSources.add(source);
    this.callbacks.onOutputLevel?.(Math.min(100, Math.round(rms * 320)));
    this.callbacks.onSpeakingChange?.(true);

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && this.jobs.length === 0 && !this.pumpRunning && !this.closed) {
        this.callbacks.onOutputLevel?.(0);
        this.callbacks.onSpeakingChange?.(false);
      }
    };

    source.start(startAt);
  }

  public interrupt(): void {
    this.generationId += 1;
    for (const job of this.jobs) {
      try {
        job.abortController.abort();
      } catch {
        // ignore
      }
      job.done = true;
      job.notifyWaiter?.();
    }
    this.jobs = [];
    this.pumpRunning = false;

    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // ignore
      }
    }
    this.activeSources.clear();
    this.nextStartTime = this.outputCtx ? this.outputCtx.currentTime : 0;
    this.callbacks.onOutputLevel?.(0);
    this.callbacks.onSpeakingChange?.(false);
  }

  public dispose(): void {
    this.closed = true;
    this.interrupt();
    if (this.bridgeAudioEl) {
      this.bridgeAudioEl.pause();
      this.bridgeAudioEl.srcObject = null;
      this.bridgeAudioEl = null;
    }
    this.mediaDest = null;
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // ignore
      }
      this.gainNode = null;
    }
    if (this.outputCtx) {
      this.outputCtx.close().catch(() => undefined);
      this.outputCtx = null;
    }
  }
}
