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

import { db } from "../firebase.ts";

export interface Appointment {
  id?: string;

  appointmentId: string;

  patientId: string;
  patientName: string;

  doctorId?: string;
  doctorName?: string;

  hospitalName?: string;

  appointmentDate: string;
  appointmentTime: string;

  reason?: string;

  status: "scheduled" | "completed" | "cancelled";

  notes?: string;

  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

const appointmentsCollection = collection(db, "appointments");

/**
 * CREATE appointment
 */
export async function createAppointment(
  appointment: Omit<Appointment, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  const now = Timestamp.now();

  const docRef = await addDoc(appointmentsCollection, {
    ...appointment,
    createdAt: now,
    updatedAt: now,
  });

  return docRef.id;
}

/**
 * GET all appointments for a patient
 */
export async function getPatientAppointments(
  patientId: string
): Promise<Appointment[]> {
  const q = query(
    appointmentsCollection,
    where("patientId", "==", patientId),
    orderBy("appointmentDate", "desc")
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as Appointment[];
}

/**
 * GET one appointment
 */
export async function getAppointment(
  appointmentId: string
): Promise<Appointment | null> {
  const appointmentRef = doc(
    db,
    "appointments",
    appointmentId
  );

  const snapshot = await getDoc(appointmentRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as Appointment;
}



/**
 * UPDATE appointment
 */
export async function updateAppointment(
  appointmentId: string,
  updates: Partial<Omit<Appointment, "id" | "createdAt">>
): Promise<void> {
  const appointmentRef = doc(
    db,
    "appointments",
    appointmentId
  );

  await updateDoc(appointmentRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  });
}

/**
 * DELETE appointment
 */
export async function deleteAppointment(
  appointmentId: string
): Promise<void> {
  const appointmentRef = doc(
    db,
    "appointments",
    appointmentId
  );

  await deleteDoc(appointmentRef);
}

export async function cancelAppointment(
  appointmentId: string
): Promise<void> {
  await updateAppointment(appointmentId, {
    status: "cancelled",
  });
}