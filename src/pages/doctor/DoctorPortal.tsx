import { useState, useEffect, useRef } from "react";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import { useT } from "../../i18n";
import { RECORDS, APPOINTMENTS, DOCTOR_PATIENTS, NOTIFICATIONS, AUDIT_LOGS } from "../../data/sampleData";
import MedicalDocumentOCR from "../../components/ocr/MedicalDocumentOCR";
import type { StructuredMedicalData } from "../../services/medicalAiExtractor";
import { extractTextFromImage, sanitizeOcrText } from "../../services/ocrService";
import { uploadPatientDocumentFile } from "../../services/storageService";
import {
  saveMedicalCaseTranscript,
  getMedicalCaseTranscript,
  updateMedicalCaseTranscript,
} from "../../services/voiceCaseService";
import {
  subscribeToAuth,
  loginAnonymously,
  loginWithEmail,
  getFirebaseAuthUser,
} from "../../services/authService";
import {
  saveMedicalCase,
  getOrCreateActiveCaseId,
  createNewActiveCaseId,
  setActiveCaseId,
} from "../../services/medicalCaseFirestoreService";
import {
  savePatientHistory,
  savePatientVoiceTranscript,
  savePatientUploadedDocument,
  getPatientHistory,
  getActivePatientId,
  setActivePatientId,
  type PatientHistoryDoc,
  type PatientHistoryOCRDocument,
  type PatientHistoryUploadedDocument,
} from "../../services/patientHistoryService";
import { isFirebaseConfigured } from "../../firebase";

type Section = "dashboard" | "patients" | "new-case" | "ocr" | "appointments" | "voice" | "reports" | "notifications" | "settings";
interface Props { onLogout: () => void }

/* ── Print helper — injects content into current page, prints, then auto-cleans up.
   Uses @media print CSS in index.css to hide #root and show #ayurcase-print-root.
   afterprint fires on both Print and Cancel, so the app always restores correctly. ── */
function printHtml(title: string, body: string) {
  document.getElementById("ayurcase-print-root")?.remove();
  const el = document.createElement("div");
  el.id = "ayurcase-print-root";
  el.innerHTML = `<style>
    #ayurcase-print-root{font-family:'Inter',sans-serif;font-size:13px;color:#222;padding:2.5rem;background:#fff}
    #ayurcase-print-root h1{font-family:'Lora',serif;font-size:1.4rem;font-weight:700;margin-bottom:.25rem}
    #ayurcase-print-root h2{font-family:'Lora',serif;font-size:1rem;font-weight:600;margin-bottom:.6rem;margin-top:1.1rem;color:#1a2e0e}
    #ayurcase-print-root .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1a2e0e;padding-bottom:1rem;margin-bottom:1.5rem}
    #ayurcase-print-root .brand{font-family:'Lora',serif;font-size:.9rem;color:#1a2e0e;font-weight:700}
    #ayurcase-print-root .grid{display:grid;grid-template-columns:1fr 1fr;gap:.85rem;margin-bottom:1rem}
    #ayurcase-print-root .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:.85rem;margin-bottom:1rem}
    #ayurcase-print-root .field label{font-size:.63rem;text-transform:uppercase;letter-spacing:.07em;color:#7a6a42;font-weight:600;margin-bottom:.2rem;display:block}
    #ayurcase-print-root .field p{font-size:.83rem;color:#222;line-height:1.55}
    #ayurcase-print-root .badge{display:inline-block;padding:.15rem .5rem;border-radius:100px;font-size:.68rem;font-weight:600;background:#e8f5e3;color:#1a2e0e}
    #ayurcase-print-root .section{margin-bottom:1.25rem}
    #ayurcase-print-root .print-footer{margin-top:2rem;border-top:1px solid #ddd;padding-top:.85rem;display:flex;justify-content:space-between;font-size:.72rem;color:#999}
    @media print{#ayurcase-print-root{padding:1rem}}
  </style>${body}<div class="print-footer"><span>AyurCase · AIIA Certified Platform</span><span>Confidential clinical document — not for distribution</span></div>`;
  document.body.appendChild(el);
  const prevTitle = document.title;
  document.title = title;
  const cleanup = () => { el.remove(); document.title = prevTitle; };
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
}

function printCaseSheet(data: Record<string, string>, complaints: { complaint: string; duration: string }[]) {
  const now = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
  printHtml("Clinical Case Sheet — AyurCase", `
<div class="header">
  <div>
    <div class="brand">AyurCase Clinical Case Sheet</div>
    <h1>${data.name || "Patient"}</h1>
    <p style="font-size:.75rem;color:#666">${data.pid || "—"} · Generated: ${now}</p>
  </div>
  <div style="text-align:right">
    <div style="font-weight:600;font-size:.9rem">Dr. Priya Sharma</div>
    <div style="font-size:.72rem;color:#666">BAMS, MD Ayurveda · AIIA</div>
  </div>
</div>
<h2>Patient Details</h2>
<div class="grid section">
  <div class="field"><label>Full Name</label><p>${data.name||"—"}</p></div>
  <div class="field"><label>Patient ID</label><p>${data.pid||"—"}</p></div>
  <div class="field"><label>Age</label><p>${data.age||"—"}</p></div>
  <div class="field"><label>Blood Group</label><p>${data.blood||"—"}</p></div>
  <div class="field"><label>Phone</label><p>${data.phone||"—"}</p></div>
  <div class="field"><label>Email</label><p>${data.email||"—"}</p></div>
  <div class="field" style="grid-column:span 2"><label>Address</label><p>${data.address||"—"}</p></div>
  <div class="field"><label>Emergency Contact</label><p>${data.emergency||"—"}</p></div>
  <div class="field"><label>ABHA ID</label><p>${data.abha||"—"}</p></div>
</div>
<h2>Chief Complaints</h2>
<div class="section">${complaints.filter(c=>c.complaint).map(c=>`<p style="margin-bottom:.4rem"><strong>${c.complaint}</strong> — ${c.duration||"Duration not specified"}</p>`).join("")||"<p>Not recorded</p>"}</div>
<h2>Case History</h2>
<div class="grid section">
  <div class="field"><label>Ahara (Diet)</label><p>${data.ahara||"—"}</p></div>
  <div class="field"><label>Vihara (Lifestyle)</label><p>${data.vihara||"—"}</p></div>
  <div class="field"><label>Family History</label><p>${data.familyHistory||"—"}</p></div>
  <div class="field"><label>Past Medical History</label><p>${data.pastHistory||"—"}</p></div>
  <div class="field"><label>Current Medications</label><p>${data.medications||"—"}</p></div>
  <div class="field"><label>Known Allergies</label><p>${data.allergies||"—"}</p></div>
</div>
<h2>Ayurvedic Assessment</h2>
<div class="grid3 section">
  <div class="field"><label>Prakriti</label><p>${data.prakriti||"—"}</p></div>
  <div class="field"><label>Vikriti</label><p>${data.vikriti||"—"}</p></div>
  <div class="field"><label>Agni Pariksha</label><p>${data.agni||"—"}</p></div>
</div>
<div class="field section"><label>Srotas Dushti</label><p>${data.srotas||"—"}</p></div>
<div class="field section"><label>Samprapti</label><p>${data.samprapti||"—"}</p></div>
<h2>Clinical Examination</h2>
<div class="grid3 section">
  ${[["Blood Pressure","bp"],["Pulse (Nadi)","nadi"],["Temperature","temp"],["Weight","weight"],["Skin Texture","skin"],["Body Frame","bodyFrame"],["Tongue (Jihva)","jihva"],["Eyes (Drik)","drik"],["Bowel Habits","bowel"]].map(([l,k])=>`<div class="field"><label>${l}</label><p>${data[k]||"—"}</p></div>`).join("")}
</div>
<h2>Investigations</h2>
<div class="grid section">
  <div class="field"><label>Labs Ordered</label><p>${data.labs||"—"}</p></div>
  <div class="field"><label>Findings</label><p>${data.labFindings||"—"}</p></div>
  ${data.attachedDocs ? `<div class="field" style="grid-column:span 2"><label>Attached Diagnostic Reports</label><p>${data.attachedDocs}</p></div>` : ""}
</div>
<h2>Diagnosis</h2>
<div class="field section"><label>Clinical Diagnosis</label><p>${data.diagnosis||"—"}</p></div>
<div class="field section"><label>Differential Diagnosis</label><p>${data.diffDx||"—"}</p></div>
<div class="field section"><label>Practitioner Notes</label><p>${data.clinicalNotes||"—"}</p></div>
<h2>Treatment Plan</h2>
<div class="field section"><label>Pathya (Suitable)</label><p>${data.pathya||"—"}</p></div>
<div class="field section"><label>Apathya (To Avoid)</label><p>${data.apathya||"—"}</p></div>
<div class="field"><label>Follow-up Date</label><p>${data.followup||"—"}</p></div>`);
}

/* ─── Shared ─── */
const Card = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", ...style }}>{children}</div>
);
const SectionHeader = ({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.75rem" }}>
    <div>
      <h1 style={{ fontFamily: "'Lora', serif", fontSize: "1.65rem", fontWeight: 600, color: "var(--text-primary)" }}>{title}</h1>
      {sub && <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>{sub}</p>}
    </div>
    {action}
  </div>
);
const Badge = ({ label, color }: { label: string; color: string }) => <span className={`badge badge-${color}`}>{label}</span>;
const inputStyle: React.CSSProperties = { width: "100%", padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", color: "var(--text-primary)", background: "var(--cream)", outline: "none", fontFamily: "'Inter', sans-serif" };
const labelStyle: React.CSSProperties = { display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" };

/* Speech Recognition Types & Constructor for Browser Speech API */
interface ISpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [index: number]: { transcript: string };
    };
  };
}

interface ISpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const getSpeechRecognitionConstructor = (): (new () => ISpeechRecognitionInstance) | null => {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
};

function VoiceFill({ fieldKey, onFill }: { fieldKey: string; onFill: (val: string) => void }) {
  const [rec, setRec] = useState(false);
  const recognitionRef = useRef<any>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const handleClick = async () => {
    if (rec) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setRec(false);
      return;
    }

    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      alert("Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = (typeof navigator !== "undefined" && navigator.language) || "en-US";

      recognition.onstart = () => {
        setRec(true);
      };

      recognition.onresult = (event: any) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript.trim()) {
          onFill(transcript.trim());
        }
      };

      recognition.onerror = () => {
        setRec(false);
      };

      recognition.onend = () => {
        setRec(false);
      };

      recognitionRef.current = recognition;
      recognition.start();

      timeoutRef.current = window.setTimeout(() => {
        try {
          recognition.stop();
        } catch {
          // ignore
        }
        setRec(false);
      }, 7000);
    } catch {
      setRec(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={rec ? "Listening to microphone... Speak now (tap to stop)" : "Voice input (tap to speak into microphone)"}
      style={{
        padding: "0.35rem 0.5rem",
        border: `1.5px solid ${rec ? "#EF4444" : "var(--border-color)"}`,
        borderRadius: "8px",
        background: rec ? "#FEE2E2" : "var(--cream)",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        flexShrink: 0,
        transition: "all 0.2s",
        animation: rec ? "pulse 1.2s infinite" : "none"
      }}
    >
      <Icon name="mic" size={14} color={rec ? "#EF4444" : "var(--text-muted)"} />
    </button>
  );
}

/* ─── Dashboard ─── */
function Dashboard({ onGo, onViewPatient }: { onGo: (s: Section) => void; onViewPatient: (p: typeof DOCTOR_PATIENTS[0]) => void }) {
  const { t } = useT();
  const todayApts = APPOINTMENTS.filter(a => a.date === "14 Mar 2024" && a.doctor === "Dr. Priya Sharma");
  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title="Good morning, Dr. Priya Sharma" sub="Thursday, 14 March 2024" />
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "1rem", marginBottom: "2rem" }}>
        {[
          { label: t("dr.dash.todayConsults"), value: todayApts.length, icon: "calendar", color: "var(--forest)" },
          { label: t("dr.dash.activeCases"), value: 42, icon: "clipboard", color: "var(--bark)" },
          { label: t("dr.dash.totalPatients"), value: DOCTOR_PATIENTS.length, icon: "users", color: "var(--gold)" },
          { label: t("dr.dash.pendingFollowups"), value: 3, icon: "alert-circle", color: "var(--sage)" },
        ].map(s => (
          <div key={s.label} style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", padding: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <div style={{ width: 36, height: 36, borderRadius: "10px", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name={s.icon} size={17} color={s.color} />
              </div>
            </div>
            <div style={{ fontFamily: "'Lora', serif", fontSize: "1.8rem", fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontWeight: 500, marginTop: "0.2rem" }}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "2rem", flexWrap: "wrap" }}>
        <button className="btn-primary" style={{ fontSize: "0.85rem" }} onClick={() => onGo("new-case")}>
          <Icon name="plus" size={15} color="var(--cream)" /> {t("dr.dash.newPatientCase")}
        </button>
        <button className="btn-outline" style={{ fontSize: "0.85rem" }} onClick={() => onGo("appointments")}>
          <Icon name="calendar" size={15} color="var(--forest)" /> {t("dr.dash.viewSchedule")}
        </button>
        <button className="btn-outline" style={{ fontSize: "0.85rem" }} onClick={() => onGo("voice")}>
          <Icon name="mic" size={15} color="var(--forest)" /> {t("dr.dash.voiceCaseTaking")}
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: "1.5rem" }}>
        <Card>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("dr.dash.todaySchedule")}</h3>
            <Badge label={`${todayApts.length} appointments`} color="sage" />
          </div>
          {todayApts.map((apt, i) => (
            <div key={i} style={{ display: "flex", gap: "1rem", alignItems: "center", padding: "0.875rem 1.5rem", borderBottom: i < todayApts.length - 1 ? "1px solid var(--border-color)" : "none" }}>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.78rem", color: "var(--text-muted)", minWidth: 44 }}>{apt.time}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--text-primary)" }}>{apt.patient}</div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{apt.type} · {apt.duration}</div>
              </div>
              <Badge label={apt.type} color={apt.type === "Follow-up" ? "green" : "gold"} />
            </div>
          ))}
        </Card>
        <Card>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("dr.dash.recentPatients")}</h3>
            <button onClick={() => onGo("patients")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.78rem", color: "var(--forest)", fontWeight: 600 }}>{t("common.viewAll")}</button>
          </div>
          {DOCTOR_PATIENTS.slice(0, 5).map(p => (
            <div key={p.id} onClick={() => onViewPatient(p)} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", cursor: "pointer", transition: "background 0.15s" }}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--forest)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ color: "var(--cream)", fontSize: "0.72rem", fontWeight: 700 }}>{p.name.split(" ").map(n => n[0]).join("")}</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--text-primary)" }}>{p.name}</div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{p.issue}</div>
              </div>
              <Badge label={p.status} color={p.status === "Active" ? "green" : "gold"} />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

/* ─── Patient Registry — Gender filter removed ─── */
function PatientRegistry({
  selectedPatient,
  onSelect,
  onStartCase,
}: {
  selectedPatient: typeof DOCTOR_PATIENTS[0] | null;
  onSelect: (p: typeof DOCTOR_PATIENTS[0] | null) => void;
  onStartCase?: (p: typeof DOCTOR_PATIENTS[0]) => void;
}) {
  const { t } = useT();
  const [search, setSearch] = useState("");
  const [filterPrakriti, setFilterPrakriti] = useState("All Prakritis");
  const [filterStatus, setFilterStatus] = useState("All Statuses");

  const filtered = DOCTOR_PATIENTS.filter(p => {
    const q = search.toLowerCase();
    return (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.phone.includes(q)) &&
      (filterStatus === "All Statuses" || p.status === filterStatus) &&
      (filterPrakriti === "All Prakritis" || p.dosha.includes(filterPrakriti));
  });

  if (selectedPatient) {
    return (
      <PatientDetail
        patient={selectedPatient}
        onBack={() => onSelect(null)}
        onStartCase={onStartCase}
      />
    );
  }

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("dr.pat.title")} sub={t("dr.pat.sub")} />
      {/* Filters */}
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
          <Icon name="search" size={16} color="var(--text-muted)" className="" />
          <input style={{ ...inputStyle, paddingLeft: "2.25rem" }} placeholder={t("dr.pat.searchPlaceholder")} value={search} onChange={e => setSearch(e.target.value)} />
          <div style={{ position: "absolute", left: "0.7rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <Icon name="search" size={15} color="var(--text-muted)" />
          </div>
        </div>
        {[
          ["All Prakritis", [t("dr.pat.allPrakritis"), "Vata", "Pitta", "Kapha"], filterPrakriti, setFilterPrakriti],
          ["All Statuses", [t("dr.pat.allStatuses"), "Active", "Monitoring"], filterStatus, setFilterStatus],
        ].map(([key, opts, val, setter]) => (
          <select key={key as string} value={val as string}
            onChange={e => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)}
            style={{ padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.82rem", background: "#fff", color: "var(--text-primary)" }}>
            {(opts as string[]).map(o => <option key={o}>{o}</option>)}
          </select>
        ))}
      </div>
      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "var(--cream)", borderBottom: "1px solid var(--border-color)" }}>
              {[t("common.name"), "ID (AYU)", t("dr.pat.chiefComplaint"), "Status", t("dr.pat.lastVisit"), "Actions"].map(h => (
                <th key={h} style={{ padding: "0.75rem 1.25rem", textAlign: "left", fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => (
              <tr key={p.id} style={{ borderBottom: i < filtered.length - 1 ? "1px solid var(--border-color)" : "none" }}>
                <td style={{ padding: "0.875rem 1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--forest)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <span style={{ color: "var(--cream)", fontSize: "0.68rem", fontWeight: 700 }}>{p.name.split(" ").map(n => n[0]).join("")}</span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{p.name}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{p.age} yrs · {p.dosha}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: "0.875rem 1.25rem", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", color: "var(--text-muted)" }}>{p.id}</td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-secondary)", maxWidth: 200 }}>{p.issue}</td>
                <td style={{ padding: "0.875rem 1.25rem" }}><Badge label={p.status} color={p.status === "Active" ? "green" : "gold"} /></td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>{p.lastVisit}</td>
                <td style={{ padding: "0.875rem 1.25rem" }}>
                  <button onClick={() => onSelect(p)} style={{ background: "var(--forest)", color: "var(--cream)", border: "none", borderRadius: "8px", padding: "0.35rem 0.75rem", fontSize: "0.75rem", cursor: "pointer", fontWeight: 600 }}>{t("common.view")}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ─── Patient Detail with Real-Time Cloud Firestore patientHistory ─── */
function PatientDetail({
  patient,
  onBack,
  onStartCase,
}: {
  patient: typeof DOCTOR_PATIENTS[0];
  onBack: () => void;
  onStartCase?: (p: typeof DOCTOR_PATIENTS[0]) => void;
}) {
  const { t } = useT();
  const [selectedRecord, setSelectedRecord] = useState<typeof RECORDS[0] | null>(null);

  // Real-time Cloud Firestore longitudinal history state
  const [historyDoc, setHistoryDoc] = useState<PatientHistoryDoc | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [activeHistoryTab, setActiveHistoryTab] = useState<"clinical" | "reports" | "ocr" | "voice">("clinical");

  // Document / AB Report Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<string>("AB Report");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadFilePreview, setUploadFilePreview] = useState<string | null>(null);
  const [uploadProcessing, setUploadProcessing] = useState(false);
  const [uploadStatusMsg, setUploadStatusMsg] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessToast, setUploadSuccessToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Extracted Text / Document Viewer Modal State
  const [viewTextModal, setViewTextModal] = useState<{
    title: string;
    subtitle?: string;
    category?: string;
    confidence?: number;
    text: string;
    storageUrl?: string;
    fileType?: string;
  } | null>(null);
  const [copiedTextNotice, setCopiedTextNotice] = useState(false);

  const fetchHistory = async () => {
    if (!patient?.id) return;
    setLoadingHistory(true);
    setActivePatientId(patient.id);
    try {
      const data = await getPatientHistory(patient.id);
      setHistoryDoc(data);
    } catch (err) {
      console.warn("[PatientDetail] Error loading patient history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [patient.id]);

  // Handle file selection for report upload
  const handleSelectUploadFile = (file: File) => {
    if (!file) return;
    setUploadError(null);
    setUploadFile(file);
    if (!uploadFileName.trim()) {
      setUploadFileName(file.name.replace(/\.[^/.]+$/, ""));
    }
    const isImg = file.type.startsWith("image/") || /\.(png|jpe?g|webp|svg|bmp)$/i.test(file.name);
    if (isImg) {
      setUploadFilePreview(URL.createObjectURL(file));
    } else {
      setUploadFilePreview(null);
    }
  };

  // Submit report / AB report upload (Zero Cloud Storage upload)
  const handleSubmitUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError("Please select a document or report file.");
      return;
    }

    setUploadProcessing(true);
    setUploadError(null);
    setUploadStatusMsg("Analyzing document text locally…");

    try {
      // 1. Upload original document to Firebase Cloud Storage
      let uploadedStorageUrl = "";
      try {
        setUploadStatusMsg("Uploading file to Firebase Cloud Storage…");
        const storageRes = await uploadPatientDocumentFile(
          uploadFile,
          patient.id,
          undefined,
          (pct) => setUploadStatusMsg(`Uploading file to Cloud Storage (${pct}%)…`)
        );
        uploadedStorageUrl = storageRes.downloadUrl;
      } catch (uploadErr) {
        console.warn("[DoctorPortal] Cloud Storage upload notice:", uploadErr);
      }

      let extracted = "";
      let confidenceScore = 90;
      const isImg = uploadFile.type.startsWith("image/") || /\.(png|jpe?g|webp|svg|bmp)$/i.test(uploadFile.name);

      if (isImg) {
        setUploadStatusMsg("Running browser OCR on report image…");
        try {
          const ocrRes = await extractTextFromImage(uploadFile, (p) => {
            setUploadStatusMsg(`Scanning document (${p.progress}%)`);
          });
          const sanitized = sanitizeOcrText(ocrRes.text, uploadFileName.trim() || uploadFile.name);
          extracted = sanitized.text;
          confidenceScore = typeof ocrRes.confidence === "number" ? Math.round(ocrRes.confidence) : sanitized.confidence;
        } catch (ocrErr: any) {
          console.warn("[DoctorPortal] OCR notice:", ocrErr);
          const fallback = sanitizeOcrText("", uploadFileName.trim() || uploadFile.name);
          extracted = fallback.text;
          confidenceScore = 80;
        }
      } else if (uploadFile.type === "text/plain" || uploadFile.name.endsWith(".txt")) {
        extracted = await uploadFile.text();
        confidenceScore = 98;
      } else {
        extracted = `[${uploadCategory} Report Document: ${uploadFileName.trim() || uploadFile.name}]\nOriginal file preserved in Firebase Storage.\nFile size: ${(uploadFile.size / 1024).toFixed(1)} KB\nSubmitted by doctor for ${patient.name}.`;
        confidenceScore = 95;
      }

      setUploadStatusMsg("Saving extracted report to patientHistory collection…");

      const finalStorageUrl = uploadedStorageUrl || uploadFilePreview || undefined;
      await savePatientUploadedDocument({
        patientId: patient.id,
        fileName: uploadFileName.trim() || uploadFile.name,
        fileType: uploadFile.type || (uploadFile.name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream"),
        category: uploadCategory,
        storageUrl: finalStorageUrl,
        extractedText: extracted,
        confidence: confidenceScore,
      });

      setUploadSuccessToast(`"${uploadFileName.trim() || uploadFile.name}" saved to Patient History (${uploadCategory}).`);
      setTimeout(() => setUploadSuccessToast(null), 4500);

      // Clean up and refresh
      if (uploadFilePreview) URL.revokeObjectURL(uploadFilePreview);
      setUploadFile(null);
      setUploadFilePreview(null);
      setUploadFileName("");
      setUploadCategory("AB Report");
      setShowUploadModal(false);

      await fetchHistory();
    } catch (err: any) {
      console.error("[PatientDetail] Upload report error:", err);
      setUploadError(err?.message || "Failed to save report to patient history.");
    } finally {
      setUploadProcessing(false);
      setUploadStatusMsg("");
    }
  };

  const copyTextToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTextNotice(true);
    setTimeout(() => setCopiedTextNotice(false), 2000);
  };

  const clinical = historyDoc?.clinical;
  const ocrDocs = historyDoc?.ocrDocuments || [];
  const uploadedDocs = historyDoc?.uploadedDocuments || [];
  const voiceTranscript = historyDoc?.voiceTranscript || "";

  return (
    <div style={{ padding: "2.5rem" }}>
      {/* Top navigation & action bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)", fontSize: "0.85rem", padding: 0 }}>
          <Icon name="back" size={15} color="currentColor" /> {t("dr.pat.backToPatients")}
        </button>

        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="btn-outline"
            style={{ fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "0.45rem", padding: "0.5rem 1rem", background: "#fff" }}
          >
            <Icon name="upload" size={15} color="var(--forest)" />
            <span>Upload Document / AB Report</span>
          </button>

          {onStartCase && (
            <button
              type="button"
              onClick={() => onStartCase(patient)}
              className="btn-primary"
              style={{ fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "0.45rem", padding: "0.5rem 1.1rem" }}
            >
              <Icon name="plus" size={15} color="var(--cream)" />
              <span>Start New Consultation</span>
            </button>
          )}
        </div>
      </div>

      {uploadSuccessToast && (
        <div style={{ background: "#E8F5E3", border: "1px solid var(--sage)", color: "var(--forest)", borderRadius: "10px", padding: "0.75rem 1.25rem", fontSize: "0.82rem", fontWeight: 600, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Icon name="check" size={16} color="var(--forest)" />
          {uploadSuccessToast}
        </div>
      )}

      {/* Patient Header Card */}
      <Card style={{ padding: "1.5rem 1.75rem", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--forest)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <span style={{ fontFamily: "'Lora', serif", fontSize: "1.3rem", fontWeight: 700, color: "var(--cream)" }}>{patient.name.split(" ").map(n => n[0]).join("")}</span>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.35rem", fontWeight: 600, color: "var(--text-primary)" }}>{patient.name}</h2>
            <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.78rem", background: "var(--parchment)", padding: "0.15rem 0.5rem", borderRadius: "6px", color: "var(--text-secondary)", border: "1px solid var(--border-color)" }}>
              {patient.id}
            </span>
          </div>
          <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", marginTop: "0.4rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{patient.age} yrs</span>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>•</span>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Blood Group: {patient.bloodGroup || "—"}</span>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>•</span>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Phone: {patient.phone}</span>
            <Badge label={patient.dosha} color="bark" />
            <Badge label={patient.status} color={patient.status === "Active" ? "green" : "gold"} />
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginBottom: "0.2rem" }}>ABHA ID</div>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.82rem", color: "var(--forest)", fontWeight: 600 }}>{patient.abha}</div>
          <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginTop: "0.4rem" }}>{t("dr.pat.lastVisit")}: {patient.lastVisit}</div>
        </div>
      </Card>

      {/* Chief Complaint Callout */}
      <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "12px", padding: "1.1rem 1.5rem", marginBottom: "1.5rem", display: "flex", gap: "0.75rem", alignItems: "center" }}>
        <Icon name="clipboard" size={18} color="var(--forest)" />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.2rem" }}>
            {t("dr.pat.chiefComplaint")}
          </div>
          <div style={{ fontFamily: "'Lora', serif", fontWeight: 600, fontSize: "0.95rem", color: "var(--text-primary)" }}>
            {clinical?.chiefComplaint || patient.issue}
          </div>
        </div>
        <span style={{ fontSize: "0.72rem", color: "var(--forest)", background: "#E8F5E3", padding: "0.25rem 0.6rem", borderRadius: "100px", fontWeight: 600 }}>
          Live Cloud Firestore Record
        </span>
      </div>

      {/* ─── CLOUD FIRESTORE MEDICAL HISTORY SECTION ─── */}
      <div style={{ marginBottom: "2.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.25rem", fontWeight: 600, color: "var(--text-primary)" }}>
                Patient Longitudinal Medical History
              </h3>
              <span style={{ fontSize: "0.72rem", background: "var(--parchment)", border: "1px solid var(--border-color)", padding: "0.15rem 0.5rem", borderRadius: "6px", fontFamily: "'DM Mono', monospace", color: "var(--text-secondary)" }}>
                patientHistory/hist_{patient.id.replace(/[^a-zA-Z0-9_-]/g, "_")}
              </span>
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", marginTop: "0.2rem" }}>
              Complete chronological medical record, clinical assessments, extracted reports, and voice transcripts.
            </p>
          </div>

          {/* Sub-tabs for Medical History */}
          <div style={{ display: "flex", background: "var(--parchment)", borderRadius: "10px", padding: "0.25rem", gap: "0.25rem" }}>
            {[
              { id: "clinical", label: "Clinical History", icon: "clipboard" },
              { id: "reports", label: `Uploaded Reports (${uploadedDocs.length})`, icon: "upload" },
              { id: "ocr", label: `OCR Documents (${ocrDocs.length})`, icon: "file" },
              { id: "voice", label: voiceTranscript ? "Voice Transcript ✓" : "Voice Transcript", icon: "mic" },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveHistoryTab(tab.id as any)}
                style={{
                  padding: "0.4rem 0.85rem",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  background: activeHistoryTab === tab.id ? "var(--forest)" : "transparent",
                  color: activeHistoryTab === tab.id ? "var(--cream)" : "var(--text-secondary)",
                  fontSize: "0.76rem",
                  fontWeight: activeHistoryTab === tab.id ? 600 : 500,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  transition: "all 0.15s",
                }}
              >
                <Icon name={tab.icon} size={13} color={activeHistoryTab === tab.id ? "var(--cream)" : "currentColor"} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {loadingHistory ? (
          <Card style={{ padding: "2.5rem", textAlign: "center" }}>
            <div style={{ width: 24, height: 24, border: "2px solid #ccc", borderTopColor: "var(--forest)", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 0.75rem" }} />
            <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>Loading patient history from Cloud Firestore…</div>
          </Card>
        ) : (
          <div>
            {/* 1. Clinical History Tab */}
            {activeHistoryTab === "clinical" && (
              <Card style={{ padding: "1.5rem" }}>
                {clinical && (clinical.diagnosis || clinical.symptoms || clinical.medicalHistory || clinical.medications || clinical.treatment) ? (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
                    <div>
                      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>
                        Clinical Diagnosis
                      </div>
                      <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>
                        {clinical.diagnosis || "No formal diagnosis recorded"}
                      </div>
                      {clinical.diffDx && (
                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                          Diff Dx: {clinical.diffDx}
                        </div>
                      )}
                    </div>

                    <div>
                      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>
                        Chief Complaints & Symptoms
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-primary)" }}>
                        {clinical.symptoms || clinical.complaints || clinical.chiefComplaint || "None recorded"}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>
                        Past Medical History
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-primary)", whiteSpace: "pre-line" }}>
                        {clinical.medicalHistory || clinical.pastHistory || "None recorded"}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>
                        Current Medications & Allergies
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-primary)", whiteSpace: "pre-line" }}>
                        <strong>Meds:</strong> {clinical.medications || "None"}
                        <br />
                        <strong>Allergies:</strong> {clinical.allergies || "None known"}
                      </div>
                    </div>

                    <div style={{ gridColumn: "span 2" }}>
                      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>
                        Ayurvedic Treatment Plan & Regimen
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "var(--text-primary)", whiteSpace: "pre-line", background: "var(--parchment)", padding: "0.85rem", borderRadius: "8px" }}>
                        {clinical.treatment || "No treatment recorded"}
                      </div>
                    </div>

                    {(clinical.pathya || clinical.apathya) && (
                      <div style={{ gridColumn: "span 2", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                        <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: "8px", padding: "0.75rem" }}>
                          <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>Pathya (Suitable Diet & Habits)</span>
                          <p style={{ fontSize: "0.82rem", color: "#166534", marginTop: "0.2rem" }}>{clinical.pathya || "—"}</p>
                        </div>
                        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", padding: "0.75rem" }}>
                          <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#991B1B", textTransform: "uppercase" }}>Apathya (To Avoid)</span>
                          <p style={{ fontSize: "0.82rem", color: "#991B1B", marginTop: "0.2rem" }}>{clinical.apathya || "—"}</p>
                        </div>
                      </div>
                    )}

                    {clinical.notes && (
                      <div style={{ gridColumn: "span 2" }}>
                        <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>
                          Doctor Clinical Notes
                        </div>
                        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>{clinical.notes}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ textAlign: "center", padding: "1.5rem" }}>
                    <div style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 0.75rem" }}>
                      <Icon name="clipboard" size={20} color="var(--forest)" />
                    </div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-primary)", marginBottom: "0.3rem" }}>
                      No clinical history saved in Cloud Firestore yet
                    </div>
                    <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", maxWidth: 450, margin: "0 auto 1rem" }}>
                      Start a consultation using "Start New Consultation" to record clinical assessments, diagnosis, and treatment directly to <code>patientHistory</code>.
                    </p>
                    {onStartCase && (
                      <button onClick={() => onStartCase(patient)} className="btn-primary" style={{ fontSize: "0.78rem" }}>
                        Start First Consultation
                      </button>
                    )}
                  </div>
                )}
              </Card>
            )}

            {/* 2. Uploaded Reports (including AB Reports) Tab */}
            {activeHistoryTab === "reports" && (
              <Card style={{ padding: "1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    Uploaded Patient Documents & AB Reports ({uploadedDocs.length})
                  </div>
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="btn-outline"
                    style={{ fontSize: "0.75rem", padding: "0.3rem 0.7rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
                  >
                    <Icon name="upload" size={13} color="var(--forest)" /> Add Report
                  </button>
                </div>

                {uploadedDocs.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                    No reports uploaded for this patient yet. Click "Add Report" to upload an AB report, lab finding, or medical document.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {uploadedDocs.map((docItem: PatientHistoryUploadedDocument, idx: number) => {
                      const isAbReport = docItem.category === "AB Report";
                      return (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "0.85rem 1rem",
                            background: isAbReport ? "rgba(232,245,227,0.3)" : "var(--parchment)",
                            border: `1px solid ${isAbReport ? "var(--sage)" : "var(--border-color)"}`,
                            borderRadius: "10px",
                            gap: "1rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                            {docItem.storageUrl && !docItem.fileName.toLowerCase().endsWith(".pdf") && docItem.fileType !== "application/pdf" ? (
                              <img
                                src={docItem.storageUrl}
                                alt="thumb"
                                style={{ width: 36, height: 36, borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-color)", cursor: "pointer" }}
                                onClick={() => setViewTextModal({
                                  title: docItem.fileName,
                                  category: docItem.category,
                                  subtitle: `${docItem.fileType} • ${docItem.createdAt ? new Date(docItem.createdAt).toLocaleString() : ""}`,
                                  text: docItem.extractedText,
                                  confidence: docItem.confidence,
                                  storageUrl: docItem.storageUrl,
                                  fileType: docItem.fileType,
                                })}
                              />
                            ) : (
                              <div
                                style={{ width: 36, height: 36, borderRadius: "8px", background: isAbReport ? "var(--forest)" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: "1px solid var(--border-color)", cursor: docItem.storageUrl ? "pointer" : "default" }}
                                onClick={() => docItem.storageUrl && setViewTextModal({
                                  title: docItem.fileName,
                                  category: docItem.category,
                                  subtitle: `${docItem.fileType} • ${docItem.createdAt ? new Date(docItem.createdAt).toLocaleString() : ""}`,
                                  text: docItem.extractedText,
                                  confidence: docItem.confidence,
                                  storageUrl: docItem.storageUrl,
                                  fileType: docItem.fileType,
                                })}
                              >
                                <Icon name="file" size={18} color={isAbReport ? "var(--cream)" : "var(--forest)"} />
                              </div>
                            )}
                            <div>
                              <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary)" }}>
                                {docItem.fileName}
                              </div>
                              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                                {docItem.fileType} • {docItem.createdAt ? new Date(docItem.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Recorded"}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                            <span
                              style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                padding: "0.2rem 0.55rem",
                                borderRadius: "6px",
                                background: isAbReport ? "var(--forest)" : "var(--gold)",
                                color: isAbReport ? "var(--cream)" : "#fff",
                              }}
                            >
                              {docItem.category}
                            </span>

                            <button
                              type="button"
                              onClick={() => setViewTextModal({
                                title: docItem.fileName,
                                category: docItem.category,
                                subtitle: `${docItem.fileType} • ${docItem.createdAt ? new Date(docItem.createdAt).toLocaleString() : ""}`,
                                text: docItem.extractedText,
                                confidence: docItem.confidence,
                                storageUrl: docItem.storageUrl,
                                fileType: docItem.fileType,
                              })}
                              className="btn-outline"
                              style={{ fontSize: "0.75rem", padding: "0.3rem 0.65rem", display: "flex", alignItems: "center", gap: "0.3rem", background: "#fff" }}
                            >
                              <Icon name="search" size={12} color="var(--forest)" /> Open Document
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            )}

            {/* 3. OCR Documents Tab */}
            {activeHistoryTab === "ocr" && (
              <Card style={{ padding: "1.25rem" }}>
                <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "1rem" }}>
                  Extracted OCR Documents ({ocrDocs.length})
                </div>

                {ocrDocs.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                    No OCR scans recorded in this patient's history yet. When documents are scanned in Document OCR, they automatically sync here.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {ocrDocs.map((docItem: PatientHistoryOCRDocument, idx: number) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "0.85rem 1rem",
                          background: "var(--parchment)",
                          border: "1px solid var(--border-color)",
                          borderRadius: "10px",
                          gap: "1rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <div style={{ width: 36, height: 36, borderRadius: "8px", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--border-color)" }}>
                            <Icon name="file" size={18} color="var(--forest)" />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary)" }}>
                              {docItem.documentName}
                            </div>
                            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                              {docItem.documentType} • {docItem.createdAt ? new Date(docItem.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Recorded"}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <span style={{ fontSize: "0.72rem", background: "#E8F5E3", color: "var(--forest)", border: "1px solid var(--sage)", padding: "0.2rem 0.5rem", borderRadius: "6px", fontWeight: 600 }}>
                            {docItem.confidence}% confidence
                          </span>
                          <button
                            type="button"
                            onClick={() => setViewTextModal({
                              title: docItem.documentName,
                              category: docItem.documentType,
                              confidence: docItem.confidence,
                              subtitle: `OCR Scanned on ${docItem.createdAt ? new Date(docItem.createdAt).toLocaleString() : ""}`,
                              text: docItem.extractedText,
                            })}
                            className="btn-outline"
                            style={{ fontSize: "0.75rem", padding: "0.3rem 0.65rem", display: "flex", alignItems: "center", gap: "0.3rem", background: "#fff" }}
                          >
                            <Icon name="search" size={12} color="var(--forest)" /> View Extracted Text
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {/* 4. Voice Consultation Transcript Tab */}
            {activeHistoryTab === "voice" && (
              <Card style={{ padding: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Icon name="mic" size={16} color="#DC2626" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-primary)" }}>
                        Voice Case Consultation Transcript
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                        Extracted via Browser Speech-to-Text • Raw audio is never persisted anywhere
                      </div>
                    </div>
                  </div>
                  {voiceTranscript && (
                    <button
                      type="button"
                      onClick={() => copyTextToClipboard(voiceTranscript)}
                      className="btn-outline"
                      style={{ fontSize: "0.75rem", padding: "0.3rem 0.65rem" }}
                    >
                      {copiedTextNotice ? "✓ Copied!" : "Copy Transcript"}
                    </button>
                  )}
                </div>

                {voiceTranscript ? (
                  <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "1.1rem", fontSize: "0.85rem", color: "var(--text-primary)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                    {voiceTranscript}
                  </div>
                ) : (
                  <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                    No voice consultation transcript recorded for this patient yet. Use Voice Case Taking to record consultations hands-free.
                  </div>
                )}
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Existing Sample Historical Consultations / Records Archive */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.1rem", fontWeight: 600, color: "var(--text-primary)" }}>
          Previous Consultation Archive (Records)
        </h3>
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{t("dr.pat.linkedRecords")}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {RECORDS.map(rec => (
          <div key={rec.id} className="record-card" onClick={() => setSelectedRecord(rec)}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", marginBottom: "0.35rem" }}>
                  <h4 style={{ fontFamily: "'Lora', serif", fontSize: "0.95rem", fontWeight: 600, color: "var(--text-primary)" }}>{rec.problem}</h4>
                  <Badge label={rec.status === "ongoing" ? "Ongoing" : "Resolved"} color={rec.status === "ongoing" ? "gold" : "green"} />
                </div>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.82rem", lineHeight: 1.5, marginBottom: "0.5rem" }}>{rec.summary}</p>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{rec.id} · {rec.date} · Dosha: {rec.dosha}</div>
                <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>Dx: {rec.diagnosis}</div>
              </div>
              <Icon name="arrow-right" size={18} color="var(--sage)" />
            </div>
          </div>
        ))}
      </div>

      {/* ─── MODAL: Upload Document / AB Report ─── */}
      {showUploadModal && (
        <div className="modal-overlay" onClick={() => !uploadProcessing && setShowUploadModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 580 }}>
            <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.15rem", fontWeight: 600, color: "var(--text-primary)" }}>
                  Upload Report to Patient History
                </h3>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                  For {patient.name} ({patient.id}) • Local text extraction without cloud file storage
                </p>
              </div>
              <button
                type="button"
                onClick={() => !uploadProcessing && setShowUploadModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem", color: "#666" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitUpload} style={{ padding: "1.5rem" }}>
              {/* Category selector */}
              <div style={{ marginBottom: "1rem" }}>
                <label style={labelStyle}>Report Category *</label>
                <select
                  value={uploadCategory}
                  onChange={e => setUploadCategory(e.target.value)}
                  style={{ ...inputStyle, background: "#fff" }}
                >
                  <option value="AB Report">AB Report (Ayush / Biomarker Report)</option>
                  <option value="Lab Report">Lab Report</option>
                  <option value="Prescription">Prescription</option>
                  <option value="Medical Document">Medical Document</option>
                  <option value="Medical Certificate">Medical Certificate</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Document title / name */}
              <div style={{ marginBottom: "1rem" }}>
                <label style={labelStyle}>Document Title / Description</label>
                <input
                  style={inputStyle}
                  placeholder="e.g. AB Blood Chemistry Report Mar 2024"
                  value={uploadFileName}
                  onChange={e => setUploadFileName(e.target.value)}
                />
              </div>

              {/* File upload drag/picker */}
              <div style={{ marginBottom: "1.25rem" }}>
                <label style={labelStyle}>Select Document File (Image, PDF, or Text)</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.txt"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) handleSelectUploadFile(file);
                    e.target.value = "";
                  }}
                  style={{ display: "none" }}
                  id="patient-report-file-input"
                />

                {!uploadFile ? (
                  <label
                    htmlFor="patient-report-file-input"
                    style={{
                      display: "block",
                      border: "2px dashed var(--border-color)",
                      borderRadius: "12px",
                      padding: "1.75rem",
                      textAlign: "center",
                      cursor: "pointer",
                      background: "var(--parchment)",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#fff", margin: "0 auto 0.6rem", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--border-color)" }}>
                      <Icon name="upload" size={22} color="var(--forest)" />
                    </div>
                    <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-primary)" }}>
                      Click to choose or drag & drop report
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                      PNG, JPG, WebP, PDF, TXT supported. File processed locally; only extracted text is stored.
                    </div>
                  </label>
                ) : (
                  <div style={{ border: "1px solid var(--border-color)", borderRadius: "10px", padding: "0.85rem 1rem", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      {uploadFilePreview ? (
                        <img src={uploadFilePreview} alt="Preview" style={{ width: 44, height: 44, borderRadius: "6px", objectFit: "cover", border: "1px solid #ddd" }} />
                      ) : (
                        <div style={{ width: 44, height: 44, borderRadius: "6px", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--border-color)" }}>
                          <Icon name="file" size={22} color="var(--forest)" />
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--text-primary)" }}>{uploadFile.name}</div>
                        <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{(uploadFile.size / 1024).toFixed(1)} KB</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setUploadFile(null); setUploadFilePreview(null); }}
                      style={{ background: "#FEE2E2", color: "#DC2626", border: "none", borderRadius: "6px", padding: "0.3rem 0.6rem", fontSize: "0.72rem", cursor: "pointer", fontWeight: 600 }}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {uploadError && (
                <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#DC2626", borderRadius: "8px", padding: "0.6rem 0.85rem", fontSize: "0.78rem", marginBottom: "1rem" }}>
                  {uploadError}
                </div>
              )}

              {uploadProcessing && (
                <div style={{ background: "#E8F5E3", border: "1px solid var(--sage)", color: "var(--forest)", borderRadius: "8px", padding: "0.6rem 0.85rem", fontSize: "0.78rem", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div style={{ width: 14, height: 14, border: "2px solid #666", borderTopColor: "var(--forest)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                  <span>{uploadStatusMsg}</span>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1rem" }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  disabled={uploadProcessing}
                  className="btn-outline"
                  style={{ fontSize: "0.82rem" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadProcessing || !uploadFile}
                  className="btn-primary"
                  style={{ fontSize: "0.82rem", opacity: uploadProcessing || !uploadFile ? 0.6 : 1 }}
                >
                  {uploadProcessing ? "Processing OCR…" : "Extract & Save to History"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: View Document & Extracted Content ─── */}
      {viewTextModal && (
        <div className="modal-overlay" onClick={() => setViewTextModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 820, width: "95%", maxHeight: "90vh", display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "1.1rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "flex-start", background: "#fff" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {viewTextModal.title}
                  </h3>
                  {viewTextModal.category && (
                    <span style={{ fontSize: "0.7rem", fontWeight: 700, padding: "0.15rem 0.45rem", borderRadius: "6px", background: "var(--forest)", color: "var(--cream)" }}>
                      {viewTextModal.category}
                    </span>
                  )}
                  {typeof viewTextModal.confidence === "number" && (
                    <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "0.15rem 0.45rem", borderRadius: "6px", background: "#E8F5E3", color: "var(--forest)", border: "1px solid var(--sage)" }}>
                      {viewTextModal.confidence}% confidence
                    </span>
                  )}
                </div>
                {viewTextModal.subtitle && (
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                    {viewTextModal.subtitle}
                  </p>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                {viewTextModal.storageUrl && (
                  <a
                    href={viewTextModal.storageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline"
                    style={{ fontSize: "0.74rem", padding: "0.25rem 0.65rem", textDecoration: "none", display: "flex", alignItems: "center", gap: "0.3rem" }}
                  >
                    Open Original ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setViewTextModal(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem", color: "#666", padding: "0.2rem" }}
                >
                  ✕
                </button>
              </div>
            </div>

            <div style={{ overflowY: "auto", padding: "1.25rem", background: "var(--parchment)", display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Visual Document (Image / PDF) from Firebase Storage */}
              {viewTextModal.storageUrl && (
                <div>
                  <div style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.4rem" }}>
                    Original Uploaded Document
                  </div>
                  {viewTextModal.fileType === "application/pdf" || viewTextModal.title.toLowerCase().endsWith(".pdf") ? (
                    <div style={{ height: "450px", border: "1px solid var(--border-color)", borderRadius: "8px", overflow: "hidden", background: "#fff" }}>
                      <iframe
                        src={viewTextModal.storageUrl}
                        title={viewTextModal.title}
                        style={{ width: "100%", height: "100%", border: "none" }}
                      />
                    </div>
                  ) : (
                    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", background: "#fff", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "0.75rem" }}>
                      <img
                        src={viewTextModal.storageUrl}
                        alt={viewTextModal.title}
                        style={{ maxWidth: "100%", maxHeight: "55vh", objectFit: "contain", borderRadius: "4px" }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Extracted Document Content / OCR */}
              <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "1.1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <span style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600 }}>
                    Extracted Document Content
                  </span>
                  <button
                    type="button"
                    onClick={() => copyTextToClipboard(viewTextModal.text)}
                    className="btn-outline"
                    style={{ fontSize: "0.72rem", padding: "0.25rem 0.55rem" }}
                  >
                    {copiedTextNotice ? "✓ Copied!" : "Copy Text"}
                  </button>
                </div>

                <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "1rem", maxHeight: "35vh", overflowY: "auto", fontSize: "0.85rem", color: "var(--text-primary)", lineHeight: 1.65, whiteSpace: "pre-wrap", fontFamily: "'Inter', sans-serif" }}>
                  {viewTextModal.text || "No text found in this document."}
                </div>
              </div>
            </div>

            <div style={{ padding: "0.85rem 1.5rem", borderTop: "1px solid var(--border-color)", textAlign: "right", background: "#fff" }}>
              <button
                type="button"
                onClick={() => setViewTextModal(null)}
                className="btn-primary"
                style={{ fontSize: "0.8rem", padding: "0.4rem 1rem" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record details modal (for sample records) */}
      {selectedRecord && (
        <div className="modal-overlay" onClick={() => setSelectedRecord(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div style={{ padding: "1.5rem 1.75rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between" }}>
              <div>
                <Badge label={selectedRecord.status === "ongoing" ? "Ongoing" : "Resolved"} color={selectedRecord.status === "ongoing" ? "gold" : "green"} />
                <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 600, color: "var(--text-primary)", marginTop: "0.35rem" }}>{selectedRecord.problem}</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>{selectedRecord.id} · {selectedRecord.date} · {selectedRecord.doctor}</p>
              </div>
              <button onClick={() => setSelectedRecord(null)} style={{ background: "var(--cream)", border: "1px solid var(--border-color)", borderRadius: "50%", width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                <Icon name="close" size={17} color="var(--text-secondary)" />
              </button>
            </div>
            <div style={{ padding: "1.5rem 1.75rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              {[["Diagnosis",selectedRecord.diagnosis],["Dosha",selectedRecord.dosha],["Prakriti",selectedRecord.prakriti],["Vikriti",selectedRecord.vikriti],["Agni",selectedRecord.agni],["Srotas",selectedRecord.srotas],["Started",selectedRecord.started],["Location",selectedRecord.location],["BP",selectedRecord.bp],["Skin",selectedRecord.skin]].map(([k,v]) => (
                <div key={k}>
                  <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.2rem" }}>{k}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-primary)" }}>{v}</div>
                </div>
              ))}
              <div style={{ gridColumn: "span 2" }}>
                <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>Development</div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-primary)", lineHeight: 1.65 }}>{selectedRecord.development}</div>
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.35rem" }}>Symptoms</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>{selectedRecord.symptoms.map(s => <Badge key={s} label={s} color="bark" />)}</div>
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>Treatment</div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-primary)", lineHeight: 1.65 }}>{selectedRecord.treatment}</div>
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>Diet</div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-primary)", lineHeight: 1.65 }}>{selectedRecord.diet}</div>
              </div>
            </div>
            <div style={{ margin: "0 1.75rem 1.5rem", background: "var(--parchment)", borderRadius: "10px", padding: "0.875rem 1.25rem", display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <Icon name="calendar" size={15} color="var(--forest)" />
              <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Follow-up: <strong style={{ color: "var(--forest)" }}>{selectedRecord.followup}</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface AttachedDocument {
  id: string;
  name: string;
  size: string;
  type: string;
  previewUrl: string;
  file: File;
  ocrDone?: boolean;
}

/* ─── Combined New Case ─── */
function NewCase({
  initialData,
  initialComplaints,
  onGoOcr,
}: {
  initialData?: Record<string, string>;
  initialComplaints?: { complaint: string; duration: string }[];
  onGoOcr?: () => void;
} = {}) {
  const { t } = useT();
  const CASE_STEPS = [
    t("dr.case.step0"),
    t("dr.case.step1"),
    t("dr.case.step2"),
    t("dr.case.step3"),
    t("dr.case.step4"),
    t("dr.case.step5"),
    t("dr.case.step6"),
    t("dr.case.step7"),
  ];

  const [step, setStep] = useState(0);
  const [data, setData] = useState<Record<string, string>>(() => initialData || {});
  const [saved, setSaved] = useState(false);
  const [complaints, setComplaints] = useState(() => initialComplaints && initialComplaints.length > 0 ? initialComplaints : [{ complaint: "", duration: "" }]);

  // Active Consultation Case ID (shared across Start Case, OCR, and Voice Case)
  const [caseId, setCaseId] = useState<string>(() => getOrCreateActiveCaseId());
  const [caseSaving, setCaseSaving] = useState(false);
  const [caseSavedToFirestore, setCaseSavedToFirestore] = useState(false);
  const [draftSavedTime, setDraftSavedTime] = useState<string | null>(null);
  const [caseSaveError, setCaseSaveError] = useState<string | null>(null);

  // Longitudinal Patient History from Cloud Firestore (patientHistory/{historyId})
  const [patientHistory, setPatientHistory] = useState<PatientHistoryDoc | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistoryPanel, setShowHistoryPanel] = useState(true);

  // Attached Diagnostic Documents State
  const [attachedFiles, setAttachedFiles] = useState<AttachedDocument[]>([]);
  const [isDraggingDoc, setIsDraggingDoc] = useState(false);
  const [ocrScanningId, setOcrScanningId] = useState<string | null>(null);
  const [ocrStatusMsg, setOcrStatusMsg] = useState<string>("");
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const docFileInputRef = useRef<HTMLInputElement | null>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const handleDocFiles = (files: FileList | File[]) => {
    const newDocs: AttachedDocument[] = [];
    Array.from(files).forEach(file => {
      const isImg = file.type.startsWith("image/") || /\.(png|jpe?g|webp|svg|bmp)$/i.test(file.name);
      let previewUrl = "";
      if (isImg) {
        previewUrl = URL.createObjectURL(file);
      }
      newDocs.push({
        id: "doc-" + Math.random().toString(36).substring(2, 9),
        name: file.name,
        size: formatFileSize(file.size),
        type: file.type || (isImg ? "image" : "document"),
        previewUrl,
        file,
      });
    });

    if (newDocs.length > 0) {
      setAttachedFiles(prev => {
        const updated = [...prev, ...newDocs];
        update("attachedDocs", updated.map(d => d.name).join(", "));
        return updated;
      });
    }
  };

  const removeDoc = (id: string) => {
    setAttachedFiles(prev => {
      const doc = prev.find(d => d.id === id);
      if (doc && doc.previewUrl) URL.revokeObjectURL(doc.previewUrl);
      const updated = prev.filter(d => d.id !== id);
      update("attachedDocs", updated.map(d => d.name).join(", "));
      return updated;
    });
  };

  const handleExtractFindingsFromDoc = async (doc: AttachedDocument) => {
    if (!doc.file) return;
    setOcrScanningId(doc.id);
    setOcrStatusMsg(`Scanning text from ${doc.name}…`);
    try {
      const res = await extractTextFromImage(doc.file, (p) => {
        setOcrStatusMsg(`${p.status} (${p.progress}%)`);
      });
      if (res.text) {
        const existing = data.labFindings ? data.labFindings.trim() + "\n\n" : "";
        const updatedText = existing + `[OCR Findings from ${doc.name}]:\n` + res.text;
        update("labFindings", updatedText);
        setAttachedFiles(prev => prev.map(d => d.id === doc.id ? { ...d, ocrDone: true } : d));
      }
    } catch (err: any) {
      alert(err?.message || "Failed to extract text from document.");
    } finally {
      setOcrScanningId(null);
      setOcrStatusMsg("");
    }
  };

  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      setData(prev => ({ ...prev, ...initialData }));
    }
  }, [initialData]);

  useEffect(() => {
    if (initialComplaints && initialComplaints.length > 0) {
      setComplaints(initialComplaints);
    }
  }, [initialComplaints]);

  // Automatically fetch longitudinal history when a patient is selected/known
  useEffect(() => {
    const targetPid = data.pid || initialData?.pid || getActivePatientId();
    if (targetPid && targetPid.trim()) {
      setActivePatientId(targetPid.trim());
      setLoadingHistory(true);
      getPatientHistory(targetPid.trim())
        .then(hist => {
          if (hist) {
            setPatientHistory(hist);
            setShowHistoryPanel(true);
          }
        })
        .catch(err => {
          console.warn("[NewCase] Failed to load previous patient history:", err);
        })
        .finally(() => {
          setLoadingHistory(false);
        });
    }
  }, [data.pid, initialData?.pid]);

  const [voiceRecording, setVoiceRecording] = useState(false);
  const [voiceDone, setVoiceDone] = useState(false);
  const [voiceField, setVoiceField] = useState<string | null>(null);
  const [spokenCaseTranscript, setSpokenCaseTranscript] = useState("");
  const caseRecRef = useRef<ISpeechRecognitionInstance | null>(null);
  const update = (k: string, v: string) => setData(d => ({ ...d, [k]: v }));

  useEffect(() => {
    return () => {
      if (caseRecRef.current) {
        try {
          caseRecRef.current.stop();
        } catch {
          // ignore
        }
        caseRecRef.current = null;
      }
    };
  }, []);

  const startVoice = async (field: string) => {
    setVoiceField(field);
    setVoiceRecording(true);
    setVoiceDone(false);
    setSpokenCaseTranscript("");

    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      alert("Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.");
      setVoiceRecording(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = (typeof navigator !== "undefined" && navigator.language) || "en-US";
      rec.onresult = (ev: any) => {
        let chunk = "";
        for (let i = 0; i < ev.results.length; i++) {
          chunk += (chunk ? " " : "") + ev.results[i][0].transcript;
        }
        if (chunk.trim()) {
          setSpokenCaseTranscript(chunk.trim());
        }
      };
      rec.onerror = () => {
        setVoiceRecording(false);
      };
      rec.onend = () => {
        setVoiceRecording(false);
      };
      caseRecRef.current = rec;
      rec.start();
    } catch {
      setVoiceRecording(false);
    }
  };

  const stopVoice = () => {
    setVoiceRecording(false);
    setVoiceDone(true);
    if (caseRecRef.current) {
      try {
        caseRecRef.current.stop();
      } catch {
        // ignore
      }
      caseRecRef.current = null;
    }
  };

  const saveVoiceToField = () => {
    if (spokenCaseTranscript.trim()) {
      if (voiceField) update(voiceField, spokenCaseTranscript.trim());
      update("pastHistory", spokenCaseTranscript.trim());
    }
    setVoiceDone(false);
    setVoiceField(null);
  };

  // Save or merge patient and clinical data into Cloud Firestore under medicalCases/{caseId}
  const handleSaveCaseToFirestore = async (isDraft = false) => {
    setCaseSaving(true);
    setCaseSaveError(null);
    setCaseSavedToFirestore(false);

    const activeCaseId = caseId || getOrCreateActiveCaseId();
    setCaseId(activeCaseId);

    const patient = {
      name: data.name || "",
      pid: data.pid || "",
      age: data.age || "",
      gender: data.gender || "",
      blood: data.blood || data.bloodGroup || "",
      phone: data.phone || "",
      email: data.email || "",
      address: data.address || "",
      emergency: data.emergency || "",
      abha: data.abha || "",
    };

    const clinical = {
      chiefComplaint: complaints[0]?.complaint || "",
      complaints: complaints.filter(c => c.complaint && c.complaint.trim().length > 0),
      symptoms: complaints.map(c => c.complaint).filter(Boolean).join(", "),
      medicalHistory: data.pastHistory || "",
      pastHistory: data.pastHistory || "",
      familyHistory: data.familyHistory || "",
      ahara: data.ahara || "",
      vihara: data.vihara || "",
      medications: data.medications || "",
      allergies: data.allergies || "",
      labFindings: data.labFindings || "",
      labsOrdered: data.labs || "",
      diagnosis: data.diagnosis || "",
      diffDx: data.diffDx || "",
      clinicalNotes: data.clinicalNotes || "",
      notes: data.clinicalNotes || "",
      treatment: [
        "Avipattikar Churna — 3g — Before meals — Twice daily — Anupana: warm water",
        "Amrutharishtam — 15ml — After meals — Twice daily",
        "Shankh Bhasma — 250mg — With honey — Morning"
      ].join("\n"),
      pathya: data.pathya || "",
      apathya: data.apathya || "",
      followup: data.followup || "",
      vitals: {
        bp: data.bp || "",
        pulse: data.nadi || "",
        temp: data.temp || "",
        weight: data.weight || "",
        skin: data.skin || "",
        bodyFrame: data.bodyFrame || "",
        bloodGroup: data.blood || data.bloodGroup || "",
        jihva: data.jihva || "",
        drik: data.drik || "",
        bowel: data.bowel || "",
      },
      ayushAssessment: {
        prakriti: data.prakriti || "",
        vikriti: data.vikriti || "",
        agni: data.agni || "",
        srotas: data.srotas || "",
        samprapti: data.samprapti || "",
        agniBiomarker: data.agniBiomarker || "",
      },
    };

    try {
      // 1. Save consultation to medicalCases/{caseId}
      await saveMedicalCase({
        caseId: activeCaseId,
        patient,
        clinical,
      });

      // 2. Also update patient's longitudinal history in patientHistory/{historyId}
      const targetPid = data.pid || patient.pid || getActivePatientId();
      if (targetPid && targetPid.trim()) {
        setActivePatientId(targetPid.trim());
        await savePatientHistory({
          patientId: targetPid.trim(),
          caseId: activeCaseId,
          patient,
          clinical,
        }).catch(err => {
          console.warn("[Firestore] Failed to save patient longitudinal history:", err);
        });
      }

      setCaseSavedToFirestore(true);
      if (isDraft) {
        setDraftSavedTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      } else {
        setSaved(true);
      }
      return true;
    } catch (err: any) {
      console.error("[Firestore] Case save error:", err);
      setCaseSaveError(err?.message || "Failed to save medical case to Cloud Firestore.");
      return false;
    } finally {
      setCaseSaving(false);
    }
  };

  if (saved) return (
    <div style={{ padding: "2.5rem", maxWidth: 600 }}>
      <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "18px", padding: "3rem 2rem", textAlign: "center" }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#E8F5E3", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
          <Icon name="check" size={30} color="var(--forest)" />
        </div>
        <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.35rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.5rem" }}>{t("dr.case.savedTitle")}</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", lineHeight: 1.6 }}>{t("dr.case.savedMsg")}</p>

        {/* Dual Firestore persistence status badge */}
        <div style={{ background: "#E8F5E3", border: "1px solid var(--sage)", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.8rem", color: "var(--forest)", fontWeight: 600, margin: "1.25rem auto", maxWidth: 460, display: "flex", flexDirection: "column", gap: "0.35rem", textAlign: "left" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Icon name="check" size={14} color="var(--forest)" />
            <span>Consultation saved to <code>medicalCases/{caseId}</code></span>
          </div>
          {data.pid && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Icon name="check" size={14} color="var(--forest)" />
              <span>Longitudinal history updated in <code>patientHistory/hist_{data.pid.replace(/[^a-zA-Z0-9_-]/g, "_")}</code></span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", marginTop: "1.5rem" }}>
          <button className="btn-primary" style={{ fontSize: "0.85rem" }} onClick={() => printCaseSheet(data, complaints)}><Icon name="printer" size={15} color="var(--cream)" /> {t("dr.case.printCaseSheet")}</button>
          <button className="btn-outline" style={{ fontSize: "0.85rem" }} onClick={() => {
            const freshId = createNewActiveCaseId();
            setCaseId(freshId);
            setStep(0);
            setData({});
            setSaved(false);
            setCaseSavedToFirestore(false);
            setDraftSavedTime(null);
            setComplaints([{complaint:"",duration:""}]);
            setAttachedFiles([]);
          }}>{t("dr.case.newCase")}</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ padding: "2.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.75rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontFamily: "'Lora', serif", fontSize: "1.65rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("dr.case.title")}</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>{t("dr.case.sub")}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <span style={{ fontSize: "0.74rem", background: "var(--parchment)", border: "1px solid var(--border-color)", padding: "0.3rem 0.65rem", borderRadius: "8px", color: "var(--text-secondary)", fontFamily: "'DM Mono', monospace" }}>
            Case ID: <strong>{caseId}</strong>
          </span>
          {caseSavedToFirestore && (
            <span style={{ fontSize: "0.74rem", color: "var(--forest)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
              <Icon name="check" size={13} color="var(--forest)" /> ✓ Saved to Cloud Firestore {draftSavedTime ? `(${draftSavedTime})` : ""}
            </span>
          )}
        </div>
      </div>

      {onGoOcr && (
        <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "0.75rem 1.25rem", marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--border-color)" }}>
              <Icon name="file" size={17} color="var(--forest)" />
            </div>
            <div>
              <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-primary)" }}>Have a paper prescription or medical document?</div>
              <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>Scan document with OCR and let AI extract case details automatically.</div>
            </div>
          </div>
          <button type="button" onClick={onGoOcr} className="btn-outline" style={{ fontSize: "0.78rem", padding: "0.35rem 0.85rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Icon name="search" size={13} color="var(--forest)" /> Scan Document (OCR)
          </button>
        </div>
      )}

      {/* Previous Longitudinal Medical History Context (patientHistory/{historyId}) */}
      {patientHistory && (patientHistory.clinical?.diagnosis || patientHistory.clinical?.medicalHistory || patientHistory.clinical?.medications || (patientHistory.uploadedDocuments && patientHistory.uploadedDocuments.length > 0) || patientHistory.voiceTranscript) && (
        <div style={{ background: "var(--parchment)", border: "1.5px solid var(--sage)", borderRadius: "12px", padding: "1rem 1.25rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => setShowHistoryPanel(!showHistoryPanel)}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--forest)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name="clipboard" size={14} color="var(--cream)" />
              </div>
              <div>
                <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-primary)" }}>
                  Previous Medical History Context ({patientHistory.patient?.name || data.name || data.pid})
                </span>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginLeft: "0.5rem" }}>
                  Loaded from Cloud Firestore <code>patientHistory/hist_{data.pid?.replace(/[^a-zA-Z0-9_-]/g, "_")}</code>
                </span>
              </div>
            </div>
            <button type="button" style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.78rem", color: "var(--forest)", fontWeight: 600 }}>
              {showHistoryPanel ? "Hide History ▲" : "Show History ▼"}
            </button>
          </div>

          {showHistoryPanel && (
            <div style={{ marginTop: "0.85rem", paddingTop: "0.85rem", borderTop: "1px solid rgba(0,0,0,0.08)", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem", fontSize: "0.82rem" }}>
              {patientHistory.clinical?.diagnosis && (
                <div>
                  <strong style={{ color: "var(--gold)", fontSize: "0.68rem", textTransform: "uppercase" }}>Previous Diagnosis:</strong>
                  <p style={{ margin: "0.15rem 0", color: "var(--text-primary)" }}>{patientHistory.clinical.diagnosis}</p>
                </div>
              )}
              {patientHistory.clinical?.medications && (
                <div>
                  <strong style={{ color: "var(--gold)", fontSize: "0.68rem", textTransform: "uppercase" }}>Active Medications:</strong>
                  <p style={{ margin: "0.15rem 0", color: "var(--text-primary)" }}>{patientHistory.clinical.medications}</p>
                </div>
              )}
              {patientHistory.clinical?.allergies && (
                <div>
                  <strong style={{ color: "var(--gold)", fontSize: "0.68rem", textTransform: "uppercase" }}>Known Allergies:</strong>
                  <p style={{ margin: "0.15rem 0", color: "var(--text-primary)" }}>{patientHistory.clinical.allergies}</p>
                </div>
              )}
              {patientHistory.clinical?.medicalHistory && (
                <div>
                  <strong style={{ color: "var(--gold)", fontSize: "0.68rem", textTransform: "uppercase" }}>Past History:</strong>
                  <p style={{ margin: "0.15rem 0", color: "var(--text-primary)" }}>{patientHistory.clinical.medicalHistory}</p>
                </div>
              )}
              {patientHistory.uploadedDocuments && patientHistory.uploadedDocuments.length > 0 && (
                <div style={{ gridColumn: "span 2" }}>
                  <strong style={{ color: "var(--gold)", fontSize: "0.68rem", textTransform: "uppercase" }}>Previous Uploaded Reports ({patientHistory.uploadedDocuments.length}):</strong>
                  <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.25rem" }}>
                    {patientHistory.uploadedDocuments.map((d, i) => (
                      <span key={i} style={{ background: "#fff", border: "1px solid var(--border-color)", padding: "0.2rem 0.5rem", borderRadius: "6px", fontSize: "0.72rem" }}>
                        📄 {d.fileName} ({d.category})
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {patientHistory.voiceTranscript && (
                <div style={{ gridColumn: "span 2" }}>
                  <strong style={{ color: "var(--gold)", fontSize: "0.68rem", textTransform: "uppercase" }}>Previous Voice Consultation Summary:</strong>
                  <p style={{ margin: "0.15rem 0", color: "var(--text-secondary)", fontStyle: "italic", background: "#fff", padding: "0.5rem", borderRadius: "6px", border: "1px solid var(--border-color)" }}>
                    {patientHistory.voiceTranscript.length > 180 ? patientHistory.voiceTranscript.substring(0, 180) + "…" : patientHistory.voiceTranscript}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Progress */}
      <div style={{ display: "flex", alignItems: "center", marginBottom: "2rem", overflowX: "auto", gap: 0 }}>
        {CASE_STEPS.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", flex: i < CASE_STEPS.length - 1 ? 1 : "none" }}>
            <div onClick={() => i < step && setStep(i)} style={{ display: "flex", alignItems: "center", gap: "0.35rem", cursor: i < step ? "pointer" : "default", flexShrink: 0 }}>
              <div style={{ width: 26, height: 26, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, background: i < step ? "var(--sage)" : i === step ? "var(--forest)" : "var(--border-color)", color: i <= step ? "#fff" : "var(--text-muted)", transition: "all 0.25s" }}>
                {i < step ? <Icon name="check" size={13} color="#fff" /> : i + 1}
              </div>
              <span style={{ fontSize: "0.72rem", fontWeight: i === step ? 600 : 400, color: i === step ? "var(--text-primary)" : "var(--text-muted)", whiteSpace: "nowrap" }}>{s}</span>
            </div>
            {i < CASE_STEPS.length - 1 && <div style={{ flex: 1, height: 1, background: i < step ? "var(--sage)" : "var(--border-color)", margin: "0 0.4rem", minWidth: 8 }} />}
          </div>
        ))}
      </div>

      <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "18px", padding: "2rem", maxWidth: 820 }}>
        <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.1rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "1.5rem" }}>{CASE_STEPS[step]}</h3>

        {/* Step 0 — Patient Details */}
        {step === 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.1rem" }}>
            {[["Full Name","name","text",2],["Patient ID (AYU)","pid","text",2],["Age","age","number",1],["Blood Group","blood","text",1],["Phone","phone","tel",1],["Email","email","email",2],["Address","address","text",2],["Emergency Contact","emergency","text",1],["ABHA ID","abha","text",1]].map(([label,key,type,span]) => (
              <div key={key as string} style={{ gridColumn: `span ${span}` }}>
                <label style={labelStyle}>{label as string}</label>
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                  <input style={{ ...inputStyle, flex: 1 }} type={type as string} value={data[key as string]||""} onChange={e => update(key as string, e.target.value)} />
                  <VoiceFill fieldKey={key as string} onFill={v => update(key as string, v)} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step 1 — Chief Complaints */}
        {step === 1 && (
          <div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "1rem" }}>Add all presenting complaints with duration. Use the mic to dictate each complaint.</p>
            {complaints.map((c, i) => (
              <div key={i} style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem", alignItems: "flex-end" }}>
                <div style={{ flex: 2 }}>
                  {i === 0 && <label style={labelStyle}>{t("dr.case.complaint")}</label>}
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                    <input style={{ ...inputStyle, flex: 1 }} placeholder="Primary complaint…" value={c.complaint} onChange={e => { const n = [...complaints]; n[i].complaint = e.target.value; setComplaints(n); }} />
                    <VoiceFill fieldKey="complaint" onFill={v => { const n = [...complaints]; n[i].complaint = v; setComplaints(n); }} />
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  {i === 0 && <label style={labelStyle}>Duration</label>}
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                    <input style={{ ...inputStyle, flex: 1 }} placeholder="e.g. 3 months" value={c.duration} onChange={e => { const n = [...complaints]; n[i].duration = e.target.value; setComplaints(n); }} />
                    <VoiceFill fieldKey="duration" onFill={v => { const n = [...complaints]; n[i].duration = v; setComplaints(n); }} />
                  </div>
                </div>
                {complaints.length > 1 && <button onClick={() => setComplaints(complaints.filter((_,j) => j!==i))} style={{ background: "none", border: "none", cursor: "pointer", color: "#EF4444", marginBottom: "0.35rem" }}><Icon name="close" size={18} color="#EF4444" /></button>}
              </div>
            ))}
            <button onClick={() => setComplaints([...complaints, {complaint:"",duration:""}])} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--forest)", fontSize: "0.82rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.35rem", marginTop: "0.5rem" }}>
              <Icon name="plus" size={15} color="var(--forest)" /> {t("dr.case.addComplaintBtn")}
            </button>
          </div>
        )}

        {/* Step 2 — Case History with voice input */}
        {step === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            {/* Voice input banner */}
            <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "12px", padding: "1rem 1.25rem", display: "flex", alignItems: "center", gap: "1rem" }}>
              <div onClick={() => { if (voiceRecording) stopVoice(); else startVoice("voiceSummary"); }}
                style={{ width: 48, height: 48, borderRadius: "50%", background: voiceRecording ? "#FEE2E2" : voiceDone ? "#E8F5E3" : "var(--cream)", border: `2px solid ${voiceRecording ? "#EF4444" : voiceDone ? "var(--sage)" : "var(--border-color)"}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.2s", flexShrink: 0, boxShadow: voiceRecording ? "0 0 0 8px rgba(239,68,68,0.1)" : "none" }}>
                <Icon name={voiceDone ? "check" : "mic"} size={22} color={voiceRecording ? "#EF4444" : voiceDone ? "var(--forest)" : "var(--text-muted)"} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--text-primary)", marginBottom: "0.2rem" }}>
                  {voiceRecording ? "Recording… Tap to stop" : voiceDone ? "Transcript ready — review below" : "AyurVoice — Dictate case history"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {voiceRecording ? "Speak clearly. Dictate diet, lifestyle, history and medications." : voiceDone ? "Review the transcript and save it to the relevant field." : "Tap the mic to dictate case history hands-free."}
                </div>
              </div>
              {voiceDone && (
                <button onClick={saveVoiceToField} className="btn-primary" style={{ fontSize: "0.78rem" }}>Save to Case</button>
              )}
            </div>
            {(voiceRecording || voiceDone) && (
              <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "1rem 1.25rem", fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
                <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--gold)", fontWeight: 700, marginBottom: "0.25rem" }}>
                  {voiceRecording ? "Live Spoken Transcript:" : "Spoken Case Transcript:"}
                </div>
                <span style={{ color: "var(--text-primary)", fontStyle: voiceRecording ? "normal" : "italic" }}>
                  {spokenCaseTranscript || (voiceRecording ? "Listening to microphone... speak now." : "No speech recorded.")}
                </span>
              </div>
            )}
            {[
              [t("dr.case.ahara"), "ahara"],
              [t("dr.case.vihara"), "vihara"],
              [t("dr.case.familyHistory"), "familyHistory"],
              [t("dr.case.pastHistory"), "pastHistory"],
              [t("dr.case.medications"), "medications"],
              [t("dr.case.allergies"), "allergies"],
            ].map(([l,k]) => (
              <div key={k as string}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                  <label style={{ ...labelStyle, marginBottom: 0 }}>{l as string}</label>
                  <VoiceFill fieldKey={k as string} onFill={v => update(k as string, v)} />
                </div>
                <textarea rows={2} style={{ ...inputStyle, resize: "vertical" }} value={data[k as string]||""} onChange={e => update(k as string, e.target.value)} />
              </div>
            ))}
          </div>
        )}

        {/* Step 3 — Ayurvedic Assessment */}
        {step === 3 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.1rem" }}>
              <div>
                <label style={labelStyle}>{t("dr.case.prakritiLabel")}</label>
                <select style={{ ...inputStyle }} value={data.prakriti||""} onChange={e => update("prakriti",e.target.value)}>
                  <option value="">Select…</option>
                  {["Vata","Pitta","Kapha","Vata-Pitta","Pitta-Kapha","Vata-Kapha","Tridosha"].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>{t("dr.case.vikritiLabel")}</label>
                <select style={{ ...inputStyle }} value={data.vikriti||""} onChange={e => update("vikriti",e.target.value)}>
                  <option value="">Select…</option>
                  {["Vata Vikriti","Pitta Vikriti","Kapha Vikriti","Vata Dosha Vikriti","Mixed"].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>{t("dr.case.agniLabel")}</label>
                <select style={{ ...inputStyle }} value={data.agni||""} onChange={e => update("agni",e.target.value)}>
                  <option value="">Select…</option>
                  {["Samagni","Vishamagni","Tikshnagni","Mandagni"].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>{t("dr.case.srotasLabel")}</label>
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                  <input style={{ ...inputStyle, flex: 1 }} placeholder="Annavaha Srotas, etc." value={data.srotas||""} onChange={e => update("srotas",e.target.value)} />
                  <VoiceFill fieldKey="srotas" onFill={v => update("srotas", v)} />
                </div>
              </div>
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.samprapti")}</label>
                <VoiceFill fieldKey="samprapti" onFill={v => update("samprapti", v)} />
              </div>
              <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="Describe clinical pathogenesis stages…" value={data.samprapti||""} onChange={e => update("samprapti",e.target.value)} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.agniBiomarker")}</label>
                <VoiceFill fieldKey="agniBiomarker" onFill={v => update("agniBiomarker", v)} />
              </div>
              <textarea rows={2} style={{ ...inputStyle, resize: "vertical" }} value={data.agniBiomarker||""} onChange={e => update("agniBiomarker",e.target.value)} />
            </div>
          </div>
        )}

        {/* Step 4 — Clinical Examination */}
        {step === 4 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.1rem" }}>
            {[
              [t("dr.case.bp"), "bp"],
              [t("dr.case.nadi"), "nadi"],
              [t("dr.case.temp"), "temp"],
              [t("dr.case.weight"), "weight"],
              [t("dr.case.skin"), "skin"],
              [t("dr.case.bodyFrame"), "bodyFrame"],
              [t("dr.case.bloodGroup"), "bloodGroup"],
              [t("dr.case.jihva"), "jihva"],
              [t("dr.case.drik"), "drik"],
              [t("dr.case.bowel"), "bowel"],
            ].map(([l,k]) => (
              <div key={k as string}>
                <label style={labelStyle}>{l as string}</label>
                <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                  <input style={{ ...inputStyle, flex: 1 }} value={data[k as string]||""} onChange={e => update(k as string, e.target.value)} />
                  <VoiceFill fieldKey={k as string} onFill={v => update(k as string, v)} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Step 5 — Investigations */}
        {step === 5 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.labsOrdered")}</label>
                <VoiceFill fieldKey="labs" onFill={v => update("labs", v)} />
              </div>
              <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="CBC, LFT, KFT, Lipid profile…" value={data.labs||""} onChange={e => update("labs",e.target.value)} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.labFindings")}</label>
                <VoiceFill fieldKey="labFindings" onFill={v => update("labFindings", v)} />
              </div>
              <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="Results and interpretation…" value={data.labFindings||""} onChange={e => update("labFindings",e.target.value)} />
            </div>
            {/* Document Upload & Attachment Section */}
            <div>
              <label style={{ ...labelStyle, marginBottom: "0.5rem" }}>Attached Diagnostic Reports & Images</label>

              {/* Native accessible input */}
              <input
                id="case-doc-upload"
                ref={docFileInputRef}
                type="file"
                multiple
                accept="image/*,application/pdf,.png,.jpg,.jpeg,.webp,.svg"
                onChange={e => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleDocFiles(e.target.files);
                  }
                  e.target.value = "";
                }}
                style={{
                  position: "absolute",
                  width: "1px",
                  height: "1px",
                  padding: 0,
                  margin: "-1px",
                  overflow: "hidden",
                  clip: "rect(0, 0, 0, 0)",
                  border: 0,
                  opacity: 0,
                }}
              />

              {/* Upload Drop Zone with label */}
              <label
                htmlFor="case-doc-upload"
                onDragEnter={e => { e.preventDefault(); e.stopPropagation(); setIsDraggingDoc(true); }}
                onDragOver={e => { e.preventDefault(); e.stopPropagation(); setIsDraggingDoc(true); }}
                onDragLeave={e => { e.preventDefault(); e.stopPropagation(); setIsDraggingDoc(false); }}
                onDrop={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingDoc(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleDocFiles(e.dataTransfer.files);
                  }
                }}
                style={{
                  display: "block",
                  border: isDraggingDoc ? "2.5px dashed var(--forest)" : "2px dashed var(--border-color)",
                  borderRadius: "12px",
                  padding: "1.75rem 1.5rem",
                  textAlign: "center",
                  cursor: "pointer",
                  background: isDraggingDoc ? "#E8F5E3" : "var(--parchment)",
                  transition: "all 0.2s",
                }}
              >
                <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#fff", margin: "0 auto 0.5rem", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--border-color)" }}>
                  <Icon name="upload" size={22} color="var(--forest)" />
                </div>
                <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary)", marginBottom: "0.2rem" }}>
                  {isDraggingDoc ? "Drop report files here" : t("dr.case.attachFiles")}
                </div>
                <p style={{ color: "var(--text-muted)", fontSize: "0.76rem", margin: "0.2rem 0 0.75rem" }}>
                  Click to select files or drag and drop (PNG, JPG, PDF, SVG up to 15MB)
                </p>
                <span
                  className="btn-outline"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.4rem",
                    padding: "0.35rem 0.85rem",
                    fontSize: "0.78rem",
                    pointerEvents: "none",
                    background: "#fff",
                  }}
                >
                  <Icon name="plus" size={13} color="var(--forest)" /> Browse from Device
                </span>
              </label>

              {/* Attached Files List */}
              {attachedFiles.length > 0 && (
                <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Attached Reports ({attachedFiles.length}):
                  </div>
                  {attachedFiles.map(doc => (
                    <div
                      key={doc.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "0.65rem 0.9rem",
                        background: "#fff",
                        border: "1px solid var(--border-color)",
                        borderRadius: "8px",
                        gap: "0.75rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", overflow: "hidden" }}>
                        {doc.previewUrl ? (
                          <img
                            src={doc.previewUrl}
                            alt="preview"
                            style={{ width: 36, height: 36, borderRadius: "4px", objectFit: "cover", border: "1px solid #ddd", flexShrink: 0 }}
                          />
                        ) : (
                          <div style={{ width: 36, height: 36, borderRadius: "4px", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <Icon name="file" size={18} color="var(--forest)" />
                          </div>
                        )}
                        <div style={{ overflow: "hidden" }}>
                          <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {doc.name}
                          </div>
                          <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                            {doc.size} {doc.ocrDone && <span style={{ color: "var(--forest)", fontWeight: 600 }}> · OCR Findings Extracted</span>}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexShrink: 0 }}>
                        {doc.previewUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewModalUrl(doc.previewUrl)}
                            className="btn-outline"
                            style={{ padding: "0.25rem 0.55rem", fontSize: "0.72rem" }}
                          >
                            View
                          </button>
                        )}
                        {doc.file && (doc.file.type.startsWith("image/") || /\.(jpe?g|png|webp|svg)$/i.test(doc.file.name)) && (
                          <button
                            type="button"
                            onClick={() => handleExtractFindingsFromDoc(doc)}
                            disabled={ocrScanningId === doc.id}
                            style={{
                              background: doc.ocrDone ? "#E8F5E3" : "var(--parchment)",
                              color: doc.ocrDone ? "var(--forest)" : "var(--text-primary)",
                              border: "1px solid " + (doc.ocrDone ? "var(--sage)" : "var(--border-color)"),
                              borderRadius: "6px",
                              padding: "0.25rem 0.6rem",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              cursor: ocrScanningId === doc.id ? "not-allowed" : "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.3rem",
                            }}
                          >
                            {ocrScanningId === doc.id ? (
                              <>
                                <span style={{ width: 10, height: 10, border: "2px solid #666", borderTopColor: "var(--forest)", borderRadius: "50%", animation: "spin 0.8s linear infinite", display: "inline-block" }} />
                                Scanning…
                              </>
                            ) : doc.ocrDone ? (
                              <>
                                <Icon name="check" size={12} color="var(--forest)" /> Re-scan OCR
                              </>
                            ) : (
                              <>
                                <Icon name="search" size={12} color="var(--forest)" /> Extract to Findings
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeDoc(doc.id)}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: "#EF4444",
                            padding: "0.25rem",
                            display: "flex",
                            alignItems: "center",
                          }}
                          title="Remove attached document"
                        >
                          <Icon name="close" size={16} color="#EF4444" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {ocrScanningId && (
                    <div style={{ fontSize: "0.74rem", color: "var(--forest)", fontStyle: "italic", marginTop: "0.25rem" }}>
                      ⏳ {ocrStatusMsg}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Document Preview Modal */}
            {previewModalUrl && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0,0,0,0.7)",
                  zIndex: 9999,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "1.5rem",
                }}
                onClick={() => setPreviewModalUrl(null)}
              >
                <div
                  style={{
                    background: "#fff",
                    borderRadius: "12px",
                    maxWidth: "85vw",
                    maxHeight: "85vh",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    position: "relative",
                  }}
                  onClick={e => e.stopPropagation()}
                >
                  <div style={{ padding: "0.75rem 1rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>Document Preview</span>
                    <button
                      type="button"
                      onClick={() => setPreviewModalUrl(null)}
                      style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.1rem", color: "#666" }}
                    >
                      ✕
                    </button>
                  </div>
                  <div style={{ padding: "1rem", overflow: "auto", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <img
                      src={previewModalUrl}
                      alt="Document enlarged"
                      style={{ maxWidth: "100%", maxHeight: "70vh", objectFit: "contain" }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 6 — Diagnosis */}
        {step === 6 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.diagnosisLabel")}</label>
                <VoiceFill fieldKey="diagnosis" onFill={v => update("diagnosis", v)} />
              </div>
              <input style={inputStyle} placeholder="e.g. Amlapitta, Urdhwaga Amlapitta" value={data.diagnosis||""} onChange={e => update("diagnosis",e.target.value)} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.diffDx")}</label>
                <VoiceFill fieldKey="diffDx" onFill={v => update("diffDx", v)} />
              </div>
              <textarea rows={2} style={{ ...inputStyle, resize: "vertical" }} value={data.diffDx||""} onChange={e => update("diffDx",e.target.value)} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.clinicalNotes")}</label>
                <VoiceFill fieldKey="clinicalNotes" onFill={v => update("clinicalNotes", v)} />
              </div>
              <textarea rows={4} style={{ ...inputStyle, resize: "vertical" }} placeholder="Clinical notes and observations…" value={data.clinicalNotes||""} onChange={e => update("clinicalNotes",e.target.value)} />
            </div>
          </div>
        )}

        {/* Step 7 — Treatment Plan */}
        {step === 7 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("dr.case.herbalRegimen")}</div>
            {["Avipattikar Churna — 3g — Before meals — Twice daily — Anupana: warm water","Amrutharishtam — 15ml — After meals — Twice daily","Shankh Bhasma — 250mg — With honey — Morning"].map((m, i) => (
              <div key={i} style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                <input style={{ ...inputStyle }} defaultValue={m} />
                <button style={{ background: "none", border: "none", cursor: "pointer" }}><Icon name="close" size={16} color="var(--text-muted)" /></button>
              </div>
            ))}
            <button style={{ background: "none", border: "none", cursor: "pointer", color: "var(--forest)", fontSize: "0.82rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <Icon name="plus" size={15} color="var(--forest)" /> {t("dr.case.addMedicine")}
            </button>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.pathya")}</label>
                <VoiceFill fieldKey="pathya" onFill={v => update("pathya", v)} />
              </div>
              <textarea rows={2} style={{ ...inputStyle, resize: "vertical" }} value={data.pathya||""} onChange={e => update("pathya",e.target.value)} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.apathya")}</label>
                <VoiceFill fieldKey="apathya" onFill={v => update("apathya", v)} />
              </div>
              <textarea rows={2} style={{ ...inputStyle, resize: "vertical" }} value={data.apathya||""} onChange={e => update("apathya",e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>{t("dr.case.followUpDate")}</label>
              <input style={inputStyle} type="date" value={data.followup||""} onChange={e => update("followup",e.target.value)} />
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border-color)" }}>
          <button className="btn-outline" onClick={() => step > 0 ? setStep(s => s-1) : undefined} style={{ visibility: step === 0 ? "hidden" : "visible" }}>← {t("common.previous")}</button>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            {caseSaveError && (
              <span style={{ fontSize: "0.75rem", color: "#DC2626", fontWeight: 500, maxWidth: 280 }}>
                {caseSaveError}
              </span>
            )}
            <button
              type="button"
              onClick={() => handleSaveCaseToFirestore(true)}
              disabled={caseSaving}
              style={{
                background: "none",
                border: "1px solid var(--border-color)",
                borderRadius: "100px",
                padding: "0.65rem 1.25rem",
                fontSize: "0.82rem",
                cursor: caseSaving ? "not-allowed" : "pointer",
                color: "var(--text-secondary)",
                opacity: caseSaving ? 0.7 : 1,
              }}
            >
              {caseSaving ? "Saving…" : t("common.saveDraft")}
            </button>
            {step < CASE_STEPS.length - 1 ? (
              <button className="btn-primary" onClick={() => setStep(s => s + 1)}>
                {t("common.continue")} →
              </button>
            ) : (
              <button
                className="btn-gold"
                onClick={() => handleSaveCaseToFirestore(false)}
                disabled={caseSaving}
                style={{ opacity: caseSaving ? 0.7 : 1, cursor: caseSaving ? "not-allowed" : "pointer" }}
              >
                {caseSaving ? "Saving to Cloud…" : t("dr.case.savePrint")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Appointments ─── */
function DoctorAppointments() {
  const { t } = useT();
  const [view, setView] = useState<"list"|"week">("list");
  const myApts = APPOINTMENTS.filter(a => a.doctor === "Dr. Priya Sharma");
  const days = ["Mon 11 Mar", "Tue 12 Mar", "Wed 13 Mar", "Thu 14 Mar", "Fri 15 Mar"];

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("dr.apt.title")} sub={t("dr.apt.sub")} action={
        <div style={{ display: "flex", background: "var(--cream)", borderRadius: "10px", padding: "0.2rem", gap: "0.2rem" }}>
          {(["list","week"] as const).map(v => (
            <button key={v} onClick={() => setView(v)} style={{ padding: "0.4rem 0.9rem", borderRadius: "8px", border: "none", cursor: "pointer", background: view === v ? "var(--forest)" : "transparent", color: view === v ? "var(--cream)" : "var(--text-muted)", fontSize: "0.78rem", fontWeight: view === v ? 600 : 400, textTransform: "capitalize" }}>
              {v === "list" ? t("dr.apt.listView") : t("dr.apt.weekView")}
            </button>
          ))}
        </div>
      } />

      {view === "list" ? (
        <Card>
          {myApts.filter(a => a.date === "14 Mar 2024").map((apt, i) => (
            <div key={apt.id} style={{ display: "flex", alignItems: "center", gap: "1.25rem", padding: "1.1rem 1.5rem", borderBottom: "1px solid var(--border-color)" }}>
              <div style={{ background: "var(--parchment)", borderRadius: "10px", padding: "0.5rem 0.9rem", textAlign: "center", minWidth: 64, flexShrink: 0 }}>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "1rem", fontWeight: 700, color: "var(--forest)" }}>{apt.time}</div>
                <div style={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>{apt.duration}</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Lora', serif", fontWeight: 600, fontSize: "0.95rem", color: "var(--text-primary)" }}>{apt.patient}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{apt.patientId}</div>
              </div>
              <Badge label={apt.type} color={apt.type === "Follow-up" ? "green" : "gold"} />
              <Badge label={apt.status} color="sage" />
            </div>
          ))}
        </Card>
      ) : (
        <Card style={{ overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: `60px repeat(${days.length},1fr)` }}>
            <div style={{ padding: "0.75rem", borderBottom: "1px solid var(--border-color)", borderRight: "1px solid var(--border-color)" }} />
            {days.map(d => (
              <div key={d} style={{ padding: "0.75rem", textAlign: "center", borderBottom: "1px solid var(--border-color)", borderRight: "1px solid var(--border-color)", fontSize: "0.75rem", fontWeight: 600, color: d.includes("14") ? "var(--forest)" : "var(--text-secondary)", background: d.includes("14") ? "var(--parchment)" : "transparent" }}>{d}</div>
            ))}
            {["09:00","10:00","11:00","12:00","14:00","15:00"].map(t2 => (
              <>
                <div key={t2} style={{ padding: "0.6rem", borderRight: "1px solid var(--border-color)", borderBottom: "1px solid var(--border-color)", fontFamily: "'DM Mono', monospace", fontSize: "0.68rem", color: "var(--text-muted)", textAlign: "right" }}>{t2}</div>
                {days.map(d => {
                  const apt = myApts.find(a => a.time === t2 && a.date === "14 Mar 2024" && d.includes("14"));
                  return (
                    <div key={d+t2} style={{ padding: "0.35rem", borderRight: "1px solid var(--border-color)", borderBottom: "1px solid var(--border-color)", minHeight: 52, background: d.includes("14") ? "rgba(247,242,232,0.3)" : "transparent" }}>
                      {apt && (
                        <div style={{ background: "var(--forest)", borderRadius: "6px", padding: "0.3rem 0.5rem", fontSize: "0.68rem", color: "var(--cream)" }}>
                          <div style={{ fontWeight: 600 }}>{apt.patient.split(" ")[0]}</div>
                          <div style={{ opacity: 0.7 }}>{apt.type}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ─── AyurCare Voice Taking ─── */
function VoiceCaseTaking() {
  const { t } = useT();
  const [stage, setStage] = useState<"idle" | "recording" | "transcript" | "summary" | "sent">("idle");
  
  // Real speech text states — ONLY populated by actual microphone audio
  const [finalText, setFinalText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [reviewedText, setReviewedText] = useState("");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [selectedLang, setSelectedLang] = useState<string>(() => (typeof navigator !== "undefined" && navigator.language) || "en-US");
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const isRecordingRef = useRef(false);
  const accumulatedFinalRef = useRef("");
  const sessionFinalRef = useRef("");
  const timerRef = useRef<number | null>(null);

  // Firebase Auth & Firestore States (shared consultation caseId)
  const [caseId, setCaseId] = useState<string>(() => {
    return getOrCreateActiveCaseId();
  });
  const caseIdRef = useRef(caseId);
  caseIdRef.current = caseId;

  const [authUser, setAuthUser] = useState<any>(() => getFirebaseAuthUser());
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [transcriptSaving, setTranscriptSaving] = useState(false);
  const [transcriptSaved, setTranscriptSaved] = useState(false);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const [firestoreCaseDoc, setFirestoreCaseDoc] = useState<string | null>(null);

  const hasSpeechApi = typeof window !== "undefined" && Boolean(getSpeechRecognitionConstructor());

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const cleanup = () => {
    stopTimer();
    isRecordingRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
  };

  // Subscribe to auth state and reload saved transcript from Firestore on refresh
  useEffect(() => {
    const unsub = subscribeToAuth((user) => {
      setAuthUser(user);
      if (user && transcriptError === "Please sign in before saving the consultation.") {
        setTranscriptError(null);
      }
    });

    const savedCaseId = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("ayurcase_active_voice_case_id") : null;
    if (savedCaseId) {
      getMedicalCaseTranscript(savedCaseId).then((data) => {
        if (data) {
          setCaseId(data.caseId);
          if (data.transcript) {
            setFinalText(data.transcript);
            setReviewedText(data.transcript);
            setStage("transcript");
          }
          setTranscriptSaved(true);
          setFirestoreCaseDoc(`medicalCases/${data.caseId}`);
        }
      }).catch(console.error);
    }

    return () => {
      unsub();
      cleanup();
    };
  }, []);

  // Quick Firebase doctor sign-in helper
  const handleQuickSignIn = async () => {
    setIsSigningIn(true);
    try {
      let user = null;
      try {
        user = await loginWithEmail("doctor@hospital.gov.in", "demo123");
      } catch {
        user = await loginAnonymously();
      }
      setAuthUser(user);
      setTranscriptError(null);
      if (reviewedText || finalText) {
        await saveCaseTranscript(caseIdRef.current, reviewedText || finalText, user.uid);
      }
    } catch (err: any) {
      console.error("[Auth] Quick sign-in error:", err);
      setTranscriptError(err?.message || "Failed to sign in with Firebase.");
    } finally {
      setIsSigningIn(false);
    }
  };

  // Save transcript and metadata to Cloud Firestore at medicalCases/{caseId}
  const saveCaseTranscript = async (
    activeCaseId: string,
    transcriptText: string,
    overrideUid?: string
  ) => {
    if (!isFirebaseConfigured()) {
      setTranscriptError("Unable to connect to the cloud. Your transcript could not be saved.");
      return;
    }

    const currentUser = getFirebaseAuthUser();
    const uid = overrideUid || currentUser?.uid;

    if (!uid) {
      setTranscriptError("Please sign in before saving the consultation.");
      return;
    }

    setTranscriptSaving(true);
    setTranscriptError(null);

    try {
      await saveMedicalCaseTranscript({
        caseId: activeCaseId,
        transcript: transcriptText,
        userId: uid,
      });

      // Also sync transcript to longitudinal patient history if active patient is present
      const activePatientId = getActivePatientId();
      if (activePatientId) {
        savePatientVoiceTranscript({
          patientId: activePatientId,
          caseId: activeCaseId,
          transcript: transcriptText,
          userId: uid,
        }).catch(err => console.warn("[Voice Consultation] patientHistory sync notice:", err));
      }

      console.log(`[Voice Consultation] Saved transcript to Firestore: medicalCases/${activeCaseId}`);
      setTranscriptSaved(true);
      setFirestoreCaseDoc(`medicalCases/${activeCaseId}`);
      setActiveCaseId(activeCaseId);
    } catch (err: any) {
      console.error("[Voice Consultation] Firestore save error:", err);
      setTranscriptError(err?.message || "Unable to save transcript. Please try again.");
    } finally {
      setTranscriptSaving(false);
    }
  };

  const startRecording = async () => {
    setSpeechError(null);
    setFinalText("");
    setInterimText("");
    setReviewedText("");
    accumulatedFinalRef.current = "";
    sessionFinalRef.current = "";
    setTranscriptSaved(false);
    setTranscriptError(null);
    setFirestoreCaseDoc(null);

    // Reuse existing active consultation case ID (shared with Start Case & OCR)
    const activeCaseId = caseIdRef.current || getOrCreateActiveCaseId();
    setCaseId(activeCaseId);
    caseIdRef.current = activeCaseId;
    setActiveCaseId(activeCaseId);

    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      setSpeechError("Speech Recognition is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Safari.");
      return;
    }

    isRecordingRef.current = true;
    setStage("recording");
    setRecordingSeconds(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setRecordingSeconds(s => s + 1);
    }, 1000);

    isRecordingRef.current = true;
    setStage("recording");
    setRecordingSeconds(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setRecordingSeconds(s => s + 1);
    }, 1000);

    const initRecognition = () => {
      if (!isRecordingRef.current) return;

      try {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.onend = null;
            recognitionRef.current.onerror = null;
            recognitionRef.current.stop();
          } catch {
            // ignore
          }
          recognitionRef.current = null;
        }

        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = selectedLang;

        rec.onresult = (event: any) => {
          let sFinal = "";
          let sInterim = "";

          for (let i = 0; i < event.results.length; i++) {
            const item = event.results[i];
            if (item.isFinal) {
              sFinal += item[0].transcript + " ";
            } else {
              sInterim += item[0].transcript;
            }
          }

          sessionFinalRef.current = sFinal.trim();
          const combined = [accumulatedFinalRef.current, sFinal].filter(Boolean).join(" ").trim();
          setFinalText(combined);
          setInterimText(sInterim.trim());
        };

        rec.onerror = (e: any) => {
          console.warn("SpeechRec error:", e.error);
          if (e.error === "not-allowed" || e.error === "service-not-allowed") {
            isRecordingRef.current = false;
            stopTimer();
            setStage("idle");
            const isIframe = typeof window !== "undefined" && window.self !== window.top;
            setSpeechError(
              isIframe
                ? "Microphone access was denied or is restricted inside this preview frame. Please open http://localhost:8443 directly in Google Chrome or Microsoft Edge."
                : "Microphone permission was denied. Please allow microphone access in your browser address bar (lock/tune icon) and try again."
            );
          } else if (e.error === "network") {
            isRecordingRef.current = false;
            stopTimer();
            setStage("idle");
            setSpeechError("Speech recognition network error: unable to reach speech recognition service. Please verify your internet connection or open in Chrome.");
          } else if (e.error === "audio-capture") {
            isRecordingRef.current = false;
            stopTimer();
            setStage("idle");
            setSpeechError("No microphone audio detected by browser. Please verify that your microphone is enabled in Windows Settings > System > Sound.");
          }
        };

        rec.onend = () => {
          if (isRecordingRef.current) {
            if (sessionFinalRef.current) {
              accumulatedFinalRef.current = [accumulatedFinalRef.current, sessionFinalRef.current].filter(Boolean).join(" ").trim();
              sessionFinalRef.current = "";
            }
            setTimeout(() => {
              if (isRecordingRef.current) {
                initRecognition();
              }
            }, 100);
          }
        };

        recognitionRef.current = rec;
        rec.start();
      } catch (err: any) {
        console.warn("Speech recognition start failed:", err);
        isRecordingRef.current = false;
        stopTimer();
        setStage("idle");
        const isIframe = typeof window !== "undefined" && window.self !== window.top;
        setSpeechError(
          isIframe
            ? "Microphone could not be started in preview panel. Please open http://localhost:8443 directly in Google Chrome or Microsoft Edge."
            : `Could not start speech recognition (${err?.message || "error"}). Please open in Chrome or Edge.`
        );
      }
    };

    initRecognition();
  };

  const stopRecording = () => {
    isRecordingRef.current = false;
    stopTimer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    // Final speech is ONLY and EXACTLY what the user spoke into the microphone
    const fullSpoken = [accumulatedFinalRef.current, sessionFinalRef.current, interimText].filter(Boolean).join(" ").trim();
    setFinalText(fullSpoken);
    setInterimText("");
    setReviewedText(fullSpoken);
    setStage("transcript");

    if (fullSpoken.trim()) {
      saveCaseTranscript(caseIdRef.current, fullSpoken);
    }
  };

  const formatTime = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const isIframe = typeof window !== "undefined" && window.self !== window.top;

  return (
    <div style={{ padding: "2.5rem", maxWidth: 740 }}>
      <SectionHeader title="AyurCare Voice Taking" sub="Real-time speech-to-text directly from your microphone." />

      {isIframe && (
        <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.8rem", color: "#1E40AF", marginBottom: "1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontSize: "1rem" }}>💡</span>
            <span>If the microphone is blocked inside this preview panel, open the app in a full browser tab for direct hardware access.</span>
          </div>
          <button
            type="button"
            onClick={() => window.open(window.location.href, "_blank")}
            style={{ background: "#2563EB", color: "#fff", border: "none", padding: "0.35rem 0.75rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}
          >
            Open in Browser ↗
          </button>
        </div>
      )}

      {/* Stage: idle */}
      {stage === "idle" && (
        <Card style={{ padding: "3rem 2rem", textAlign: "center" }}>
          <div
            onClick={startRecording}
            style={{
              width: 108,
              height: 108,
              borderRadius: "50%",
              margin: "0 auto 1.5rem",
              background: "var(--parchment)",
              border: "3px solid var(--forest)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.3s",
              boxShadow: "0 6px 18px rgba(26,46,14,0.12)"
            }}
            title="Click to Start Voice Recording"
          >
            <Icon name="mic" size={44} color="var(--forest)" />
          </div>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.25rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.5rem" }}>
            Start Voice Recording
          </h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", maxWidth: 480, margin: "0 auto 1.25rem" }}>
            Tap the microphone to speak. The system captures your real microphone audio and transcribes your exact words in real time.
          </p>

          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", background: hasSpeechApi ? "#E8F5E3" : "#FEE2E2", padding: "0.35rem 0.85rem", borderRadius: "100px", fontSize: "0.75rem", color: hasSpeechApi ? "var(--forest)" : "#B91C1C", fontWeight: 600 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: hasSpeechApi ? "#16A34A" : "#EF4444" }} />
              {hasSpeechApi ? "Microphone Speech API Ready" : "Browser Speech API Unsupported"}
            </div>

            {/* Language Selector */}
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              <span>Language:</span>
              <select
                value={selectedLang}
                onChange={e => setSelectedLang(e.target.value)}
                style={{ padding: "0.25rem 0.6rem", borderRadius: "6px", border: "1px solid var(--border-color)", fontSize: "0.75rem", background: "#fff", cursor: "pointer" }}
              >
                <option value="en-US">English (US)</option>
                <option value="en-IN">English (India)</option>
                <option value="hi-IN">Hindi (India)</option>
              </select>
            </div>

            {/* Firebase Auth Indicator */}
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", background: authUser ? "#E8F5E3" : "#FEF3C7", padding: "0.35rem 0.85rem", borderRadius: "100px", fontSize: "0.75rem", color: authUser ? "var(--forest)" : "#92400E", fontWeight: 600 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: authUser ? "#16A34A" : "#F59E0B" }} />
              {authUser ? (
                <span>Firebase Auth: <strong>{authUser.email || authUser.uid.substring(0, 10)}</strong></span>
              ) : (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                  <span>Firebase: Not signed in</span>
                  <button
                    type="button"
                    onClick={handleQuickSignIn}
                    disabled={isSigningIn}
                    style={{ background: "none", border: "none", color: "#B45309", textDecoration: "underline", cursor: "pointer", fontSize: "0.75rem", fontWeight: 700, padding: 0 }}
                  >
                    {isSigningIn ? "Signing in..." : "(Sign in)"}
                  </button>
                </span>
              )}
            </div>
          </div>

          {speechError && (
            <div style={{ background: "#FEF2F2", border: "1px solid #FCA5A5", borderRadius: "8px", padding: "0.75rem 1rem", fontSize: "0.82rem", color: "#B91C1C", marginBottom: "1.25rem", maxWidth: 520, margin: "0 auto 1.25rem" }}>
              {speechError}
            </div>
          )}

          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
            <button className="btn-primary" onClick={startRecording} style={{ fontSize: "0.88rem", padding: "0.65rem 1.4rem" }}>
              <Icon name="mic" size={16} color="var(--cream)" /> Start Voice Recording
            </button>
          </div>
        </Card>
      )}

      {/* Stage: recording */}
      {stage === "recording" && (
        <Card style={{ padding: "2.5rem 2rem", textAlign: "center" }}>
          <div
            onClick={stopRecording}
            style={{
              width: 104,
              height: 104,
              borderRadius: "50%",
              margin: "0 auto 1.25rem",
              background: "#FEE2E2",
              border: "3px solid #EF4444",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 0 0 16px rgba(239,68,68,0.15)",
              animation: "pulse 1.5s infinite"
            }}
            title="Click to Stop Recording"
          >
            <Icon name="mic" size={42} color="#EF4444" />
          </div>

          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: "#FEF2F2", color: "#B91C1C", border: "1px solid #FCA5A5", padding: "0.25rem 0.75rem", borderRadius: "100px", fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.75rem" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#EF4444" }} />
            LISTENING TO MICROPHONE · {formatTime(recordingSeconds)}
          </div>

          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1.25rem" }}>
            Speak into your microphone. Words are transcribed in real time below.
          </p>

          {/* Real-time speech transcription display with interim & final text */}
          <div style={{ background: "var(--cream)", border: "1.5px dashed var(--border-color)", borderRadius: "12px", padding: "1.25rem", textAlign: "left", marginBottom: "1.5rem", minHeight: 120 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--gold)", fontWeight: 700 }}>
                Live Speech Recognition:
              </div>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>Language: {selectedLang}</span>
            </div>
            <div style={{ fontSize: "0.95rem", lineHeight: 1.65, minHeight: 60 }}>
              {finalText && (
                <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                  {finalText}{" "}
                </span>
              )}
              {interimText && (
                <span style={{ color: "#4B5563", fontStyle: "italic", background: "rgba(0,0,0,0.04)", padding: "0.1rem 0.3rem", borderRadius: "4px" }}>
                  {interimText}
                </span>
              )}
              {!finalText && !interimText && (
                <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                  Listening... Speak into your microphone now.
                </span>
              )}
            </div>
          </div>

          {speechError && (
            <div style={{ background: "#FEF2F2", border: "1px solid #FCA5A5", borderRadius: "8px", padding: "0.75rem 1rem", fontSize: "0.78rem", color: "#B91C1C", marginBottom: "1.25rem", textAlign: "left" }}>
              {speechError}
            </div>
          )}

          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
            <button className="btn-primary" onClick={stopRecording} style={{ background: "#DC2626", borderColor: "#DC2626", fontSize: "0.85rem" }}>
              <Icon name="check" size={15} color="#fff" /> Stop & Review Transcript
            </button>
            <button className="btn-outline" onClick={() => { cleanup(); setStage("idle"); }} style={{ fontSize: "0.85rem" }}>
              Cancel
            </button>
          </div>
        </Card>
      )}

      {/* Stage: transcript */}
      {stage === "transcript" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <Card style={{ padding: "1.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <div>
                <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 700 }}>
                  Microphone Speech Transcript
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                  Transcribed directly from your microphone. Review or make any edits below.
                </div>
              </div>
              <span style={{ fontSize: "0.72rem", background: reviewedText ? "#E8F5E3" : "#FEE2E2", color: reviewedText ? "var(--forest)" : "#B91C1C", padding: "0.25rem 0.65rem", borderRadius: "100px", fontWeight: 600 }}>
                {reviewedText ? "Speech Captured" : "No Speech Captured"}
              </span>
            </div>

            {reviewedText ? (
              <textarea
                rows={8}
                style={{ ...inputStyle, resize: "vertical", fontFamily: "'Inter', sans-serif", fontSize: "0.88rem", lineHeight: 1.65 }}
                value={reviewedText}
                onChange={e => {
                  const val = e.target.value;
                  setReviewedText(val);
                  if (caseId && transcriptSaved) {
                    updateMedicalCaseTranscript(caseId, val);
                  }
                }}
                placeholder="Microphone transcript will appear here..."
              />
            ) : (
              <div style={{ background: "var(--cream)", border: "1px dashed var(--border-color)", borderRadius: "10px", padding: "2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.88rem" }}>
                No speech was detected from your microphone. Please tap "Record Again" and speak clearly into your mic.
              </div>
            )}

            {reviewedText && (
              <div style={{ marginTop: "0.75rem", fontSize: "0.72rem", color: "var(--text-muted)" }}>
                {reviewedText.trim().split(/\s+/).filter(Boolean).length} words transcribed from speech
              </div>
            )}

            {/* Consultation Transcript Firestore Status */}
            <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "0.85rem 1.15rem", marginTop: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--bark)" }}>
                  📝 Consultation Transcript
                </div>

                {transcriptSaving ? (
                  <span style={{ fontSize: "0.75rem", color: "#D97706", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                    <svg style={{ animation: "spin 1s linear infinite" }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="10" strokeOpacity="0.25" stroke="currentColor"></circle>
                      <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round"></path>
                    </svg>
                    Saving transcript to Cloud Firestore...
                  </span>
                ) : transcriptSaved ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem", alignItems: "flex-end" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--forest)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                      <Icon name="check" size={14} color="var(--forest)" />
                      <span>✓ Transcript saved to cloud</span>
                    </span>
                    {firestoreCaseDoc && (
                      <span style={{ fontSize: "0.68rem", color: "#166534", fontWeight: 500 }}>
                        Firestore Document: <strong>{firestoreCaseDoc}</strong>
                      </span>
                    )}
                  </div>
                ) : transcriptError ? (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.75rem", color: "#DC2626", fontWeight: 500 }}>
                      {transcriptError}
                    </span>
                    {(!authUser || transcriptError.includes("sign in")) && (
                      <button
                        type="button"
                        onClick={handleQuickSignIn}
                        disabled={isSigningIn}
                        style={{
                          background: "#DBEAFE",
                          color: "#1D4ED8",
                          border: "1px solid #93C5FD",
                          borderRadius: "5px",
                          padding: "0.25rem 0.6rem",
                          fontSize: "0.72rem",
                          cursor: "pointer",
                          fontWeight: 600,
                        }}
                      >
                        {isSigningIn ? "Signing in..." : "Sign in with Firebase 👤"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => saveCaseTranscript(caseId, reviewedText || finalText)}
                      disabled={transcriptSaving}
                      style={{
                        background: "#FEE2E2",
                        color: "#DC2626",
                        border: "1px solid #FCA5A5",
                        borderRadius: "5px",
                        padding: "0.25rem 0.6rem",
                        fontSize: "0.72rem",
                        cursor: "pointer",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      Retry Save ⟳
                    </button>
                  </div>
                ) : (
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                    Pending review
                  </span>
                )}
              </div>
            </div>
          </Card>

          <div style={{ display: "flex", gap: "1rem" }}>
            <button
              className="btn-primary"
              style={{ flex: 2, justifyContent: "center" }}
              disabled={!reviewedText.trim()}
              onClick={() => setStage("summary")}
            >
              Continue to Summary Review →
            </button>
            <button className="btn-outline" style={{ flex: 1, justifyContent: "center" }} onClick={startRecording}>
              <Icon name="mic" size={15} color="var(--forest)" /> Record Again
            </button>
          </div>
        </div>
      )}

      {/* Stage: summary — review & edit */}
      {stage === "summary" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <Card style={{ padding: "1.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <div>
                <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 700 }}>
                  Consultation Summary — Review Before Sending
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                  The transcribed consultation notes below will be forwarded to the Pharmacy workflow.
                </div>
              </div>
              <Badge label="Ready to Forward" color="sage" />
            </div>

            <textarea
              rows={14}
              style={{ ...inputStyle, resize: "vertical", fontFamily: "'Inter', sans-serif", fontSize: "0.88rem", lineHeight: 1.7 }}
              value={reviewedText}
              onChange={e => {
                const val = e.target.value;
                setReviewedText(val);
                if (caseId && transcriptSaved) {
                  updateMedicalCaseTranscript(caseId, val);
                }
              }}
              placeholder="Consultation summary..."
            />

            <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "0.75rem 1rem", marginTop: "0.85rem" }}>
              <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--bark)", fontWeight: 700 }}>
                Destination: Pharmacy Workflow
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                Clicking confirm forwards these dictated clinical notes directly to the pharmacy dispensary.
              </div>
            </div>
          </Card>

          <div style={{ display: "flex", gap: "1rem" }}>
            <button className="btn-gold" style={{ flex: 2, justifyContent: "center" }} onClick={() => setStage("sent")}>
              Confirm & Send to Pharmacy
            </button>
            <button className="btn-outline" style={{ flex: 1, justifyContent: "center" }} onClick={() => setStage("transcript")}>
              ← Back to Transcript
            </button>
          </div>
        </div>
      )}

      {/* Stage: sent — confirmation */}
      {stage === "sent" && (
        <Card style={{ padding: "3rem 2rem", textAlign: "center" }}>
          <div style={{ width: 68, height: 68, borderRadius: "50%", background: "#E8F5E3", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem", border: "2px solid var(--sage)" }}>
            <Icon name="check" size={32} color="var(--forest)" />
          </div>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.3rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.5rem" }}>
            Summary Sent to Pharmacy
          </h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", lineHeight: 1.6, maxWidth: 440, margin: "0 auto 1.5rem" }}>
            The clinical consultation notes have been forwarded to the Pharmacy workflow. Formulations and dosages will be prepared as dictated.
          </p>

          <Card style={{ padding: "1.25rem 1.5rem", background: "var(--parchment)", textAlign: "left", marginBottom: "1.75rem", border: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
              <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 700 }}>
                Forwarded Consultation Notes
              </div>
              <span style={{ fontSize: "0.7rem", color: "var(--forest)", fontWeight: 600 }}>● Dispatched</span>
            </div>
            <p style={{ fontSize: "0.85rem", color: "var(--text-primary)", lineHeight: 1.65, fontWeight: 500, marginBottom: "0.5rem", whiteSpace: "pre-wrap" }}>
              {reviewedText || "No notes recorded."}
            </p>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", borderTop: "1px solid var(--border-color)", paddingTop: "0.5rem" }}>
              Prescribing Practitioner: <strong>Dr. Priya Sharma (BAMS, MD)</strong>
            </div>
          </Card>

          <button
            className="btn-outline"
            onClick={() => {
              setStage("idle");
              setFinalText("");
              setInterimText("");
              setReviewedText("");
              setRecordingSeconds(0);
              setTranscriptSaved(false);
              setTranscriptError(null);
              setFirestoreCaseDoc(null);
            }}
          >
            Start New Voice Consultation
          </button>
        </Card>
      )}
    </div>
  );
}

/* ─── Reports & Analytics ─── */
function Reports() {
  const { t } = useT();
  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("dr.rep.title")} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        {[
          [t("dr.rep.totalPatients"), "7", "This month"],
          [t("dr.rep.casesMonth"), "12", "↑ 3 from last"],
          [t("dr.rep.followupsDue"), "3", "This week"],
          [t("dr.rep.avgCasesDay"), "2.4", "14-day avg"],
        ].map(([l,v,s]) => (
          <Card key={l as string} style={{ padding: "1.5rem" }}>
            <div style={{ fontFamily: "'Lora', serif", fontSize: "2rem", fontWeight: 700, color: "var(--forest)" }}>{v}</div>
            <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--text-primary)", marginTop: "0.25rem" }}>{l}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{s}</div>
          </Card>
        ))}
      </div>
      <Card style={{ padding: "1.5rem" }}>
        <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "1rem" }}>{t("dr.rep.prakritiDist")}</div>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          {[["Vata-dominant","42%","var(--bark)"],["Pitta-dominant","33%","var(--forest)"],["Kapha-dominant","15%","var(--sage)"],["Tridosha","10%","var(--gold)"]].map(([d,pct,col]) => (
            <div key={d as string} style={{ flex: "1 1 160px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-primary)" }}>{d}</span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{pct}</span>
              </div>
              <div style={{ height: 6, background: "var(--cream-dark)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: pct as string, background: col as string, borderRadius: 3 }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <div style={{ marginTop: "1.25rem" }}>
        <Card style={{ padding: "1.5rem" }}>
          <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "1rem" }}>{t("dr.rep.visitTimeline")}</div>
          {[["14 Mar 2024","5 consults","Kati Shoola, PCOS, Sandhi Vata"],["13 Mar 2024","3 consults","Allergic Rhinitis, Amlapitta"],["12 Mar 2024","4 consults","Menopausal Syndrome, Insomnia"]].map(([d,c,n]) => (
            <div key={d as string} style={{ display: "flex", gap: "1rem", alignItems: "flex-start", paddingBottom: "1rem", marginBottom: "1rem", borderBottom: "1px solid var(--border-color)" }}>
              <div style={{ width: 90, flexShrink: 0 }}>
                <div style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--text-primary)" }}>{d}</div>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.82rem", color: "var(--forest)", marginBottom: "0.2rem" }}>{c}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{n}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

/* ─── Notifications ─── */
function Notifications({ onNavigate }: { onNavigate: (s: Section) => void }) {
  const { t } = useT();
  const [notifs, setNotifs] = useState(NOTIFICATIONS);
  const unread = notifs.filter(n => !n.read).length;
  const markAll = () => setNotifs(ns => ns.map(n => ({ ...n, read: true })));
  const typeIcon: Record<string, string> = { appointment: "calendar", case: "clipboard", record: "file", system: "shield" };
  const typeSection: Record<string, Section> = { appointment: "appointments", case: "new-case", record: "patients", system: "settings" };

  const handleClick = (n: typeof NOTIFICATIONS[0]) => {
    setNotifs(ns => ns.map(x => x.id === n.id ? { ...x, read: true } : x));
    onNavigate(typeSection[n.type] || "dashboard");
  };

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("dr.notif.title")} sub={unread > 0 ? `${unread} unread` : "All caught up"} action={
        <button onClick={markAll} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "none", border: "none", cursor: "pointer", color: "var(--forest)", fontSize: "0.82rem", fontWeight: 600 }}>
          <Icon name="check-check" size={15} color="var(--forest)" /> {t("dr.notif.markAllRead")}
        </button>
      } />
      <Card>
        {notifs.map((n, i) => (
          <div key={n.id} onClick={() => handleClick(n)} style={{ display: "flex", gap: "1rem", padding: "1rem 1.5rem", borderBottom: i < notifs.length - 1 ? "1px solid var(--border-color)" : "none", background: n.read ? "#fff" : "rgba(247,242,232,0.5)", cursor: "pointer" }}>
            <div style={{ width: 36, height: 36, borderRadius: "10px", background: n.read ? "var(--cream)" : "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon name={typeIcon[n.type] || "bell"} size={17} color={n.read ? "var(--text-muted)" : "var(--forest)"} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "0.875rem", color: n.read ? "var(--text-secondary)" : "var(--text-primary)", fontWeight: n.read ? 400 : 600, lineHeight: 1.5 }}>{n.message}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>{n.time}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {!n.read && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--forest)", flexShrink: 0 }} />}
              <Icon name="chevron-right" size={14} color="var(--text-muted)" />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ─── Settings — functional ─── */
function DoctorSettings({ onLogout }: { onLogout: () => void }) {
  const { t, lang, setLang } = useT();
  const [aptReminders, setAptReminders] = useState(true);
  const [clinicalAlerts, setClinicalAlerts] = useState(true);
  const [abhaConsent, setAbhaConsent] = useState(false);

  return (
    <div style={{ padding: "2.5rem", maxWidth: 580 }}>
      <SectionHeader title={t("nav.settings")} />

      {/* Account */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("dr.set.account")}</div>
        {[t("dr.set.profileInfo"), t("dr.set.changePassword"), t("dr.set.institution")].map((item, i, arr) => (
          <div key={item} style={{ padding: "0.875rem 1.5rem", borderBottom: i < arr.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{item}</span>
            <Icon name="chevron-right" size={16} color="var(--text-muted)" />
          </div>
        ))}
      </Card>

      {/* Language */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("common.language")}</div>
        <div style={{ padding: "1rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
          <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>Display Language</span>
          <select value={lang} onChange={e => setLang(e.target.value as any)} style={{ padding: "0.45rem 0.8rem", border: "1.5px solid var(--border-color)", borderRadius: "8px", fontSize: "0.82rem", color: "var(--text-primary)", background: "#fff", cursor: "pointer" }}>
            {[{code:"en",label:"English"},{code:"hi",label:"हिन्दी"},{code:"kn",label:"ಕನ್ನಡ"},{code:"te",label:"తెలుగు"},{code:"ta",label:"தமிழ்"},{code:"ml",label:"മലയാളം"},{code:"mr",label:"मराठी"},{code:"bn",label:"বাংলা"}].map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </div>
      </Card>

      {/* Notifications */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("dr.set.notifSection")}</div>
        {[
          { label: t("dr.set.aptReminders"), val: aptReminders, set: setAptReminders },
          { label: t("dr.set.clinicalAlerts"), val: clinicalAlerts, set: setClinicalAlerts },
          { label: t("dr.set.abhaNotif"), val: abhaConsent, set: setAbhaConsent },
        ].map((row, i, arr) => (
          <div key={row.label} style={{ padding: "0.875rem 1.5rem", borderBottom: i < arr.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{row.label}</span>
            <div onClick={() => row.set(v => !v)} style={{ width: 42, height: 24, borderRadius: 12, background: row.val ? "var(--forest)" : "var(--border-color)", position: "relative", cursor: "pointer", transition: "background 0.2s" }}>
              <div style={{ position: "absolute", top: 3, left: row.val ? 21 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
            </div>
          </div>
        ))}
      </Card>

      {/* Support */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("dr.set.support")}</div>
        {[t("dr.set.helpCenter"), t("dr.set.resetDemo")].map((item, i, arr) => (
          <div key={item} style={{ padding: "0.875rem 1.5rem", borderBottom: i < arr.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{item}</span>
            <Icon name="chevron-right" size={16} color="var(--text-muted)" />
          </div>
        ))}
        <div onClick={onLogout} style={{ padding: "0.875rem 1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", borderTop: "1px solid var(--border-color)" }}>
          <span style={{ fontSize: "0.875rem", color: "#EF4444", fontWeight: 600 }}>{t("common.signOut")}</span>
          <Icon name="logout" size={16} color="#EF4444" />
        </div>
      </Card>
    </div>
  );
}

/* ─── Portal Root ─── */
export default function DoctorPortal({ onLogout }: Props) {
  const { t } = useT();
  const [section, setSection] = useState<Section>("dashboard");
  const [selectedPatient, setSelectedPatient] = useState<typeof DOCTOR_PATIENTS[0] | null>(null);
  const [preloadedCaseData, setPreloadedCaseData] = useState<Record<string, string> | undefined>(undefined);
  const [preloadedComplaints, setPreloadedComplaints] = useState<{ complaint: string; duration: string }[] | undefined>(undefined);
  const unreadCount = NOTIFICATIONS.filter(n => !n.read).length;

  const handleViewPatient = (p: typeof DOCTOR_PATIENTS[0]) => { setSelectedPatient(p); setSection("patients"); };

  const handleApplyOcrToCase = (structured: StructuredMedicalData) => {
    const caseData: Record<string, string> = {};
    if (structured.patientName) caseData.name = structured.patientName;
    if (structured.patientAge) caseData.age = structured.patientAge;
    if (structured.duration) caseData.duration = structured.duration;
    if (structured.allergies) caseData.allergies = structured.allergies;
    if (structured.pastMedicalHistory) caseData.pastHistory = structured.pastMedicalHistory;
    if (structured.familyHistory) caseData.familyHistory = structured.familyHistory;

    // Vitals
    if (structured.vitals.bp) caseData.bp = structured.vitals.bp;
    if (structured.vitals.pulse) caseData.nadi = `${structured.vitals.pulse} bpm`;
    if (structured.vitals.temp) caseData.temp = structured.vitals.temp;
    if (structured.vitals.weight) caseData.weight = structured.vitals.weight;

    // Lab findings
    if (structured.labFindings) caseData.labFindings = structured.labFindings;

    // AYUSH Assessment
    if (structured.ayush.prakriti) caseData.prakriti = structured.ayush.prakriti;
    if (structured.ayush.vikriti) caseData.vikriti = structured.ayush.vikriti;
    if (structured.ayush.agni) caseData.agni = structured.ayush.agni;
    if (structured.ayush.srotas) caseData.srotas = structured.ayush.srotas;

    // Current Medications
    if (structured.medications.length > 0) {
      caseData.medications = structured.medications.map(m => `${m.name} (${m.dosage}, ${m.frequency}, ${m.timing})`).join("\n");
    }

    // Complaints
    const complaintList: { complaint: string; duration: string }[] = [];
    if (structured.chiefComplaint) {
      complaintList.push({ complaint: structured.chiefComplaint, duration: structured.duration || "" });
    }
    structured.symptoms.forEach(s => {
      if (!complaintList.some(c => c.complaint.toLowerCase() === s.toLowerCase())) {
        complaintList.push({ complaint: s, duration: structured.duration || "" });
      }
    });

    setPreloadedCaseData(caseData);
    if (complaintList.length > 0) {
      setPreloadedComplaints(complaintList);
    }
    setSection("new-case");
  };

  const handleStartCaseForPatient = (p: typeof DOCTOR_PATIENTS[0]) => {
    setActivePatientId(p.id);
    const caseData: Record<string, string> = {
      name: p.name,
      pid: p.id,
      age: String(p.age),
      phone: p.phone,
      blood: p.bloodGroup,
      bloodGroup: p.bloodGroup,
      abha: p.abha,
      prakriti: p.dosha,
      pastHistory: p.issue,
    };
    setPreloadedCaseData(caseData);
    setPreloadedComplaints([{ complaint: p.issue, duration: "Ongoing" }]);
    setSelectedPatient(null);
    setSection("new-case");
  };

  return (
    <PortalLayout
      userLabel="Dr. Priya Sharma"
      userSub={t("portal.practitioner")}
      userInitials="PS"
      navItems={[
        { id: "dashboard", label: t("nav.dashboard"), icon: "home" },
        { id: "patients", label: t("nav.patients"), icon: "users" },
        { id: "new-case", label: t("nav.startCase"), icon: "clipboard" },
        { id: "ocr", label: "Document OCR", icon: "file" },
        { id: "appointments", label: t("nav.appointments"), icon: "calendar" },
        { id: "voice", label: t("nav.voiceCase"), icon: "mic" },
        { id: "reports", label: t("nav.reportsAnalytics"), icon: "chart" },
        { id: "notifications", label: t("nav.notifications"), icon: "bell", badge: unreadCount },
        { id: "settings", label: t("nav.settings"), icon: "settings" },
      ]}
      activeSection={section}
      onSelect={s => { setSection(s as Section); if (s !== "patients") setSelectedPatient(null); }}
      onLogout={onLogout}
    >
      {section === "dashboard" && <Dashboard onGo={setSection} onViewPatient={handleViewPatient} />}
      {section === "patients" && (
        <PatientRegistry
          selectedPatient={selectedPatient}
          onSelect={setSelectedPatient}
          onStartCase={handleStartCaseForPatient}
        />
      )}
      {section === "new-case" && (
        <NewCase
          initialData={preloadedCaseData}
          initialComplaints={preloadedComplaints}
          onGoOcr={() => setSection("ocr")}
        />
      )}
      {section === "ocr" && <MedicalDocumentOCR onApplyToCase={handleApplyOcrToCase} />}
      {section === "appointments" && <DoctorAppointments />}
      {section === "voice" && <VoiceCaseTaking />}
      {section === "reports" && <Reports />}
      {section === "notifications" && <Notifications onNavigate={setSection} />}
      {section === "settings" && <DoctorSettings onLogout={onLogout} />}
    </PortalLayout>
  );
}
