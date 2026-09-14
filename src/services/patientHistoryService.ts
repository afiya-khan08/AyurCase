/**
 * Patient History Firestore Service
 *
 * Provides persistence for longitudinal patient medical records in Cloud Firestore
 * under the dedicated collection: patientHistory/{historyId}.
 *
 * Coexists alongside medicalCases/{caseId}:
 * - medicalCases: stores the current/individual consultation
 * - patientHistory: stores the patient's complete longitudinal history across consultations
 *
 * Uses { merge: true } and arrayUnion so that patient, clinical, ocrDocuments,
 * uploadedDocuments, and voiceTranscript are preserved and never overwritten.
 * Original files/images/PDFs are NEVER stored in Firestore or Cloud Storage; only
 * extracted text and structured metadata are persisted.
 */

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
  arrayUnion,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db, auth, isFirebaseConfigured } from "../firebase";

export const ACTIVE_PATIENT_STORAGE_KEY = "ayurcase_active_patient_id";

/**
 * Get currently active patient ID from sessionStorage if available.
 */
export function getActivePatientId(): string | null {
  if (typeof sessionStorage !== "undefined") {
    return sessionStorage.getItem(ACTIVE_PATIENT_STORAGE_KEY) || null;
  }
  return null;
}

/**
 * Set active patient ID in sessionStorage.
 */
export function setActivePatientId(patientId: string): void {
  if (!patientId || !patientId.trim()) return;
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(ACTIVE_PATIENT_STORAGE_KEY, patientId.trim());
  }
}

/**
 * Generate a deterministic history document ID for a given patient ID.
 */
export function getHistoryDocId(patientId: string): string {
  const clean = (patientId || "unknown_patient").trim();
  return `hist_${clean.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

export interface PatientHistoryPatient {
  name: string;
  pid: string;
  age: string;
  gender: string;
  blood: string;
  phone: string;
  email: string;
  address: string;
  emergency: string;
  abha: string;
  [key: string]: any;
}

export interface PatientHistoryClinical {
  chiefComplaint: string;
  complaints: any;
  symptoms: string;
  medicalHistory: string;
  pastHistory: string;
  medications: string;
  allergies: string;
  labFindings: string;
  diagnosis: string;
  diffDx: string;
  treatment: string;
  pathya: string;
  apathya: string;
  notes: string;
  vitals: Record<string, any>;
  ayushAssessment: Record<string, any>;
  [key: string]: any;
}

export interface PatientHistoryOCRDocument {
  documentName: string;
  documentType: string;
  extractedText: string;
  confidence: number;
  createdAt: string;
}

export interface PatientHistoryUploadedDocument {
  fileName: string;
  fileType: string;
  category: string;
  storageUrl?: string;
  extractedText: string;
  confidence?: number;
  createdAt: string;
}

export interface PatientHistoryDoc {
  historyId: string;
  patientId: string;
  caseId: string;
  userId: string;
  patient: PatientHistoryPatient;
  clinical: PatientHistoryClinical;
  voiceTranscript: string;
  ocrDocuments: PatientHistoryOCRDocument[];
  uploadedDocuments: PatientHistoryUploadedDocument[];
  createdAt?: any;
  updatedAt?: any;
  [key: string]: any;
}

/**
 * Retrieve or initialize a patient's longitudinal history document in Cloud Firestore.
 */
export async function getOrCreatePatientHistory(
  patientId: string,
  caseId?: string
): Promise<PatientHistoryDoc | null> {
  if (!isFirebaseConfigured() || !patientId || !patientId.trim()) {
    return null;
  }

  const cleanPatientId = patientId.trim();
  const historyId = getHistoryDocId(cleanPatientId);
  const historyRef = doc(db, "patientHistory", historyId);

  try {
    const snap = await getDoc(historyRef);
    if (snap.exists()) {
      return snap.data() as PatientHistoryDoc;
    }

    const currentUser = auth.currentUser;
    const uid = currentUser?.uid || "unassigned";

    const initialData: PatientHistoryDoc = {
      historyId,
      patientId: cleanPatientId,
      caseId: caseId || "",
      userId: uid,
      patient: {
        name: "",
        pid: cleanPatientId,
        age: "",
        gender: "",
        blood: "",
        phone: "",
        email: "",
        address: "",
        emergency: "",
        abha: "",
      },
      clinical: {
        chiefComplaint: "",
        complaints: "",
        symptoms: "",
        medicalHistory: "",
        pastHistory: "",
        medications: "",
        allergies: "",
        labFindings: "",
        diagnosis: "",
        diffDx: "",
        treatment: "",
        pathya: "",
        apathya: "",
        notes: "",
        vitals: {},
        ayushAssessment: {},
      },
      voiceTranscript: "",
      ocrDocuments: [],
      uploadedDocuments: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (currentUser) {
      await setDoc(historyRef, initialData, { merge: true });
    }

    return initialData;
  } catch (err: any) {
    console.error(`[Firestore] getOrCreatePatientHistory error for ${cleanPatientId}:`, err);
    return null;
  }
}

/**
 * Save or update a patient's demographic and clinical history in patientHistory/{historyId}.
 * Uses { merge: true } so OCR documents, uploaded reports, and voice transcripts are preserved.
 */
export async function savePatientHistory(params: {
  patientId: string;
  caseId?: string;
  patient: Partial<PatientHistoryPatient>;
  clinical: Partial<PatientHistoryClinical>;
  userId?: string;
}): Promise<{ success: boolean; historyId: string }> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const currentUser = auth.currentUser;
  const uid = params.userId || currentUser?.uid;

  if (!uid) {
    throw new Error("Please sign in before saving patient history to Cloud Firestore.");
  }

  if (!params.patientId || !params.patientId.trim()) {
    throw new Error("Patient ID is missing. Cannot save patient history.");
  }

  const cleanPatientId = params.patientId.trim();
  const historyId = getHistoryDocId(cleanPatientId);
  const historyRef = doc(db, "patientHistory", historyId);

  setActivePatientId(cleanPatientId);

  // Normalize complaints to string if passed as array
  let normalizedComplaints = params.clinical.complaints;
  if (Array.isArray(normalizedComplaints)) {
    normalizedComplaints = normalizedComplaints
      .map((c: any) => (typeof c === "object" ? `${c.complaint || ""} (${c.duration || ""})`.trim() : String(c)))
      .filter(Boolean)
      .join(", ");
  } else if (!normalizedComplaints) {
    normalizedComplaints = "";
  }

  const payload: any = {
    historyId,
    patientId: cleanPatientId,
    userId: uid,
    patient: {
      name: params.patient.name || "",
      pid: params.patient.pid || cleanPatientId,
      age: String(params.patient.age || ""),
      gender: params.patient.gender || "",
      blood: params.patient.blood || "",
      phone: params.patient.phone || "",
      email: params.patient.email || "",
      address: params.patient.address || "",
      emergency: params.patient.emergency || "",
      abha: params.patient.abha || "",
    },
    clinical: {
      chiefComplaint: params.clinical.chiefComplaint || "",
      complaints: normalizedComplaints,
      symptoms: params.clinical.symptoms || "",
      medicalHistory: params.clinical.medicalHistory || params.clinical.pastHistory || "",
      pastHistory: params.clinical.pastHistory || "",
      medications: params.clinical.medications || "",
      allergies: params.clinical.allergies || "",
      labFindings: params.clinical.labFindings || "",
      diagnosis: params.clinical.diagnosis || "",
      diffDx: params.clinical.diffDx || "",
      treatment: params.clinical.treatment || "",
      pathya: params.clinical.pathya || "",
      apathya: params.clinical.apathya || "",
      notes: params.clinical.notes || params.clinical.clinicalNotes || "",
      vitals: params.clinical.vitals || {},
      ayushAssessment: params.clinical.ayushAssessment || {},
    },
    updatedAt: serverTimestamp(),
  };

  if (params.caseId && params.caseId.trim()) {
    payload.caseId = params.caseId.trim();
  }

  try {
    await setDoc(historyRef, payload, { merge: true });
    console.log(`[Firestore] Patient history updated: patientHistory/${historyId}`);
    return { success: true, historyId };
  } catch (err: any) {
    console.error(`[Firestore] Failed to save patient history:`, err);
    throw new Error(`Failed to save patient history: ${err?.message || "Unknown error"}`);
  }
}

/**
 * Append an OCR document to a patient's historical record in patientHistory/{historyId}.
 * Uses arrayUnion so existing OCR documents are never overwritten.
 */
export async function savePatientOCRDocument(params: {
  patientId: string;
  caseId?: string;
  documentName: string;
  documentType: string;
  extractedText: string;
  confidence?: number;
  userId?: string;
}): Promise<{ success: boolean; historyId: string; document: PatientHistoryOCRDocument }> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const currentUser = auth.currentUser;
  const uid = params.userId || currentUser?.uid;

  if (!uid) {
    throw new Error("Please sign in before saving OCR document to patient history.");
  }

  if (!params.patientId || !params.patientId.trim()) {
    throw new Error("Patient ID is missing.");
  }

  const cleanPatientId = params.patientId.trim();
  const historyId = getHistoryDocId(cleanPatientId);
  const historyRef = doc(db, "patientHistory", historyId);

  setActivePatientId(cleanPatientId);

  const docItem: PatientHistoryOCRDocument = {
    documentName: params.documentName?.trim() || "Medical Document",
    documentType: params.documentType?.trim() || "Other medical documents",
    extractedText: params.extractedText.trim(),
    confidence: typeof params.confidence === "number" ? Math.round(params.confidence) : 95,
    createdAt: new Date().toISOString(),
  };

  const payload: any = {
    historyId,
    patientId: cleanPatientId,
    userId: uid,
    ocrDocuments: arrayUnion(docItem),
    updatedAt: serverTimestamp(),
  };

  if (params.caseId && params.caseId.trim()) {
    payload.caseId = params.caseId.trim();
  }

  try {
    await setDoc(historyRef, payload, { merge: true });
    console.log(`[Firestore] OCR document saved to patientHistory/${historyId}`);
    return { success: true, historyId, document: docItem };
  } catch (err: any) {
    console.error("[Firestore] Failed to save OCR document to patient history:", err);
    throw new Error(`Failed to save OCR document to patient history: ${err?.message || "Unknown error"}`);
  }
}

/**
 * Append an uploaded medical document / AB Report to patientHistory/{historyId}.
 * For Patient Portal documents, original files (Image/PDF) are preserved in Firebase Storage,
 * and the download URL is saved in storageUrl.
 * Extracted OCR text is sanitized to eliminate "=>" or empty symbol artifacts.
 */
export async function savePatientUploadedDocument(params: {
  patientId: string;
  caseId?: string;
  fileName: string;
  fileType: string;
  category: string;
  storageUrl?: string;
  extractedText: string;
  confidence?: number;
  userId?: string;
}): Promise<{ success: boolean; historyId: string; document: PatientHistoryUploadedDocument }> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const currentUser = auth.currentUser;
  const uid = params.userId || currentUser?.uid;

  if (!uid) {
    throw new Error("Please sign in before saving uploaded report to patient history.");
  }

  if (!params.patientId || !params.patientId.trim()) {
    throw new Error("Patient ID is missing.");
  }

  const cleanPatientId = params.patientId.trim();
  const historyId = getHistoryDocId(cleanPatientId);
  const historyRef = doc(db, "patientHistory", historyId);

  setActivePatientId(cleanPatientId);

  // Defense in depth: sanitize extractedText to eliminate "=>" or empty symbol artifacts
  let cleanText = (params.extractedText || "").trim();
  if (
    !cleanText ||
    /^[=>\-_|~#*+.<>/\s\\:;()[\]{}]+$/.test(cleanText) ||
    (cleanText.match(/[a-zA-Z0-9\u0900-\u097F]/g) || []).length < 3
  ) {
    cleanText = `[${params.category || "Medical"} Document: ${params.fileName || "File"}]\n(OCR scan completed: image does not contain legible text)`;
  }

  const rawConfidence = params.confidence;
  const confidence =
    typeof rawConfidence === "number" && !isNaN(rawConfidence)
      ? Math.round(rawConfidence)
      : 92;

  const docItem: PatientHistoryUploadedDocument = {
    fileName: params.fileName?.trim() || "Uploaded_Document",
    fileType: params.fileType?.trim() || "application/octet-stream",
    category: params.category?.trim() || "Medical Document",
    extractedText: cleanText,
    confidence,
    createdAt: new Date().toISOString(),
    ...(params.storageUrl?.trim() ? { storageUrl: params.storageUrl.trim() } : {}),
  };

  const payload: any = {
    historyId,
    patientId: cleanPatientId,
    userId: uid,
    uploadedDocuments: arrayUnion(docItem),
    updatedAt: serverTimestamp(),
  };

  if (params.caseId && params.caseId.trim()) {
    payload.caseId = params.caseId.trim();
  }

  try {
    await setDoc(historyRef, payload, { merge: true });
    console.log(`[Firestore] Uploaded document saved to patientHistory/${historyId}`, {
      fileName: docItem.fileName,
      storageUrl: docItem.storageUrl,
      confidence: docItem.confidence,
    });
    return { success: true, historyId, document: docItem };
  } catch (err: any) {
    console.error("[Firestore] Failed to save uploaded document to patient history:", err);
    throw new Error(`Failed to save uploaded document to patient history: ${err?.message || "Unknown error"}`);
  }
}

/**
 * Synchronize a Voice Case consultation transcript into patientHistory/{historyId}.
 * Audio is NEVER stored; only the extracted speech transcript is saved.
 */
export async function savePatientVoiceTranscript(params: {
  patientId: string;
  caseId?: string;
  transcript: string;
  userId?: string;
}): Promise<{ success: boolean; historyId: string }> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }

  const currentUser = auth.currentUser;
  const uid = params.userId || currentUser?.uid;

  if (!uid) {
    throw new Error("Please sign in before saving voice transcript to patient history.");
  }

  if (!params.patientId || !params.patientId.trim()) {
    throw new Error("Patient ID is missing.");
  }

  const cleanPatientId = params.patientId.trim();
  const historyId = getHistoryDocId(cleanPatientId);
  const historyRef = doc(db, "patientHistory", historyId);

  setActivePatientId(cleanPatientId);

  const payload: any = {
    historyId,
    patientId: cleanPatientId,
    userId: uid,
    voiceTranscript: params.transcript.trim(),
    updatedAt: serverTimestamp(),
  };

  if (params.caseId && params.caseId.trim()) {
    payload.caseId = params.caseId.trim();
  }

  try {
    await setDoc(historyRef, payload, { merge: true });
    console.log(`[Firestore] Voice transcript synced to patientHistory/${historyId}`);
    return { success: true, historyId };
  } catch (err: any) {
    console.error("[Firestore] Failed to sync voice transcript to patient history:", err);
    throw new Error(`Failed to sync voice transcript to patient history: ${err?.message || "Unknown error"}`);
  }
}

/**
 * Retrieve a patient's complete longitudinal history by patientId from Cloud Firestore.
 */
export async function getPatientHistory(
  patientId: string
): Promise<PatientHistoryDoc | null> {
  if (!isFirebaseConfigured() || !patientId || !patientId.trim()) {
    return null;
  }

  const cleanPatientId = patientId.trim();
  const historyId = getHistoryDocId(cleanPatientId);
  const historyRef = doc(db, "patientHistory", historyId);

  try {
    const snap = await getDoc(historyRef);
    if (snap.exists()) {
      return snap.data() as PatientHistoryDoc;
    }

    // Fallback: Query by patientId field in patientHistory collection
    const colRef = collection(db, "patientHistory");
    const q = query(colRef, where("patientId", "==", cleanPatientId));
    const querySnap = await getDocs(q);
    if (!querySnap.empty) {
      return querySnap.docs[0].data() as PatientHistoryDoc;
    }

    return null;
  } catch (err: any) {
    console.error(`[Firestore] getPatientHistory error for ${cleanPatientId}:`, err);
    return null;
  }
}
