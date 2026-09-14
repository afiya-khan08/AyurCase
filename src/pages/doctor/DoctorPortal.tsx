import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import { collection, getDocs, getDoc, addDoc, updateDoc, doc, orderBy, query, where, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../firebase";
import {
  getPatientPrescriptions,
  createPrescription,
  type Prescription,
} from "../../services/prescriptions";
import { getPatientMedicalRecords } from "../../services/medicalRecords";
import { getPatientAppointments } from "../../services/appointments";

type Section = "dashboard" | "patients" | "patient-cases" | "new-case" | "appointments" | "voice" | "reports" | "notifications" | "settings";
interface Props { onLogout: () => void }

/* ─── Shared ─── */
const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", ...style }}>{children}</div>
);
const SectionHeader = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.75rem" }}>
    <div>
      <h1 style={{ fontFamily: "'Lora', serif", fontSize: "1.65rem", fontWeight: 600, color: "var(--text-primary)" }}>{title}</h1>
      {sub && <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>{sub}</p>}
    </div>
    {action}
  </div>
);
const Badge = ({ label, color }: { label: string; color: string }) => <span className={`badge badge-${color}`}>{label}</span>;
const inputStyle: CSSProperties = { width: "100%", padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", color: "var(--text-primary)", background: "var(--cream)", outline: "none", fontFamily: "'Inter', sans-serif" };
const labelStyle: CSSProperties = { display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" };

/* ─── Firebase helpers ─── */
type FirestoreDate = { seconds?: number; nanoseconds?: number } | Date | string | null | undefined;

interface DoctorPatient {
  id: string;
  uid: string;
  name: string;
  age: string;
  gender: string;
  bloodGroup: string;
  phone: string;
  email: string;
  dosha: string;
  status: string;
  lastVisit: string;
  abha: string;
  issue: string;
}

interface FirestoreAppointment {
  id: string;
  patientId?: string;
  patientUid?: string;
  patientName?: string;
  doctorId?: string;
  doctorName?: string;
  doctor?: string;
  date?: string;
  time?: string;
  type?: string;
  duration?: string;
  status?: string;
  createdAt?: FirestoreDate;
}

interface FirestoreCase {
  id: string;
  patientId?: string;
  patientCode?: string;
  patientName?: string;
  patientEmail?: string;
  doctorId?: string;
  doctorName?: string;
  title?: string;
  complaint?: string;
  symptoms?: string;
  medicalHistory?: string;
  medications?: string;
  allergies?: string;
  notes?: string;
  prakriti?: string;
  vikriti?: string;
  agni?: string;
  srotas?: string;
  diagnosis?: string;
  clinicalNotes?: string;
  pathya?: string;
  apathya?: string;
  followup?: string;
  status?: string;
  createdAt?: FirestoreDate;
  updatedAt?: FirestoreDate;
}

const dateLabel = (value: FirestoreDate) => {
  if (!value) return "—";
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === "object" && "seconds" in value && value.seconds) {
    return new Date(value.seconds * 1000).toLocaleDateString();
  }
  return "—";
};

const dateTimeLabel = (value: FirestoreDate) => {
  if (!value) return "—";
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === "object" && "seconds" in value && value.seconds) {
    return new Date(value.seconds * 1000).toLocaleString();
  }
  return "—";
};

async function getDoctorProfile() {
  const user = auth.currentUser;
  if (!user) return null;
  const snap = await getDoc(doc(db, "users", user.uid));
  return snap.exists() ? { uid: user.uid, ...snap.data() } : null;
}

async function loadDoctorAppointments(
  doctorName: string
): Promise<FirestoreAppointment[]> {
  const results = new Map<string, FirestoreAppointment>();

  const cleanDoctorName = doctorName
    .replace(/^Dr\.\s*/i, "")
    .trim();

  const namesToCheck = [
    doctorName,
    cleanDoctorName,
    `Dr. ${cleanDoctorName}`,
  ];

  for (const name of namesToCheck) {
    try {
      const q = query(
        collection(db, "appointments"),
        where("doctorName", "==", name)
      );

      const snap = await getDocs(q);

      snap.docs.forEach((d) => {
        const data = d.data();

        results.set(d.id, {
          id: d.id,
          ...data,
          date: data.appointmentDate,
          time: data.appointmentTime,
        } as FirestoreAppointment);
      });
    } catch (error) {
      console.warn("Appointment query skipped:", error);
    }
  }

  return Array.from(results.values()).sort((a, b) =>
    `${a.date || ""} ${a.time || ""}`.localeCompare(
      `${b.date || ""} ${b.time || ""}`
    )
  );
}

async function loadDoctorCases(): Promise<FirestoreCase[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const results = new Map<string, FirestoreCase>();
  const queries = [
    query(collection(db, "medicalCases"), where("doctorId", "==", user.uid)),
    query(collection(db, "medicalCases"), where("status", "==", "submitted")),
  ];
  for (const q of queries) {
    try {
      const snap = await getDocs(q);
      snap.docs.forEach(d => results.set(d.id, { id: d.id, ...d.data() } as FirestoreCase));
    } catch (error) {
      console.warn("Case query skipped:", error);
    }
  }
  return Array.from(results.values()).sort((a, b) => dateTimeLabel(b.createdAt).localeCompare(dateTimeLabel(a.createdAt)));
}
async function loadDoctorPatients(): Promise<DoctorPatient[]> {
  const patients: DoctorPatient[] = [];
  const seen = new Set<string>();

  try {
    const snap = await getDocs(
      query(
        collection(db, "users"),
        where("role", "==", "patient")
      )
    );

    snap.docs.forEach((d) => {
      const x = d.data();

      const p: DoctorPatient = {
        id: String(x.patientId || x.ayuId || x.ayuID || d.id),
        uid: d.id,
        name: String(x.fullName || x.name || "Patient"),
        age: String(x.age || "—"),
        gender: String(x.gender || "—"),
        bloodGroup: String(x.bloodGroup || x.blood || "—"),
        phone: String(x.phone || "—"),
        email: String(x.email || ""),
        dosha: String(x.prakriti || x.dosha || "Not recorded"),
        status: String(x.status || "Active"),
        lastVisit: String(x.lastVisit || "—"),
        abha: String(x.abha || x.abhaId || x.abhaID || "—"),
        issue: String(
          x.issue || x.chiefComplaint || "No complaint recorded"
        ),
      };

      if (!seen.has(p.uid)) {
        seen.add(p.uid);
        patients.push(p);
      }
    });
  } catch (error) {
    console.error("Unable to load patients:", error);
  }

  return patients;
}

/* ─── Dashboard ─── */
function Dashboard({ onGo, onViewPatient, doctorName }: { onGo: (s: Section) => void; onViewPatient: (p: DoctorPatient) => void; doctorName: string }) {
  const [appointments, setAppointments] = useState<FirestoreAppointment[]>([]);
  const [patients, setPatients] = useState<DoctorPatient[]>([]);
  const [cases, setCases] = useState<FirestoreCase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [a, p, c] = await Promise.all([loadDoctorAppointments(doctorName), loadDoctorPatients(), loadDoctorCases()]);
        setAppointments(a); setPatients(p); setCases(c);
      } finally { setLoading(false); }
    })();
  }, [doctorName]);

  const today = new Date().toISOString().slice(0, 10);
  const todayAppointments = appointments.filter(a => a.date === today || dateLabel(a.date) === new Date().toLocaleDateString());
  const activeCases = cases.filter(c => !["resolved", "completed", "closed"].includes(String(c.status || "").toLowerCase())).length;
  const pending = appointments.filter(a => String(a.status || "").toLowerCase() === "scheduled").length;

  return <div style={{ padding: "2.5rem" }}>
    <SectionHeader title={`Good morning, ${doctorName.replace(/^Dr\.\s*/i, "Dr. ")}`} sub={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} />
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "1rem", marginBottom: "2rem" }}>
      {[
        ["Today's Consults", todayAppointments.length, "calendar", "var(--forest)"],
        ["Active Cases", activeCases, "clipboard", "var(--bark)"],
        ["Total Patients", patients.length, "users", "var(--gold)"],
        ["Scheduled Appointments", pending, "alert-circle", "var(--sage)"],
      ].map(([label, value, icon, color]) => <div key={String(label)} style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", padding: "1.25rem" }}>
        <div style={{ width: 36, height: 36, borderRadius: "10px", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name={String(icon)} size={17} color={String(color)} /></div>
        <div style={{ fontFamily: "'Lora', serif", fontSize: "1.8rem", fontWeight: 700, color: String(color), marginTop: "0.5rem" }}>{loading ? "…" : value}</div>
        <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontWeight: 500, marginTop: "0.2rem" }}>{label}</div>
      </div>)}
    </div>
    <div style={{ display: "flex", gap: "0.75rem", marginBottom: "2rem", flexWrap: "wrap" }}>
      <button className="btn-primary" style={{ fontSize: "0.85rem" }} onClick={() => onGo("new-case")}><Icon name="plus" size={15} color="var(--cream)" /> New Patient Case</button>
      <button className="btn-outline" style={{ fontSize: "0.85rem" }} onClick={() => onGo("appointments")}><Icon name="calendar" size={15} color="var(--forest)" /> View Schedule</button>
      <button className="btn-outline" style={{ fontSize: "0.85rem" }} onClick={() => onGo("voice")}><Icon name="mic" size={15} color="var(--forest)" /> Voice Case Taking</button>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: "1.5rem" }}>
      <Card><div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between" }}><h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem" }}>Today's Schedule</h3><Badge label={`${todayAppointments.length} appointments`} color="sage" /></div>
        {todayAppointments.length === 0 ? <div style={{ padding: "1.5rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>No appointments scheduled for today.</div> : todayAppointments.map((apt, i) => <div key={apt.id} style={{ display: "flex", gap: "1rem", alignItems: "center", padding: "0.875rem 1.5rem", borderBottom: i < todayAppointments.length - 1 ? "1px solid var(--border-color)" : "none" }}><div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.78rem", color: "var(--text-muted)", minWidth: 44 }}>{apt.time || "—"}</div><div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{apt.patientName || "Patient"}</div><div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{apt.type || "Consultation"} · {apt.duration || "—"}</div></div><Badge label={apt.status || "Scheduled"} color="green" /></div>)}
      </Card>
      <Card><div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between" }}><h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem" }}>Recent Patients</h3><button onClick={() => onGo("patients")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.78rem", color: "var(--forest)", fontWeight: 600 }}>View all</button></div>
        {patients.slice(0, 5).map(p => <div key={p.uid} onClick={() => onViewPatient(p)} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", cursor: "pointer" }}><div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--forest)", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ color: "var(--cream)", fontSize: "0.72rem", fontWeight: 700 }}>{p.name.split(" ").map(n => n[0]).join("")}</span></div><div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: "0.82rem" }}>{p.name}</div><div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{p.issue}</div></div><Badge label={p.status} color="green" /></div>)}
        {!loading && patients.length === 0 && <div style={{ padding: "1.5rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>No patient profiles found.</div>}
      </Card>
    </div>
  </div>;
}

/* ─── Patient Registry ─── */
function PatientRegistry({ selectedPatient, onSelect }: { selectedPatient: DoctorPatient | null; onSelect: (p: DoctorPatient | null) => void }) {
  const [search, setSearch] = useState(""); const [filterGender, setFilterGender] = useState("All Genders"); const [filterPrakriti, setFilterPrakriti] = useState("All Prakritis"); const [filterStatus, setFilterStatus] = useState("All Statuses");
  const [patients, setPatients] = useState<DoctorPatient[]>([]); const [loading, setLoading] = useState(true);
  useEffect(() => { loadDoctorPatients().then(setPatients).finally(() => setLoading(false)); }, []);
  const filtered = patients.filter(p => { const q = search.toLowerCase(); return (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.phone.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)) && (filterGender === "All Genders" || p.gender === filterGender) && (filterPrakriti === "All Prakritis" || p.dosha.includes(filterPrakriti)) && (filterStatus === "All Statuses" || p.status === filterStatus); });
  if (selectedPatient) return <PatientDetail patient={selectedPatient} onBack={() => onSelect(null)} />;
  return <div style={{ padding: "2.5rem" }}><SectionHeader title="Patient Registry" sub="Search by name, ID, phone, email, or ABHA." /><div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem", flexWrap: "wrap" }}><div style={{ flex: 1, minWidth: 200, position: "relative" }}><input style={{ ...inputStyle, paddingLeft: "2.25rem" }} placeholder="Search patients..." value={search} onChange={e => setSearch(e.target.value)} /><div style={{ position: "absolute", left: "0.7rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}><Icon name="search" size={15} color="var(--text-muted)" /></div></div>{[[filterGender,setFilterGender,["All Genders","Male","Female"]],[filterPrakriti,setFilterPrakriti,["All Prakritis","Vata","Pitta","Kapha"]],[filterStatus,setFilterStatus,["All Statuses","Active","Monitoring"]]].map(([val,setter,opts]) => <select key={String(val)} value={String(val)} onChange={e => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)} style={{ padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.82rem", background: "#fff" }}>{(opts as string[]).map(o => <option key={o}>{o}</option>)}</select>)}</div><Card style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}><thead><tr style={{ background: "var(--cream)", borderBottom: "1px solid var(--border-color)" }}>{["Name","ID (AYU)","Chief Complaint","Status","Last Visit","Actions"].map(h => <th key={h} style={{ padding: "0.75rem 1.25rem", textAlign: "left", fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.72rem", textTransform: "uppercase" }}>{h}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan={6} style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>Loading patients...</td></tr> : filtered.map((p,i) => <tr key={p.uid} style={{ borderBottom: i < filtered.length-1 ? "1px solid var(--border-color)" : "none" }}><td style={{ padding: "0.875rem 1.25rem" }}><div style={{ fontWeight: 600 }}>{p.name}</div><div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{p.age} yrs · {p.dosha}</div></td><td style={{ padding: "0.875rem 1.25rem", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem" }}>{p.id}</td><td style={{ padding: "0.875rem 1.25rem", maxWidth: 200 }}>{p.issue}</td><td style={{ padding: "0.875rem 1.25rem" }}><Badge label={p.status} color="green" /></td><td style={{ padding: "0.875rem 1.25rem", color: "var(--text-muted)" }}>{p.lastVisit}</td><td style={{ padding: "0.875rem 1.25rem" }}><button onClick={() => onSelect(p)} style={{ background: "var(--forest)", color: "var(--cream)", border: "none", borderRadius: "8px", padding: "0.35rem 0.75rem", cursor: "pointer", fontWeight: 600 }}>View</button></td></tr>)}</tbody></table></Card></div>;
}

/* ─── Patient Detail ─── */
function PatientDetail({ patient, onBack }: { patient: DoctorPatient; onBack: () => void }) {
  const [cases, setCases] = useState<FirestoreCase[]>([]); const [selected, setSelected] = useState<FirestoreCase | null>(null); const [loading,setLoading]=useState(true);
  useEffect(() => { (async()=>{ try { const qs=[query(collection(db,"medicalCases"),where("patientId","==",patient.uid)),query(collection(db,"medicalCases"),where("patientCode","==",patient.id))]; const m=new Map<string,FirestoreCase>(); for(const q of qs){try{const s=await getDocs(q);s.docs.forEach(d=>m.set(d.id,{id:d.id,...d.data()} as FirestoreCase));}catch(e){console.warn(e)}} setCases(Array.from(m.values())); } finally{setLoading(false)} })(); },[patient.uid,patient.id]);
  return <div style={{ padding: "2.5rem" }}><button onClick={onBack} style={{ background:"none",border:"none",cursor:"pointer",color:"var(--text-secondary)",marginBottom:"1.5rem" }}>← Back to Patients</button><Card style={{ padding:"1.5rem",marginBottom:"1.25rem",display:"flex",gap:"1.25rem",alignItems:"center" }}><div style={{ width:56,height:56,borderRadius:"50%",background:"var(--forest)",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--cream)",fontWeight:700 }}>{patient.name.split(" ").map(n=>n[0]).join("")}</div><div style={{flex:1}}><h2 style={{fontFamily:"'Lora', serif"}}>{patient.name}</h2><div style={{display:"flex",gap:"1rem",flexWrap:"wrap",marginTop:".35rem",fontSize:".78rem",color:"var(--text-muted)"}}><span>{patient.id}</span><span>{patient.age} yrs</span><span>{patient.gender}</span><span>{patient.bloodGroup}</span><span>{patient.phone}</span><Badge label={patient.dosha} color="bark" /></div></div><div style={{textAlign:"right",fontSize:".75rem"}}><div style={{color:"var(--text-muted)"}}>ABHA ID</div><strong style={{color:"var(--forest)"}}>{patient.abha}</strong></div></Card><div style={{background:"var(--parchment)",border:"1px solid var(--border-color)",borderRadius:12,padding:"1rem 1.25rem",marginBottom:"1.25rem"}}><div style={labelStyle}>Chief Complaint</div><div style={{fontFamily:"'Lora', serif",fontWeight:600}}>{patient.issue}</div></div><SectionHeader title="Medical & Clinical History" sub="Records stored in Firebase." /><div style={{display:"flex",flexDirection:"column",gap:"1rem"}}>{loading?<Card style={{padding:"2rem",textAlign:"center"}}>Loading records...</Card>:cases.length===0?<Card style={{padding:"2rem",textAlign:"center",color:"var(--text-muted)"}}>No medical cases found for this patient.</Card>:cases.map(c=><div key={c.id} className="record-card" onClick={()=>setSelected(c)}><div style={{display:"flex",justifyContent:"space-between",gap:"1rem"}}><div><div style={{display:"flex",gap:".6rem",alignItems:"center"}}><h4 style={{fontFamily:"'Lora', serif"}}>{c.title||c.diagnosis||"Medical Case"}</h4><Badge label={c.status||"submitted"} color="gold" /></div><p style={{color:"var(--text-secondary)",fontSize:".82rem",margin:".4rem 0"}}>{c.complaint||"No complaint recorded"}</p><div style={{fontSize:".72rem",color:"var(--text-muted)"}}>{dateLabel(c.createdAt)} · {c.diagnosis||"Diagnosis not recorded"}</div></div><Icon name="arrow-right" size={18} color="var(--sage)" /></div></div>)}</div>{selected&&<div className="modal-overlay" onClick={()=>setSelected(null)}><div className="modal-content" onClick={e=>e.stopPropagation()} style={{maxWidth:760}}><div style={{padding:"1.5rem 1.75rem",borderBottom:"1px solid var(--border-color)",display:"flex",justifyContent:"space-between"}}><div><Badge label={selected.status||"submitted"} color="gold"/><h2 style={{fontFamily:"'Lora', serif",marginTop:".4rem"}}>{selected.title||selected.diagnosis||"Medical Case"}</h2><p style={{fontSize:".75rem",color:"var(--text-muted)"}}>{patient.name} · {dateTimeLabel(selected.createdAt)}</p></div><button onClick={()=>setSelected(null)} style={{border:"1px solid var(--border-color)",borderRadius:"50%",width:36,height:36,cursor:"pointer"}}>×</button></div><div style={{padding:"1.5rem 1.75rem",display:"grid",gap:"1rem"}}>{[["Main Complaint",selected.complaint],["Symptoms",selected.symptoms],["Medical History",selected.medicalHistory],["Medications",selected.medications],["Allergies",selected.allergies],["Prakriti",selected.prakriti],["Vikriti",selected.vikriti],["Agni",selected.agni],["Diagnosis",selected.diagnosis],["Clinical Notes",selected.clinicalNotes],["Treatment / Pathya",selected.pathya],["Apathya",selected.apathya]].map(([k,v])=><div key={k}><div style={labelStyle}>{k}</div><div style={{whiteSpace:"pre-wrap",lineHeight:1.6}}>{v||"Not provided"}</div></div>)}</div></div></div>}</div>;
}

/* ─── Patient Cases ─── */
function PatientCases({ doctorName }: { doctorName: string }) {
  const [cases,setCases]=useState<FirestoreCase[]>([]); const [loading,setLoading]=useState(true); const [selected,setSelected]=useState<FirestoreCase|null>(null);
  const reload=async()=>{setLoading(true);try{setCases(await loadDoctorCases())}finally{setLoading(false)}};
  useEffect(()=>{reload()},[]);
  return <div style={{padding:"2.5rem"}}><SectionHeader title="Patient Medical Cases" sub={`Cases available to ${doctorName}.`} action={<button className="btn-outline" onClick={reload}>Refresh</button>}/>{loading?<Card style={{padding:"2rem",textAlign:"center"}}>Loading cases...</Card>:cases.length===0?<Card style={{padding:"2rem",textAlign:"center",color:"var(--text-muted)"}}>No patient cases available.</Card>:<Card style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:".85rem"}}><thead><tr style={{background:"var(--cream)"}}>{["Patient","Case","Complaint","Status","Submitted","Action"].map(h=><th key={h} style={{padding:".85rem 1.25rem",textAlign:"left",fontSize:".72rem"}}>{h}</th>)}</tr></thead><tbody>{cases.map(c=><tr key={c.id} style={{borderTop:"1px solid var(--border-color)"}}><td style={{padding:"1rem 1.25rem",fontWeight:600}}>{c.patientName||c.patientCode||"Unknown"}</td><td style={{padding:"1rem 1.25rem"}}>{c.title||c.diagnosis||"Untitled"}</td><td style={{padding:"1rem 1.25rem"}}>{c.complaint||"—"}</td><td style={{padding:"1rem 1.25rem"}}><Badge label={c.status||"submitted"} color="gold"/></td><td style={{padding:"1rem 1.25rem",color:"var(--text-muted)"}}>{dateTimeLabel(c.createdAt)}</td><td style={{padding:"1rem 1.25rem"}}><button className="btn-outline" onClick={()=>setSelected(c)}>View</button></td></tr>)}</tbody></table></Card>}{selected&&<div className="modal-overlay" onClick={()=>setSelected(null)}><div className="modal-content" onClick={e=>e.stopPropagation()} style={{maxWidth:760}}><div style={{padding:"1.5rem",display:"flex",justifyContent:"space-between",borderBottom:"1px solid var(--border-color)"}}><div><h2 style={{fontFamily:"'Lora', serif"}}>{selected.title||selected.diagnosis||"Medical Case"}</h2><p style={{fontSize:".78rem",color:"var(--text-muted)"}}>Patient: {selected.patientName||selected.patientCode||"Unknown"}</p></div><button onClick={()=>setSelected(null)}>×</button></div><div style={{padding:"1.5rem",display:"grid",gap:"1rem"}}>{[["Complaint",selected.complaint],["Symptoms",selected.symptoms],["Medical History",selected.medicalHistory],["Medications",selected.medications],["Allergies",selected.allergies],["Notes",selected.notes],["Diagnosis",selected.diagnosis],["Clinical Notes",selected.clinicalNotes]].map(([k,v])=><div key={k}><div style={labelStyle}>{k}</div><div style={{whiteSpace:"pre-wrap"}}>{v||"Not provided"}</div></div>)}</div></div></div>}</div>;
}

/* ─── New Case ─── */
const CASE_STEPS = ["Patient Details", "Chief Complaints", "Case History", "Ayurvedic Assessment", "Clinical Examination", "Investigations", "Diagnosis", "Treatment Plan"];
function NewCase({ doctorName, doctorSub }: { doctorName: string; doctorSub: string }) {
  const [step,setStep]=useState(0); const [data,setData]=useState<Record<string,string>>({}); const [saved,setSaved]=useState(false); const [saving,setSaving]=useState(false); const [error,setError]=useState(""); const [complaints,setComplaints]=useState([{complaint:"",duration:""}]); const update=(k:string,v:string)=>setData(d=>({...d,[k]:v}));
  const saveCase=async()=>{const user=auth.currentUser;if(!user){setError("You must be logged in.");return}if(!data.pid && !data.name){setError("Enter at least the Patient ID or patient name.");return}setSaving(true);setError("");try{let patientUid=data.pid||"";let patientEmail=data.email||"";let patientName=data.name||"";try{const snap=await getDocs(query(collection(db,"users"),where("patientId","==",data.pid)));if(!snap.empty){patientUid=snap.docs[0].id;const x=snap.docs[0].data();patientEmail=patientEmail||String(x.email||"");patientName=patientName||String(x.fullName||x.name||"")}}catch(e){console.warn(e)}const complaintText=complaints.filter(x=>x.complaint.trim()).map(x=>x.duration?`${x.complaint} (${x.duration})`:x.complaint).join("; ");await addDoc(collection(db,"medicalCases"),{patientId:patientUid||data.pid,patientCode:data.pid||"",patientName,patientEmail,doctorId:user.uid,doctorName,title:data.diagnosis||complaintText||"New Clinical Case",complaint:complaintText, symptoms:data.symptoms||"",medicalHistory:data.pastHistory||"",medications:data.medications||"",allergies:data.allergies||"",notes:data.clinicalNotes||"",...data,complaints,status:"active",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});setSaved(true)}catch(e){console.error(e);setError("Unable to save the case. Check your Firestore rules and try again.")}finally{setSaving(false)}};
  if(saved)return <div style={{padding:"2.5rem",maxWidth:600}}><Card style={{padding:"3rem 2rem",textAlign:"center"}}><div style={{width:64,height:64,borderRadius:"50%",background:"#E8F5E3",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 1.25rem"}}><Icon name="check" size={30} color="var(--forest)"/></div><h2 style={{fontFamily:"'Lora', serif"}}>Case Sheet Saved</h2><p style={{color:"var(--text-muted)",fontSize:".875rem",lineHeight:1.6,marginTop:".5rem"}}>The case has been saved to Firebase and associated with the patient.</p><button className="btn-primary" style={{marginTop:"1.5rem"}} onClick={()=>{setStep(0);setData({});setSaved(false);setComplaints([{complaint:"",duration:""}])}}>New Case</button></Card></div>;
  return <div style={{padding:"2.5rem"}}><div style={{marginBottom:"1.75rem"}}><h1 style={{fontFamily:"'Lora', serif",fontSize:"1.65rem"}}>New Patient Case</h1><p style={{color:"var(--text-muted)",fontSize:".875rem",marginTop:".25rem"}}>Registration & case taking — one integrated Firebase workflow.</p><p style={{fontSize:".75rem",color:"var(--text-muted)",marginTop:".35rem"}}>{doctorName} · {doctorSub}</p></div>{error&&<div style={{background:"#FEE2E2",padding:".8rem 1rem",borderRadius:10,color:"#991B1B",marginBottom:"1rem"}}>{error}</div>}<div style={{display:"flex",alignItems:"center",marginBottom:"2rem",overflowX:"auto"}}>{CASE_STEPS.map((s,i)=><div key={s} style={{display:"flex",alignItems:"center",flex: i<CASE_STEPS.length-1?1:"none"}}><div onClick={()=>i<step&&setStep(i)} style={{display:"flex",alignItems:"center",gap:".35rem",cursor:i<step?"pointer":"default",flexShrink:0}}><div style={{width:26,height:26,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:".7rem",fontWeight:700,background:i<step?"var(--sage)":i===step?"var(--forest)":"var(--border-color)",color:i<=step?"#fff":"var(--text-muted)"}}>{i<step?<Icon name="check" size={13} color="#fff"/>:i+1}</div><span style={{fontSize:".72rem",fontWeight:i===step?600:400,color:i===step?"var(--text-primary)":"var(--text-muted)",whiteSpace:"nowrap"}}>{s}</span></div>{i<CASE_STEPS.length-1&&<div style={{flex:1,height:1,background:i<step?"var(--sage)":"var(--border-color)",margin:"0 .4rem",minWidth:8}}/>}</div>)}</div><Card style={{padding:"2rem",maxWidth:820}}><h3 style={{fontFamily:"'Lora', serif",fontSize:"1.1rem",marginBottom:"1.5rem"}}>{CASE_STEPS[step]}</h3>{step===0&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1.1rem"}}>{[["Full Name","name","text",2],["Patient ID (AYU)","pid","text",2],["Age","age","number",1],["Gender","gender","text",1],["Blood Group","blood","text",1],["Phone","phone","tel",1],["Email","email","email",2],["Address","address","text",2],["Emergency Contact","emergency","text",1],["ABHA ID","abha","text",1]].map(([label,key,type,span])=><div key={String(key)} style={{gridColumn:`span ${span}`}}><label style={labelStyle}>{String(label)}</label><input style={inputStyle} type={String(type)} value={data[String(key)]||""} onChange={e=>update(String(key),e.target.value)}/></div>)}</div>}{step===1&&<div>{complaints.map((c,i)=><div key={i} style={{display:"flex",gap:".75rem",marginBottom:".75rem",alignItems:"flex-end"}}><div style={{flex:2}}>{i===0&&<label style={labelStyle}>Complaint</label>}<input style={inputStyle} placeholder="Primary complaint…" value={c.complaint} onChange={e=>{const n=[...complaints];n[i]={...n[i],complaint:e.target.value};setComplaints(n)}}/></div><div style={{flex:1}}>{i===0&&<label style={labelStyle}>Duration</label>}<input style={inputStyle} placeholder="e.g. 3 months" value={c.duration} onChange={e=>{const n=[...complaints];n[i]={...n[i],duration:e.target.value};setComplaints(n)}}/></div>{complaints.length>1&&<button onClick={()=>setComplaints(complaints.filter((_,j)=>j!==i))}>×</button>}</div>)}<button onClick={()=>setComplaints([...complaints,{complaint:"",duration:""}])} style={{background:"none",border:"none",cursor:"pointer",color:"var(--forest)",fontWeight:600}}>+ Add Complaint</button></div>}{step===2&&<div style={{display:"flex",flexDirection:"column",gap:"1.1rem"}}>{[["Ahara (Diet)","ahara"],["Vihara (Lifestyle)","vihara"],["Family History","familyHistory"],["Past Medical History","pastHistory"],["Current Medications","medications"],["Known Allergies","allergies"]].map(([l,k])=><div key={k}><label style={labelStyle}>{l}</label><textarea rows={2} style={{...inputStyle,resize:"vertical"}} value={data[k]||""} onChange={e=>update(k,e.target.value)}/></div>)}</div>}{step===3&&<div style={{display:"flex",flexDirection:"column",gap:"1.1rem"}}><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1.1rem"}}>{[["Prakriti (Constitution)","prakriti",["Vata","Pitta","Kapha","Vata-Pitta","Pitta-Kapha","Vata-Kapha","Tridosha"]],["Vikriti State","vikriti",["Vata Vikriti","Pitta Vikriti","Kapha Vikriti","Mixed"]],["Agni Pariksha","agni",["Samagni","Vishamagni","Tikshnagni","Mandagni"]]].map(([l,k,opts])=><div key={String(k)}><label style={labelStyle}>{String(l)}</label><select style={inputStyle} value={data[String(k)]||""} onChange={e=>update(String(k),e.target.value)}><option value="">Select…</option>{(opts as string[]).map(o=><option key={o}>{o}</option>)}</select></div>)}<div><label style={labelStyle}>Srotas Dushti</label><input style={inputStyle} value={data.srotas||""} onChange={e=>update("srotas",e.target.value)}/></div></div><label style={labelStyle}>Samprapti Ghataka</label><textarea rows={3} style={{...inputStyle,resize:"vertical"}} value={data.samprapti||""} onChange={e=>update("samprapti",e.target.value)}/></div>}{step===4&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"1.1rem"}}>{[["Blood Pressure","bp"],["Pulse (Nadi)","nadi"],["Temperature","temp"],["Weight","weight"],["Skin Texture","skin"],["Body Frame","bodyFrame"],["Blood Group","bloodGroup"],["Tongue (Jihva)","jihva"],["Eyes (Drik)","drik"],["Bowel Habits","bowel"]].map(([l,k])=><div key={k}><label style={labelStyle}>{l}</label><input style={inputStyle} value={data[k]||""} onChange={e=>update(k,e.target.value)}/></div>)}</div>}{step===5&&<div style={{display:"flex",flexDirection:"column",gap:"1.1rem"}}><div><label style={labelStyle}>Lab Reports / Investigations Ordered</label><textarea rows={3} style={{...inputStyle,resize:"vertical"}} value={data.labs||""} onChange={e=>update("labs",e.target.value)}/></div><div><label style={labelStyle}>Investigation Findings</label><textarea rows={3} style={{...inputStyle,resize:"vertical"}} value={data.labFindings||""} onChange={e=>update("labFindings",e.target.value)}/></div></div>}{step===6&&<div style={{display:"flex",flexDirection:"column",gap:"1.1rem"}}><div><label style={labelStyle}>Clinical Diagnosis (Ayurvedic)</label><input style={inputStyle} value={data.diagnosis||""} onChange={e=>update("diagnosis",e.target.value)}/></div><div><label style={labelStyle}>Differential Diagnosis</label><textarea rows={2} style={{...inputStyle,resize:"vertical"}} value={data.diffDx||""} onChange={e=>update("diffDx",e.target.value)}/></div><div><label style={labelStyle}>Practitioner Assessment Notes</label><textarea rows={4} style={{...inputStyle,resize:"vertical"}} value={data.clinicalNotes||""} onChange={e=>update("clinicalNotes",e.target.value)}/></div></div>}{step===7&&<div style={{display:"flex",flexDirection:"column",gap:"1.1rem"}}><div><label style={labelStyle}>Treatment / Prescription Notes</label><textarea rows={5} style={{...inputStyle,resize:"vertical"}} placeholder="Medicine, dose, frequency, anupana, etc." value={data.treatment||""} onChange={e=>update("treatment",e.target.value)}/></div><div><label style={labelStyle}>Pathya</label><textarea rows={2} style={{...inputStyle,resize:"vertical"}} value={data.pathya||""} onChange={e=>update("pathya",e.target.value)}/></div><div><label style={labelStyle}>Apathya</label><textarea rows={2} style={{...inputStyle,resize:"vertical"}} value={data.apathya||""} onChange={e=>update("apathya",e.target.value)}/></div><div><label style={labelStyle}>Follow-up Date</label><input style={inputStyle} type="date" value={data.followup||""} onChange={e=>update("followup",e.target.value)}/></div></div>}<div style={{display:"flex",justifyContent:"space-between",marginTop:"2rem",paddingTop:"1.25rem",borderTop:"1px solid var(--border-color)"}}><button className="btn-outline" onClick={()=>step>0&&setStep(s=>s-1)} style={{visibility:step===0?"hidden":"visible"}}>← Previous</button><div><button className="btn-primary" disabled={saving} onClick={()=>step<CASE_STEPS.length-1?setStep(s=>s+1):saveCase()}>{step<CASE_STEPS.length-1?"Continue →":saving?"Saving…":"Save Case"}</button></div></div></Card></div>;
}

/* ─── Appointments ─── */
function DoctorAppointments({ doctorName }: { doctorName: string }) {
  const [view, setView] = useState<"list" | "week">("list");
const [appointments, setAppointments] = useState<any[]>([]);
const [loading, setLoading] = useState(true);

const load = async () => {
  setLoading(true);

  try {
    const q = query(
      collection(db, "appointments"),
      where("doctorName", "==", doctorName.replace(/^Dr\.\s*/, ""))
    );

    const snapshot = await getDocs(q);

    const data = snapshot.docs.map((d) => {
      const x = d.data();

      return {
        id: d.id,
        patientName: x.patientName,
        patientId: x.patientId,
        date: x.appointmentDate,
        time: x.appointmentTime,
        status:
          String(x.status || "scheduled").charAt(0).toUpperCase() +
          String(x.status || "scheduled").slice(1),
        type: "Consultation",
      };
    });

    setAppointments(data);
  } catch (error) {
    console.error("Doctor appointments error:", error);
    setAppointments([]);
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  load();
}, [doctorName]);
  const updateStatus=async(id:string,status:string)=>{try{await updateDoc(doc(db,"appointments",id),{status,updatedAt:serverTimestamp()});setAppointments(a=>a.map(x=>x.id===id?{...x,status}:x))}catch(e){console.error(e);alert("Unable to update appointment.")}};
  return <div style={{padding:"2.5rem"}}><SectionHeader title="Appointments" sub="OPD Clinical Calendar" action={<div style={{display:"flex",gap:".4rem"}}><button className="btn-outline" onClick={load}>Refresh</button>{(["list","week"] as const).map(v=><button key={v} onClick={()=>setView(v)} className={view===v?"btn-primary":"btn-outline"}>{v==="list"?"List":"Week View"}</button>)}</div>}/>{loading?<Card style={{padding:"2rem",textAlign:"center"}}>Loading appointments...</Card>:view==="list"?<Card>{appointments.length===0?<div style={{padding:"2rem",textAlign:"center",color:"var(--text-muted)"}}>No appointments assigned to this doctor.</div>:appointments.map(apt=><div key={apt.id} style={{display:"flex",alignItems:"center",gap:"1.25rem",padding:"1.1rem 1.5rem",borderBottom:"1px solid var(--border-color)"}}><div style={{background:"var(--parchment)",borderRadius:10,padding:".5rem .9rem",textAlign:"center",minWidth:80}}><div style={{fontWeight:700,color:"var(--forest)"}}>{apt.time||"—"}</div><div style={{fontSize:".65rem",color:"var(--text-muted)"}}>{apt.date||"—"}</div></div><div style={{flex:1}}><div style={{fontFamily:"'Lora', serif",fontWeight:600}}>{apt.patientName||"Patient"}</div><div style={{fontSize:".75rem",color:"var(--text-muted)"}}>{apt.patientId||apt.patientUid||""} · {apt.type||"Consultation"}</div></div><Badge label={apt.status||"Scheduled"} color="sage"/><button className="btn-outline" onClick={()=>updateStatus(apt.id,"Completed")}>Complete</button><button className="btn-outline" onClick={()=>updateStatus(apt.id,"Cancelled")}>Cancel</button></div>)}</Card>:<Card style={{padding:"1.5rem"}}><h3 style={{fontFamily:"'Lora', serif",marginBottom:"1rem"}}>Weekly appointments</h3>{appointments.map(a=><div key={a.id} style={{padding:".75rem",borderBottom:"1px solid var(--border-color)"}}><strong>{a.date||"—"}</strong> · {a.time||"—"} · {a.patientName||"Patient"} · {a.status||"Scheduled"}</div>)}{appointments.length===0&&<div style={{color:"var(--text-muted)"}}>No appointments.</div>}</Card>}</div>;
}

/* ─── Voice Case Taking ─── */
function VoiceCaseTaking({ doctorName }: { doctorName: string }) {
  const [recording,setRecording]=useState(false); const [done,setDone]=useState(false); const [transcript,setTranscript]=useState(""); const [error,setError]=useState("");
  const recognitionRef=useRef<any>(null);
  const start=()=>{const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;if(!Speech){setError("Voice transcription is not supported by this browser. Use Chrome or Edge.");return}const r=new Speech();r.continuous=true;r.interimResults=true;r.lang="en-IN";r.onresult=(e:any)=>{let text="";for(let i=e.resultIndex;i<e.results.length;i++)text+=e.results[i][0].transcript+" ";setTranscript(t=>(t+" "+text).trim())};r.onerror=()=>{setError("Voice recognition stopped. You can still edit the transcript below.");setRecording(false)};r.onend=()=>setRecording(false);recognitionRef.current=r;r.start();setRecording(true);setDone(false);setError("")};
  const stop=()=>{recognitionRef.current?.stop();setRecording(false);setDone(true)};
  const save=async()=>{const u=auth.currentUser;if(!u)return;try{await addDoc(collection(db,"medicalCases"),{doctorId:u.uid,doctorName, title:"Voice Case",notes:transcript,status:"draft",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});alert("Voice case saved to Firebase.")}catch(e){console.error(e);setError("Unable to save voice case. Check Firestore rules.")}};
  return <div style={{padding:"2.5rem",maxWidth:700}}><SectionHeader title="AyurVoice Case Taking" sub="Dictate patient cases hands-free. The transcript can be saved to Firebase."/><Card style={{padding:"2.5rem 2rem",textAlign:"center"}}><div onClick={recording?stop:start} style={{width:100,height:100,borderRadius:"50%",margin:"0 auto 1.5rem",background:recording?"#FEE2E2":"var(--parchment)",border:`3px solid ${recording?"#EF4444":"var(--border-color)"}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}><Icon name="mic" size={38} color={recording?"#EF4444":"var(--text-secondary)"}/></div><h3 style={{fontFamily:"'Lora', serif",fontSize:"1.15rem"}}>{recording?"Recording…":done?"Recording Complete":"Click to Start Voice Recording"}</h3><p style={{color:"var(--text-muted)",fontSize:".875rem",marginTop:".5rem"}}>{recording?"Speak clearly. Click again to stop.":"Dictate patient details, complaints, assessment and treatment."}</p>{error&&<div style={{marginTop:"1rem",color:"#991B1B",background:"#FEE2E2",padding:".75rem",borderRadius:8}}>{error}</div>}{(recording||done)&&<textarea rows={10} style={{...inputStyle,marginTop:"1.25rem",textAlign:"left",resize:"vertical"}} value={transcript} onChange={e=>setTranscript(e.target.value)} placeholder="Your transcript will appear here…"/>}</Card>{done&&<div style={{display:"flex",gap:"1rem",marginTop:"1rem"}}><button className="btn-primary" style={{flex:1,justifyContent:"center"}} onClick={save} disabled={!transcript.trim()}>Save to Case Sheet</button><button className="btn-outline" style={{flex:1,justifyContent:"center"}} onClick={()=>{setDone(false);setTranscript("");setError("")}}>Record Again</button></div>}</div>;
}

/* ─── Reports & Analytics ─── */
function Reports() {
  const [patients,setPatients]=useState<DoctorPatient[]>([]); const [cases,setCases]=useState<FirestoreCase[]>([]); const [appointments,setAppointments]=useState<FirestoreAppointment[]>([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{(async()=>{try{const p=await loadDoctorPatients();const c=await loadDoctorCases();const a=await loadDoctorAppointments("");setPatients(p);setCases(c);setAppointments(a)}finally{setLoading(false)}})()},[]);
  const active=cases.filter(c=>!['resolved','completed','closed'].includes(String(c.status||'').toLowerCase())).length; const followups=cases.filter(c=>c.followup&&new Date(c.followup)>=new Date()).length;
  return <div style={{padding:"2.5rem"}}><SectionHeader title="Reports & Analytics" sub="Live statistics from Firebase."/><div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"1rem",marginBottom:"1.5rem"}}>{[["Total Patients",patients.length],["Total Cases",cases.length],["Active Cases",active],["Upcoming Follow-ups",followups]].map(([l,v])=><Card key={String(l)} style={{padding:"1.5rem"}}><div style={{fontFamily:"'Lora', serif",fontSize:"2rem",fontWeight:700,color:"var(--forest)"}}>{loading?"…":v}</div><div style={{fontWeight:600,fontSize:".85rem",marginTop:".25rem"}}>{l}</div></Card>)}</div><Card style={{padding:"1.5rem"}}><div style={labelStyle}>Appointment Status</div>{["Scheduled","Completed","Cancelled"].map(status=>{const n=appointments.filter(a=>String(a.status||'').toLowerCase()===status.toLowerCase()).length;return <div key={status} style={{display:"flex",justifyContent:"space-between",padding:".75rem 0",borderBottom:"1px solid var(--border-color)"}}><span>{status}</span><strong>{n}</strong></div>})}</Card></div>;
}

/* ─── Notifications ─── */
function Notifications() {
  const [notifs,setNotifs]=useState<Array<{id:string;message:string;time:string;read:boolean}>>([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{(async()=>{try{const u=auth.currentUser;if(!u)return;const snap=await getDocs(query(collection(db,"notifications"),where("userId","==",u.uid)));setNotifs(snap.docs.map(d=>{const x=d.data();return{id:d.id,message:String(x.message||"Notification"),time:dateTimeLabel(x.createdAt),read:Boolean(x.read)}}))}catch(e){console.warn(e)}finally{setLoading(false)}})()},[]);
  const markAll=async()=>{await Promise.all(notifs.filter(n=>!n.read).map(n=>updateDoc(doc(db,"notifications",n.id),{read:true})));setNotifs(n=>n.map(x=>({...x,read:true})))};
  const unread=notifs.filter(n=>!n.read).length;
  return <div style={{padding:"2.5rem"}}><SectionHeader title="Notifications" sub={`${unread} unread`} action={<button onClick={markAll} className="btn-outline">Mark all read</button>}/><Card>{loading?<div style={{padding:"2rem",textAlign:"center"}}>Loading notifications...</div>:notifs.length===0?<div style={{padding:"2rem",textAlign:"center",color:"var(--text-muted)"}}>No notifications.</div>:notifs.map((n,i)=><div key={n.id} onClick={async()=>{if(!n.read){await updateDoc(doc(db,"notifications",n.id),{read:true});setNotifs(ns=>ns.map(x=>x.id===n.id?{...x,read:true}:x))}}} style={{display:"flex",gap:"1rem",padding:"1rem 1.5rem",borderBottom:i<notifs.length-1?"1px solid var(--border-color)":"none",background:n.read?"#fff":"rgba(247,242,232,.5)",cursor:"pointer"}}><div style={{width:36,height:36,borderRadius:10,background:"var(--parchment)",display:"flex",alignItems:"center",justifyContent:"center"}}><Icon name="bell" size={17} color="var(--forest)"/></div><div style={{flex:1}}><div style={{fontSize:".875rem",fontWeight:n.read?400:600}}>{n.message}</div><div style={{fontSize:".72rem",color:"var(--text-muted)",marginTop:".2rem"}}>{n.time}</div></div></div>)}</Card></div>;
}

/* ─── Settings ─── */
function DoctorSettings({ onLogout }: { onLogout: () => void }) {
  const [profile,setProfile]=useState<Record<string,any>>({}); const [saving,setSaving]=useState(false); const [message,setMessage]=useState("");
  useEffect(()=>{getDoctorProfile().then(x=>setProfile(x||{}))},[]);
  const save=async()=>{const u=auth.currentUser;if(!u)return;setSaving(true);setMessage("");try{await updateDoc(doc(db,"users",u.uid),{fullName:profile.fullName||profile.name||"",phone:profile.phone||"",qualification:profile.qualification||"",specialization:profile.specialization||"",institution:profile.institution||profile.clinicName||"",updatedAt:serverTimestamp()});setMessage("Profile saved successfully.")}catch(e){console.error(e);setMessage("Unable to save profile. Check Firestore rules.")}finally{setSaving(false)}};
  return <div style={{padding:"2.5rem",maxWidth:650}}><SectionHeader title="Settings" sub="Manage your Firebase doctor profile."/><Card style={{padding:"1.5rem",marginBottom:"1.25rem"}}>{[["Full Name","fullName"],["Phone","phone"],["Qualification","qualification"],["Specialization","specialization"],["Institution / Hospital","institution"]].map(([l,k])=><div key={k} style={{marginBottom:"1rem"}}><label style={labelStyle}>{l}</label><input style={inputStyle} value={String(profile[k]||"")} onChange={e=>setProfile(p=>({...p,[k]:e.target.value}))}/></div>)}{message&&<div style={{padding:".75rem",background:"var(--parchment)",borderRadius:8,marginBottom:"1rem",color:"var(--text-secondary)"}}>{message}</div>}<button className="btn-primary" disabled={saving} onClick={save}>{saving?"Saving…":"Save Profile"}</button></Card><Card style={{padding:"1.25rem"}}><button className="btn-outline" onClick={onLogout}>Sign Out</button></Card></div>;
}

/* ─── Portal Root ─── */
export default function DoctorPortal({ onLogout }: Props) {
  const [section, setSection] = useState<Section>("dashboard");
  const [selectedPatient, setSelectedPatient] = useState<DoctorPatient | null>(null);
  const [doctorName, setDoctorName] = useState("Doctor");
  const [doctorSub, setDoctorSub] = useState("Ayurvedic Practitioner");
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
  getDoctorProfile()
    .then((profile) => {
      if (!profile) return;

      const p = profile as Record<string, unknown>;

      const name = String(p.fullName || p.name || "Doctor");

      setDoctorName(
        name.startsWith("Dr.") ? name : `Dr. ${name}`
      );

      setDoctorSub(
        String(
          p.qualification ||
            p.specialization ||
            p.institution ||
            "Ayurvedic Practitioner"
        )
      );
    })
    .catch((error) => {
      console.error("Failed to load doctor profile:", error);
    });
}, []);

  const handleViewPatient = (p: DoctorPatient) => { setSelectedPatient(p); setSection("patients"); };

  return (
    <PortalLayout
      userLabel={doctorName}
      userSub="BAMS, MD Ayurveda · AIIA"
      userInitials="PS"
      navItems={[
        { id: "dashboard", label: "Dashboard", icon: "home" },
        { id: "patients", label: "Patients", icon: "users" },
        { id: "patient-cases", label: "Patient Cases", icon: "file" },
        { id: "new-case", label: "Start Case", icon: "clipboard" },
        { id: "appointments", label: "Appointments", icon: "calendar" },
        { id: "voice", label: "Voice Case", icon: "mic" },
        { id: "reports", label: "Reports & Analytics", icon: "chart" },
        { id: "notifications", label: "Notifications", icon: "bell", badge: unreadCount },
        { id: "settings", label: "Settings", icon: "settings" },
      ]}
      activeSection={section}
      onSelect={s => { setSection(s as Section); if (s !== "patients") setSelectedPatient(null); }}
      onLogout={onLogout}
    >
      {section === "dashboard" && <Dashboard onGo={setSection} onViewPatient={handleViewPatient} doctorName={doctorName} />}
      {section === "patients" && <PatientRegistry selectedPatient={selectedPatient} onSelect={setSelectedPatient} />}
      {section === "patient-cases" && <PatientCases doctorName={doctorName} />}
      {section === "new-case" && <NewCase doctorName={doctorName} doctorSub={doctorSub} />}
      {section === "appointments" && <DoctorAppointments doctorName={doctorName} />}
      {section === "voice" && <VoiceCaseTaking doctorName={doctorName} />}
      {section === "reports" && <Reports />}
      {section === "notifications" && <Notifications />}
      {section === "settings" && <DoctorSettings onLogout={onLogout} />}
    </PortalLayout>
  );
}