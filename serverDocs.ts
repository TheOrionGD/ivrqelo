import mammoth from "mammoth";
import * as XLSX from "xlsx";
import JSZip from "jszip";

export interface ExtractedBinaryDoc {
  extractedText: string;
  useInlineData: boolean;
  resolvedMimeType: string;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export async function extractDocumentContent(params: {
  fileBase64?: string;
  mimeType?: string;
  rawText?: string;
  fileName?: string;
}): Promise<ExtractedBinaryDoc> {
  const { fileBase64, mimeType = "", rawText = "", fileName = "" } = params;
  const lower = fileName.toLowerCase();

  if (rawText.trim()) {
    return {
      extractedText: rawText.slice(0, 60000),
      useInlineData: false,
      resolvedMimeType: mimeType || "text/plain",
    };
  }

  if (!fileBase64) {
    return {
      extractedText: "",
      useInlineData: false,
      resolvedMimeType: mimeType || "application/octet-stream",
    };
  }

  const cleanBase64 = fileBase64.includes(",")
    ? fileBase64.split(",")[1]
    : fileBase64;
  const buffer = Buffer.from(cleanBase64, "base64");

  // Word (.docx)
  if (
    lower.endsWith(".docx") ||
    mimeType.includes("wordprocessingml.document")
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return {
      extractedText: (result.value || "").trim().slice(0, 60000),
      useInlineData: false,
      resolvedMimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  }

  // Excel (.xlsx, .xls, .csv, .ods)
  if (
    lower.endsWith(".xlsx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".csv") ||
    mimeType.includes("spreadsheetml") ||
    mimeType.includes("ms-excel") ||
    mimeType === "text/csv"
  ) {
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetsText = workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
      return `=== Sheet: ${sheetName} ===\n${csv}`;
    }).join("\n\n");
    return {
      extractedText: sheetsText.trim().slice(0, 60000),
      useInlineData: false,
      resolvedMimeType:
        mimeType ||
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    };
  }

  // PowerPoint Slides (.pptx)
  if (
    lower.endsWith(".pptx") ||
    mimeType.includes("presentationml.presentation")
  ) {
    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
        return na - nb;
      });

    const slidesOutput: string[] = [];
    for (const slidePath of slideFiles) {
      const xml = await zip.files[slidePath].async("string");
      const matches = Array.from(xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)).map(
        (m) => decodeXmlEntities(m[1])
      );
      const slideNum = slidePath.match(/slide(\d+)\.xml/i)?.[1] || "?";
      const text = matches.join(" ").replace(/\s+/g, " ").trim();
      if (text) {
        slidesOutput.push(`=== Slide ${slideNum} ===\n${text}`);
      }
    }

    return {
      extractedText: slidesOutput.join("\n\n").slice(0, 60000),
      useInlineData: false,
      resolvedMimeType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    };
  }

  // Plain text / Markdown / JSON / Code
  if (
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    lower.endsWith(".json") ||
    mimeType.startsWith("text/")
  ) {
    return {
      extractedText: buffer.toString("utf-8").slice(0, 60000),
      useInlineData: false,
      resolvedMimeType: mimeType || "text/plain",
    };
  }

  // PDF or Images -> send directly to Gemini multimodal inlineData
  const resolvedMimeType =
    mimeType ||
    (lower.endsWith(".pdf")
      ? "application/pdf"
      : lower.endsWith(".png")
      ? "image/png"
      : lower.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg");

  return {
    extractedText: "",
    useInlineData: true,
    resolvedMimeType,
  };
}
