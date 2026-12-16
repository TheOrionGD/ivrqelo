// Real-time 16kHz PCM microphone capture and 24kHz gapless PCM playback engine
// Designed for Gemini Live API (`gemini-4-live` and `gemini-4-live-translate`).

export function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToPcm16Float32(base64: string): {
  float32: Float32Array;
  rms: number;
} {
  const binary = atob(base64);
  const byteLength = binary.length - (binary.length % 2);
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  let sumSq = 0;
  for (let i = 0; i < int16.length; i++) {
    const val = int16[i] / 32768;
    float32[i] = val;
    sumSq += val * val;
  }
  const rms = int16.length > 0 ? Math.sqrt(sumSq / int16.length) : 0;
  return { float32, rms };
}

export interface LivePcmCallbacks {
  onMicPcmBase64?: (base64: string, level: number) => void;
  onOutputLevel?: (level: number, isPlaying: boolean) => void;
  onError?: (err: Error) => void;
}

export class LivePcmAudioEngine {
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private callbacks: LivePcmCallbacks;
  private closed = false;
  private mutedOutput = false;

  constructor(callbacks: LivePcmCallbacks = {}) {
    this.callbacks = callbacks;
  }

  public setMutedOutput(muted: boolean) {
    this.mutedOutput = muted;
    if (muted) {
      this.interruptPlayback();
    }
  }

  public async startCapture(existingStream?: MediaStream): Promise<void> {
    if (this.closed) return;
    try {
      const stream =
        existingStream ||
        (await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        }));
      this.stream = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      this.inputCtx = inputCtx;
      if (inputCtx.state === "suspended") {
        await inputCtx.resume();
      }

      const sourceNode = inputCtx.createMediaStreamSource(stream);
      this.sourceNode = sourceNode;
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      this.processor = processor;

      // Silent sink avoids feedback loops while keeping onaudioprocess active
      const zeroGain = inputCtx.createGain();
      zeroGain.gain.value = 0;
      sourceNode.connect(processor);
      processor.connect(zeroGain);
      zeroGain.connect(inputCtx.destination);

      processor.onaudioprocess = (event) => {
        if (this.closed) return;
        const samples = event.inputBuffer.getChannelData(0);
        let sumSq = 0;
        for (let i = 0; i < samples.length; i++) {
          sumSq += samples[i] * samples[i];
        }
        const rms = Math.sqrt(sumSq / Math.max(1, samples.length));
        const level = Math.min(100, Math.round(rms * 380));
        const b64 = float32ToPcm16Base64(samples);
        this.callbacks.onMicPcmBase64?.(b64, level);
      };

      this.ensureOutputContext();
    } catch (err) {
      const error =
        err instanceof Error
          ? err
          : new Error("Unable to initialize 16kHz microphone capture.");
      this.callbacks.onError?.(error);
      throw error;
    }
  }

  private ensureOutputContext(): AudioContext {
    if (!this.outputCtx) {
      this.outputCtx = new AudioContext({ sampleRate: 24000 });
    }
    if (this.outputCtx.state === "suspended") {
      this.outputCtx.resume().catch(() => undefined);
    }
    return this.outputCtx;
  }

  public enqueuePcm24k(base64: string) {
    if (this.closed || this.mutedOutput || !base64) return;
    const ctx = this.ensureOutputContext();
    const { float32, rms } = base64ToPcm16Float32(base64);
    if (float32.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.015;
    }

    const startAt = this.nextStartTime;
    this.nextStartTime += audioBuffer.duration;

    this.activeSources.add(source);
    const outLevel = Math.min(100, Math.round(rms * 320));
    this.callbacks.onOutputLevel?.(outLevel, true);

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && !this.closed) {
        this.callbacks.onOutputLevel?.(0, false);
      }
    };

    source.start(startAt);
  }

  public interruptPlayback() {
    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // ignore stopped nodes
      }
    }
    this.activeSources.clear();
    this.nextStartTime = this.outputCtx ? this.outputCtx.currentTime : 0;
    this.callbacks.onOutputLevel?.(0, false);
  }

  public stop() {
    this.closed = true;
    this.interruptPlayback();
    if (this.processor) {
      this.processor.onaudioprocess = null;
      try {
        this.processor.disconnect();
      } catch {
        // ignore
      }
      this.processor = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // ignore
      }
      this.sourceNode = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.inputCtx) {
      this.inputCtx.close().catch(() => undefined);
      this.inputCtx = null;
    }
    if (this.outputCtx) {
      this.outputCtx.close().catch(() => undefined);
      this.outputCtx = null;
    }
  }
}
