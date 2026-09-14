/**
 * Firebase Storage Service for Medical Document OCR and Voice Consultations
 * Uses the existing Firebase project (sih2026-be957).
 * Handles uploads to:
 *   - uploads/ocr/{filename}
 *   - uploads/audio/{filename}
 */

import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage, auth, isFirebaseConfigured } from "../firebase";

export interface StorageUploadResult {
  downloadUrl: string;
  storagePath: string;
  fullPath: string;
  fileName: string;
}

/**
 * Parses and preserves the real Firebase error code and message.
 * Logs full diagnostic information to the browser console.
 */
export function formatFirebaseStorageError(err: any, context = "upload"): Error {
  const code = err?.code || "";
  const rawMessage = err?.message || "";
  const serverResponse = typeof err?.serverResponse === "string" ? err.serverResponse : "";
  const httpStatus = (err as any)?.status_ || (err as any)?.customData?.status;

  // Always log the original Firebase error code, message, and server payload to the browser console
  console.error(`[Firebase Storage ${context}] Original Error:`, {
    code,
    httpStatus,
    message: rawMessage,
    name: err?.name,
    serverResponse,
    customData: err?.customData,
    rawError: err,
  });

  let userMessage = rawMessage;

  if (rawMessage.includes("Firebase is not configured") || code === "app/not-configured") {
    userMessage = "Firebase is not configured.";
  } else if (rawMessage.includes("Please sign in before uploading") || code === "auth/unauthenticated" || code === "storage/unauthenticated" || httpStatus === 401) {
    userMessage = "Please sign in before uploading.";
  } else if (code === "storage/unauthorized" || httpStatus === 403) {
    userMessage = `Storage permission denied (storage/unauthorized): Check storage.rules for write permissions.`;
  } else if (code === "storage/bucket-not-found" || (code === "storage/unknown" && httpStatus === 404)) {
    userMessage = `Firebase Storage bucket not found (HTTP 404). Please open Firebase Console (project: sih2026-be957) > Storage and click "Get Started" to initialize your Cloud Storage bucket.`;
  } else if (code === "storage/object-not-found") {
    userMessage = `File not found (storage/object-not-found).`;
  } else if (code === "storage/retry-limit-exceeded") {
    userMessage = `Operation timed out (storage/retry-limit-exceeded): Network request timed out.`;
  } else if (code === "storage/canceled") {
    userMessage = `Storage upload was canceled (storage/canceled).`;
  } else if (code === "storage/invalid-checksum") {
    userMessage = `File corrupted during upload (storage/invalid-checksum).`;
  } else if (code === "storage/unknown") {
    if (serverResponse.includes("404") || rawMessage.includes("404") || rawMessage.includes("Not Found")) {
      userMessage = `Firebase Storage bucket not found (HTTP 404). Please open Firebase Console (project: sih2026-be957) > Storage and click "Get Started" to initialize your Cloud Storage bucket.`;
    } else {
      userMessage = `Firebase Storage unknown error (storage/unknown): ${rawMessage || "Check browser console for raw error payload."}`;
    }
  } else if (rawMessage.includes("Failed to fetch") || rawMessage.includes("network")) {
    userMessage = `Network error connecting to Firebase Storage. Check internet connection and CORS settings.`;
  }

  const customErr = new Error(userMessage);
  (customErr as any).code = code;
  (customErr as any).originalError = err;
  return customErr;
}

/**
 * Generate a collision-resistant, sanitized filename
 */
export function generateSafeFilename(originalName: string, prefix = ""): string {
  const ext = originalName.includes(".") ? originalName.split(".").pop()!.toLowerCase() : "bin";
  const base = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .substring(0, 30);
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const safePrefix = prefix ? `${prefix}_` : "";
  return `${safePrefix}${timestamp}_${randomSuffix}_${base || "file"}.${ext}`;
}

/**
 * Converts a data: URI or SVG data: string into a standard Blob
 */
export function dataUriToBlob(dataUri: string): Blob {
  if (dataUri.startsWith("data:image/svg+xml")) {
    const parts = dataUri.split(",");
    const svgContent = parts[1] ? decodeURIComponent(parts[1]) : "";
    return new Blob([svgContent], { type: "image/svg+xml" });
  }

  const parts = dataUri.split(",");
  const mime = parts[0]?.match(/:(.*?);/)?.[1] || "image/png";
  const base64 = parts[1] || "";
  const binary = atob(base64);
  const len = binary.length;
  const buffer = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    buffer[i] = binary.charCodeAt(i);
  }
  return new Blob([buffer], { type: mime });
}

/**
 * Upload an OCR document to Firebase Storage under uploads/ocr/
 * Uses direct uploadBytes and resolves with getDownloadURL.
 */
export async function uploadOcrDocument(
  fileOrBlob: File | Blob,
  originalName = "medical_document.png",
  onProgress?: (pct: number) => void
): Promise<StorageUploadResult> {
  const safeName = generateSafeFilename(originalName, "ocr");
  const storagePath = `uploads/ocr/${safeName}`;
  const storageRef = ref(storage, storagePath);

  const contentType =
    fileOrBlob.type ||
    (safeName.endsWith(".svg")
      ? "image/svg+xml"
      : safeName.endsWith(".png")
      ? "image/png"
      : "image/jpeg");

  onProgress?.(10);

  try {
    const snapshot = await uploadBytes(storageRef, fileOrBlob, {
      contentType,
      customMetadata: {
        uploadedAt: new Date().toISOString(),
        module: "medical-ocr",
        originalName,
      },
    });

    onProgress?.(80);
    const downloadUrl = await getDownloadURL(snapshot.ref);
    onProgress?.(100);

    return {
      downloadUrl,
      storagePath,
      fullPath: snapshot.ref.fullPath,
      fileName: safeName,
    };
  } catch (err: any) {
    throw formatFirebaseStorageError(err, `OCR Upload (${storagePath})`);
  }
}

/**
 * Upload an original Patient Portal document (Image or PDF) to Firebase Cloud Storage.
 * Target path: patientDocuments/{userId}/{patientId}/{safeFileName}
 */
export async function uploadPatientDocumentFile(
  file: File,
  patientId: string,
  userId?: string,
  onProgress?: (pct: number) => void
): Promise<StorageUploadResult> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const currentUid = userId || auth.currentUser?.uid || "unassigned_patient";
  const cleanUid = currentUid.replace(/[^a-zA-Z0-9_-]/g, "_");
  const cleanPid = (patientId || "general").replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeName = generateSafeFilename(file.name, "patient");
  const storagePath = `patientDocuments/${cleanUid}/${cleanPid}/${safeName}`;
  const storageRef = ref(storage, storagePath);

  const contentType =
    file.type ||
    (file.name.toLowerCase().endsWith(".pdf")
      ? "application/pdf"
      : file.name.toLowerCase().endsWith(".png")
      ? "image/png"
      : file.name.toLowerCase().endsWith(".jpg") || file.name.toLowerCase().endsWith(".jpeg")
      ? "image/jpeg"
      : "application/octet-stream");

  onProgress?.(15);

  try {
    const snapshot = await uploadBytes(storageRef, file, {
      contentType,
      customMetadata: {
        uploadedAt: new Date().toISOString(),
        module: "patient-portal-docs",
        patientId: cleanPid,
        userId: cleanUid,
        originalName: file.name,
      },
    });

    onProgress?.(85);
    const downloadUrl = await getDownloadURL(snapshot.ref);
    onProgress?.(100);

    return {
      downloadUrl,
      storagePath,
      fullPath: snapshot.ref.fullPath,
      fileName: file.name,
    };
  } catch (err: any) {
    throw formatFirebaseStorageError(err, `Patient Document Upload (${storagePath})`);
  }
}

