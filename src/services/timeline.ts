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

export interface TimelineEvent {
  id?: string;

  eventId: string;

  patientId: string;

  title: string;
  description?: string;

  eventType:
    | "diagnosis"
    | "visit"
    | "test"
    | "surgery"
    | "prescription"
    | "hospitalization"
    | "other";

  eventDate: string;

  doctorId?: string;
  doctorName?: string;

  hospitalName?: string;

  recordId?: string;

  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

const timelineCollection = collection(db, "timeline");

/**
 * CREATE timeline event
 */
export async function createTimelineEvent(
  event: Omit<TimelineEvent, "id" | "createdAt" | "updatedAt">
): Promise<string> {
  const now = Timestamp.now();

  const docRef = await addDoc(timelineCollection, {
    ...event,
    createdAt: now,
    updatedAt: now,
  });

  return docRef.id;
}

/**
 * GET patient's complete medical timeline
 */
export async function getPatientTimeline(
  patientId: string
): Promise<TimelineEvent[]> {
  const q = query(
    timelineCollection,
    where("patientId", "==", patientId)
  );

  const snapshot = await getDocs(q);

  const list = snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as TimelineEvent[];

  // Sort newest first in JavaScript to avoid requiring a Firestore composite index
  list.sort((a, b) =>
    (b.eventDate || "").localeCompare(a.eventDate || "")
  );

  return list;
}

/**
 * GET one timeline event
 */
export async function getTimelineEvent(
  eventId: string
): Promise<TimelineEvent | null> {
  const eventRef = doc(db, "timeline", eventId);

  const snapshot = await getDoc(eventRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as TimelineEvent;
}

/**
 * UPDATE timeline event
 */
export async function updateTimelineEvent(
  eventId: string,
  updates: Partial<Omit<TimelineEvent, "id" | "createdAt">>
): Promise<void> {
  const eventRef = doc(db, "timeline", eventId);

  await updateDoc(eventRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  });
}

/**
 * DELETE timeline event
 */
export async function deleteTimelineEvent(
  eventId: string
): Promise<void> {
  const eventRef = doc(db, "timeline", eventId);

  await deleteDoc(eventRef);
}