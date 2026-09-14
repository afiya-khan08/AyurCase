import {
  doc,
  setDoc,
  serverTimestamp,
  arrayUnion,
} from "firebase/firestore";
import { db, auth, isFirebaseConfigured } from "../firebase";
import { setActiveCaseId } from "./medicalCaseFirestoreService";
import { getActivePatientId, savePatientOCRDocument } from "./patientHistoryService";

export interface OCRDocumentItem {
  documentName: string;
  documentType: string;
  extractedText: string;
  confidence: number;
  createdAt: string;
}

export interface SaveOCRDocumentParams {
  caseId: string;
  documentName?: string;
  documentType?: string;
  extractedText: string;
  confidence?: number;
  userId?: string;
}

/**
 * Save extracted OCR text and metadata into Cloud Firestore under medicalCases/{caseId}.
 *
 * Uses arrayUnion so new OCR documents are appended to ocrDocuments: [...]
 * Uses { merge: true } so patient, clinical, and transcript data are preserved.
 * Original image files/blobs are NEVER uploaded or stored.
 */
export async function saveOCRDocument(
  params: SaveOCRDocumentParams
): Promise<{ success: boolean; caseId: string; document: OCRDocumentItem }> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const currentUser = auth.currentUser;
  const uid = params.userId || currentUser?.uid;

  if (!uid) {
    throw new Error("Please sign in before saving OCR data to Cloud Firestore.");
  }

  if (!params.caseId || !params.caseId.trim()) {
    throw new Error("Case ID is missing. Cannot save OCR data.");
  }

  if (!params.extractedText || !params.extractedText.trim()) {
    throw new Error("Extracted OCR text is empty. Nothing to save.");
  }

  const cleanCaseId = params.caseId.trim();
  const caseRef = doc(db, "medicalCases", cleanCaseId);

  // Sync active case ID in session storage
  setActiveCaseId(cleanCaseId);

  const docItem: OCRDocumentItem = {
    documentName: params.documentName?.trim() || "Medical Document",
    documentType: params.documentType?.trim() || "Other medical documents",
    extractedText: params.extractedText.trim(),
    confidence:
      typeof params.confidence === "number" && !isNaN(params.confidence)
        ? Math.round(params.confidence)
        : 90,
    createdAt: new Date().toISOString(),
  };

  try {
    await setDoc(
      caseRef,
      {
        caseId: cleanCaseId,
        userId: uid,
        ocrDocuments: arrayUnion(docItem),
        updatedAt: serverTimestamp(),
      },
      {
        merge: true,
      }
    );

    // Also sync to longitudinal patient history if active patient is present
    const activePatientId = getActivePatientId();
    if (activePatientId) {
      savePatientOCRDocument({
        patientId: activePatientId,
        caseId: cleanCaseId,
        documentName: docItem.documentName,
        documentType: docItem.documentType,
        extractedText: docItem.extractedText,
        confidence: docItem.confidence,
        userId: uid,
      }).catch(err => {
        console.warn("[Firestore] Sync OCR to patient history warning:", err);
      });
    }

    console.log(
      `[Firestore] OCR document appended: medicalCases/${cleanCaseId}`
    );

    return {
      success: true,
      caseId: cleanCaseId,
      document: docItem,
    };
  } catch (error: any) {
    console.error("[Firestore] OCR save failed:", error);

    if (error?.code === "permission-denied") {
      throw new Error(
        "Firestore permission denied. Please verify your Firestore security rules allow authenticated writes."
      );
    }
    if (error?.code === "unauthenticated") {
      throw new Error("Firebase authentication expired. Please sign in again.");
    }

    throw new Error(
      `Unable to save OCR text: ${error?.message || "Unknown Firebase error"}`
    );
  }
}

/**
 * Backward-compatible helper that delegates to saveOCRDocument.
 */
export async function saveOCRText(params: {
  caseId: string;
  extractedText: string;
  confidence?: number;
  documentName?: string;
  documentType?: string;
  userId?: string;
}): Promise<void> {
  await saveOCRDocument({
    caseId: params.caseId,
    extractedText: params.extractedText,
    confidence: params.confidence,
    documentName: params.documentName,
    documentType: params.documentType,
    userId: params.userId,
  });
}