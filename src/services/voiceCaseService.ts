/**
 * Voice Case Consultation Service
 *
 * Persists ONLY extracted speech-to-text transcripts and case metadata
 * in Cloud Firestore.
 *
 * Microphone audio is never stored or uploaded anywhere.
 */

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  db,
  auth,
  isFirebaseConfigured,
} from "../firebase";

export interface MedicalCaseData {
  caseId: string;
  userId: string;
  transcript: string;
  createdAt?: any;
  updatedAt?: any;
}

/**
 * Save consultation transcript to Cloud Firestore at:
 *
 * medicalCases/{caseId}
 */
export async function saveMedicalCaseTranscript(params: {
  caseId: string;
  transcript: string;
  userId?: string;
}): Promise<void> {

  // Check Firebase configuration
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Firebase is not configured. Please check your Firebase configuration."
    );
  }

  // Get currently authenticated Firebase user
  const currentUser = auth.currentUser;

  const uid = params.userId || currentUser?.uid;

  if (!uid) {
    throw new Error(
      "Please sign in before saving the consultation."
    );
  }

  // Make sure we actually have a case ID
  if (!params.caseId) {
    throw new Error(
      "Case ID is missing. The consultation cannot be saved."
    );
  }

  // Make sure we have transcript text
  if (!params.transcript || !params.transcript.trim()) {
    throw new Error(
      "Transcript is empty. There is nothing to save."
    );
  }

  console.log("[Firestore] Preparing to save medical case...");
  console.log("[Firestore] Project:", "sih2026-be957");
  console.log("[Firestore] Collection:", "medicalCases");
  console.log("[Firestore] Document:", params.caseId);
  console.log("[Firestore] User ID:", uid);
  console.log("[Firestore] Transcript:", params.transcript);

  const caseDocRef = doc(
    db,
    "medicalCases",
    params.caseId
  );

  const payload = {
    caseId: params.caseId,
    userId: uid,
    transcript: params.transcript.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {

    await setDoc(
      caseDocRef,
      payload,
      {
        merge: true,
      }
    );

    console.log(
      `[Firestore] SUCCESS: medicalCases/${params.caseId} saved successfully.`
    );

  } catch (err: any) {

    console.error(
      "[Firestore] ========================================"
    );

    console.error(
      "[Firestore] SAVE FAILED"
    );

    console.error(
      "[Firestore] Error code:",
      err?.code
    );

    console.error(
      "[Firestore] Error message:",
      err?.message
    );

    console.error(
      "[Firestore] Full error:",
      err
    );

    console.error(
      "[Firestore] Case ID:",
      params.caseId
    );

    console.error(
      "[Firestore] User ID:",
      uid
    );

    console.error(
      "[Firestore] ========================================"
    );

    // Give a useful error message depending on Firebase's error code
    if (err?.code === "permission-denied") {
      throw new Error(
        "Firestore permission denied. Please check your Firestore security rules."
      );
    }

    if (err?.code === "unauthenticated") {
      throw new Error(
        "Firebase authentication is missing or expired. Please sign in again."
      );
    }

    if (err?.code === "failed-precondition") {
      throw new Error(
        "Firestore is not ready or has a configuration problem."
      );
    }

    if (err?.code === "unavailable") {
      throw new Error(
        "Firestore is temporarily unavailable. Please check your internet connection and try again."
      );
    }

    throw new Error(
      `Firestore save failed: ${err?.code || "unknown-error"} - ${
        err?.message || "Unknown Firebase error"
      }`
    );
  }
}

/**
 * Update the transcript of an existing medical case in Firestore.
 */
export async function updateMedicalCaseTranscript(
  caseId: string,
  transcript: string
): Promise<void> {

  if (!isFirebaseConfigured()) {
    return;
  }

  const currentUser = auth.currentUser;

  if (!currentUser) {
    return;
  }

  if (!caseId) {
    console.warn(
      "[Firestore] Cannot update transcript: caseId is missing."
    );
    return;
  }

  if (!transcript.trim()) {
    console.warn(
      "[Firestore] Cannot update transcript: transcript is empty."
    );
    return;
  }

  try {

    const caseDocRef = doc(
      db,
      "medicalCases",
      caseId
    );

    await setDoc(
      caseDocRef,
      {
        transcript: transcript.trim(),
        updatedAt: serverTimestamp(),
      },
      {
        merge: true,
      }
    );

    console.log(
      `[Firestore] Transcript updated: medicalCases/${caseId}`
    );

  } catch (err: any) {

    console.error(
      "[Firestore] Failed to update transcript."
    );

    console.error(
      "[Firestore] Error code:",
      err?.code
    );

    console.error(
      "[Firestore] Error message:",
      err?.message
    );

    console.error(
      "[Firestore] Full error:",
      err
    );
  }
}

/**
 * Retrieve an existing medical case transcript from Cloud Firestore.
 */
export async function getMedicalCaseTranscript(
  caseId: string
): Promise<MedicalCaseData | null> {

  if (!isFirebaseConfigured()) {
    console.warn(
      "[Firestore] Firebase is not configured."
    );
    return null;
  }

  if (!caseId) {
    console.warn(
      "[Firestore] Cannot fetch medical case: caseId is missing."
    );
    return null;
  }

  try {

    const caseDocRef = doc(
      db,
      "medicalCases",
      caseId
    );

    const snap = await getDoc(caseDocRef);

    if (snap.exists()) {

      console.log(
        `[Firestore] Loaded medicalCases/${caseId}`
      );

      return snap.data() as MedicalCaseData;
    }

    console.log(
      `[Firestore] medicalCases/${caseId} does not exist.`
    );

    return null;

  } catch (err: any) {

    console.error(
      "[Firestore] Failed to fetch medical case."
    );

    console.error(
      "[Firestore] Error code:",
      err?.code
    );

    console.error(
      "[Firestore] Error message:",
      err?.message
    );

    console.error(
      "[Firestore] Full error:",
      err
    );

    return null;
  }
}