import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  updateDoc,
  deleteDoc,
  Timestamp,
} from "firebase/firestore";

import { db } from "../firebase";

/**
 * Medical Record structure used by the application
 */
export interface MedicalRecord {
  id?: string;

  patientId: string;
  patientName: string;

  recordId: string;
  doctorId?: string;
  doctorName?: string;

  title: string;
  chiefComplaint: string;

  symptoms?: string[];
  medicalHistory?: string;
  surgicalHistory?: string;

  allergies?: string[];
  currentMedications?: string[];

  diagnosis?: string;
  notes?: string;

  prakriti?: string;
  vikriti?: string;
  agni?: string;
  srotas?: string;
  samprapti?: string;
  treatment?: string;
  pathya?: string;
  apathya?: string;
  followup?: string;
  status?: string;
  clinicalNotes?: string;

  visitDate: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

/**
 * Existing Firestore collection
 */
const medicalRecordsCollection = collection(db, "medicalCases");

/**
 * Convert existing Firestore medicalCases data
 * into the MedicalRecord structure used by the UI.
 */
function mapMedicalCase(
  document: any
): MedicalRecord {
  const data = document.data();

  return {
    id: document.id,

    patientId: data.patientId || "",
    patientName: data.patientName || "",

    recordId: data.recordId || document.id,
    doctorId: data.doctorId,
    doctorName: data.doctorName,

    title: data.title || "Medical Case",
    chiefComplaint: data.chiefComplaint || data.complaint || "",

    symptoms:
      Array.isArray(data.symptoms)
        ? data.symptoms
        : typeof data.symptoms === "string"
          ? data.symptoms
              .split(",")
              .map((item: string) => item.trim())
              .filter(Boolean)
          : [],

    medicalHistory: data.medicalHistory || data.pastHistory || "",
    surgicalHistory: data.surgicalHistory || "",

    allergies:
      Array.isArray(data.allergies)
        ? data.allergies
        : typeof data.allergies === "string"
          ? data.allergies
              .split(",")
              .map((item: string) => item.trim())
              .filter(Boolean)
          : [],

    currentMedications:
      Array.isArray(data.currentMedications)
        ? data.currentMedications
        : typeof data.medications === "string"
          ? data.medications
              .split(",")
              .map((item: string) => item.trim())
              .filter(Boolean)
          : [],

    diagnosis: data.diagnosis || "",
    notes: data.notes || data.clinicalNotes || "",

    prakriti: data.prakriti || "",
    vikriti: data.vikriti || "",
    agni: data.agni || "",
    srotas: data.srotas || "",
    samprapti: data.samprapti || "",
    treatment: data.treatment || "",
    pathya: data.pathya || "",
    apathya: data.apathya || "",
    followup: data.followup || "",
    status: data.status || "ongoing",
    clinicalNotes: data.clinicalNotes || "",

    visitDate:
      data.visitDate ||
      (data.createdAt?.toDate
        ? data.createdAt.toDate().toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0]),

    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

/**
 * CREATE a new medical record
 */
export async function createMedicalRecord(
  record: Omit<MedicalRecord, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  const now = Timestamp.now();

  const docRef = await addDoc(medicalRecordsCollection, {
    ...record,

    // Keep compatibility with the existing medicalCases structure
    complaint: record.chiefComplaint,
    medications: record.currentMedications?.join(", ") || "",
    symptoms: record.symptoms?.join(", ") || "",

    createdAt: now,
    updatedAt: now,
  });

  return docRef.id;
}

/**
 * GET all medical records of a patient
 */
export async function getPatientMedicalRecords(
  patientId: string
): Promise<MedicalRecord[]> {
  const q = query(
    medicalRecordsCollection,
    where("patientId", "==", patientId)
  );

  const snapshot = await getDocs(q);

  const records = snapshot.docs.map(mapMedicalCase);

  // Sort newest first in JavaScript.
  // This avoids requiring a Firestore composite index.
  records.sort((a, b) =>
    b.visitDate.localeCompare(a.visitDate)
  );

  return records;
}

/**
 * GET one medical record by Firestore document ID
 */
export async function getMedicalRecord(
  recordId: string
): Promise<MedicalRecord | null> {
  const recordRef = doc(db, "medicalCases", recordId);

  const snapshot = await getDoc(recordRef);

  if (!snapshot.exists()) {
    return null;
  }

  return mapMedicalCase(snapshot);
}

/**
 * UPDATE a medical record
 */
export async function updateMedicalRecord(
  recordId: string,
  updates: Partial<Omit<MedicalRecord, "id" | "createdAt">>
): Promise<void> {
  const recordRef = doc(db, "medicalCases", recordId);

  const firestoreUpdates: Record<string, any> = {
    ...updates,
    updatedAt: Timestamp.now(),
  };

  if (updates.chiefComplaint !== undefined) {
    firestoreUpdates.complaint = updates.chiefComplaint;
  }

  if (updates.currentMedications !== undefined) {
    firestoreUpdates.medications =
      updates.currentMedications.join(", ");
  }

  if (updates.symptoms !== undefined) {
    firestoreUpdates.symptoms =
      updates.symptoms.join(", ");
  }

  await updateDoc(recordRef, firestoreUpdates);
}

/**
 * DELETE a medical record
 */
export async function deleteMedicalRecord(
  recordId: string
): Promise<void> {
  const recordRef = doc(db, "medicalCases", recordId);

  await deleteDoc(recordRef);
}