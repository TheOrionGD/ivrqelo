import { apiUrl } from "./apiClient";

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read audio buffer."));
      }
    };
    reader.onerror = () => reject(new Error("Audio encoding error."));
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudioBlob(
  blob: Blob,
  speakerRole: "interviewer" | "candidate",
  language = "English"
): Promise<string> {
  const base64 = await blobToBase64(blob);
  const res = await fetch(apiUrl("/api/transcribe"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      audioBase64: base64,
      mimeType: blob.type || "audio/webm",
      speakerRole,
      language,
    }),
  });
  const data = (await res.json()) as { text?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error || "Transcription failed.");
  }
  return (data.text || "").trim();
}
