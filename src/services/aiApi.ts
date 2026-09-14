const API_BASE_URL = "http://127.0.0.1:8000";

export interface AIExtractResponse {
  chief_complaint: string;
  symptoms: string[];
  duration: string;
  medical_history: string[];
  current_medicines: string[];
  allergies: string[];
  previous_treatment: string[];
  prakriti: string | null;
  vikriti: string | null;
  agni: string | null;
  koshtha: string | null;
  ahara: string | null;
  vihara: string | null;
  nidana: string[];
  samprapti: string | null;
  dashavidha_pariksha: Record<string, unknown>;
  missing_information: string[];
  red_flags: string[];
  doctor_verification_required: boolean;
  doctor_summary: string;
  success: boolean;
  source: string | null;
  data: Record<string, unknown> | null;
  summary: string | null;
}

export async function extractCaseWithAI(
  text: string,
  ayushMode = true,
): Promise<AIExtractResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ai/extract`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      ayushMode,
    }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `AI extraction failed (${response.status})`);
  }

  return response.json();
}
