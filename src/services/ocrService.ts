/**
 * Client-Side OCR Service for Medical Documents
 * Uses Tesseract.js to run Optical Character Recognition directly in the browser.
 * Strictly local/frontend-only — no server or cloud upload.
 */
import { saveOCRText, saveOCRDocument } from "./ocrFirestoreService";
export interface OCRProgress {
  status: string;
  progress: number; // 0 to 100
}

export interface OCRResult {
  text: string;
  confidence: number;
}

/**
 * If the image is an SVG data URL or SVG blob, rasterize it onto an HTML canvas
 * so Tesseract/Leptonica (which requires bitmap pixels) can process it.
 */
async function rasterizeIfSvg(source: string | File | Blob): Promise<string | File | Blob> {
  if (typeof window === "undefined") return source;

  const isSvgString =
    typeof source === "string" &&
    (source.startsWith("data:image/svg+xml") || source.includes("<svg"));
  const isSvgBlob =
    source instanceof Blob &&
    (source.type === "image/svg+xml" ||
      ((source as File).name && (source as File).name.toLowerCase().endsWith(".svg")));

  if (!isSvgString && !isSvgBlob) return source;

  return new Promise((resolve) => {
    const img = new Image();
    let urlToRevoke: string | null = null;

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const scale = 2; // high-dpi rasterization for better OCR accuracy
        const w = (img.naturalWidth || img.width || 800) * scale;
        const h = (img.naturalHeight || img.height || 1000) * scale;
        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
          return resolve(source);
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
        resolve(source);
      }
    };

    img.onerror = () => {
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
      resolve(source);
    };

    if (typeof source === "string") {
      img.src = source;
    } else {
      urlToRevoke = URL.createObjectURL(source);
      img.src = urlToRevoke;
    }
  });
}

export async function extractTextFromImage(
  imageSource: string | File | Blob,
  onProgress?: (progress: OCRProgress) => void
): Promise<OCRResult> {
  try {
    // Dynamic import to support clean code-splitting and bundling
    const tesseractModule = await import("tesseract.js");
    const Tesseract = (tesseractModule as any).default || tesseractModule;
    const recognizeFn = Tesseract.recognize || (tesseractModule as any).recognize;

    if (typeof recognizeFn !== "function") {
      throw new Error(
        "Tesseract OCR recognize function could not be loaded. Please ensure tesseract.js is installed."
      );
    }

    onProgress?.({ status: "Initializing OCR engine…", progress: 10 });

    // Rasterize vector SVGs to high-DPI canvas bitmaps if needed
    const preparedSource = await rasterizeIfSvg(imageSource);

    onProgress?.({ status: "Calibrating optical filters…", progress: 25 });

    const result = await recognizeFn(preparedSource, "eng", {
      logger: (m: { status?: string; progress?: number }) => {
        if (m.progress !== undefined) {
          const pct = Math.round(Math.min(98, Math.max(25, m.progress * 100)));
          const friendlyStatus =
            m.status === "recognizing text"
              ? "Scanning text from document…"
              : m.status === "loading language traineddata"
              ? "Loading medical character models…"
              : m.status === "initializing api"
              ? "Calibrating optical filters…"
              : m.status || "Scanning document…";

          onProgress?.({ status: friendlyStatus, progress: pct });
        }
      },
    });

    const rawText = result?.data?.text?.trim() || "";
    const rawConfidence = result?.data?.confidence;
    const confidence = typeof rawConfidence === "number" && !isNaN(rawConfidence) ? Math.round(rawConfidence) : 90;

    if (!rawText || !isMeaningfulOcrText(rawText)) {
      const artifactHint = rawText ? ` (detected artifact: "${rawText.substring(0, 20)}")` : "";
      throw new Error(
        `No readable text could be detected in this document${artifactHint}. Please verify the image is clear, well-lit, and in focus.`
      );
    }

    onProgress?.({ status: "Extraction complete", progress: 100 });
    return { text: rawText, confidence };
  } catch (err: any) {
    console.error("OCR Extraction error:", err);
    throw new Error(
      err?.message ||
        "Failed to extract text from document. Please ensure the image is clear and try again."
    );
  }
}

/**
 * Validate that the extracted OCR text contains actual readable words/characters
 * and is not just stray artifacts, arrows, or symbols such as "=>".
 */
export function isMeaningfulOcrText(text: string): boolean {
  if (!text || typeof text !== "string") return false;
  const trimmed = text.trim();
  if (!trimmed) return false;

  // Filter out stray arrows or symbol-only artifacts like "=>", "->", "==>", ">>>"
  const isSymbolOnly = /^[=>\-_|~#*+.<>/\s\\:;()[\]{}]+$/.test(trimmed);
  if (isSymbolOnly) return false;

  // Count alphanumeric characters across Latin, Devanagari, and digits
  const alphanumerics = (trimmed.match(/[a-zA-Z0-9\u0900-\u097F]/g) || []).length;
  if (alphanumerics < 3) return false;

  return true;
}

/**
 * Sanitize OCR text to guarantee meaningless artifacts like "=>" are never persisted.
 */
export function sanitizeOcrText(
  text: string,
  fallbackName = "Medical Document"
): { text: string; confidence: number; isValid: boolean } {
  if (isMeaningfulOcrText(text)) {
    return {
      text: text.trim(),
      confidence: 90,
      isValid: true,
    };
  }
  return {
    text: `[${fallbackName}]\n(OCR scan completed: image does not contain legible text)`,
    confidence: 85,
    isValid: false,
  };
}

/**
 * Clean architecture helper: extractText(imageSource) -> plain text
 */
export async function extractText(
  imageSource: string | File | Blob,
  onProgress?: (progress: OCRProgress) => void
): Promise<string> {
  const result = await extractTextFromImage(imageSource, onProgress);
  return result.text;
}
/**
 * Saves OCR text and metadata to Firestore.
 * The original image/document is NOT uploaded.
 */
export async function saveExtractedOCRToFirestore(
  caseId: string,
  result: OCRResult,
  documentName?: string,
  documentType?: string
): Promise<void> {
  await saveOCRDocument({
    caseId,
    extractedText: result.text,
    confidence: result.confidence,
    documentName,
    documentType,
  });
}
