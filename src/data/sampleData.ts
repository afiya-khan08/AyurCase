// ─── Sample Data ────────────────────────────────────────────────────────────

export const RECORDS = [
  {
    id: "REC-2024-001",
    patientId: "AYU-2026-00126",
    problem: "Chronic Lower Back Pain",
    summary: "Persistent lumbar pain aggravated by prolonged sitting",
    date: "12 Mar 2024",
    doctor: "Dr. Priya Sharma",
    dosha: "Vata imbalance",
    started: "January 2024",
    location: "Lumbar region, L4-L5",
    development: "Began after long work-from-home hours. Worsened with cold weather and stress.",
    symptoms: ["Stiffness in mornings", "Radiating pain to left leg", "Reduced flexibility", "Disturbed sleep"],
    treatment: "Kati Basti, Abhyanga with Mahanarayan oil, Dashamoola kashayam 15ml twice daily",
    diet: "Warm, cooked foods. Avoid cold, raw, dry foods. Sesame seeds beneficial.",
    followup: "18 Apr 2024",
    status: "ongoing",
    prakriti: "Vata-Pitta",
    vikriti: "Vata Vikriti",
    agni: "Vishamagni",
    srotas: "Mamsavaha, Asthivaha Srotas",
    diagnosis: "Kati Shoola (Lumbar Spondylosis)",
    bp: "118/76", skin: "Dry", bodyFrame: "Lean", bloodGroup: "B+",
  },
  {
    id: "REC-2023-087",
    patientId: "AYU-2026-00126",
    problem: "Seasonal Allergic Rhinitis",
    summary: "Recurrent nasal congestion with seasonal pattern",
    date: "05 Sep 2023",
    doctor: "Dr. Arjun Menon",
    dosha: "Kapha-Vata",
    started: "August 2023",
    location: "Upper respiratory tract",
    development: "Annual occurrence during monsoon-autumn transition. Aggravated by dust and cold air.",
    symptoms: ["Nasal congestion", "Sneezing fits", "Watery eyes", "Mild headache"],
    treatment: "Nasya with Anu taila, Sitopaladi churna, Tulsi-ginger decoction",
    diet: "Warm liquids, honey with ginger. Avoid dairy, cold beverages.",
    followup: "03 Oct 2023",
    status: "resolved",
    prakriti: "Vata-Pitta",
    vikriti: "Kapha-Vata Vikriti",
    agni: "Mandagni",
    srotas: "Pranavaha Srotas",
    diagnosis: "Pratishyaya (Allergic Rhinitis)",
    bp: "116/74", skin: "Normal", bodyFrame: "Medium", bloodGroup: "B+",
  },
  {
    id: "REC-2023-041",
    patientId: "AYU-2026-00126",
    problem: "Digestive Imbalance (Agnimandya)",
    summary: "Irregular digestion with bloating and acidity",
    date: "22 Apr 2023",
    doctor: "Dr. Priya Sharma",
    dosha: "Pitta-Vata",
    started: "March 2023",
    location: "Gastric, small intestine",
    development: "Triggered by irregular meal timings, stress, and spicy food intake.",
    symptoms: ["Bloating after meals", "Hyperacidity", "Irregular bowel", "Low appetite in mornings"],
    treatment: "Avipattikar Churna 3g before meals, Shankha Vati 2 tabs, Amrutharishtam 15ml post meals",
    diet: "Eat at fixed times, light dinner, avoid spicy/fried. Cumin, coriander, fennel seeds.",
    followup: "20 May 2023",
    status: "resolved",
    prakriti: "Vata-Pitta",
    vikriti: "Pitta-Vata Vikriti",
    agni: "Tikshnagni",
    srotas: "Annavaha Srotas",
    diagnosis: "Amlapitta (Hyperacidity / GERD)",
    bp: "120/80", skin: "Oily", bodyFrame: "Medium", bloodGroup: "B+",
  },
];

export const PRESCRIPTIONS = [
  {
    id: "REC-2024-001",
    hospital: "AyurHeal Wellness Centre",
    hospitalAddress: "42 Green Park, Kozhikode, Kerala 673001",
    doctorName: "Dr. Priya Sharma",
    qualification: "BAMS, MD (Ayurveda), 14 yrs exp",
    registration: "KAY-2010-08721",
    date: "12 Mar 2024",
    patientName: "Aarav Mehta",
    patientId: "AYU-2026-00126",
    age: 34,
    medicines: [
      { name: "Dashamoola Kashayam", form: "Decoction", dosage: "15 ml", frequency: "Twice daily", duration: "30 days", timing: "Before meals", anupana: "Warm water" },
      { name: "Mahanarayan Tail", form: "Oil (external)", dosage: "Apply liberally", frequency: "Once daily (night)", duration: "30 days", timing: "Before sleep", anupana: "—" },
      { name: "Rasnasaptaka Kashayam", form: "Decoction", dosage: "10 ml", frequency: "Once daily", duration: "15 days", timing: "Morning empty stomach", anupana: "Honey (1 tsp)" },
    ],
    detailInfo: {
      overview: "Treatment for Vata-dominant Kati Shoola (lower back pain). Aims to pacify Vata, strengthen musculoskeletal system, and improve circulation.",
      procedure: "Kati Basti recommended weekly for 4 weeks. Warm sesame oil to be applied to lower back nightly. Avoid cold exposure to lumbar area.",
      contraindications: "Avoid fasting, cold baths, excessive sitting. No raw salads or cold drinks.",
      followup: "18 Apr 2024 — reassessment of mobility and pain levels",
      notes: "Patient to practice gentle yoga (Tadasana, Bhujangasana). Rest adequately. Warm water intake essential.",
      pathya: "Warm, unctuous foods; sesame seeds; ghee; ashwagandha milk at night",
      apathya: "Cold foods, excessive travel, irregular sleep, late nights",
    },
  },
];

export const APPOINTMENTS = [
  { id: "APT-001", time: "09:00", date: "14 Mar 2024", patient: "Aarav Mehta", patientId: "AYU-2026-00126", type: "Follow-up", duration: "30 min", status: "Scheduled", doctor: "Dr. Priya Sharma" },
  { id: "APT-002", time: "10:00", date: "14 Mar 2024", patient: "Sunita Rao", patientId: "AYU-2026-00118", type: "Consultation", duration: "45 min", status: "Scheduled", doctor: "Dr. Priya Sharma" },
  { id: "APT-003", time: "11:30", date: "14 Mar 2024", patient: "New Walk-in", patientId: "—", type: "Case Taking", duration: "60 min", status: "Scheduled", doctor: "Dr. Priya Sharma" },
  { id: "APT-004", time: "14:00", date: "14 Mar 2024", patient: "Rajan Pillai", patientId: "AYU-2026-00115", type: "Follow-up", duration: "30 min", status: "Scheduled", doctor: "Dr. Priya Sharma" },
  { id: "APT-005", time: "15:30", date: "14 Mar 2024", patient: "Meera Krishnan", patientId: "AYU-2026-00109", type: "Consultation", duration: "45 min", status: "Scheduled", doctor: "Dr. Priya Sharma" },
  { id: "APT-006", time: "09:00", date: "08 Mar 2024", patient: "Aarav Mehta", patientId: "AYU-2026-00126", type: "Consultation", duration: "45 min", status: "Completed", doctor: "Dr. Priya Sharma" },
  { id: "APT-007", time: "11:00", date: "01 Mar 2024", patient: "Rajan Pillai", patientId: "AYU-2026-00115", type: "Follow-up", duration: "30 min", status: "Completed", doctor: "Dr. Priya Sharma" },
  { id: "APT-P001", time: "09:00", date: "14 Mar 2024", patient: "Aarav Mehta", patientId: "AYU-2026-00126", type: "Follow-up", duration: "30 min", status: "Scheduled", doctor: "Dr. Priya Sharma" },
  { id: "APT-P002", time: "10:30", date: "22 Mar 2024", patient: "Aarav Mehta", patientId: "AYU-2026-00126", type: "Consultation", duration: "45 min", status: "Scheduled", doctor: "Dr. Arjun Menon" },
  { id: "APT-P003", time: "09:00", date: "08 Mar 2024", patient: "Aarav Mehta", patientId: "AYU-2026-00126", type: "Consultation", duration: "45 min", status: "Completed", doctor: "Dr. Priya Sharma" },
];

export const DOCTOR_PATIENTS = [
  { id: "AYU-2026-00126", name: "Aarav Mehta", age: 34, lastVisit: "12 Mar 2024", issue: "Chronic Lower Back Pain", status: "Active", dosha: "Vata-Pitta", phone: "+91 98765 43210", email: "aarav.mehta@email.com", bloodGroup: "B+", abha: "43-1234-5678-9012" },
  { id: "AYU-2026-00118", name: "Sunita Rao", age: 52, lastVisit: "08 Mar 2024", issue: "Menopausal Syndrome (Rajonivritti)", status: "Active", dosha: "Pitta-Vata", phone: "+91 98765 11100", email: "sunita.rao@email.com", bloodGroup: "A+", abha: "43-2345-6789-0123" },
  { id: "AYU-2026-00115", name: "Rajan Pillai", age: 61, lastVisit: "01 Mar 2024", issue: "Osteoarthritis (Sandhi Vata)", status: "Monitoring", dosha: "Vata-Kapha", phone: "+91 94400 22200", email: "rajan.pillai@email.com", bloodGroup: "O+", abha: "43-3456-7890-1234" },
  { id: "AYU-2026-00109", name: "Meera Krishnan", age: 28, lastVisit: "22 Feb 2024", issue: "PCOS & Hormonal Imbalance", status: "Active", dosha: "Pitta-Kapha", phone: "+91 99900 33300", email: "meera.k@email.com", bloodGroup: "AB+", abha: "43-4567-8901-2345" },
  { id: "AYU-DEL-2026-9021", name: "Rahul Sharma", age: 42, lastVisit: "18 Feb 2024", issue: "Chronic Insomnia & Tension Headaches", status: "Active", dosha: "Vata", phone: "+91 98000 00001", email: "rahul.sharma@email.com", bloodGroup: "B-", abha: "43-5678-9012-3456" },
  { id: "AYU-2026-00101", name: "Priya Nair", age: 35, lastVisit: "10 Feb 2024", issue: "Thyroid Imbalance (Hypothyroid)", status: "Active", dosha: "Kapha-Vata", phone: "+91 98000 00002", email: "priya.nair@email.com", bloodGroup: "A-", abha: "43-6789-0123-4567" },
  { id: "AYU-2026-00098", name: "Rameshwar Lal", age: 68, lastVisit: "05 Feb 2024", issue: "Prameha (Diabetes Mellitus)", status: "Monitoring", dosha: "Kapha-Pitta", phone: "+91 98000 00003", email: "rameshwar.l@email.com", bloodGroup: "O-", abha: "43-7890-1234-5678" },
];

export const NOTIFICATIONS = [
  { id: 1, type: "appointment", message: "Appointment with Aarav Mehta at 09:00 today", time: "Today, 08:30", read: false },
  { id: 2, type: "case", message: "Case REC-2024-001 updated: Follow-up due in 5 days", time: "Today, 08:00", read: false },
  { id: 3, type: "record", message: "New lab report attached to Sunita Rao's file", time: "Yesterday, 16:45", read: true },
  { id: 4, type: "appointment", message: "Appointment with Rajan Pillai confirmed for 14 Mar 2024", time: "Yesterday, 14:20", read: true },
  { id: 5, type: "system", message: "Doctor credential verification approved", time: "Yesterday, 10:00", read: true },
];

export const ADMIN_DOCTORS = [
  { id: "DOC-001", name: "Dr. Priya Sharma", email: "priya.sharma@aiia.gov.in", qualification: "BAMS, MD Ayurveda", specialization: "Kayachikitsa", institution: "AIIA", status: "Verified", registered: "12 Jan 2024", patients: 42 },
  { id: "DOC-002", name: "Dr. Arjun Menon", email: "arjun.menon@hospital.gov.in", qualification: "BAMS", specialization: "Panchakarma", institution: "Govt. Ayurveda Hospital", status: "Verified", registered: "03 Feb 2024", patients: 28 },
  { id: "DOC-003", name: "Dr. Kavita Iyer", email: "kavita.iyer@email.com", qualification: "BAMS, PhD", specialization: "Streeroga", institution: "Private", status: "Pending", registered: "08 Mar 2024", patients: 0 },
  { id: "DOC-004", name: "Dr. Suresh Gupta", email: "suresh.gupta@email.com", qualification: "BAMS", specialization: "Kayachikitsa", institution: "Private", status: "Pending", registered: "11 Mar 2024", patients: 0 },
];

export const AUDIT_LOGS = [
  { id: 1, action: "Doctor Login", user: "Dr. Priya Sharma", ip: "192.168.1.102", time: "14 Mar 2024, 08:15", status: "Success" },
  { id: 2, action: "Case Created", user: "Dr. Priya Sharma", ip: "192.168.1.102", time: "14 Mar 2024, 08:45", status: "Success" },
  { id: 3, action: "Patient Registered", user: "Dr. Arjun Menon", ip: "192.168.1.105", time: "13 Mar 2024, 17:30", status: "Success" },
  { id: 4, action: "Doctor Login Attempt", user: "unknown@email.com", ip: "203.0.113.42", time: "13 Mar 2024, 02:11", status: "Failed" },
  { id: 5, action: "Admin Login", user: "admin@aiia.gov.in", ip: "192.168.1.1", time: "13 Mar 2024, 09:00", status: "Success" },
];

export const DOCUMENTS = [
  { id: "DOC-2024-01", name: "Blood Report — CBC Panel", type: "Lab Report", date: "10 Mar 2024", status: "Approved", size: "2.4 MB" },
  { id: "DOC-2024-02", name: "X-Ray — Lumbar Spine", type: "Diagnostic", date: "08 Mar 2024", status: "Approved", size: "5.1 MB" },
  { id: "DOC-2023-08", name: "Prescription — Sep 2023", type: "Prescription", date: "05 Sep 2023", status: "Approved", size: "0.8 MB" },
];
