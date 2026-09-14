/**
 * Medical Case Firestore Persistence Service
 *
 * Provides shared active caseId management and saves structured patient
 * and clinical consultation data to Cloud Firestore under medicalCases/{caseId}.
 *
 * Uses { merge: true } so that patient, clinical, ocrDocuments, and transcript
 * all coexist in the SAME document without overwriting each other.
 */

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth, isFirebaseConfigured } from "../firebase";

export const ACTIVE_CASE_STORAGE_KEY = "ayurcase_active_case_id";
export const VOICE_CASE_STORAGE_KEY = "ayurcase_active_voice_case_id";

/**
 * Generate a new random case ID with timestamp and random alphanumeric suffix.
 */
function generateCaseId(): string {
  return `case_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
}

/**
 * Retrieve the active consultation case ID from sessionStorage.
 * Checks "ayurcase_active_case_id" first, then falls back to legacy "ayurcase_active_voice_case_id".
 * If neither exists, generates a new case ID and stores it.
 */
export function getOrCreateActiveCaseId(): string {
  if (typeof sessionStorage !== "undefined") {
    const existing =
      sessionStorage.getItem(ACTIVE_CASE_STORAGE_KEY) ||
      sessionStorage.getItem(VOICE_CASE_STORAGE_KEY);

    if (existing && existing.trim()) {
      const cleanId = existing.trim();
      sessionStorage.setItem(ACTIVE_CASE_STORAGE_KEY, cleanId);
      sessionStorage.setItem(VOICE_CASE_STORAGE_KEY, cleanId);
      return cleanId;
    }

    const newId = generateCaseId();
    sessionStorage.setItem(ACTIVE_CASE_STORAGE_KEY, newId);
    sessionStorage.setItem(VOICE_CASE_STORAGE_KEY, newId);
    return newId;
  }

  return generateCaseId();
}

/**
 * Set and synchronize the active consultation case ID in sessionStorage.
 */
export function setActiveCaseId(caseId: string): void {
  if (!caseId || !caseId.trim()) return;
  const cleanId = caseId.trim();
  if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(ACTIVE_CASE_STORAGE_KEY, cleanId);
    sessionStorage.setItem(VOICE_CASE_STORAGE_KEY, cleanId);
  }
}

/**
 * Generate and store a fresh case ID for a new patient consultation.
 */
export function createNewActiveCaseId(): string {
  const newId = generateCaseId();
  setActiveCaseId(newId);
  return newId;
}

export interface PatientData {
  name?: string;
  pid?: string;
  age?: string | number;
  gender?: string;
  blood?: string;
  phone?: string;
  email?: string;
  address?: string;
  emergency?: string;
  abha?: string;
  [key: string]: any;
}

export interface ClinicalData {
  chiefComplaint?: string;
  complaints?: Array<{ complaint: string; duration: string }>;
  symptoms?: string;
  medicalHistory?: string;
  pastHistory?: string;
  medications?: string;
  allergies?: string;
  labFindings?: string;
  diagnosis?: string;
  diffDx?: string;
  treatment?: string;
  pathya?: string;
  apathya?: string;
  notes?: string;
  followup?: string;
  vitals?: {
    bp?: string;
    pulse?: string;
    temp?: string;
    weight?: string;
    skin?: string;
    bodyFrame?: string;
    bloodGroup?: string;
    jihva?: string;
    drik?: string;
    bowel?: string;
    [key: string]: any;
  };
  ayushAssessment?: {
    prakriti?: string;
    vikriti?: string;
    agni?: string;
    srotas?: string;
    samprapti?: string;
    agniBiomarker?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

export interface MedicalCaseDoc {
  caseId: string;
  userId: string;
  patient?: PatientData;
  clinical?: ClinicalData;
  ocrDocuments?: Array<{
    documentName: string;
    documentType: string;
    extractedText: string;
    confidence: number;
    createdAt: any;
  }>;
  transcript?: string;
  createdAt?: any;
  updatedAt?: any;
  [key: string]: any;
}

export interface SaveMedicalCaseParams {
  caseId: string;
  patient: PatientData;
  clinical: ClinicalData;
  userId?: string;
}

/**
 * Save or merge patient and clinical case data into Cloud Firestore.
 * Target document: medicalCases/{caseId}
 *
 * Uses { merge: true } so existing ocrDocuments, transcript, and other fields
 * are safely preserved.
 */
export async function saveMedicalCase(
  params: SaveMedicalCaseParams
): Promise<{ success: boolean; caseId: string }> {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Firebase is not configured. Please check your Firebase configuration."
    );
  }

  const currentUser = auth.currentUser;
  const uid = params.userId || currentUser?.uid;

  if (!uid) {
    throw new Error(
      "Please sign in before saving case information to Cloud Firestore."
    );
  }

  if (!params.caseId || !params.caseId.trim()) {
    throw new Error("Case ID is missing. Cannot save medical case.");
  }

  const cleanCaseId = params.caseId.trim();
  const caseDocRef = doc(db, "medicalCases", cleanCaseId);

  // Synchronize active case ID in session storage
  setActiveCaseId(cleanCaseId);

  const payload = {
    caseId: cleanCaseId,
    userId: uid,
    patient: params.patient || {},
    clinical: params.clinical || {},
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(caseDocRef, payload, { merge: true });
    console.log(`[Firestore] Case data saved: medicalCases/${cleanCaseId}`);
    return { success: true, caseId: cleanCaseId };
  } catch (err: any) {
    console.error(`[Firestore] Failed to save case medicalCases/${cleanCaseId}:`, err);

    if (err?.code === "permission-denied") {
      throw new Error(
        "Firestore permission denied. Please verify your Firestore security rules allow authenticated writes."
      );
    }
    if (err?.code === "unauthenticated") {
      throw new Error("Firebase authentication expired. Please sign in again.");
    }
    throw new Error(
      `Firestore save failed: ${err?.message || "Unknown Firebase error"}`
    );
  }
}

/**
 * Retrieve a medical case document by case ID from Cloud Firestore.
 */
export async function getMedicalCase(
  caseId: string
): Promise<MedicalCaseDoc | null> {
  if (!isFirebaseConfigured() || !caseId || !caseId.trim()) {
    return null;
  }

  try {
    const caseDocRef = doc(db, "medicalCases", caseId.trim());
    const snap = await getDoc(caseDocRef);
    if (snap.exists()) {
      return snap.data() as MedicalCaseDoc;
    }
    return null;
  } catch (err: any) {
    console.error(`[Firestore] Failed to fetch medicalCases/${caseId}:`, err);
    return null;
  }
}
