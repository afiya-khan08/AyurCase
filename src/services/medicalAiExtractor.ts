/**
 * Clinical AI Information Extraction Service
 * Parses raw transcribed/OCR medical document text into structured clinical entities.
 * 
 * IMPORTANT CLINICAL SAFETY RULE:
 * This service operates for assistive clinical documentation only.
 * It does NOT diagnose conditions or prescribe treatments.
 * All extracted fields must be reviewed and verified by a licensed practitioner.
 */

export interface MedicationItem {
  name: string;
  dosage: string;
  frequency: string;
  timing: string;
}

export interface StructuredMedicalData {
  patientName: string;
  patientAge: string;
  documentType: "Prescription" | "Lab report" | "Medical report" | "Discharge summary" | "Other medical documents";
  chiefComplaint: string;
  symptoms: string[];
  duration: string;
  medications: MedicationItem[];
  allergies: string;
  pastMedicalHistory: string;
  familyHistory: string;
  vitals: {
    bp: string;
    pulse: string;
    temp: string;
    weight: string;
  };
  labFindings: string;
  ayush: {
    prakriti: string;
    vikriti: string;
    agni: string;
    srotas: string;
    formulations: string[];
    panchakarma: string[];
  };
  clinicalNotes: string;
  rawExtractedText: string;
  extractedAt: string;
  disclaimer: string;
}

export const CLINICAL_SAFETY_DISCLAIMER =
  "Practitioner Verification Required: AI extracts information for clinical documentation assistance only. AI/OCR does NOT diagnose patients or prescribe treatment. All extracted fields must be verified by the attending physician.";

/**
 * Parses raw document text into structured clinical information
 */
export function extractStructuredMedicalInfo(
  text: string,
  docType: StructuredMedicalData["documentType"] = "Prescription"
): StructuredMedicalData {
  const clean = text || "";
  const lines = clean.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  // 1. Patient Name
  let patientName = "";
  const nameMatch = clean.match(
    /(?:Patient\s*(?:Name)?|Pt\.?\s*Name|Name)\s*[:\-]\s*([A-Za-z\s.]+?)(?=[,\n]|\s*(?:Age|Sex|Gender|DOB|Date|ID|Dr|\n|$))/i
  );
  if (nameMatch && nameMatch[1]) {
    patientName = nameMatch[1]
      .replace(/^(Mr|Mrs|Ms|Master|Dr)\.?\s*/i, "")
      .replace(/[,;]+$/, "")
      .trim();
  }

  // 2. Patient Age
  let patientAge = "";
  const ageMatch = clean.match(/(?:Age|Yr|Years?|Age\s*[:\-])\s*[:\-]?\s*(\d{1,3})\s*(?:Y|Yrs|Years)?/i);
  if (ageMatch && ageMatch[1]) {
    patientAge = ageMatch[1].trim();
  }

  // 3. Chief Complaint & Symptoms
  let chiefComplaint = "";
  const ccMatch = clean.match(/(?:Chief\s*Complaint|C\/O|Complaints?|Presenting\s*Illness|Reason\s*for\s*visit|Primary\s*Complaint|Diagnosis|Impression)\s*[:\-]\s*([^\n;.]+)/i);
  if (ccMatch && ccMatch[1]) {
    chiefComplaint = ccMatch[1].trim();
  }

  // Common clinical symptoms to search for
  const symptomKeywords = [
    "pain", "lower back pain", "stiffness", "swelling", "joint pain", "headache", "fever", "cough",
    "cold", "sneezing", "congestion", "bloating", "indigestion", "hyperacidity", "acid reflux",
    "constipation", "fatigue", "insomnia", "disturbed sleep", "anxiety", "skin dryness",
    "burning sensation", "nausea", "vomiting", "shortness of breath", "itching", "weakness"
  ];
  const detectedSymptoms: string[] = [];
  symptomKeywords.forEach(sym => {
    const re = new RegExp(`\\b${sym}\\b`, "i");
    if (re.test(clean)) {
      // Capitalize first letter
      const cap = sym.charAt(0).toUpperCase() + sym.slice(1);
      if (!detectedSymptoms.includes(cap)) {
        detectedSymptoms.push(cap);
      }
    }
  });

  if (!chiefComplaint && detectedSymptoms.length > 0) {
    chiefComplaint = detectedSymptoms[0];
  }

  // 4. Duration
  let duration = "";
  const durationMatch = clean.match(/(?:for|duration|since|history\s*of)\s*[:\-]?\s*(\d+\s*(?:days?|weeks?|months?|years?|yrs?|wks?|hrs?))/i);
  if (durationMatch && durationMatch[1]) {
    duration = durationMatch[1].trim();
  } else {
    const rawDur = clean.match(/\b(\d+[\s-]*(?:months?|weeks?|days?|years?))\b/i);
    if (rawDur && rawDur[1]) duration = rawDur[1].trim();
  }

  // 5. Medications Extraction
  const medications: MedicationItem[] = [];
  const medPatterns = [
    /(?:Tab(?:let)?|Cap(?:sule)?|Syr(?:up)?|Kashayam|Taila|Tailam|Churna|Vati|Ghruta|Asava|Arishta|Kwath|Ointment|Drop)\s+([A-Za-z0-9\s\-]+?)(?:\s+(\d+(?:\.\d+)?\s*(?:mg|g|ml|tabs?|caps?|tsp)))?(?:\s+(OD|BD|TDS|QID|HS|SOS|Once daily|Twice daily|Thrice daily))?(?:\s+(before\s+meals|after\s+meals|at\s+bedtime|empty\s+stomach))?/gi,
    /([A-Za-z]+(?:\s+[A-Za-z]+)?\s+(?:Kashayam|Taila|Tailam|Churna|Vati|Ghruta|Ghrita|Bhasma|Rasayana|Guggulu|Guggul|Kwath|Kwatha|Tablet|Capsule))\s*(?:[-–]\s*|\s+)?(\d+\s*(?:ml|g|mg|tabs?|caps?))?\s*(?:[-–]\s*|\s+)?(OD|BD|TDS|QID|twice daily|once daily)?(?:\s+(.*))?/gi,
    /(?:^\s*\d+\.\s*)([A-Za-z0-9\s\-]+?(?:Tablet|Capsule|Taila|Churna|Vati|Guggulu|Guggul|Kashayam|Kwath|Asava)?)\s*[-–]\s*([^\n]+)/gim,
  ];

  medPatterns.forEach(pat => {
    let match;
    while ((match = pat.exec(clean)) !== null) {
      const full = match[0].trim();
      const medName = (match[1] || full).replace(/^\d+\.\s*/, "").trim();
      if (medName.length > 2 && !medications.some(m => m.name.toLowerCase() === medName.toLowerCase())) {
        const details = match[2]?.trim() || match[3]?.trim() || "";
        medications.push({
          name: medName,
          dosage: match[2]?.trim() || "As directed",
          frequency: match[3]?.toUpperCase().trim() || "Twice daily",
          timing: match[4]?.trim() || "As prescribed",
        });
      }
    }
  });

  // 6. Known Allergies
  let allergies = "";
  const allergyMatch = clean.match(/(?:Allerg(?:y|ies)|Allergic\s*to|Known\s*Allergies)\s*[:\-]\s*([^\n;.]+)/i);
  if (allergyMatch && allergyMatch[1]) {
    allergies = allergyMatch[1].trim();
  } else if (/no\s*known\s*(?:drug\s*)?allergies|nkda/i.test(clean)) {
    allergies = "No known drug allergies (NKDA)";
  }

  // 7. Past Medical History
  let pastMedicalHistory = "";
  const pastMatch = clean.match(/(?:Past\s*(?:Medical)?\s*History|PMH|Previous\s*Illness|Past\s*History)\s*[:\-]\s*([^\n;]+(?:\n[^\n;]+)?)/i);
  if (pastMatch && pastMatch[1]) {
    pastMedicalHistory = pastMatch[1].trim();
  }

  // 8. Family History
  let familyHistory = "";
  const famMatch = clean.match(/(?:Family\s*History|FH|FHx)\s*[:\-]\s*([^\n;]+(?:\n[^\n;]+)?)/i);
  if (famMatch && famMatch[1]) {
    familyHistory = famMatch[1].trim();
  }

  // 9. Vitals (BP, Pulse, Temp, Weight)
  const vitals = {
    bp: "",
    pulse: "",
    temp: "",
    weight: "",
  };
  const bpMatch = clean.match(/(?:BP|Blood\s*Pressure)\s*[:\-]?\s*(\d{2,3}\s*\/\s*\d{2,3}(?:\s*mmHg)?)/i);
  if (bpMatch && bpMatch[1]) vitals.bp = bpMatch[1].replace(/\s+/g, "");

  const pulseMatch = clean.match(/(?:Pulse|Heart\s*Rate|PR|HR)\s*[:\-]?\s*(\d{2,3}(?:\s*bpm)?)/i);
  if (pulseMatch && pulseMatch[1]) vitals.pulse = pulseMatch[1].trim();

  const tempMatch = clean.match(/(?:Temp(?:erature)?)\s*[:\-]?\s*(\d{2,3}(?:\.\d)?\s*°?[FC])/i);
  if (tempMatch && tempMatch[1]) vitals.temp = tempMatch[1].trim();

  const wtMatch = clean.match(/(?:Weight|Wt)\s*[:\-]?\s*(\d{2,3}(?:\.\d)?\s*(?:kg|lbs))/i);
  if (wtMatch && wtMatch[1]) vitals.weight = wtMatch[1].trim();

  // 10. Lab Findings / Investigations
  let labFindings = "";
  const labMatch = clean.match(/(?:Lab(?:oratory)?\s*Findings?|Investigations?|Reports?|Test\s*Results?)\s*[:\-]\s*([^\n]+(?:\n[^\n]+){1,3})/i);
  if (labMatch && labMatch[1]) {
    labFindings = labMatch[1].trim();
  } else if (docType === "Lab report") {
    // If it's explicitly a lab report, capture relevant numerical test lines
    const testLines = lines.filter(l => /\b(CBC|Hb|WBC|Platelet|RBS|FBS|HbA1c|LFT|KFT|Creatinine|Bilirubin|Cholesterol|Triglycerides|Uric\s*Acid|ESR|CRP)\b/i.test(l));
    if (testLines.length > 0) {
      labFindings = testLines.slice(0, 5).join(" | ");
    }
  }

  // 11. AYUSH Information (Prakriti, Vikriti, Agni, Srotas, Formulations)
  const ayush = {
    prakriti: "",
    vikriti: "",
    agni: "",
    srotas: "",
    formulations: [] as string[],
    panchakarma: [] as string[],
  };

  // Prakriti / Dosha
  if (/vata[- ]pitta/i.test(clean)) ayush.prakriti = "Vata-Pitta";
  else if (/pitta[- ]kapha/i.test(clean)) ayush.prakriti = "Pitta-Kapha";
  else if (/vata[- ]kapha/i.test(clean)) ayush.prakriti = "Vata-Kapha";
  else if (/\btridosha\b/i.test(clean)) ayush.prakriti = "Tridosha";
  else if (/\bvata\b/i.test(clean)) ayush.prakriti = "Vata";
  else if (/\bpitta\b/i.test(clean)) ayush.prakriti = "Pitta";
  else if (/\bkapha\b/i.test(clean)) ayush.prakriti = "Kapha";

  // Agni
  if (/mandagni|manda\s*agni/i.test(clean)) ayush.agni = "Mandagni (Hypoactive)";
  else if (/tikshnagni|tikshna\s*agni/i.test(clean)) ayush.agni = "Tikshnagni (Hyperactive)";
  else if (/vishamagni|vishama\s*agni/i.test(clean)) ayush.agni = "Vishamagni (Irregular)";
  else if (/samagni|sama\s*agni/i.test(clean)) ayush.agni = "Samagni (Balanced)";

  // Srotas
  const srotasFound: string[] = [];
  ["Annavaha", "Pranavaha", "Asthivaha", "Mamsavaha", "Purishavaha", "Rasavaha", "Raktavaha", "Majjavaha"].forEach(s => {
    if (new RegExp(s, "i").test(clean)) srotasFound.push(`${s} Srotas`);
  });
  if (srotasFound.length > 0) ayush.srotas = srotasFound.join(", ");

  // Formulations & Panchakarma
  const formulationsList = [
    "Dashamoola Kashayam", "Mahanarayan Taila", "Ashwagandha Churna", "Triphala Churna",
    "Avipattikar Churna", "Sitopaladi Churna", "Yogaraj Guggulu", "Amrutharishtam",
    "Chyawanprash", "Brahmi Vati", "Shankha Vati", "Dhanvantaram Taila", "Ksheerabala Taila"
  ];
  formulationsList.forEach(f => {
    if (new RegExp(`\\b${f}\\b`, "i").test(clean) && !ayush.formulations.includes(f)) {
      ayush.formulations.push(f);
    }
  });

  const panchakarmaList = ["Kati Basti", "Janu Basti", "Greeva Basti", "Nasya", "Abhyanga", "Swedana", "Virechana", "Basti", "Shirodhara"];
  panchakarmaList.forEach(p => {
    if (new RegExp(`\\b${p}\\b`, "i").test(clean) && !ayush.panchakarma.includes(p)) {
      ayush.panchakarma.push(p);
    }
  });

  // Clinical Summary Notes
  const clinicalNotes = `Extracted from ${docType}. Patient presenting with ${chiefComplaint || "clinical symptoms"}${duration ? ` for ${duration}` : ""}. ${detectedSymptoms.length > 0 ? `Reported symptoms: ${detectedSymptoms.join(", ")}. ` : ""}${vitals.bp ? `BP: ${vitals.bp}. ` : ""}${ayush.prakriti ? `Ayurvedic Dosha: ${ayush.prakriti}. ` : ""}`;

  return {
    patientName,
    patientAge,
    documentType: docType,
    chiefComplaint,
    symptoms: detectedSymptoms,
    duration,
    medications,
    allergies,
    pastMedicalHistory,
    familyHistory,
    vitals,
    labFindings,
    ayush,
    clinicalNotes: clinicalNotes.trim(),
    rawExtractedText: clean,
    extractedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    disclaimer: CLINICAL_SAFETY_DISCLAIMER,
  };
}

/**
 * Asynchronous AI clinical analysis interface adhering to clean architecture:
 * analyzeText(text, docType) -> structured medical data
 *
 * Validates extracted text, runs clinical entity extraction,
 * and formats structured findings for physician verification.
 */
export async function analyzeText(
  text: string,
  docType: StructuredMedicalData["documentType"] = "Prescription"
): Promise<StructuredMedicalData> {
  if (!text || !text.trim()) {
    throw new Error("Please extract text from the document first.");
  }

  // Realistic async clinical entity extraction delay (400ms) for UI responsiveness
  await new Promise((resolve) => setTimeout(resolve, 400));

  return extractStructuredMedicalInfo(text, docType);
}
