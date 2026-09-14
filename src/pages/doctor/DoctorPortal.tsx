import { useState } from "react";
import { extractCaseWithAI } from "../../services/aiApi";
import { createCaseRecord } from "../../services/firestoreService";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import { useT } from "../../i18n";
import { RECORDS, APPOINTMENTS, DOCTOR_PATIENTS, NOTIFICATIONS, AUDIT_LOGS } from "../../data/sampleData";

type Section = "dashboard" | "patients" | "new-case" | "appointments" | "voice" | "reports" | "notifications" | "settings";
interface Props { onLogout: () => void }

/* â”€â”€ Print helper â€” injects content into current page, prints, then auto-cleans up.
   Uses @media print CSS in index.css to hide #root and show #ayurcase-print-root.
   afterprint fires on both Print and Cancel, so the app always restores correctly. â”€â”€ */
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
  </style>${body}<div class="print-footer"><span>AyurCase Â· AIIA Certified Platform</span><span>Confidential clinical document â€” not for distribution</span></div>`;
  document.body.appendChild(el);
  const prevTitle = document.title;
  document.title = title;
  const cleanup = () => { el.remove(); document.title = prevTitle; };
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
}

function printCaseSheet(data: Record<string, string>, complaints: { complaint: string; duration: string }[]) {
  const now = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
  printHtml("Clinical Case Sheet â€” AyurCase", `
<div class="header">
  <div>
    <div class="brand">AyurCase Clinical Case Sheet</div>
    <h1>${data.name || "Patient"}</h1>
    <p style="font-size:.75rem;color:#666">${data.pid || "â€”"} Â· Generated: ${now}</p>
  </div>
  <div style="text-align:right">
    <div style="font-weight:600;font-size:.9rem">Dr. Priya Sharma</div>
    <div style="font-size:.72rem;color:#666">BAMS, MD Ayurveda Â· AIIA</div>
  </div>
</div>
<h2>Patient Details</h2>
<div class="grid section">
  <div class="field"><label>Full Name</label><p>${data.name||"â€”"}</p></div>
  <div class="field"><label>Patient ID</label><p>${data.pid||"â€”"}</p></div>
  <div class="field"><label>Age</label><p>${data.age||"â€”"}</p></div>
  <div class="field"><label>Blood Group</label><p>${data.blood||"â€”"}</p></div>
  <div class="field"><label>Phone</label><p>${data.phone||"â€”"}</p></div>
  <div class="field"><label>Email</label><p>${data.email||"â€”"}</p></div>
  <div class="field" style="grid-column:span 2"><label>Address</label><p>${data.address||"â€”"}</p></div>
  <div class="field"><label>Emergency Contact</label><p>${data.emergency||"â€”"}</p></div>
  <div class="field"><label>ABHA ID</label><p>${data.abha||"â€”"}</p></div>
</div>
<h2>Chief Complaints</h2>
<div class="section">${complaints.filter(c=>c.complaint).map(c=>`<p style="margin-bottom:.4rem"><strong>${c.complaint}</strong> â€” ${c.duration||"Duration not specified"}</p>`).join("")||"<p>Not recorded</p>"}</div>
<h2>Case History</h2>
<div class="grid section">
  <div class="field"><label>Ahara (Diet)</label><p>${data.ahara||"â€”"}</p></div>
  <div class="field"><label>Vihara (Lifestyle)</label><p>${data.vihara||"â€”"}</p></div>
  <div class="field"><label>Family History</label><p>${data.familyHistory||"â€”"}</p></div>
  <div class="field"><label>Past Medical History</label><p>${data.pastHistory||"â€”"}</p></div>
  <div class="field"><label>Current Medications</label><p>${data.medications||"â€”"}</p></div>
  <div class="field"><label>Known Allergies</label><p>${data.allergies||"â€”"}</p></div>
</div>
<h2>Ayurvedic Assessment</h2>
<div class="grid3 section">
  <div class="field"><label>Prakriti</label><p>${data.prakriti||"â€”"}</p></div>
  <div class="field"><label>Vikriti</label><p>${data.vikriti||"â€”"}</p></div>
  <div class="field"><label>Agni Pariksha</label><p>${data.agni||"â€”"}</p></div>
</div>
<div class="field section"><label>Srotas Dushti</label><p>${data.srotas||"â€”"}</p></div>
<div class="field section"><label>Samprapti</label><p>${data.samprapti||"â€”"}</p></div>
<h2>Clinical Examination</h2>
<div class="grid3 section">
  ${[["Blood Pressure","bp"],["Pulse (Nadi)","nadi"],["Temperature","temp"],["Weight","weight"],["Skin Texture","skin"],["Body Frame","bodyFrame"],["Tongue (Jihva)","jihva"],["Eyes (Drik)","drik"],["Bowel Habits","bowel"]].map(([l,k])=>`<div class="field"><label>${l}</label><p>${data[k]||"â€”"}</p></div>`).join("")}
</div>
<h2>Investigations</h2>
<div class="grid section">
  <div class="field"><label>Labs Ordered</label><p>${data.labs||"â€”"}</p></div>
  <div class="field"><label>Findings</label><p>${data.labFindings||"â€”"}</p></div>
</div>
<h2>Diagnosis</h2>
<div class="field section"><label>Clinical Diagnosis</label><p>${data.diagnosis||"â€”"}</p></div>
<div class="field section"><label>Differential Diagnosis</label><p>${data.diffDx||"â€”"}</p></div>
<div class="field section"><label>Practitioner Notes</label><p>${data.clinicalNotes||"â€”"}</p></div>
<h2>Treatment Plan</h2>
<div class="field section"><label>Pathya (Suitable)</label><p>${data.pathya||"â€”"}</p></div>
<div class="field section"><label>Apathya (To Avoid)</label><p>${data.apathya||"â€”"}</p></div>
<div class="field"><label>Follow-up Date</label><p>${data.followup||"â€”"}</p></div>`);
}

/* â”€â”€â”€ Shared â”€â”€â”€ */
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

/* Per-field voice fill button */
const FIELD_DEMOS: Record<string, string> = {
  name: "Aarav Mehta", age: "34", blood: "B+", phone: "+91 98765 43210",
  email: "aarav.mehta@email.com", address: "42 MG Road, Bengaluru, Karnataka 560001",
  emergency: "Priya Mehta â€” +91 98765 43211", abha: "91-1234-5678-9012",
  complaint: "Chronic lower back pain with stiffness, worse in the morning",
  duration: "3 months",
  ahara: "Irregular meals, predominantly dry and cold food. Skips breakfast frequently. Prefers processed foods.",
  vihara: "Sedentary lifestyle, long screen time, irregular sleep 11pmâ€“6am, minimal outdoor activity.",
  familyHistory: "Father â€” Type 2 Diabetes. Mother â€” Hypertension and joint pain.",
  pastHistory: "Childhood asthma (resolved). Typhoid fever 2015.",
  medications: "Pantoprazole 40mg OD â€” for acid reflux.",
  allergies: "Dust â€” sneezing. No known drug allergies.",
  srotas: "Annavaha Srotas, Purishavaha Srotas, Asthivaha Srotas",
  samprapti: "Vata prakopa due to Vatavardaka Ahara-Vihara â†’ Sthana-Samshraya in Kati â†’ Kati Shoola",
  agniBiomarker: "Mandagni â€” irregular digestion, bloating, undigested food particles in stool",
  bp: "118/76 mmHg", nadi: "Vata-Pitta, 72 bpm, thin, rapid", temp: "98.4Â°F",
  weight: "71 kg", skin: "Dry, rough (Ruksha)", bodyFrame: "Medium (Madhyama Sara)",
  bloodGroup: "B+", jihva: "Coated white (Sama Jihva, Ama indication)", drik: "Clear, mild redness",
  bowel: "Irregular, once daily, dry and hard occasionally",
  labs: "CBC, LFT, KFT, Lipid Profile, HbA1c, Thyroid Panel",
  labFindings: "CBC â€” normal. LFT â€” mild elevation AST. Lipid profile â€” borderline high LDL.",
  diagnosis: "Kati Shoola â€” Amavata with Vata-Pitta predominance",
  diffDx: "Katishoola from Disc herniation, Spondylosis, Osteoporosis",
  clinicalNotes: "Patient presents with 3-month history of lower back pain with stiffness. Vata-Pitta constitution with Mandagni and Ama formation. Aggravated by cold, sedentary habits.",
  pathya: "Warm cooked food, buttermilk, coriander, fennel, ghee in moderation, regular meal timings.",
  apathya: "Cold, dry, fried foods; prolonged sitting; cold weather exposure; excessive fasting.",
};

function VoiceFill({ fieldKey, onFill }: { fieldKey: string; onFill: (val: string) => void }) {
  const [rec, setRec] = useState(false);
  const handleClick = () => {
    setRec(true);
    setTimeout(() => {
      setRec(false);
      onFill(FIELD_DEMOS[fieldKey] || "Voice input captured.");
    }, 1400);
  };
  return (
    <button onClick={handleClick} title="Voice input" style={{ padding: "0.35rem 0.5rem", border: `1.5px solid ${rec ? "#EF4444" : "var(--border-color)"}`, borderRadius: "8px", background: rec ? "#FEE2E2" : "var(--cream)", cursor: "pointer", display: "flex", alignItems: "center", flexShrink: 0, transition: "all 0.2s" }}>
      <Icon name="mic" size={14} color={rec ? "#EF4444" : "var(--text-muted)"} />
    </button>
  );
}

/* â”€â”€â”€ Dashboard â”€â”€â”€ */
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
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{apt.type} Â· {apt.duration}</div>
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

/* â”€â”€â”€ Patient Registry â€” Gender filter removed â”€â”€â”€ */
function PatientRegistry({ selectedPatient, onSelect }: { selectedPatient: typeof DOCTOR_PATIENTS[0] | null; onSelect: (p: typeof DOCTOR_PATIENTS[0] | null) => void }) {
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

  if (selectedPatient) return <PatientDetail patient={selectedPatient} onBack={() => onSelect(null)} />;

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
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{p.age} yrs Â· {p.dosha}</div>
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

/* â”€â”€â”€ Patient Detail â”€â”€â”€ */
function PatientDetail({ patient, onBack }: { patient: typeof DOCTOR_PATIENTS[0]; onBack: () => void }) {
  const { t } = useT();
  const [selectedRecord, setSelectedRecord] = useState<typeof RECORDS[0] | null>(null);

  return (
    <div style={{ padding: "2.5rem" }}>
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "1.5rem", padding: 0 }}>
        <Icon name="back" size={15} color="currentColor" /> {t("dr.pat.backToPatients")}
      </button>
      <Card style={{ padding: "1.5rem 1.75rem", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--forest)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontFamily: "'Lora', serif", fontSize: "1.3rem", fontWeight: 700, color: "var(--cream)" }}>{patient.name.split(" ").map(n => n[0]).join("")}</span>
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.3rem", fontWeight: 600, color: "var(--text-primary)" }}>{patient.name}</h2>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
            {[patient.id, `${patient.age} yrs`, patient.bloodGroup, patient.phone].map(v => (
              <span key={v} style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{v}</span>
            ))}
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

      <div style={{ background: "var(--parchment)", border: "1px solid var(--border-color)", borderRadius: "12px", padding: "1.1rem 1.5rem", marginBottom: "1.25rem", display: "flex", gap: "0.75rem" }}>
        <Icon name="clipboard" size={18} color="var(--forest)" />
        <div>
          <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.2rem" }}>{t("dr.pat.chiefComplaint")}</div>
          <div style={{ fontFamily: "'Lora', serif", fontWeight: 600, fontSize: "0.95rem", color: "var(--text-primary)" }}>{patient.issue}</div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("dr.pat.medicalHistory")}</h3>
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
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{rec.id} Â· {rec.date} Â· Dosha: {rec.dosha}</div>
                <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>Dx: {rec.diagnosis}</div>
              </div>
              <Icon name="arrow-right" size={18} color="var(--sage)" />
            </div>
          </div>
        ))}
      </div>

      {selectedRecord && (
        <div className="modal-overlay" onClick={() => setSelectedRecord(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div style={{ padding: "1.5rem 1.75rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between" }}>
              <div>
                <Badge label={selectedRecord.status === "ongoing" ? "Ongoing" : "Resolved"} color={selectedRecord.status === "ongoing" ? "gold" : "green"} />
                <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 600, color: "var(--text-primary)", marginTop: "0.35rem" }}>{selectedRecord.problem}</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>{selectedRecord.id} Â· {selectedRecord.date} Â· {selectedRecord.doctor}</p>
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

/* â”€â”€â”€ Combined New Case â”€â”€â”€ */
function NewCase() {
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
  const [data, setData] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);
  const [reviewingAI, setReviewingAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [complaints, setComplaints] = useState([{ complaint: "", duration: "" }]);
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [voiceDone, setVoiceDone] = useState(false);
  const [voiceField, setVoiceField] = useState<string | null>(null);
  const update = (k: string, v: string) => setData(d => ({ ...d, [k]: v }));

  const DEMO_TRANSCRIPT = "Patient presents with chronic lower back pain for 3 months, aggravated by prolonged sitting and cold weather. Vata-dominant constitution. No known allergies. Family history of arthritis.";

  const startVoice = (field: string) => {
    setVoiceField(field);
    setVoiceRecording(true);
    setVoiceDone(false);
  };
  const stopVoice = () => {
    setVoiceRecording(false);
    setVoiceDone(true);
  };
  const saveVoiceToField = () => {
    if (voiceField) update(voiceField, DEMO_TRANSCRIPT);
    setVoiceDone(false);
    setVoiceField(null);
  };

  if (reviewingAI && aiResult) return (
    <div style={{ padding: "2.5rem", maxWidth: 900, margin: "0 auto" }}>
      <h2>AI Case Review</h2>
      <p style={{ color: "#666" }}>
        Review the information extracted by AI before saving the case.
      </p>

      {aiResult.red_flags?.length > 0 && (
        <div className="card" style={{ border: "2px solid #c62828", marginBottom: "1rem" }}>
          <h3 style={{ color: "#c62828" }}>⚠ Red Flags</h3>
          {aiResult.red_flags.map((flag: string, index: number) => (
            <p key={index}>{flag}</p>
          ))}
        </div>
      )}

      <div className="card">
        <h3>Clinical Information</h3>
        <p><strong>Chief Complaint:</strong> {aiResult.chief_complaint || "Not provided"}</p>
        <p><strong>Duration:</strong> {aiResult.duration || "Not provided"}</p>
        <p><strong>Symptoms:</strong> {aiResult.symptoms?.join(", ") || "Not provided"}</p>
        <p><strong>Medical History:</strong> {aiResult.medical_history?.join(", ") || "Not provided"}</p>
        <p><strong>Medicines:</strong> {aiResult.current_medicines?.join(", ") || "Not provided"}</p>
        <p><strong>Allergies:</strong> {aiResult.allergies?.join(", ") || "Not provided"}</p>
        <p><strong>Previous Treatment:</strong> {aiResult.previous_treatment?.join(", ") || "Not provided"}</p>
      </div>

      <div className="card">
        <h3>AYUSH Assessment</h3>
        <p><strong>Prakriti:</strong> {aiResult.prakriti || "Not provided"}</p>
        <p><strong>Vikriti:</strong> {aiResult.vikriti || "Not provided"}</p>
        <p><strong>Agni:</strong> {aiResult.agni || "Not provided"}</p>
        <p><strong>Koshtha:</strong> {aiResult.koshtha || "Not provided"}</p>
        <p><strong>Ahara:</strong> {aiResult.ahara || "Not provided"}</p>
        <p><strong>Vihara:</strong> {aiResult.vihara || "Not provided"}</p>
        <p><strong>Nidana:</strong> {aiResult.nidana?.join(", ") || "Not provided"}</p>
        <p><strong>Samprapti:</strong> {aiResult.samprapti || "Not provided"}</p>
      </div>

      <div className="card">
        <h3>Doctor Summary</h3>
        <p style={{ whiteSpace: "pre-wrap" }}>
          {aiResult.doctor_summary || aiResult.summary || "No summary generated."}
        </p>
      </div>

      <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem" }}>
        <button className="btn-outline" onClick={() => setReviewingAI(false)}>
          Back to Case
        </button>
        <button
          className="btn-gold"
          onClick={async () => {
            try {
              await createCaseRecord({
                sourceNotes: Object.values(data).filter(Boolean).join(". "),
                chief_complaint: aiResult.chief_complaint || null,
                symptoms: aiResult.symptoms || [],
                duration: aiResult.duration || null,
                medical_history: aiResult.medical_history?.join(", ") || null,
                current_medicines: aiResult.current_medicines || [],
                allergies: aiResult.allergies?.join(", ") || null,
                prakriti: aiResult.prakriti || null,
                vikriti: aiResult.vikriti || null,
                agni: aiResult.agni || null,
                koshtha: aiResult.koshtha || null,
                ahara: aiResult.ahara || null,
                vihara: aiResult.vihara || null,
                nidana: aiResult.nidana?.join(", ") || null,
                samprapti: aiResult.samprapti || null,
                dashavidha_pariksha: JSON.stringify(aiResult.dashavidha_pariksha || {}),
                missing_information: aiResult.missing_information || [],
                red_flags: aiResult.red_flags || [],
                doctor_verification_required: true,
              });

              setReviewingAI(false);
              setSaved(true);
            } catch (error) {
              console.error("Firebase case save failed", error);
              alert("Could not save the case. Please try again.");
            }
          }}
        >
          Approve & Save Case
        </button>
      </div>

      <p style={{ marginTop: "1rem", color: "#666" }}>
        Doctor verification required. AI does not diagnose or prescribe.
      </p>
    </div>
  );
  if (saved) return (
    <div style={{ padding: "2.5rem", maxWidth: 600 }}>
      <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "18px", padding: "3rem 2rem", textAlign: "center" }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#E8F5E3", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
          <Icon name="check" size={30} color="var(--forest)" />
        </div>
        <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.35rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.5rem" }}>{t("dr.case.savedTitle")}</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", lineHeight: 1.6 }}>{t("dr.case.savedMsg")}</p>
        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", marginTop: "1.5rem" }}>
          <button className="btn-primary" style={{ fontSize: "0.85rem" }} onClick={() => printCaseSheet(data, complaints)}><Icon name="printer" size={15} color="var(--cream)" /> {t("dr.case.printCaseSheet")}</button>
          <button className="btn-outline" style={{ fontSize: "0.85rem" }} onClick={() => { setStep(0); setData({}); setSaved(false); setComplaints([{complaint:"",duration:""}]); }}>{t("dr.case.newCase")}</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ padding: "2.5rem" }}>
      <div style={{ marginBottom: "1.75rem" }}>
        <h1 style={{ fontFamily: "'Lora', serif", fontSize: "1.65rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("dr.case.title")}</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>{t("dr.case.sub")}</p>
      </div>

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

        {/* Step 0 â€” Patient Details */}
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

        {/* Step 1 â€” Chief Complaints */}
        {step === 1 && (
          <div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "1rem" }}>Add all presenting complaints with duration. Use the mic to dictate each complaint.</p>
            {complaints.map((c, i) => (
              <div key={i} style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem", alignItems: "flex-end" }}>
                <div style={{ flex: 2 }}>
                  {i === 0 && <label style={labelStyle}>{t("dr.case.complaint")}</label>}
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                    <input style={{ ...inputStyle, flex: 1 }} placeholder="Primary complaintâ€¦" value={c.complaint} onChange={e => { const n = [...complaints]; n[i].complaint = e.target.value; setComplaints(n); }} />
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

        {/* Step 2 â€” Case History with voice input */}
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
                  {voiceRecording ? "Recordingâ€¦ Tap to stop" : voiceDone ? "Transcript ready â€” review below" : "AyurVoice â€” Dictate case history"}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {voiceRecording ? "Speak clearly. Dictate diet, lifestyle, history and medications." : voiceDone ? "Review the transcript and save it to the relevant field." : "Tap the mic to dictate case history hands-free."}
                </div>
              </div>
              {voiceDone && (
                <button onClick={saveVoiceToField} className="btn-primary" style={{ fontSize: "0.78rem" }}>Save to Case</button>
              )}
            </div>
            {voiceDone && (
              <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "1rem 1.25rem", fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.7, fontStyle: "italic" }}>
                "{DEMO_TRANSCRIPT}"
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

        {/* Step 3 â€” Ayurvedic Assessment */}
        {step === 3 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.1rem" }}>
              <div>
                <label style={labelStyle}>{t("dr.case.prakritiLabel")}</label>
                <select style={{ ...inputStyle }} value={data.prakriti||""} onChange={e => update("prakriti",e.target.value)}>
                  <option value="">Selectâ€¦</option>
                  {["Vata","Pitta","Kapha","Vata-Pitta","Pitta-Kapha","Vata-Kapha","Tridosha"].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>{t("dr.case.vikritiLabel")}</label>
                <select style={{ ...inputStyle }} value={data.vikriti||""} onChange={e => update("vikriti",e.target.value)}>
                  <option value="">Selectâ€¦</option>
                  {["Vata Vikriti","Pitta Vikriti","Kapha Vikriti","Vata Dosha Vikriti","Mixed"].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>{t("dr.case.agniLabel")}</label>
                <select style={{ ...inputStyle }} value={data.agni||""} onChange={e => update("agni",e.target.value)}>
                  <option value="">Selectâ€¦</option>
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
              <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="Describe clinical pathogenesis stagesâ€¦" value={data.samprapti||""} onChange={e => update("samprapti",e.target.value)} />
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

        {/* Step 4 â€” Clinical Examination */}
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

        {/* Step 5 â€” Investigations */}
        {step === 5 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.labsOrdered")}</label>
                <VoiceFill fieldKey="labs" onFill={v => update("labs", v)} />
              </div>
              <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="CBC, LFT, KFT, Lipid profileâ€¦" value={data.labs||""} onChange={e => update("labs",e.target.value)} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>{t("dr.case.labFindings")}</label>
                <VoiceFill fieldKey="labFindings" onFill={v => update("labFindings", v)} />
              </div>
              <textarea rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="Results and interpretationâ€¦" value={data.labFindings||""} onChange={e => update("labFindings",e.target.value)} />
            </div>
            <div style={{ border: "2px dashed var(--border-color)", borderRadius: "12px", padding: "1.5rem", textAlign: "center", cursor: "pointer" }}>
              <Icon name="upload" size={26} color="var(--text-muted)" />
              <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginTop: "0.5rem" }}>{t("dr.case.attachFiles")}</p>
            </div>
          </div>
        )}

        {/* Step 6 â€” Diagnosis */}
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
              <textarea rows={4} style={{ ...inputStyle, resize: "vertical" }} placeholder="Clinical notes and observationsâ€¦" value={data.clinicalNotes||""} onChange={e => update("clinicalNotes",e.target.value)} />
            </div>
          </div>
        )}

        {/* Step 7 â€” Treatment Plan */}
        {step === 7 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("dr.case.herbalRegimen")}</div>
            {["Avipattikar Churna â€” 3g â€” Before meals â€” Twice daily â€” Anupana: warm water","Amrutharishtam â€” 15ml â€” After meals â€” Twice daily","Shankh Bhasma â€” 250mg â€” With honey â€” Morning"].map((m, i) => (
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
          <button className="btn-outline" onClick={() => step > 0 ? setStep(s => s-1) : undefined} style={{ visibility: step === 0 ? "hidden" : "visible" }}>â† {t("common.previous")}</button>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button style={{ background: "none", border: "1px solid var(--border-color)", borderRadius: "100px", padding: "0.65rem 1.25rem", fontSize: "0.82rem", cursor: "pointer", color: "var(--text-secondary)" }}>{t("common.saveDraft")}</button>
            {step < CASE_STEPS.length - 1
              ? <button className="btn-primary" onClick={() => setStep(s => s+1)}>{t("common.continue")} â†’</button>
              : <button className="btn-gold" onClick={async () => {
  const complaint = complaints.find(c => c.complaint.trim()) || { complaint: "", duration: "" };

const notes = [
  `Chief complaint: ${complaint.complaint}`,
  `Duration: ${complaint.duration}`,
  `Ahara: ${data.ahara || ""}`,
  `Vihara: ${data.vihara || ""}`,
  `Family history: ${data.familyHistory || ""}`,
  `Past medical history: ${data.pastHistory || ""}`,
  `Current medications: ${data.medications || ""}`,
  `Allergies: ${data.allergies || ""}`,
  `Prakriti: ${data.prakriti || ""}`,
  `Vikriti: ${data.vikriti || ""}`,
  `Agni: ${data.agni || ""}`,
  `Koshtha: ${data.koshtha || ""}`,
  `Srotas: ${data.srotas || ""}`,
  `Samprapti: ${data.samprapti || ""}`,
  `Agni biomarker notes: ${data.agniBiomarker || ""}`,
  `Clinical examination: BP ${data.bp || ""}, pulse ${data.nadi || ""}, temperature ${data.temp || ""}, weight ${data.weight || ""}, skin ${data.skin || ""}, body frame ${data.bodyFrame || ""}, blood group ${data.bloodGroup || ""}, tongue ${data.jihva || ""}, eyes ${data.drik || ""}, bowel habits ${data.bowel || ""}`,
  `Investigations: ${data.labs || ""} ${data.labFindings || ""}`,
].filter(Boolean).join(". ");
  try {
    setAiLoading(true);
    setAiError(null);

    const result = await extractCaseWithAI(notes, true);
    setAiResult(result);
    setReviewingAI(true);
  } catch (error) {
    console.error("AI extraction failed", error);
    setAiError(error instanceof Error ? error.message : "AI extraction failed");
  } finally {
    setAiLoading(false);
  }
}}>{t("dr.case.savePrint")}</button>
            }
          </div>
        </div>
      </div>
    </div>
  );
}

/* â”€â”€â”€ Appointments â”€â”€â”€ */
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

/* â”€â”€â”€ AyurCare Voice Taking â”€â”€â”€ */
const VOICE_RAW = `Patient: Aarav Mehta, 34 years old. Chief complaint: chronic lower back pain for about 3 months, worse with prolonged sitting and cold weather. Also reports mild indigestion and disturbed sleep.

History: Sedentary job, irregular meals, high stress. No known drug allergies. Father had diabetes and arthritis.

Doctor assessment: Vata-dominant constitution with Vata-Kapha Vikriti. Mandagni noted. Kati Shoola diagnosis â€” likely due to Vata aggravation in lumbar region.

Treatment plan: Kati Basti with Dhanvantaram Taila weekly for 4 weeks. Dashamoola Kashayam 15ml twice daily before meals with warm water. Ashwagandha Churna 3g at bedtime with warm milk. Warm sesame oil self-massage nightly.

Diet: Warm cooked food, avoid cold and dry food, regular meal timings. Follow up in 5 weeks.`;

const VOICE_SUMMARY = `Patient: Aarav Mehta (34 yrs)
Chief Complaint: Chronic lower back pain Ã— 3 months; aggravated by prolonged sitting and cold weather. Associated: mild indigestion, disturbed sleep.
History: Sedentary lifestyle, irregular meals, high stress. Family Hx: Diabetes (Father), Arthritis (Father).
Diagnosis: Kati Shoola â€” Vata-Kapha Vikriti, Mandagni.
Treatment:
  â€¢ Kati Basti â€” Dhanvantaram Taila â€” weekly Ã— 4 weeks
  â€¢ Dashamoola Kashayam â€” 15 ml BID before meals (warm water)
  â€¢ Ashwagandha Churna â€” 3 g HS with warm milk
  â€¢ Warm sesame oil self-massage â€” nightly
Diet: Warm cooked food; avoid cold/dry/fried foods; regular timings.
Follow-up: 5 weeks
Pharmacy Instructions: Dispatch Dashamoola Kashayam (300 ml Ã— 2), Ashwagandha Churna (60 g Ã— 1). Label: twice daily before meals and at bedtime.`;

function VoiceCaseTaking() {
  const { t } = useT();
  const [stage, setStage] = useState<"idle"|"recording"|"transcript"|"summary"|"sent">("idle");
  const [editedSummary, setEditedSummary] = useState(VOICE_SUMMARY);

  return (
    <div style={{ padding: "2.5rem", maxWidth: 700 }}>
      <SectionHeader title="AyurCare Voice Taking" sub="Speak naturally during consultation â€” speech is transcribed and a clinical summary is generated for pharmacy." />

      {/* Stage: idle */}
      {stage === "idle" && (
        <Card style={{ padding: "3rem 2rem", textAlign: "center" }}>
          <div onClick={() => setStage("recording")} style={{ width: 100, height: 100, borderRadius: "50%", margin: "0 auto 1.5rem", background: "var(--parchment)", border: "3px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.3s" }}>
            <Icon name="mic" size={38} color="var(--text-secondary)" />
          </div>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.15rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.5rem" }}>Start Voice Recording</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Tap the mic to begin. Speak naturally during the consultation.</p>
        </Card>
      )}

      {/* Stage: recording */}
      {stage === "recording" && (
        <Card style={{ padding: "3rem 2rem", textAlign: "center" }}>
          <div onClick={() => setStage("transcript")} style={{ width: 100, height: 100, borderRadius: "50%", margin: "0 auto 1.5rem", background: "#FEE2E2", border: "3px solid #EF4444", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 0 0 14px rgba(239,68,68,0.1)", animation: "pulse 1.5s infinite" }}>
            <Icon name="mic" size={38} color="#EF4444" />
          </div>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.15rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.5rem" }}>Recordingâ€¦</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>Speak clearly. Tap the mic again to stop recording.</p>
          <button className="btn-outline" onClick={() => setStage("idle")}>Cancel</button>
        </Card>
      )}

      {/* Stage: transcript */}
      {stage === "transcript" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <Card style={{ padding: "1.5rem 1.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>Raw Transcript</div>
              <span style={{ fontSize: "0.72rem", background: "#E8F5E3", color: "var(--forest)", padding: "0.2rem 0.6rem", borderRadius: "100px", fontWeight: 600 }}>Recording Complete</span>
            </div>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.75, fontStyle: "italic", whiteSpace: "pre-wrap" }}>"{VOICE_RAW}"</p>
          </Card>
          <div style={{ display: "flex", gap: "1rem" }}>
            <button className="btn-primary" style={{ flex: 2, justifyContent: "center" }} onClick={() => { setEditedSummary(VOICE_SUMMARY); setStage("summary"); }}>Generate Clinical Summary</button>
            <button className="btn-outline" style={{ flex: 1, justifyContent: "center" }} onClick={() => setStage("recording")}>Record Again</button>
          </div>
        </div>
      )}

      {/* Stage: summary â€” review & edit */}
      {stage === "summary" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <Card style={{ padding: "1.5rem 1.75rem" }}>
            <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.75rem" }}>Clinical Summary â€” Review Before Sending</div>
            <textarea rows={16} style={{ ...inputStyle, resize: "vertical", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", lineHeight: 1.7 }} value={editedSummary} onChange={e => setEditedSummary(e.target.value)} />
            <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>Review and edit the summary above. This will be forwarded to the Pharmacy workflow.</p>
          </Card>
          <div style={{ display: "flex", gap: "1rem" }}>
            <button className="btn-gold" style={{ flex: 2, justifyContent: "center" }} onClick={() => setStage("sent")}>Confirm & Send to Pharmacy</button>
            <button className="btn-outline" style={{ flex: 1, justifyContent: "center" }} onClick={() => setStage("transcript")}>â† Back</button>
          </div>
        </div>
      )}

      {/* Stage: sent â€” confirmation */}
      {stage === "sent" && (
        <Card style={{ padding: "3rem 2rem", textAlign: "center" }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#E8F5E3", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
            <Icon name="check" size={28} color="var(--forest)" />
          </div>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.5rem" }}>Summary Sent to Pharmacy</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", lineHeight: 1.6, maxWidth: 400, margin: "0 auto 1.5rem" }}>The clinical summary has been forwarded to the Pharmacy workflow. Medicines will be prepared as per your prescription instructions.</p>
          <Card style={{ padding: "1rem 1.25rem", background: "var(--parchment)", textAlign: "left", marginBottom: "1.5rem" }}>
            <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.5rem" }}>Pharmacy Instructions</div>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>Dashamoola Kashayam (300 ml Ã— 2), Ashwagandha Churna (60 g Ã— 1)<br />Label: twice daily before meals and at bedtime.<br />Patient: Aarav Mehta â€” Sent by Dr. Priya Sharma</p>
          </Card>
          <button className="btn-outline" onClick={() => { setStage("idle"); setEditedSummary(VOICE_SUMMARY); }}>New Recording</button>
        </Card>
      )}
    </div>
  );
}

/* â”€â”€â”€ Reports & Analytics â”€â”€â”€ */
function Reports() {
  const { t } = useT();
  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("dr.rep.title")} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        {[
          [t("dr.rep.totalPatients"), "7", "This month"],
          [t("dr.rep.casesMonth"), "12", "â†‘ 3 from last"],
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

/* â”€â”€â”€ Notifications â”€â”€â”€ */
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

/* â”€â”€â”€ Settings â€” functional â”€â”€â”€ */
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
            {[{code:"en",label:"English"},{code:"hi",label:"à¤¹à¤¿à¤¨à¥à¤¦à¥€"},{code:"kn",label:"à²•à²¨à³à²¨à²¡"},{code:"te",label:"à°¤à±†à°²à±à°—à±"},{code:"ta",label:"à®¤à®®à®¿à®´à¯"},{code:"ml",label:"à´®à´²à´¯à´¾à´³à´‚"},{code:"mr",label:"à¤®à¤°à¤¾à¤ à¥€"},{code:"bn",label:"à¦¬à¦¾à¦‚à¦²à¦¾"}].map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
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

/* â”€â”€â”€ Portal Root â”€â”€â”€ */
export default function DoctorPortal({ onLogout }: Props) {
  const { t } = useT();
  const [section, setSection] = useState<Section>("dashboard");
  const [selectedPatient, setSelectedPatient] = useState<typeof DOCTOR_PATIENTS[0] | null>(null);
  const unreadCount = NOTIFICATIONS.filter(n => !n.read).length;

  const handleViewPatient = (p: typeof DOCTOR_PATIENTS[0]) => { setSelectedPatient(p); setSection("patients"); };

  return (
    <PortalLayout
      userLabel="Dr. Priya Sharma"
      userSub={t("portal.practitioner")}
      userInitials="PS"
      navItems={[
        { id: "dashboard", label: t("nav.dashboard"), icon: "home" },
        { id: "patients", label: t("nav.patients"), icon: "users" },
        { id: "new-case", label: t("nav.startCase"), icon: "clipboard" },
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
      {section === "patients" && <PatientRegistry selectedPatient={selectedPatient} onSelect={setSelectedPatient} />}
      {section === "new-case" && <NewCase />}
      {section === "appointments" && <DoctorAppointments />}
      {section === "voice" && <VoiceCaseTaking />}
      {section === "reports" && <Reports />}
      {section === "notifications" && <Notifications onNavigate={setSection} />}
      {section === "settings" && <DoctorSettings onLogout={onLogout} />}
    </PortalLayout>
  );
}








