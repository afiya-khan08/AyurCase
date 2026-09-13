import { useEffect, useState } from "react";
import { auth } from "../../firebase";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import { useT } from "../../i18n";
import { RECORDS, PRESCRIPTIONS, APPOINTMENTS, DOCUMENTS } from "../../data/sampleData";
import { getPatientMedicalRecords } from "../../services/medicalRecords";


type Section = "dashboard" | "appointments" | "records" | "prescriptions" | "documents" | "profile" | "settings";
interface PatientRecordView {
  id: string;
  problem: string;
  summary: string;
  date: string;
  doctor: string;
  status: "ongoing" | "resolved";
  started: string;
  location: string;
  dosha: string;
  prakriti: string;
  vikriti: string;
  agni: string;
  development: string;
  symptoms: string[];
  diagnosis: string;
  treatment: string;
  diet: string;
  followup: string;
}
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
    #ayurcase-print-root h1{font-family:'Lora',serif;font-size:1.5rem;font-weight:700;margin-bottom:.25rem}
    #ayurcase-print-root h2{font-family:'Lora',serif;font-size:1.1rem;font-weight:600;margin-bottom:.75rem;margin-top:1.25rem;color:#1a2e0e}
    #ayurcase-print-root .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1a2e0e;padding-bottom:1rem;margin-bottom:1.5rem}
    #ayurcase-print-root .brand{font-family:'Lora',serif;font-size:.9rem;color:#1a2e0e;font-weight:600}
    #ayurcase-print-root .grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem}
    #ayurcase-print-root .field label{font-size:.65rem;text-transform:uppercase;letter-spacing:.07em;color:#7a6a42;font-weight:600;margin-bottom:.2rem;display:block}
    #ayurcase-print-root .field p{font-size:.85rem;color:#222;line-height:1.6}
    #ayurcase-print-root .badge{display:inline-block;padding:.15rem .5rem;border-radius:100px;font-size:.68rem;font-weight:600;background:#e8f5e3;color:#1a2e0e}
    #ayurcase-print-root table{width:100%;border-collapse:collapse;margin-top:.5rem}
    #ayurcase-print-root th{text-align:left;font-size:.68rem;text-transform:uppercase;letter-spacing:.05em;color:#666;padding:.5rem .75rem;border-bottom:1px solid #ddd;font-weight:600}
    #ayurcase-print-root td{padding:.55rem .75rem;border-bottom:1px solid #eee;font-size:.82rem}
    #ayurcase-print-root .print-footer{margin-top:2rem;border-top:1px solid #ddd;padding-top:1rem;display:flex;justify-content:space-between;font-size:.72rem;color:#999}
    @media print{#ayurcase-print-root{padding:1rem}}
  </style>${body}<div class="print-footer"><span>AyurCase · AIIA Certified Platform</span><span>Confidential — For patient use only</span></div>`;
  document.body.appendChild(el);
  const prevTitle = document.title;
  document.title = title;
  const cleanup = () => { el.remove(); document.title = prevTitle; };
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
}

function printRecord(rec: PatientRecordView) {
  const fields = [
    ["When it started", rec.started], ["Location / Area", rec.location],
    ["Dosha Assessment", rec.dosha], ["Prakriti", rec.prakriti],
    ["Vikriti", rec.vikriti], ["Agni", rec.agni],
  ];
  printHtml(`Health Record — ${rec.problem}`, `
<div class="header">
  <div>
    <div class="brand">AyurCase</div>
    <h1>${rec.problem}</h1>
    <p style="font-size:.78rem;color:#666">${rec.id} · ${rec.date} · ${rec.doctor}</p>
  </div>
  <div><span class="badge">${rec.status === "ongoing" ? "Ongoing" : "Resolved"}</span></div>
</div>
<h2>Clinical Details</h2>
<div class="grid">${fields.map(([k,v])=>`<div class="field"><label>${k}</label><p>${v}</p></div>`).join("")}</div>
<div class="field" style="margin-bottom:1rem"><label>How it developed</label><p style="line-height:1.65">${rec.development}</p></div>
<div class="field" style="margin-bottom:1rem"><label>Symptoms</label><p>${rec.symptoms.join(", ")}</p></div>
<div class="field" style="margin-bottom:1rem"><label>Diagnosis</label><p>${rec.diagnosis}</p></div>
<div class="field" style="margin-bottom:1rem"><label>Treatment</label><p style="line-height:1.65">${rec.treatment}</p></div>
<div class="field" style="margin-bottom:1rem"><label>Diet &amp; Lifestyle</label><p style="line-height:1.65">${rec.diet}</p></div>
<div class="field"><label>Follow-up</label><p>${rec.followup}</p></div>`);
}

function printPrescription(rx: typeof PRESCRIPTIONS[0]) {
  printHtml(`Prescription — ${rx.patientName}`, `
<div class="header">
  <div>
    <div class="brand">AyurCase</div>
    <h1>${rx.hospital}</h1>
    <p style="font-size:.78rem;color:#666">${rx.hospitalAddress}</p>
  </div>
  <div style="text-align:right">
    <div style="font-weight:600">${rx.doctorName}</div>
    <div style="font-size:.72rem;color:#666">${rx.qualification}</div>
    <div style="font-size:.68rem;color:#999">Reg: ${rx.registration}</div>
  </div>
</div>
<div class="grid" style="background:#f9f6ef;padding:.75rem 1rem;border-radius:8px;margin-bottom:1.25rem">
  <div class="field"><label>Patient</label><p>${rx.patientName} (Age ${rx.age})</p></div>
  <div class="field"><label>Patient ID</label><p>${rx.patientId}</p></div>
  <div class="field"><label>Record ID</label><p>${rx.id}</p></div>
  <div class="field"><label>Date</label><p>${rx.date}</p></div>
</div>
<h2>Prescribed Medicines</h2>
<table>
  <thead><tr><th>Medicine</th><th>Form</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Timing</th><th>Anupana</th></tr></thead>
  <tbody>${rx.medicines.map(m=>`<tr><td><strong>${m.name}</strong></td><td>${m.form}</td><td>${m.dosage}</td><td>${m.frequency}</td><td>${m.duration}</td><td>${m.timing}</td><td>${m.anupana}</td></tr>`).join("")}</tbody>
</table>
<h2>Treatment Notes</h2>
<div class="field" style="margin-bottom:.75rem"><label>Overview</label><p style="line-height:1.6">${rx.detailInfo.overview}</p></div>
<div class="field" style="margin-bottom:.75rem"><label>Procedures</label><p style="line-height:1.6">${rx.detailInfo.procedure}</p></div>
<div class="field" style="margin-bottom:.75rem"><label>Pathya (Suitable)</label><p>${rx.detailInfo.pathya}</p></div>
<div class="field" style="margin-bottom:.75rem"><label>Apathya (Avoid)</label><p>${rx.detailInfo.apathya}</p></div>
<div class="field"><label>Follow-up</label><p>${rx.detailInfo.followup}</p></div>`);
}

/* ─── Helpers ─── */
const Card = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", ...style }}>{children}</div>
);
const SectionHeader = ({ title, sub }: { title: string; sub?: string }) => (
  <div style={{ marginBottom: "1.75rem" }}>
    <h1 style={{ fontFamily: "'Lora', serif", fontSize: "1.65rem", fontWeight: 600, color: "var(--text-primary)" }}>{title}</h1>
    {sub && <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>{sub}</p>}
  </div>
);
const Badge = ({ label, color }: { label: string; color: string }) => (
  <span className={`badge badge-${color}`}>{label}</span>
);

/* ─── Dashboard ─── */
function Dashboard({ onGo }: { onGo: (s: Section) => void }) {
  const { t } = useT();
  const upcoming = APPOINTMENTS.filter(a => a.patientId === "AYU-2026-00126" && a.status === "Scheduled");
  const recent = RECORDS.slice(0, 2);
  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title="Welcome, Aarav Mehta" sub={t("pt.dash.sub")} />
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem", marginBottom: "2rem" }}>
        {[
          { label: t("pt.dash.healthRecords"), value: RECORDS.length, icon: "file", color: "var(--forest)", action: () => onGo("records") },
          { label: t("pt.dash.upcomingAppts"), value: upcoming.length, icon: "calendar", color: "var(--gold)", action: () => onGo("appointments") },
          { label: t("pt.dash.documentsOnFile"), value: DOCUMENTS.length, icon: "upload", color: "var(--bark)", action: () => onGo("documents") },
        ].map(s => (
          <div key={s.label} onClick={s.action} style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", padding: "1.25rem", cursor: "pointer", transition: "all 0.2s" }} className="card-hover">
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
              <div style={{ width: 38, height: 38, borderRadius: "10px", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name={s.icon} size={18} color={s.color} />
              </div>
              <div style={{ fontFamily: "'Lora', serif", fontSize: "1.6rem", fontWeight: 700, color: s.color }}>{s.value}</div>
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <Card>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("pt.dash.recentRecords")}</h3>
            <button onClick={() => onGo("records")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.78rem", color: "var(--forest)", fontWeight: 600 }}>{t("common.viewAll")}</button>
          </div>
          {recent.map(r => (
            <div key={r.id} style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: r.status === "ongoing" ? "var(--gold)" : "var(--sage)", marginTop: "0.3rem", flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>{r.problem}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{r.date} · {r.doctor}</div>
              </div>
            </div>
          ))}
        </Card>
        <Card>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("pt.dash.upcomingSection")}</h3>
            <button onClick={() => onGo("appointments")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.78rem", color: "var(--forest)", fontWeight: 600 }}>{t("pt.apt.bookOpd")}</button>
          </div>
          {upcoming.length === 0 && <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.875rem" }}>{t("pt.dash.noAppts")}</div>}
          {upcoming.map(a => (
            <div key={a.id} style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>{a.type}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{a.date} at {a.time}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "0.1rem" }}>{a.doctor}</div>
                </div>
                <Badge label="Scheduled" color="sage" />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

/* ─── My Records ─── */
function MyRecords() {
  const { t } = useT();

  const [records, setRecords] = useState<PatientRecordView[]>([]);
  const [selected, setSelected] = useState<PatientRecordView | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRecords() {
      try {
        console.log("Firebase Auth User:", auth.currentUser);
        console.log("Firebase Auth UID:", auth.currentUser?.uid);
        const firebaseRecords = await getPatientMedicalRecords("XwwD9BDO3VgTw7QmFYpa1ko28b72");
        console.log("FIREBASE RECORDS:", firebaseRecords);
        const formattedRecords: PatientRecordView[] = firebaseRecords.map(record => ({
          id: record.recordId,
          problem: record.title,
          summary: record.chiefComplaint,
          date: record.visitDate,
          doctor: record.doctorName || "Doctor",
          status: "ongoing",
          started: "Not specified",
          location: "Not specified",
          dosha: "Not assessed",
          prakriti: "Not assessed",
          vikriti: "Not assessed",
          agni: "Not assessed",
          development: record.medicalHistory || "Not specified",
          symptoms: record.symptoms || [],
          diagnosis: record.diagnosis || "Not specified",
          treatment: record.notes || "Not specified",
          diet: "Not specified",
          followup: "Not specified",
        }));

        setRecords(formattedRecords);
      } catch (error) {
        console.error("Failed to load medical records:", error);
      } finally {
        setLoading(false);
      }
    }

    loadRecords();
  }, []);

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("pt.rec.title")} sub={t("pt.rec.sub")} />

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {loading ? (
          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            Loading medical records...
          </div>
        ) : records.length === 0 ? (
          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            No medical records found.
          </div>
        ) : (
          records.map(rec => (
            <div
              key={rec.id}
              className="record-card"
              onClick={() => setSelected(rec)}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "1rem",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      marginBottom: "0.4rem",
                    }}
                  >
                    <h3
                      style={{
                        fontFamily: "'Lora', serif",
                        fontSize: "1rem",
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      {rec.problem}
                    </h3>

                    <Badge
                      label={
                        rec.status === "ongoing"
                          ? t("common.active")
                          : t("common.resolved")
                      }
                      color={rec.status === "ongoing" ? "gold" : "green"}
                    />
                  </div>

                  <p
                    style={{
                      color: "var(--text-secondary)",
                      fontSize: "0.85rem",
                      lineHeight: 1.5,
                      marginBottom: "0.6rem",
                    }}
                  >
                    {rec.summary}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      gap: "1.25rem",
                      flexWrap: "wrap",
                    }}
                  >
                    {[
                      { icon: "file", text: rec.id },
                      { icon: "calendar", text: rec.date },
                      { icon: "user", text: rec.doctor },
                    ].map(m => (
                      <span
                        key={m.icon}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.3rem",
                          color: "var(--text-muted)",
                          fontSize: "0.78rem",
                        }}
                      >
                        <Icon
                          name={m.icon}
                          size={12}
                          color="var(--text-muted)"
                        />
                        {m.text}
                      </span>
                    ))}
                  </div>
                </div>

                <Icon name="arrow-right" size={20} color="var(--sage)" />
              </div>
            </div>
          ))
        )}
      </div>

      {selected && (
        <div
          className="modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 700 }}
          >
            <div
              style={{
                padding: "1.5rem 1.75rem",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <Badge
                  label={
                    selected.status === "ongoing"
                      ? t("common.active")
                      : t("common.resolved")
                  }
                  color={selected.status === "ongoing" ? "gold" : "green"}
                />

                <h2
                  style={{
                    fontFamily: "'Lora', serif",
                    fontSize: "1.3rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    marginTop: "0.35rem",
                  }}
                >
                  {selected.problem}
                </h2>

                <p
                  style={{
                    color: "var(--text-muted)",
                    fontSize: "0.78rem",
                    marginTop: "0.2rem",
                  }}
                >
                  {selected.id} · {selected.date} · {selected.doctor}
                </p>
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  onClick={() => printRecord(selected)}
                  style={{
                    background: "var(--cream)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "8px",
                    padding: "0.4rem 0.75rem",
                    fontSize: "0.75rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    color: "var(--text-secondary)",
                    fontWeight: 500,
                  }}
                >
                  <Icon
                    name="printer"
                    size={14}
                    color="var(--text-secondary)"
                  />
                  {t("common.print")}
                </button>

                <button
                  onClick={() => setSelected(null)}
                  style={{
                    background: "var(--cream)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "50%",
                    width: 36,
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <Icon
                    name="close"
                    size={17}
                    color="var(--text-secondary)"
                  />
                </button>
              </div>
            </div>

            <div
              style={{
                padding: "1.5rem 1.75rem",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "1.25rem",
              }}
            >
              {[
                [t("pt.rec.whenStarted"), selected.started],
                [t("pt.rec.location"), selected.location],
                [t("pt.rec.doshaAssessment"), selected.dosha],
                [t("pt.rec.prakriti"), selected.prakriti],
                [t("pt.rec.vikriti"), selected.vikriti],
                [t("pt.rec.agni"), selected.agni],
              ].map(([k, v]) => (
                <div key={k}>
                  <div
                    style={{
                      fontSize: "0.68rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: "var(--gold)",
                      fontWeight: 600,
                      marginBottom: "0.25rem",
                    }}
                  >
                    {k}
                  </div>
                  <div
                    style={{
                      color: "var(--text-primary)",
                      fontSize: "0.875rem",
                    }}
                  >
                    {v}
                  </div>
                </div>
              ))}

              <div style={{ gridColumn: "span 2" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--gold)",
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  {t("pt.rec.development")}
                </div>

                <div
                  style={{
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                    lineHeight: 1.6,
                  }}
                >
                  {selected.development}
                </div>
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--gold)",
                    fontWeight: 600,
                    marginBottom: "0.4rem",
                  }}
                >
                  {t("pt.rec.symptoms")}
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                  }}
                >
                  {selected.symptoms.map(s => (
                    <Badge key={s} label={s} color="bark" />
                  ))}
                </div>
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--gold)",
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  {t("pt.rec.diagnosis")}
                </div>

                <div
                  style={{
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                  }}
                >
                  {selected.diagnosis}
                </div>
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--gold)",
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  {t("pt.rec.treatment")}
                </div>

                <div
                  style={{
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                    lineHeight: 1.6,
                  }}
                >
                  {selected.treatment}
                </div>
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--gold)",
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  {t("pt.rec.dietLifestyle")}
                </div>

                <div
                  style={{
                    color: "var(--text-primary)",
                    fontSize: "0.875rem",
                    lineHeight: 1.6,
                  }}
                >
                  {selected.diet}
                </div>
              </div>
            </div>

            <div
              style={{
                margin: "0 1.75rem 1.5rem",
                background: "var(--parchment)",
                borderRadius: "10px",
                padding: "0.875rem 1.25rem",
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
              }}
            >
              <Icon name="calendar" size={15} color="var(--forest)" />

              <span
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                }}
              >
                {t("pt.rec.followUp")}:{" "}
                <strong style={{ color: "var(--forest)" }}>
                  {selected.followup}
                </strong>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


/* ─── Appointments ─── */
function PatientAppointments() {
  const { t } = useT();
  const [booked, setBooked] = useState(false);
  const myApts = APPOINTMENTS.filter(a => a.patientId === "AYU-2026-00126");
  const slots = ["09:00 AM", "10:30 AM", "12:00 PM", "02:30 PM", "04:00 PM"];
  const [selectedSlot, setSelectedSlot] = useState("");

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("pt.apt.title")} sub={t("pt.apt.sub")} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: "1.5rem" }}>
        <Card style={{ padding: "1.5rem" }}>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "1.25rem" }}>
            {booked ? t("pt.apt.confirmed") : t("pt.apt.bookOpd")}
          </h3>
          {booked ? (
            <div style={{ textAlign: "center", padding: "1.5rem 0" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#E8F5E3", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
                <Icon name="check" size={28} color="var(--forest)" />
              </div>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", lineHeight: 1.6 }}>Your appointment with Dr. Priya Sharma at <strong>{selectedSlot}</strong> is confirmed.</p>
              <button className="btn-outline" style={{ marginTop: "1rem", width: "100%" }} onClick={() => { setBooked(false); setSelectedSlot(""); }}>{t("pt.apt.bookAnother")}</button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("pt.apt.preferredDate")}</label>
                <input type="date" defaultValue="2024-03-22" style={{ width: "100%", padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", color: "var(--text-primary)", background: "#fff" }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("pt.apt.availableSlots")}</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  {slots.map(s => (
                    <button key={s} onClick={() => setSelectedSlot(s)} style={{ padding: "0.5rem", borderRadius: "8px", border: `1.5px solid ${selectedSlot === s ? "var(--forest)" : "var(--border-color)"}`, background: selectedSlot === s ? "var(--forest)" : "#fff", color: selectedSlot === s ? "var(--cream)" : "var(--text-secondary)", fontSize: "0.8rem", cursor: "pointer", fontWeight: selectedSlot === s ? 600 : 400 }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn-primary" disabled={!selectedSlot} onClick={() => setBooked(true)} style={{ width: "100%", justifyContent: "center", opacity: selectedSlot ? 1 : 0.5 }}>
                {t("pt.apt.bookSlot")}
              </button>
            </div>
          )}
        </Card>
        <Card>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("pt.apt.myAppointments")}</h3>
          </div>
          {myApts.map(a => (
            <div key={a.id} style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>{a.type}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{a.date} at {a.time}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "0.1rem" }}>{a.doctor}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.4rem" }}>
                <Badge label={a.status} color={a.status === "Scheduled" ? "sage" : a.status === "Completed" ? "green" : "bark"} />
                {a.status === "Scheduled" && (
                  <div style={{ display: "flex", gap: "0.4rem" }}>
                    <button style={{ fontSize: "0.7rem", color: "var(--bark)", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}>{t("pt.apt.reschedule")}</button>
                    <button style={{ fontSize: "0.7rem", color: "#EF4444", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}>{t("common.cancel")}</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

/* ─── Prescriptions ─── */
function Prescriptions() {
  const { t } = useT();
  const [detailOpen, setDetailOpen] = useState(false);
  const rx = PRESCRIPTIONS[0];
  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("pt.rx.title")} sub={t("pt.rx.sub")} />
      <Card style={{ overflow: "hidden" }}>
        <div style={{ background: "var(--forest)", padding: "1.5rem 1.75rem", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div style={{ fontFamily: "'Lora', serif", fontSize: "1.15rem", fontWeight: 600, color: "var(--cream)" }}>{rx.hospital}</div>
            <div style={{ color: "rgba(247,242,232,0.55)", fontSize: "0.78rem", marginTop: "0.15rem" }}>{rx.hospitalAddress}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "var(--gold-light)", fontSize: "0.85rem", fontWeight: 600 }}>{rx.doctorName}</div>
            <div style={{ color: "rgba(247,242,232,0.5)", fontSize: "0.72rem" }}>{rx.qualification}</div>
            <div style={{ color: "rgba(247,242,232,0.4)", fontSize: "0.68rem" }}>Reg: {rx.registration}</div>
          </div>
        </div>
        <div style={{ padding: "1.5rem 1.75rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "1rem", background: "var(--parchment)", borderRadius: "10px", padding: "1rem 1.25rem", marginBottom: "1.5rem" }}>
            {[[t("pt.rx.recordId"), rx.id], [t("pt.rx.patientName"), rx.patientName + " (Age " + rx.age + ")"], [t("pt.rx.patientId"), rx.patientId], ["Date", rx.date]].map(([k, v]) => (
              <div key={k}>
                <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--text-muted)", marginBottom: "0.2rem" }}>{k}</div>
                <div style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: "0.82rem" }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.75rem" }}>{t("pt.rx.prescribedMedicines")}</div>
          <div style={{ border: "1px solid var(--border-color)", borderRadius: "12px", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.845rem" }}>
              <thead>
                <tr style={{ background: "var(--cream)", borderBottom: "1px solid var(--border-color)" }}>
                  {[t("pt.rx.medicine"), t("pt.rx.form"), t("pt.rx.dosage"), t("pt.rx.frequency"), t("pt.rx.duration"), t("pt.rx.timing")].map(h => (
                    <th key={h} style={{ padding: "0.65rem 0.9rem", textAlign: "left", fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rx.medicines.map((m, i) => (
                  <tr key={i} style={{ borderBottom: i < rx.medicines.length - 1 ? "1px solid var(--border-color)" : "none" }}>
                    <td style={{ padding: "0.85rem 0.9rem", fontWeight: 600, color: "var(--text-primary)" }}>{m.name}</td>
                    <td style={{ padding: "0.85rem 0.9rem", color: "var(--text-secondary)" }}>{m.form}</td>
                    <td style={{ padding: "0.85rem 0.9rem", color: "var(--text-secondary)" }}>{m.dosage}</td>
                    <td style={{ padding: "0.85rem 0.9rem", color: "var(--text-secondary)" }}>{m.frequency}</td>
                    <td style={{ padding: "0.85rem 0.9rem", color: "var(--text-secondary)" }}>{m.duration}</td>
                    <td style={{ padding: "0.85rem 0.9rem", color: "var(--text-secondary)" }}>{m.timing}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", gap: "1rem", marginTop: "1.25rem" }}>
            <button className="btn-primary" onClick={() => setDetailOpen(true)} style={{ fontSize: "0.85rem" }}>{t("pt.rx.viewComplete")}</button>
            <button className="btn-outline" style={{ fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.4rem" }} onClick={() => printPrescription(rx)}><Icon name="printer" size={15} color="var(--forest)" />{t("common.print")}</button>
          </div>
        </div>
      </Card>

      {detailOpen && (
        <div className="modal-overlay" onClick={() => setDetailOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div style={{ padding: "1.5rem 1.75rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.25rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("pt.rx.completeTitle")}</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", marginTop: "0.2rem" }}>{rx.id} · {rx.date}</p>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button onClick={() => printPrescription(rx)} style={{ background: "var(--cream)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "0.4rem 0.75rem", fontSize: "0.75rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-secondary)" }}>
                  <Icon name="printer" size={14} color="var(--text-secondary)" /> {t("common.print")}
                </button>
                <button onClick={() => setDetailOpen(false)} style={{ background: "var(--cream)", border: "1px solid var(--border-color)", borderRadius: "50%", width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <Icon name="close" size={17} color="var(--text-secondary)" />
                </button>
              </div>
            </div>
            <div style={{ padding: "1.5rem 1.75rem" }}>
              {/* Anupana table */}
              <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.5rem" }}>{t("pt.rx.anupana")}</div>
              <div style={{ border: "1px solid var(--border-color)", borderRadius: "10px", overflow: "hidden", marginBottom: "1.25rem" }}>
                {rx.medicines.map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "0.65rem 1rem", borderBottom: i < rx.medicines.length - 1 ? "1px solid var(--border-color)" : "none", fontSize: "0.845rem" }}>
                    <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{m.name}</span>
                    <span style={{ color: "var(--text-secondary)" }}>{t("pt.rx.anupana")}: {m.anupana}</span>
                  </div>
                ))}
              </div>
              {[[t("pt.rx.overview"), rx.detailInfo.overview], [t("pt.rx.procedures"), rx.detailInfo.procedure], [t("pt.rx.contraindications"), rx.detailInfo.contraindications], [t("pt.rx.pathya"), rx.detailInfo.pathya], [t("pt.rx.apathya"), rx.detailInfo.apathya], [t("pt.rx.notes"), rx.detailInfo.notes]].map(([k, v]) => (
                <div key={k} style={{ marginBottom: "1.1rem" }}>
                  <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.25rem" }}>{k}</div>
                  <div style={{ color: "var(--text-primary)", fontSize: "0.875rem", lineHeight: 1.65 }}>{v}</div>
                </div>
              ))}
              <div style={{ background: "var(--parchment)", borderRadius: "10px", padding: "0.875rem 1.25rem", display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <Icon name="calendar" size={15} color="var(--forest)" />
                <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>{t("pt.rx.followUpDate")}: <strong style={{ color: "var(--forest)" }}>{rx.detailInfo.followup}</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Documents ─── */
function Documents() {
  const { t } = useT();
  const [uploading, setUploading] = useState(false);
  return (
    <div style={{ padding: "2.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.75rem" }}>
        <SectionHeader title={t("pt.doc.title")} sub={t("pt.doc.sub")} />
        <button className="btn-primary" style={{ fontSize: "0.85rem" }} onClick={() => setUploading(true)}><Icon name="upload" size={15} color="var(--cream)" /> {t("common.upload")}</button>
      </div>
      {uploading && (
        <Card style={{ padding: "1.75rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("pt.doc.uploadDoc")}</h3>
            <button onClick={() => setUploading(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><Icon name="close" size={18} color="var(--text-muted)" /></button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("pt.doc.docType")}</label>
              <select style={{ width: "100%", padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", background: "#fff", color: "var(--text-primary)" }}>
                <option>Lab Report</option><option>Prescription</option><option>Diagnostic Scan</option><option>Clinical Prescription</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("pt.doc.docName")}</label>
              <input style={{ width: "100%", padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", background: "#fff", color: "var(--text-primary)" }} placeholder="e.g. Blood Report Mar 2024" />
            </div>
          </div>
          <div style={{ border: "2px dashed var(--border-color)", borderRadius: "12px", padding: "2rem", textAlign: "center", cursor: "pointer" }}>
            <Icon name="upload" size={32} color="var(--text-muted)" />
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.75rem" }}>{t("common.dropFile")}</p>
            <p style={{ color: "var(--border-color)", fontSize: "0.75rem", marginTop: "0.25rem" }}>{t("common.fileHint")}</p>
          </div>
          <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
            <button className="btn-primary" style={{ fontSize: "0.85rem" }}>{t("common.upload")}</button>
            <button className="btn-outline" style={{ fontSize: "0.85rem" }} onClick={() => setUploading(false)}>{t("common.cancel")}</button>
          </div>
        </Card>
      )}
      <Card>
        <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)" }}>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("pt.doc.uploadedDocs")}</h3>
        </div>
        {DOCUMENTS.map((doc, i) => (
          <div key={doc.id} style={{ padding: "1rem 1.5rem", borderBottom: i < DOCUMENTS.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ width: 40, height: 40, borderRadius: "10px", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon name="file" size={18} color="var(--forest)" />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>{doc.name}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{doc.id} · {doc.date} · {doc.size}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <Badge label={doc.status} color="green" />
              <Badge label={doc.type} color="bark" />
              <button style={{ background: "none", border: "none", cursor: "pointer" }}><Icon name="download" size={17} color="var(--forest)" /></button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ─── ABHA Profile — Gender removed ─── */
function AbhaProfile({ onViewRecords }: { onViewRecords: () => void }) {
  const { t } = useT();
  return (
    <div style={{ padding: "2.5rem", maxWidth: 680 }}>
      <SectionHeader title={t("pt.pro.title")} sub="Ayushman Bharat Health Account and your personal information." />

      {/* ABHA card */}
      <div style={{ background: "linear-gradient(135deg, var(--forest) 0%, var(--forest-light) 100%)", borderRadius: "18px", padding: "1.75rem 2rem", marginBottom: "1.5rem", color: "var(--cream)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem" }}>
          <div>
            <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(247,242,232,0.55)", marginBottom: "0.25rem" }}>{t("pt.pro.abhaId")}</div>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "1.2rem", fontWeight: 700, color: "var(--gold-light)", letterSpacing: "0.1em" }}>43-1234-5678-9012</div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Badge label={t("pt.pro.linked")} color="sage" />
            <Badge label="AIIA Verified" color="gold" />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "1rem" }}>
          {[[t("pt.pro.abhaSync"), t("pt.pro.syncOp")], [t("pt.pro.consentEngine"), t("pt.pro.consentActive")], [t("pt.pro.healthIndex"), t("pt.pro.profileComplete")]].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: "0.65rem", color: "rgba(247,242,232,0.45)", marginBottom: "0.2rem" }}>{k}</div>
              <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "rgba(247,242,232,0.85)" }}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      <Card style={{ padding: "1.5rem 1.75rem", marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem", paddingBottom: "1.25rem", borderBottom: "1px solid var(--border-color)" }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: "var(--forest)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontFamily: "'Lora', serif", fontSize: "1.4rem", fontWeight: 700, color: "var(--cream)" }}>AM</span>
          </div>
          <div>
            <div style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 600, color: "var(--text-primary)" }}>Aarav Mehta</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginTop: "0.1rem" }}>{t("pt.pro.patientId")}: AYU-2026-00126</div>
            <Badge label={t("pt.pro.activePatient")} color="sage" />
          </div>
        </div>
        <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "1rem" }}>{t("pt.pro.personalContact")}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
          {[[t("pt.pro.dob"),"14 Aug 1990"],["Age","34 years"],["Gender","Male"],["Blood Group","B+"],["Phone","+91 98765 43210"],["Email","aarav.mehta@email.com"],["Address","Flat 4B, Andheri West, Mumbai"],[t("pt.pro.city"),"Mumbai, Maharashtra"]].map(([k,v]) => (
            <div key={k}>
              <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginBottom: "0.15rem" }}>{k}</div>
              <div style={{ fontWeight: 500, color: "var(--text-primary)", fontSize: "0.85rem" }}>{v}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="record-card" onClick={onViewRecords} style={{ cursor: "pointer" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "0.4rem" }}>{t("pt.pro.medicalHistory")}</div>
            <div style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.4rem" }}>{RECORDS.length} Health Records on File</div>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {RECORDS.map(r => <Badge key={r.id} label={r.problem} color="bark" />)}
            </div>
          </div>
          <Icon name="arrow-right" size={22} color="var(--forest)" />
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", marginTop: "0.6rem" }}>{t("pt.pro.clickRecords")} →</p>
      </div>

      <Card style={{ padding: "1.5rem 1.75rem", marginTop: "1.25rem" }}>
        <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "1rem" }}>{t("pt.pro.prakritiTitle")}</div>
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          {[["Vata", 55, "var(--bark)"], ["Pitta", 30, "var(--forest)"], ["Kapha", 15, "var(--sage)"]].map(([d, pct, col]) => (
            <div key={d as string} style={{ flex: 1, minWidth: 120 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-primary)" }}>{d}</span>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{pct}%</span>
              </div>
              <div style={{ height: 6, background: "var(--cream-dark)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: col as string, borderRadius: 3 }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card style={{ padding: "1.5rem 1.75rem", marginTop: "1.25rem" }}>
        <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600, marginBottom: "1rem" }}>{t("pt.set.abhaSharing")}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {[[t("pt.pro.abhaDataAuth"), t("pt.pro.authorized")],[t("pt.pro.abhaConsentEngine"), t("pt.pro.consentActive")],[t("pt.pro.digitalHealth"), t("pt.pro.profileComplete")]].map(([k,v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.75rem 0", borderBottom: "1px solid var(--border-color)" }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-primary)" }}>{k}</span>
              <Badge label={v as string} color="green" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ─── Settings — functional ─── */
function PatientSettings({ onLogout }: { onLogout: () => void }) {
  const { t, lang, setLang } = useT();
  const [emailNotif, setEmailNotif] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [abhaSharing, setAbhaSharing] = useState(true);

  return (
    <div style={{ padding: "2.5rem", maxWidth: 580 }}>
      <SectionHeader title={t("pt.set.account")} />

      {/* Account */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("pt.set.account")}</div>
        {[t("pt.set.changePassword")].map((item, i, arr) => (
          <div key={item} style={{ padding: "0.875rem 1.5rem", borderBottom: i < arr.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{item}</span>
            <Icon name="chevron-right" size={16} color="var(--text-muted)" />
          </div>
        ))}
      </Card>

      {/* Language */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("common.language")}</div>
        <div style={{ padding: "1rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
          <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>Display Language</span>
          <select value={lang} onChange={e => setLang(e.target.value as any)} style={{ padding: "0.45rem 0.8rem", border: "1.5px solid var(--border-color)", borderRadius: "8px", fontSize: "0.82rem", color: "var(--text-primary)", background: "#fff", cursor: "pointer" }}>
            {[{code:"en",label:"English"},{code:"hi",label:"हिन्दी"},{code:"kn",label:"ಕನ್ನಡ"},{code:"te",label:"తెలుగు"},{code:"ta",label:"தமிழ்"},{code:"ml",label:"മലയാളം"},{code:"mr",label:"मराठी"},{code:"bn",label:"বাংলা"}].map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </div>
      </Card>

      {/* Notifications */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>Notifications</div>
        {[
          { label: t("pt.set.emailNotif"), val: emailNotif, set: setEmailNotif },
          { label: t("pt.set.smsAlerts"), val: smsAlerts, set: setSmsAlerts },
        ].map((row, i, arr) => (
          <div key={row.label} style={{ padding: "0.875rem 1.5rem", borderBottom: i < arr.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{row.label}</span>
            <div onClick={() => row.set(v => !v)} style={{ width: 42, height: 24, borderRadius: 12, background: row.val ? "var(--forest)" : "var(--border-color)", position: "relative", cursor: "pointer", transition: "background 0.2s" }}>
              <div style={{ position: "absolute", top: 3, left: row.val ? 21 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
            </div>
          </div>
        ))}
      </Card>

      {/* Privacy */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("pt.set.privacy")}</div>
        <div style={{ padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{t("pt.set.abhaSharing")}</span>
          <div onClick={() => setAbhaSharing(v => !v)} style={{ width: 42, height: 24, borderRadius: 12, background: abhaSharing ? "var(--forest)" : "var(--border-color)", position: "relative", cursor: "pointer", transition: "background 0.2s" }}>
            <div style={{ position: "absolute", top: 3, left: abhaSharing ? 21 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
          </div>
        </div>
        {[t("pt.set.downloadData"), t("pt.set.deleteAccount")].map((item, i, arr) => (
          <div key={item} style={{ padding: "0.875rem 1.5rem", borderBottom: i < arr.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
            <span style={{ fontSize: "0.875rem", color: item === t("pt.set.deleteAccount") ? "#EF4444" : "var(--text-primary)" }}>{item}</span>
            <Icon name="chevron-right" size={16} color="var(--text-muted)" />
          </div>
        ))}
      </Card>

      {/* Support + Logout */}
      <Card style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
        <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{t("pt.set.support")}</div>
        {[t("pt.set.helpCenter"), t("pt.set.resetDemo")].map((item, i, arr) => (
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
export default function PatientPortal({ onLogout }: Props) {
  const { t } = useT();
  const [section, setSection] = useState<Section>("dashboard");

  const navItems = [
    { id: "dashboard", label: t("nav.dashboard"), icon: "home" },
    { id: "appointments", label: t("nav.appointments"), icon: "calendar" },
    { id: "records", label: t("nav.myRecords"), icon: "file" },
    { id: "prescriptions", label: t("nav.prescriptions"), icon: "pill" },
    { id: "documents", label: t("nav.documentsLab"), icon: "upload" },
    { id: "profile", label: t("nav.abhaProfile"), icon: "user" },
    { id: "settings", label: t("nav.settings"), icon: "settings" },
  ];

  return (
    <PortalLayout userLabel="Aarav Mehta" userSub={t("portal.patient") + " · AYU-2026-00126"} userInitials="AM" navItems={navItems} activeSection={section} onSelect={s => setSection(s as Section)} onLogout={onLogout}>
      {section === "dashboard" && <Dashboard onGo={setSection} />}
      {section === "appointments" && <PatientAppointments />}
      {section === "records" && <MyRecords />}
      {section === "prescriptions" && <Prescriptions />}
      {section === "documents" && <Documents />}
      {section === "profile" && <AbhaProfile onViewRecords={() => setSection("records")} />}
      {section === "settings" && <PatientSettings onLogout={onLogout} />}
    </PortalLayout>
  );
}
