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
    where("patientId", "==", patientId)
  );

  const snapshot = await getDocs(q);

  const appointments = snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as Appointment[];

  // Sort newest first in JavaScript to avoid requiring a Firestore composite index
  appointments.sort((a, b) =>
    (b.appointmentDate || "").localeCompare(a.appointmentDate || "")
  );

  return appointments;
}

/**
 * GET all appointments for a doctor by doctorId (and doctorName for legacy records)
 */
export async function getDoctorAppointments(
  doctorId: string,
  doctorName?: string
): Promise<Appointment[]> {
  const results = new Map<string, Appointment>();

  // 1. Query by doctorId (reliable UID relationship)
  if (doctorId) {
    try {
      const qById = query(
        appointmentsCollection,
        where("doctorId", "==", doctorId)
      );
      const snap = await getDocs(qById);
      snap.docs.forEach((d) => {
        results.set(d.id, {
          id: d.id,
          ...d.data(),
        } as Appointment);
      });
    } catch (e) {
      console.warn("Doctor ID appointment query error:", e);
    }
  }

  // 2. Query by doctorName variations for legacy records
  if (doctorName) {
    const cleanDoctorName = doctorName.replace(/^Dr\.\s*/i, "").trim();
    const namesToCheck = [
      doctorName,
      cleanDoctorName,
      `Dr. ${cleanDoctorName}`,
    ];

    for (const name of namesToCheck) {
      if (!name) continue;
      try {
        const qByName = query(
          appointmentsCollection,
          where("doctorName", "==", name)
        );
        const snap = await getDocs(qByName);
        snap.docs.forEach((d) => {
          if (!results.has(d.id)) {
            results.set(d.id, {
              id: d.id,
              ...d.data(),
            } as Appointment);
          }
        });
      } catch (e) {
        console.warn("Doctor name appointment query error:", e);
      }
    }
  }

  const list = Array.from(results.values());
  // Sort chronologically
  list.sort((a, b) =>
    `${b.appointmentDate || ""} ${b.appointmentTime || ""}`.localeCompare(
      `${a.appointmentDate || ""} ${a.appointmentTime || ""}`
    )
  );

  return list;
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