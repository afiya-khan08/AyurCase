export interface StructuredCase {
  chief_complaint: string | null;
  symptoms: string[];
  duration: string | null;
  medical_history: string | null;
  current_medicines: string[];
  allergies: string | null;
  prakriti: string | null;
  vikriti: string | null;
  agni: string | null;
  koshtha: string | null;
  ahara: string | null;
  vihara: string | null;
  nidana: string | null;
  samprapti: string | null;
  dashavidha_pariksha: string | null;
  missing_information: string[];
  red_flags: string[];
  doctor_verification_required: boolean;
}

export interface CaseRecord extends StructuredCase {
  id?: string;
  patientId?: string | null;
  sourceNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
