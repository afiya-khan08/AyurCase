/**
 * Realistic Sample Medical Documents for Instant OCR & AI Testing
 * Provides generated SVG data URIs and corresponding clinical transcripts
 * across all supported document types.
 */

export interface SampleMedicalDoc {
  id: string;
  title: string;
  type: "Prescription" | "Lab report" | "Medical report" | "Discharge summary" | "Other medical documents";
  description: string;
  imageDataUri: string;
  groundTruthText: string;
}

function createSvgDataUri(title: string, sub: string, contentLines: string[]): string {
  const width = 640;
  const height = 480;
  const linesSvg = contentLines
    .slice(0, 14)
    .map(
      (line, i) =>
        `<text x="40" y="${140 + i * 22}" font-family="Arial, sans-serif" font-size="13" fill="#1f2937">${line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</text>`
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="#fcfbf7" rx="8" stroke="#d5d0c3" stroke-width="2"/>
    <rect x="20" y="20" width="${width - 40}" height="70" fill="#1a2e0e" rx="6"/>
    <text x="40" y="52" font-family="'Georgia', serif" font-size="18" font-weight="bold" fill="#ffffff">AIIA Medical Centre · ${title}</text>
    <text x="40" y="74" font-family="Arial, sans-serif" font-size="11" fill="#c3cfa8">${sub}</text>
    <line x1="30" y1="105" x2="${width - 30}" y2="105" stroke="#e5e0d3" stroke-width="1.5"/>
    ${linesSvg}
    <rect x="30" y="${height - 45}" width="${width - 60}" height="28" fill="#f4efe4" rx="4"/>
    <text x="45" y="${height - 27}" font-family="Arial, sans-serif" font-size="10" fill="#7a6a42">Confidential Clinical Document · Practitioner Verification Required</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_DOCUMENTS: SampleMedicalDoc[] = [
  {
    id: "sample-rx",
    title: "Ayurvedic Prescription",
    type: "Prescription",
    description: "Prescription for chronic lumbar pain with Dashamoola Kashayam & Mahanarayan Taila",
    imageDataUri: createSvgDataUri("Ayurvedic Prescription", "Dr. Priya Sharma (BAMS, MD) · Reg: AYU-8921", [
      "Patient Name: Aarav Mehta     Age: 34 Yrs     Gender: Male",
      "Date: 12-Mar-2024             ABHA ID: 91-1234-5678-9012",
      "Chief Complaint: Chronic lower back pain and stiffness for 3 months",
      "Symptoms: Radiating pain, morning stiffness, disturbed sleep",
      "Known Allergies: No known drug allergies (NKDA)",
      "Diagnosis: Kati Shoola (Vata-Pitta Prakriti, Mandagni)",
      "",
      "Rx (Prescriptions):",
      "1. Dashamoola Kashayam 15ml BD before meals with warm water",
      "2. Mahanarayan Taila apply liberally once daily at night (Kati Basti)",
      "3. Ashwagandha Churna 3g HS at bedtime with warm milk",
      "4. Tab Pantoprazole 40mg OD empty stomach (for 7 days)",
      "BP: 120/80 mmHg    Pulse: 72 bpm    Weight: 71 kg",
      "Follow-up: 4 weeks for spinal assessment"
    ]),
    groundTruthText: `AIIA Medical Centre · Ayurvedic Prescription
Dr. Priya Sharma (BAMS, MD) · Reg: AYU-8921
Patient Name: Aarav Mehta     Age: 34 Yrs     Gender: Male
Date: 12-Mar-2024             ABHA ID: 91-1234-5678-9012
Chief Complaint: Chronic lower back pain and stiffness for 3 months
Symptoms: Radiating pain, morning stiffness, disturbed sleep
Known Allergies: No known drug allergies (NKDA)
Diagnosis: Kati Shoola (Vata-Pitta Prakriti, Mandagni)

Rx (Prescriptions):
1. Dashamoola Kashayam 15ml BD before meals with warm water
2. Mahanarayan Taila apply liberally once daily at night (Kati Basti)
3. Ashwagandha Churna 3g HS at bedtime with warm milk
4. Tab Pantoprazole 40mg OD empty stomach (for 7 days)
BP: 120/80 mmHg    Pulse: 72 bpm    Weight: 71 kg
Follow-up: 4 weeks for spinal assessment`,
  },
  {
    id: "sample-lab",
    title: "Clinical Lab Report",
    type: "Lab report",
    description: "Haematology & Biochemistry panel: CBC, HbA1c, ESR and Lipid Profile",
    imageDataUri: createSvgDataUri("Diagnostic Laboratory Report", "Central Clinical Pathology Lab · NABL Certified", [
      "Patient: Sunita Rao          Age: 52 Yrs       Date: 10-Mar-2024",
      "Referring Physician: Dr. Priya Sharma",
      "Chief Complaint: Joint pain and fatigue for 6 weeks",
      "Known Allergies: Dust and pollen allergy",
      "",
      "Test Results:",
      "• Haemoglobin (Hb): 11.2 g/dL (Normal: 12.0 - 15.5 g/dL) - Mild Anaemia",
      "• ESR (Westergren): 32 mm/1st hr (Elevated - Indication of inflammation)",
      "• Fasting Blood Sugar (FBS): 108 mg/dL (Borderline)",
      "• HbA1c: 5.9% (Prediabetes range)",
      "• Total Cholesterol: 215 mg/dL | Triglycerides: 165 mg/dL",
      "Past Medical History: Menopausal symptoms, mild osteoarthritis",
      "Vitals: BP 128/82 mmHg, Pulse 76 bpm"
    ]),
    groundTruthText: `Central Clinical Pathology Lab · Diagnostic Laboratory Report
Patient: Sunita Rao          Age: 52 Yrs       Date: 10-Mar-2024
Referring Physician: Dr. Priya Sharma
Chief Complaint: Joint pain and fatigue for 6 weeks
Known Allergies: Dust and pollen allergy

Test Results:
• Haemoglobin (Hb): 11.2 g/dL (Normal: 12.0 - 15.5 g/dL) - Mild Anaemia
• ESR (Westergren): 32 mm/1st hr (Elevated - Indication of inflammation)
• Fasting Blood Sugar (FBS): 108 mg/dL (Borderline)
• HbA1c: 5.9% (Prediabetes range)
• Total Cholesterol: 215 mg/dL | Triglycerides: 165 mg/dL
Past Medical History: Menopausal symptoms, mild osteoarthritis
Vitals: BP 128/82 mmHg, Pulse 76 bpm`,
  },
  {
    id: "sample-discharge",
    title: "Inpatient Discharge Summary",
    type: "Discharge summary",
    description: "Ayurvedic Inpatient Panchakarma Discharge Summary for Lumbar Spondylosis",
    imageDataUri: createSvgDataUri("Discharge Summary", "AIIA Inpatient Ayurveda Department", [
      "Patient Name: Rajan Pillai     Age: 61 Yrs     IP No: AYU-IP-2024-402",
      "Date of Admission: 01-Mar-2024     Date of Discharge: 10-Mar-2024",
      "Chief Complaint: Severe lower back pain radiating to left leg for 1 year",
      "Diagnosis: Sandhi Vata / Kati Shoola (Vata-Kapha Prakriti, Vishamagni)",
      "Procedures Done: Kati Basti 7 days with Dhanvantaram Taila, Patra Pinda Sweda",
      "Past Medical History: Type 2 Diabetes for 8 years on Metformin 500mg BD",
      "Family History: Father had severe rheumatoid arthritis",
      "Known Allergies: NKDA (No known drug allergies)",
      "Discharge Medications:",
      "1. Yogaraj Guggulu 2 tabs BD after food with warm water",
      "2. Dashamoola Kashayam 15ml BD before meals",
      "3. Sahacharadi Taila external application nightly",
      "Vitals on Discharge: BP 124/78 mmHg, Pulse 70 bpm, Weight 68 kg"
    ]),
    groundTruthText: `AIIA Inpatient Ayurveda Department · Discharge Summary
Patient Name: Rajan Pillai     Age: 61 Yrs     IP No: AYU-IP-2024-402
Date of Admission: 01-Mar-2024     Date of Discharge: 10-Mar-2024
Chief Complaint: Severe lower back pain radiating to left leg for 1 year
Diagnosis: Sandhi Vata / Kati Shoola (Vata-Kapha Prakriti, Vishamagni)
Procedures Done: Kati Basti 7 days with Dhanvantaram Taila, Patra Pinda Sweda
Past Medical History: Type 2 Diabetes for 8 years on Metformin 500mg BD
Family History: Father had severe rheumatoid arthritis
Known Allergies: NKDA (No known drug allergies)
Discharge Medications:
1. Yogaraj Guggulu 2 tabs BD after food with warm water
2. Dashamoola Kashayam 15ml BD before meals
3. Sahacharadi Taila external application nightly
Vitals on Discharge: BP 124/78 mmHg, Pulse 70 bpm, Weight 68 kg`,
  },
  {
    id: "sample-opd",
    title: "OPD Medical Report",
    type: "Medical report",
    description: "Outpatient clinical consultation record for hyperacidity (Amlapitta)",
    imageDataUri: createSvgDataUri("OPD Clinical Consultation Report", "Kayachikitsa Outpatient Department", [
      "Patient Name: Rahul Sharma     Age: 42 Yrs     Reg Date: 14-Mar-2024",
      "Chief Complaint: Severe burning sensation in chest and bloating for 2 months",
      "Symptoms: Hyperacidity, sour belching, insomnia, morning nausea",
      "Duration: 2 months",
      "Ayurvedic Assessment: Amlapitta (Pitta-Vata Vikriti, Tikshnagni, Annavaha Srotas)",
      "Past Medical History: Recurrent gastritis, tension headaches",
      "Family History: Mother has hypertension and acid peptic disease",
      "Known Allergies: Sulfa antibiotics",
      "Advised Treatment:",
      "• Avipattikar Churna 3g twice daily before meals with honey",
      "• Shankha Vati 2 tabs BD after meals with lukewarm water",
      "• Diet: Light warm diet, avoid spicy, sour and oily foods",
      "BP: 122/80 mmHg    Pulse: 78 bpm"
    ]),
    groundTruthText: `Kayachikitsa Outpatient Department · OPD Clinical Consultation Report
Patient Name: Rahul Sharma     Age: 42 Yrs     Reg Date: 14-Mar-2024
Chief Complaint: Severe burning sensation in chest and bloating for 2 months
Symptoms: Hyperacidity, sour belching, insomnia, morning nausea
Duration: 2 months
Ayurvedic Assessment: Amlapitta (Pitta-Vata Vikriti, Tikshnagni, Annavaha Srotas)
Past Medical History: Recurrent gastritis, tension headaches
Family History: Mother has hypertension and acid peptic disease
Known Allergies: Sulfa antibiotics
Advised Treatment:
• Avipattikar Churna 3g twice daily before meals with honey
• Shankha Vati 2 tabs BD after meals with lukewarm water
• Diet: Light warm diet, avoid spicy, sour and oily foods
BP: 122/80 mmHg    Pulse: 78 bpm`,
  },
];
