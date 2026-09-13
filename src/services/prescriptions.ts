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

export interface Prescription {
  id?: string;

  prescriptionId: string;
  patientId: string;
  patientName: string;

  doctorId?: string;
  doctorName?: string;

  hospitalName?: string;
  recordId?: string;

  prescriptionDate: string;

  medicine: string;
  dosage: string;
  frequency: string;
  duration: string;

  instructions?: string;
  notes?: string;

  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

const prescriptionsCollection = collection(db, "prescriptions");

/**
 * CREATE prescription
 */
export async function createPrescription(
  prescription: Omit<Prescription, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  const now = Timestamp.now();

  const docRef = await addDoc(prescriptionsCollection, {
    ...prescription,
    createdAt: now,
    updatedAt: now,
  });

  return docRef.id;
}

/**
 * GET all prescriptions for a patient
 */
export async function getPatientPrescriptions(
  patientId: string
): Promise<Prescription[]> {
  const q = query(
    prescriptionsCollection,
    where("patientId", "==", patientId),
    orderBy("prescriptionDate", "desc")
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as Prescription[];
}

/**
 * GET one prescription
 */
export async function getPrescription(
  prescriptionId: string
): Promise<Prescription | null> {
  const prescriptionRef = doc(
    db,
    "prescriptions",
    prescriptionId
  );

  const snapshot = await getDoc(prescriptionRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as Prescription;
}

/**
 * UPDATE prescription
 */
export async function updatePrescription(
  prescriptionId: string,
  updates: Partial<Omit<Prescription, "id" | "createdAt">>
): Promise<void> {
  const prescriptionRef = doc(
    db,
    "prescriptions",
    prescriptionId
  );

  await updateDoc(prescriptionRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  });
}

/**
 * DELETE prescription
 */
export async function deletePrescription(
  prescriptionId: string
): Promise<void> {
  const prescriptionRef = doc(
    db,
    "prescriptions",
    prescriptionId
  );

  await deleteDoc(prescriptionRef);
}