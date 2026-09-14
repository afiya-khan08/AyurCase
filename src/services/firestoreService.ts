import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { assertFirebaseConfigured, db } from '../firebase';
import type { CaseRecord, StructuredCase } from '../types/case';

const CASES_COLLECTION = 'cases';

export async function createCaseRecord(
  record: Omit<CaseRecord, 'id' | 'createdAt' | 'updatedAt'>,
) {
  assertFirebaseConfigured();
  const ref = await addDoc(collection(db, CASES_COLLECTION), {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function saveCaseRecord(
  caseId: string,
  record: Omit<CaseRecord, 'id' | 'createdAt' | 'updatedAt'>,
) {
  assertFirebaseConfigured();
  await setDoc(
    doc(db, CASES_COLLECTION, caseId),
    { ...record, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

export async function getCaseRecord(caseId: string): Promise<CaseRecord | null> {
  assertFirebaseConfigured();
  const snapshot = await getDoc(doc(db, CASES_COLLECTION, caseId));
  return snapshot.exists()
    ? ({ id: snapshot.id, ...snapshot.data() } as CaseRecord)
    : null;
}

export async function listRecentCases(maximum = 20): Promise<CaseRecord[]> {
  assertFirebaseConfigured();
  const casesQuery = query(
    collection(db, CASES_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maximum),
  );
  const snapshot = await getDocs(casesQuery);
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  })) as CaseRecord[];
}

export type { StructuredCase };
