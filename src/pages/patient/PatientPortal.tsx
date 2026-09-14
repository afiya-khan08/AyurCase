import { useEffect, useState, useRef } from "react";
import { extractTextFromImage, sanitizeOcrText } from "../../services/ocrService";
import {
  savePatientUploadedDocument,
  getPatientHistory,
  getActivePatientId,
} from "../../services/patientHistoryService";
import { getOrCreateActiveCaseId } from "../../services/medicalCaseFirestoreService";

import { auth, db } from "../../firebase";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import {
  getPatientAppointments,
  createAppointment,
  updateAppointment,
  cancelAppointment,
} from "../../services/appointments";
import { useT } from "../../i18n";
import { RECORDS, PRESCRIPTIONS, APPOINTMENTS, DOCUMENTS } from "../../data/sampleData";
import { getPatientMedicalRecords } from "../../services/medicalRecords";
import { getPatientPrescriptions } from "../../services/prescriptions";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

type Section =
  | "dashboard"
  | "appointments"
  | "records"
  | "prescriptions"
  | "timeline"
  | "documents"
  | "profile"
  | "settings";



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

  const [records, setRecords] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(true);

  const currentUser = auth.currentUser;

  const patientId = currentUser?.uid || "";

  const patientName =
    currentUser?.displayName ||
    currentUser?.email?.split("@")[0] ||
    "Patient";

  /* ─────────────────────────────────────────────
     LOAD MEDICAL RECORDS FROM FIREBASE
  ───────────────────────────────────────────── */
  useEffect(() => {
  const loadDashboardData = async () => {
    const user = auth.currentUser;

    if (!user) {
      setRecords([]);
      setAppointments([]);
      setLoadingRecords(false);
      setLoadingAppointments(false);
      return;
    }

    try {
      const firebaseRecords =
        await getPatientMedicalRecords(user.uid);

      setRecords(firebaseRecords || []);
    } catch (error) {
      console.error("Dashboard records error:", error);
      setRecords([]);
    } finally {
      setLoadingRecords(false);
    }

    try {
      const firebaseAppointments =
        await getPatientAppointments(user.uid);

      setAppointments(firebaseAppointments || []);
    } catch (error) {
      console.error("Dashboard appointments error:", error);
      setAppointments([]);
    } finally {
      setLoadingAppointments(false);
    }
  };

  loadDashboardData();

  const refreshDashboard = () => {
    loadDashboardData();
  };

  window.addEventListener(
    "appointmentsUpdated",
    refreshDashboard
  );

  return () => {
    window.removeEventListener(
      "appointmentsUpdated",
      refreshDashboard
    );
  };
}, []);

  /* ─────────────────────────────────────────────
     ONLY SCHEDULED APPOINTMENTS
  ───────────────────────────────────────────── */
  const upcomingAppointments = appointments.filter(
  (appointment) =>
    String(appointment.status || "").toLowerCase() === "scheduled"
);

  /* ─────────────────────────────────────────────
     MOST RECENT MEDICAL RECORDS
  ───────────────────────────────────────────── */
  const recentRecords = records.slice(0, 3);

  return (
    <div style={{ padding: "2.5rem" }}>

      {/* HEADER */}
      <SectionHeader
        title={`Welcome, ${patientName}`}
        sub={t("pt.dash.sub")}
      />

      {/* ─────────────────────────────────────────
          STAT CARDS
      ───────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >

        {/* HEALTH RECORDS */}
        <div
          onClick={() => onGo("records")}
          style={{
            background: "#fff",
            border: "1px solid var(--border-color)",
            borderRadius: "14px",
            padding: "1.25rem",
            cursor: "pointer",
          }}
          className="card-hover"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              marginBottom: "0.5rem",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "10px",
                background: "var(--parchment)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                name="file"
                size={18}
                color="var(--forest)"
              />
            </div>

            <div
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.6rem",
                fontWeight: 700,
                color: "var(--forest)",
              }}
            >
              {loadingRecords ? "..." : records.length}
            </div>
          </div>

          <div
            style={{
              fontSize: "0.82rem",
              color: "var(--text-secondary)",
              fontWeight: 500,
            }}
          >
            {t("pt.dash.healthRecords")}
          </div>
        </div>

        {/* UPCOMING APPOINTMENTS */}
        <div
          onClick={() => onGo("appointments")}
          style={{
            background: "#fff",
            border: "1px solid var(--border-color)",
            borderRadius: "14px",
            padding: "1.25rem",
            cursor: "pointer",
          }}
          className="card-hover"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              marginBottom: "0.5rem",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "10px",
                background: "var(--parchment)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                name="calendar"
                size={18}
                color="var(--gold)"
              />
            </div>

            <div
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.6rem",
                fontWeight: 700,
                color: "var(--gold)",
              }}
            >
              {loadingAppointments
                ? "..."
                : upcomingAppointments.length}
            </div>
          </div>

          <div
            style={{
              fontSize: "0.82rem",
              color: "var(--text-secondary)",
              fontWeight: 500,
            }}
          >
            {t("pt.dash.upcomingAppts")}
          </div>
        </div>

        {/* DOCUMENTS */}
        <div
          onClick={() => onGo("documents")}
          style={{
            background: "#fff",
            border: "1px solid var(--border-color)",
            borderRadius: "14px",
            padding: "1.25rem",
            cursor: "pointer",
          }}
          className="card-hover"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              marginBottom: "0.5rem",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: "10px",
                background: "var(--parchment)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                name="upload"
                size={18}
                color="var(--bark)"
              />
            </div>

            <div
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.6rem",
                fontWeight: 700,
                color: "var(--bark)",
              }}
            >
              {DOCUMENTS.length}
            </div>
          </div>

          <div
            style={{
              fontSize: "0.82rem",
              color: "var(--text-secondary)",
              fontWeight: 500,
            }}
          >
            {t("pt.dash.documentsOnFile")}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────
          RECENT RECORDS + UPCOMING APPOINTMENTS
      ───────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.5rem",
        }}
      >

        {/* RECENT RECORDS */}
        <Card>

          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom:
                "1px solid var(--border-color)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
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
              {t("pt.dash.recentRecords")}
            </h3>

            <button
              onClick={() => onGo("records")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.78rem",
                color: "var(--forest)",
                fontWeight: 600,
              }}
            >
              {t("common.viewAll")}
            </button>
          </div>

          {loadingRecords && (
            <div
              style={{
                padding: "2rem",
                textAlign: "center",
                color: "var(--text-muted)",
                fontSize: "0.875rem",
              }}
            >
              Loading medical records...
            </div>
          )}

          {!loadingRecords &&
            recentRecords.length === 0 && (
              <div
                style={{
                  padding: "2rem",
                  textAlign: "center",
                  color: "var(--text-muted)",
                  fontSize: "0.875rem",
                }}
              >
                No medical records found.
              </div>
            )}

          {!loadingRecords &&
            recentRecords.map((record) => (
              <div
                key={
                  record.recordId ||
                  record.id ||
                  `${record.patientId}-${record.visitDate}`
                }
                style={{
                  padding: "1rem 1.5rem",
                  borderBottom:
                    "1px solid var(--border-color)",
                  display: "flex",
                  gap: "0.75rem",
                  alignItems: "flex-start",
                }}
              >

                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "var(--gold)",
                    marginTop: "0.3rem",
                    flexShrink: 0,
                  }}
                />

                <div style={{ minWidth: 0 }}>

                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: "0.875rem",
                      color: "var(--text-primary)",
                    }}
                  >
                    {record.title ||
                      record.chiefComplaint ||
                      "Medical Record"}
                  </div>

                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                      marginTop: "0.15rem",
                    }}
                  >
                    {record.visitDate || "Date not available"}
                    {" · "}
                    {record.doctorName || "Doctor"}
                  </div>

                  {record.chiefComplaint && (
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-secondary)",
                        marginTop: "0.3rem",
                      }}
                    >
                      {record.chiefComplaint}
                    </div>
                  )}

                </div>
              </div>
            ))}
        </Card>

        {/* UPCOMING APPOINTMENTS */}
        <Card>

          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom:
                "1px solid var(--border-color)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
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
              {t("pt.dash.upcomingSection")}
            </h3>

            <button
              onClick={() => onGo("appointments")}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.78rem",
                color: "var(--forest)",
                fontWeight: 600,
              }}
            >
              {t("pt.apt.bookOpd")}
            </button>
          </div>

          {loadingAppointments && (
            <div
              style={{
                padding: "2rem",
                textAlign: "center",
                color: "var(--text-muted)",
                fontSize: "0.875rem",
              }}
            >
              Loading appointments...
            </div>
          )}

          {!loadingAppointments &&
            upcomingAppointments.length === 0 && (
              <div
                style={{
                  padding: "2rem",
                  textAlign: "center",
                  color: "var(--text-muted)",
                  fontSize: "0.875rem",
                }}
              >
                No upcoming appointments
              </div>
            )}

          {!loadingAppointments &&
            upcomingAppointments.map((appointment) => (
              <div
                key={
                  appointment.appointmentId ||
                  appointment.id
                }
                style={{
                  padding: "1rem 1.5rem",
                  borderBottom:
                    "1px solid var(--border-color)",
                }}
              >

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "1rem",
                  }}
                >

                  <div>

                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.875rem",
                        color: "var(--text-primary)",
                      }}
                    >
                      {appointment.doctorName ||
                        "OPD Consultation"}
                    </div>

                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-muted)",
                        marginTop: "0.15rem",
                      }}
                    >
                      {appointment.appointmentDate ||
                        "Date not available"}
                      {" at "}
                      {appointment.appointmentTime ||
                        "Time not available"}
                    </div>

                  </div>

                  <Badge
                    label="Scheduled"
                    color="sage"
                  />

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
        const firebaseRecords = await getPatientMedicalRecords(auth.currentUser?.uid || "");
        console.log("FIREBASE RECORDS:", firebaseRecords);
        const formattedRecords: PatientRecordView[] = firebaseRecords.map(record => ({
          id: record.recordId || record.id || "",
          problem: record.title || "Ayurvedic Consultation",
          summary: record.chiefComplaint || "",
          date: record.visitDate,
          doctor: record.doctorName || "Doctor",
          status: (record.status === "resolved" || record.status === "completed") ? "resolved" : "ongoing",
          started: record.visitDate || "Not specified",
          location: "AyurCase Clinic",
          dosha: record.vikriti || record.prakriti || "Not assessed",
          prakriti: record.prakriti || "Not assessed",
          vikriti: record.vikriti || "Not assessed",
          agni: record.agni || "Not assessed",
          development: record.medicalHistory || "Not specified",
          symptoms: record.symptoms || [],
          diagnosis: record.diagnosis || "Not specified",
          treatment: record.treatment || record.notes || "Not specified",
          diet: record.pathya ? `Pathya: ${record.pathya}${record.apathya ? `; Apathya: ${record.apathya}` : ""}` : "Not specified",
          followup: record.followup || "Not specified",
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

  const patientId = auth.currentUser?.uid || "";
  const patientName = auth.currentUser?.displayName || "Patient";

  const [doctors, setDoctors] = useState<{ id: string; name: string }[]>([]);

useEffect(() => {
  async function loadDoctors() {
    try {
      const q = query(
        collection(db, "users"),
        where("role", "==", "doctor")
      );

      const snapshot = await getDocs(q);

      const approvedDoctors = snapshot.docs
        .filter((d) => {
          const data = d.data();
          const status = String(
            data.verificationStatus ?? data.status ?? ""
          ).toLowerCase();
          return status === "approved" || status === "verified";
        })
        .map((doc) => ({
          id: doc.id,
          name: String(doc.data().fullName || doc.data().name || ""),
        }))
        .filter((doctor) => doctor.name);

      setDoctors(approvedDoctors);
    } catch (error) {
      console.error("Failed to load doctors:", error);
    }
  }

  loadDoctors();
}, []);

  const slots = [
    "09:00 AM",
    "10:30 AM",
    "12:00 PM",
    "02:30 PM",
    "04:00 PM",
  ];

  const [booked, setBooked] = useState(false);
  const [myApts, setMyApts] = useState<any[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    async function loadAppointments() {
      try {
        const data = await getPatientAppointments(patientId);
        setMyApts(data);
      } catch (error) {
        console.error("Failed to load appointments:", error);
      } finally {
        setLoadingAppointments(false);
      }
    }

    loadAppointments();
  }, []);

  const handleBookAppointment = async () => {
    console.log("AUTH USER:", auth.currentUser);
    console.log("AUTH UID:", auth.currentUser?.uid);
    if (!selectedDoctor || !selectedDate || !selectedSlot) {
      return;
    }

    try {
      setBooking(true);

      const selectedDoctorData = doctors.find(
  (doctor) => doctor.name === selectedDoctor
);

await createAppointment({
  appointmentId: `APT-${Date.now()}`,
  patientId: patientId,
  patientName: patientName,
  doctorId: selectedDoctorData?.id || "",
  doctorName: selectedDoctor,
  appointmentDate: selectedDate,
  appointmentTime: selectedSlot,
  status: "scheduled",
});
      window.dispatchEvent(new Event("appointmentsUpdated"));

      const updatedAppointments =
        await getPatientAppointments(patientId);

      setMyApts(updatedAppointments);
      setBooked(true);
    } catch (error) {
      console.error("Failed to book appointment:", error);
      alert(
        "Unable to book appointment. Please try again."
      );
    } finally {
      setBooking(false);
    }
  };

  const handleBookAnother = () => {
    setBooked(false);
    setSelectedDoctor("");
    setSelectedSlot("");
  };

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title={t("pt.apt.title")}
        sub={t("pt.apt.sub")}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1.4fr",
          gap: "1.5rem",
        }}
      >
        {/* BOOK APPOINTMENT */}
        <Card style={{ padding: "1.5rem" }}>
          <h3
            style={{
              fontFamily: "'Lora', serif",
              fontSize: "1rem",
              fontWeight: 600,
              color: "var(--text-primary)",
              marginBottom: "1.25rem",
            }}
          >
            {booked
              ? "Appointment Confirmed"
              : "Book an Appointment"}
          </h3>

          {booked ? (
            <div
              style={{
                textAlign: "center",
                padding: "1.5rem 0",
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background: "#E8F5E3",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1rem",
                }}
              >
                <Icon
                  name="check"
                  size={28}
                  color="var(--forest)"
                />
              </div>

              <h4
                style={{
                  marginBottom: "0.75rem",
                  color: "var(--text-primary)",
                }}
              >
                Appointment Confirmed
              </h4>

              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "0.875rem",
                  lineHeight: 1.6,
                }}
              >
                Your appointment with{" "}
                <strong>{selectedDoctor}</strong> is confirmed.
              </p>

              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "0.875rem",
                  marginTop: "0.5rem",
                }}
              >
                <strong>Date:</strong> {selectedDate}
              </p>

              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "0.875rem",
                }}
              >
                <strong>Time:</strong> {selectedSlot}
              </p>

              <button
                className="btn-outline"
                style={{
                  marginTop: "1rem",
                  width: "100%",
                }}
                onClick={handleBookAnother}
              >
                Book Another Appointment
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              {/* DATE */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: "0.35rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Preferred Date
                </label>

                <input
                  type="date"
                  value={selectedDate}
                  min={
                    new Date()
                      .toISOString()
                      .split("T")[0]
                  }
                  onChange={(e) =>
                    setSelectedDate(e.target.value)
                  }
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.9rem",
                    border:
                      "1.5px solid var(--border-color)",
                    borderRadius: "10px",
                    fontSize: "0.875rem",
                    color: "var(--text-primary)",
                    background: "#fff",
                  }}
                />
              </div>

              {/* DOCTOR */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: "0.35rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Select Doctor
                </label>

                <select
                  value={selectedDoctor}
                  onChange={(e) =>
                    setSelectedDoctor(e.target.value)
                  }
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.9rem",
                    border:
                      "1.5px solid var(--border-color)",
                    borderRadius: "10px",
                    fontSize: "0.875rem",
                    color: "var(--text-primary)",
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <option value="">
                    Select a doctor
                  </option>

                  {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.name}>
                  {doctor.name}
                  </option>
            ))}
                </select>
              </div>

              {/* AVAILABLE SLOTS */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    marginBottom: "0.35rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Available Slots
                </label>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "1fr 1fr",
                    gap: "0.5rem",
                  }}
                >
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() =>
                        setSelectedSlot(slot)
                      }
                      style={{
                        padding: "0.65rem",
                        borderRadius: "8px",
                        border: `1.5px solid ${
                          selectedSlot === slot
                            ? "var(--forest)"
                            : "var(--border-color)"
                        }`,
                        background:
                          selectedSlot === slot
                            ? "var(--forest)"
                            : "#fff",
                        color:
                          selectedSlot === slot
                            ? "var(--cream)"
                            : "var(--text-secondary)",
                        fontSize: "0.8rem",
                        cursor: "pointer",
                        fontWeight:
                          selectedSlot === slot
                            ? 600
                            : 400,
                      }}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* BOOK BUTTON */}
              <button
                type="button"
                className="btn-primary"
                disabled={
                  !selectedDoctor ||
                  !selectedDate ||
                  !selectedSlot ||
                  booking
                }
                onClick={handleBookAppointment}
                style={{
                  width: "100%",
                  justifyContent: "center",
                  opacity:
                    selectedDoctor &&
                    selectedDate &&
                    selectedSlot &&
                    !booking
                      ? 1
                      : 0.5,
                }}
              >
                {booking
                  ? "Booking..."
                  : "Book Appointment"}
              </button>
            </div>
          )}
        </Card>

        {/* MY APPOINTMENTS */}
        <Card>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom:
                "1px solid var(--border-color)",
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
              My Appointments
            </h3>
          </div>

          {loadingAppointments ? (
            <div
              style={{
                padding: "2rem 1.5rem",
                textAlign: "center",
                color: "var(--text-muted)",
              }}
            >
              Loading appointments...
            </div>
          ) : myApts.length === 0 ? (
            <div
              style={{
                padding: "2rem 1.5rem",
                textAlign: "center",
                color: "var(--text-muted)",
              }}
            >
              No appointments found.
            </div>
          ) : (
            myApts.map((appointment) => (
  <div
    key={appointment.id}
    style={{
      padding: "1rem 1.5rem",
      borderBottom: "1px solid var(--border-color)",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: "1rem",
    }}
  >
    <div>
      <div
        style={{
          fontWeight: 600,
          fontSize: "0.875rem",
          color: "var(--text-primary)",
        }}
      >
        OPD Consultation
      </div>

      <div
        style={{
          fontSize: "0.75rem",
          color: "var(--text-muted)",
          marginTop: "0.25rem",
        }}
      >
        {appointment.appointmentDate} at{" "}
        {appointment.appointmentTime}
      </div>

      <div
        style={{
          fontSize: "0.75rem",
          color: "var(--text-secondary)",
          marginTop: "0.25rem",
        }}
      >
        {appointment.doctorName || "Doctor not assigned"}
      </div>

      <div
        style={{
          fontSize: "0.7rem",
          color: "var(--text-muted)",
          marginTop: "0.35rem",
        }}
      >
        Appointment ID: {appointment.appointmentId}
      </div>

      {/* RESCHEDULE + CANCEL */}
      {appointment.status === "scheduled" && (
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            marginTop: "0.6rem",
          }}
        >
          <button
            style={{
              fontSize: "0.7rem",
              color: "var(--bark)",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              padding: 0,
            }}
            onClick={async () => {
              const newSlot = window.prompt(
                "Enter new time:\n09:00 AM\n10:30 AM\n12:00 PM\n02:30 PM\n04:00 PM"
              );

              if (!newSlot) return;

              try {
                await updateAppointment(appointment.id, {
                  appointmentTime: newSlot,
                });

                const updatedAppointments =
                  await getPatientAppointments(patientId);

                setMyApts(updatedAppointments);
              } catch (error) {
                console.error(
                  "Failed to reschedule appointment:",
                  error
                );
              }
            }}
          >
            Reschedule
          </button>

          <button
            style={{
              fontSize: "0.7rem",
              color: "#EF4444",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontWeight: 600,
              padding: 0,
            }}
            onClick={async () => {
              const confirmed = window.confirm(
                "Are you sure you want to cancel this appointment?"
              );

              if (!confirmed) return;

              try {
                await cancelAppointment(appointment.id);

                const updatedAppointments =
                  await getPatientAppointments(patientId);

                setMyApts(updatedAppointments);
              } catch (error) {
                console.error(
                  "Failed to cancel appointment:",
                  error
                );
              }
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>

    <Badge
      label={
        appointment.status === "scheduled"
          ? "Scheduled"
          : appointment.status === "completed"
          ? "Completed"
          : "Cancelled"
      }
      color={
        appointment.status === "scheduled"
          ? "sage"
          : appointment.status === "completed"
          ? "green"
          : "bark"
      }
    />
  </div>
))
          )}
        </Card>
      </div>
    </div>
  );
}

/* ─── Prescriptions ─── */
function Prescriptions() {
  const { t } = useT();
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [selectedRx, setSelectedRx] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const patientId = auth.currentUser?.uid || "";

  useEffect(() => {
    async function loadPrescriptions() {
      if (!patientId) {
        setPrescriptions([]);
        setLoading(false);
        return;
      }
      try {
        const data = await getPatientPrescriptions(patientId);
        setPrescriptions(data || []);
      } catch (error) {
        console.error("Failed to load prescriptions:", error);
        setPrescriptions([]);
      } finally {
        setLoading(false);
      }
    }

    loadPrescriptions();
  }, [patientId]);

  const handlePrint = (p: any) => {
    const formatted = {
      id: p.prescriptionId || p.id,
      hospital: p.hospitalName || "AyurCase Ayurvedic Hospital",
      hospitalAddress: "AIIA Campus, New Delhi",
      doctorName: p.doctorName || "Doctor",
      qualification: "BAMS, MD (Ayurveda)",
      registration: "AYU-REG-2024",
      patientName: p.patientName || auth.currentUser?.displayName || "Patient",
      age: "—",
      patientId: p.patientId || patientId,
      date: p.prescriptionDate || new Date().toISOString().split("T")[0],
      medicines: [
        {
          name: p.medicine || "Prescribed Medicine",
          form: "Churna / Vati / Kwatha",
          dosage: p.dosage || "As directed",
          frequency: p.frequency || "Twice daily",
          duration: p.duration || "14 days",
          timing: "After meals",
          anupana: "Warm water",
        },
      ],
      detailInfo: {
        overview: p.notes || "Follow recommended Ayurvedic dosage schedule.",
        procedure: "Standard oral administration with warm water.",
        pathya: "Warm, freshly cooked foods, light diet.",
        apathya: "Cold beverages, deep-fried food, heavy dairy.",
        notes: p.instructions || "Take as prescribed.",
        followup: "14 days",
      },
    };
    printPrescription(formatted as any);
  };

  if (loading) {
    return <div style={{ padding: "2.5rem" }}>Loading prescriptions...</div>;
  }

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader title={t("pt.rx.title")} sub={t("pt.rx.sub")} />

      {prescriptions.length === 0 ? (
        <Card style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
          No prescriptions found.
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {prescriptions.map((p) => (
            <Card key={p.id} style={{ padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem" }}>
                    <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1.1rem", fontWeight: 600, color: "var(--text-primary)" }}>
                      {p.medicine}
                    </h3>
                    <Badge label={p.dosage || "Prescription"} color="gold" />
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.25rem" }}>
                    <strong>Dosage:</strong> {p.dosage} · <strong>Frequency:</strong> {p.frequency} · <strong>Duration:</strong> {p.duration}
                  </div>
                  {p.instructions && (
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                      <strong>Instructions:</strong> {p.instructions}
                    </div>
                  )}
                  {p.notes && (
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                      <strong>Notes:</strong> {p.notes}
                    </div>
                  )}
                  <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                    Prescribed by {p.doctorName || "Doctor"} {p.hospitalName ? `(${p.hospitalName})` : ""} · {p.prescriptionDate}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ fontSize: "0.78rem", padding: "0.4rem 0.8rem" }}
                    onClick={() => setSelectedRx(p)}
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ fontSize: "0.78rem", padding: "0.4rem 0.8rem", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                    onClick={() => handlePrint(p)}
                  >
                    <Icon name="printer" size={14} color="var(--cream)" />
                    Print
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {selectedRx && (
        <div className="modal-overlay" onClick={() => setSelectedRx(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div style={{ padding: "1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ fontFamily: "'Lora', serif", fontSize: "1.25rem", fontWeight: 600 }}>
                  Prescription Details
                </h2>
                <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.2rem" }}>
                  {selectedRx.prescriptionId || selectedRx.id} · {selectedRx.prescriptionDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRx(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem", color: "var(--text-muted)" }}
              >
                ×
              </button>
            </div>

            <div style={{ padding: "1.5rem", display: "grid", gap: "1rem" }}>
              <div>
                <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)", fontWeight: 600 }}>Medicine</span>
                <div style={{ fontWeight: 600, fontSize: "1rem", marginTop: "0.2rem" }}>{selectedRx.medicine}</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
                <div>
                  <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)", fontWeight: 600 }}>Dosage</span>
                  <div style={{ fontSize: "0.85rem", marginTop: "0.2rem" }}>{selectedRx.dosage || "—"}</div>
                </div>
                <div>
                  <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)", fontWeight: 600 }}>Frequency</span>
                  <div style={{ fontSize: "0.85rem", marginTop: "0.2rem" }}>{selectedRx.frequency || "—"}</div>
                </div>
                <div>
                  <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)", fontWeight: 600 }}>Duration</span>
                  <div style={{ fontSize: "0.85rem", marginTop: "0.2rem" }}>{selectedRx.duration || "—"}</div>
                </div>
              </div>
              {selectedRx.instructions && (
                <div>
                  <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)", fontWeight: 600 }}>Instructions</span>
                  <div style={{ fontSize: "0.85rem", marginTop: "0.2rem", lineHeight: 1.5 }}>{selectedRx.instructions}</div>
                </div>
              )}
              {selectedRx.notes && (
                <div>
                  <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)", fontWeight: 600 }}>Clinical Notes</span>
                  <div style={{ fontSize: "0.85rem", marginTop: "0.2rem", lineHeight: 1.5 }}>{selectedRx.notes}</div>
                </div>
              )}
              <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                  Doctor: <strong>{selectedRx.doctorName || "Doctor"}</strong>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ fontSize: "0.82rem", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                  onClick={() => handlePrint(selectedRx)}
                >
                  <Icon name="printer" size={15} color="var(--cream)" />
                  Print Prescription
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Documents ─── */
interface PatientDocItem {
  id: string;
  name: string;
  type: string;
  date: string;
  status: string;
  size: string;
  previewUrl?: string;
  storageUrl?: string;
  fileType?: string;
  extractedText?: string;
  confidence?: number;
  file?: File;
}

function Documents() {
  const { t } = useT();
  const [uploading, setUploading] = useState(false);
  const [docList, setDocList] = useState<PatientDocItem[]>(() => [...DOCUMENTS]);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [processingStatus, setProcessingStatus] = useState("");

  // Form state
  const [docType, setDocType] = useState("Lab Report");
  const [docName, setDocName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [previewModalDoc, setPreviewModalDoc] = useState<PatientDocItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // OCR Extraction & Edit State
  const [extractedText, setExtractedText] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [ocrProgress, setOcrProgress] = useState("");
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  // Load patient uploaded reports from Cloud Firestore (patientHistory)
  useEffect(() => {
    const targetPid = getActivePatientId() || "AYU-2026-00126";
    getPatientHistory(targetPid).then(hist => {
      if (hist && hist.uploadedDocuments && hist.uploadedDocuments.length > 0) {
        const firestoreItems: PatientDocItem[] = hist.uploadedDocuments.map((d, idx) => ({
          id: `FH-DOC-${idx + 1}`,
          name: d.fileName,
          type: d.category,
          date: d.createdAt ? new Date(d.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "Recorded",
          status: "Saved in Cloud",
          size: "Extracted",
          previewUrl: d.storageUrl || undefined,
          storageUrl: d.storageUrl,
          fileType: d.fileType,
          extractedText: d.extractedText,
          confidence: d.confidence,
        }));
        setDocList(prev => {
          const names = new Set(prev.map(p => p.name));
          const additions = firestoreItems.filter(f => !names.has(f.name));
          return [...additions, ...prev];
        });
      }
    }).catch(err => console.warn("[PatientPortal] Failed to load history documents:", err));
  }, []);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const handleFile = (file: File) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setFormError("File size exceeds 15 MB limit. Please select a smaller file.");
      return;
    }
    setFormError(null);
    setOcrError(null);
    setSelectedFile(file);
    setExtractedText(""); // Clear previous extraction

    // Auto-fill document name if empty
    if (!docName.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      setDocName(cleanName);
    }

    // Generate local preview if image (only for in-browser visual confirmation)
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setFilePreviewUrl(url);
    } else {
      setFilePreviewUrl(null);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  // 1. Local OCR Text Extraction using existing extractTextFromImage (Zero Cloud Storage upload)
  const handleExtractText = async () => {
    if (!selectedFile) {
      setFormError("Please choose or drag a document file first.");
      return;
    }

    setIsExtracting(true);
    setOcrError(null);
    setFormError(null);
    setOcrProgress("Scanning document...");

    try {
      let text = "";
      const isImg =
        selectedFile.type.startsWith("image/") ||
        /\.(png|jpe?g|webp|svg|bmp)$/i.test(selectedFile.name);

      if (isImg) {
        setOcrProgress("Scanning document...");
        const ocrRes = await extractTextFromImage(selectedFile, (p) => {
          if (p.progress < 40) {
            setOcrProgress("Scanning document...");
          } else if (p.progress < 90) {
            setOcrProgress("Extracting text...");
          } else {
            setOcrProgress("Extraction complete");
          }
        });
        const sanitized = sanitizeOcrText(ocrRes.text, docName.trim() || selectedFile.name);
        text = sanitized.text;
      } else if (selectedFile.type === "text/plain" || selectedFile.name.endsWith(".txt")) {
        setOcrProgress("Extracting text...");
        text = await selectedFile.text();
      } else {
        setOcrProgress("Extracting document metadata…");
        text = `[${docType} Document: ${docName.trim() || selectedFile.name}]\nFile size: ${(selectedFile.size / 1024).toFixed(1)} KB\nPatient: Aarav Mehta (AYU-2026-00126)`;
      }

      setOcrProgress("Extraction complete");
      setExtractedText(text);
    } catch (err: any) {
      console.error("[PatientPortal OCR] Error:", err);
      setOcrError(err?.message || "Optical Character Recognition failed. Ensure the document image has adequate lighting and sharp contrast.");
    } finally {
      setIsExtracting(false);
    }
  };

  // 2. Save Extracted Text & Metadata to patientHistory in Cloud Firestore
  const handleSaveToPatientHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFormError("Please choose or drag a document file to upload.");
      return;
    }

    if (!extractedText.trim()) {
      setFormError("Please click 'Extract Text' to run OCR extraction on this document before saving.");
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      const activePid = getActivePatientId() || "AYU-2026-00126";
      const activeCaseId = getOrCreateActiveCaseId();

      // Save ONLY extracted text + metadata to Cloud Firestore patientHistory (Zero Firebase Storage upload)
      await savePatientUploadedDocument({
        patientId: activePid,
        caseId: activeCaseId,
        fileName: docName.trim() || selectedFile.name,
        fileType: selectedFile.type || (selectedFile.name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream"),
        category: docType,
        extractedText: extractedText.trim(),
      });

      const now = new Date();
      const formattedDate = now.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      const newDoc: PatientDocItem = {
        id: "DOC-" + now.getFullYear() + "-" + String(Math.floor(100 + Math.random() * 900)),
        name: docName.trim() || selectedFile.name,
        type: docType,
        date: formattedDate,
        status: "Saved in Cloud",
        size: "Extracted",
        extractedText: extractedText.trim(),
        fileType: selectedFile.type,
      };

      setDocList(prev => [newDoc, ...prev]);
      setSuccessNotice(`"${newDoc.name}" extracted text saved directly to Patient History in Cloud Firestore.`);
      setTimeout(() => setSuccessNotice(null), 4500);

      // Clean up in-memory blob preview URL
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);

      // Reset form
      setSelectedFile(null);
      setFilePreviewUrl(null);
      setDocName("");
      setDocType("Lab Report");
      setExtractedText("");
      setFormError(null);
      setOcrError(null);
      setUploading(false);
    } catch (err: any) {
      console.error("[PatientPortal] Save error:", err);
      setFormError(err?.message || "Failed to save document to patient history.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    setDocList(prev => {
      const item = prev.find(d => d.id === id);
      if (item?.previewUrl && item.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(item.previewUrl);
      }
      return prev.filter(d => d.id !== id);
    });
  };

  const handleDownload = (doc: PatientDocItem) => {
    if (doc.file) {
      const url = URL.createObjectURL(doc.file);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const summaryText = `AyurCase Patient Document\n========================\nDocument ID: ${doc.id}\nTitle: ${doc.name}\nType: ${doc.type}\nDate: ${doc.date}\nStatus: ${doc.status}\nPatient: Aarav Mehta (AYU-2026-00126)\nInstitution: All India Institute of Ayurveda (AIIA)`;
      const blob = new Blob([summaryText], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.name.replace(/\s+/g, "_")}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div style={{ padding: "2.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.75rem", flexWrap: "wrap", gap: "1rem" }}>
        <SectionHeader title={t("pt.doc.title")} sub={t("pt.doc.sub")} />
        <button className="btn-primary" style={{ fontSize: "0.85rem" }} onClick={() => setUploading(!uploading)}>
          <Icon name={uploading ? "close" : "upload"} size={15} color="var(--cream)" />
          {uploading ? "Close Upload" : t("common.upload")}
        </button>
      </div>

      {successNotice && (
        <div style={{ background: "#E8F5E3", border: "1px solid var(--sage)", color: "var(--forest)", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.82rem", fontWeight: 600, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Icon name="check" size={16} color="var(--forest)" />
          {successNotice}
        </div>
      )}

      {uploading && (
        <Card style={{ padding: "1.75rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>
              {t("pt.doc.uploadDoc")}
            </h3>
            <button
              onClick={() => {
                setUploading(false);
                setSelectedFile(null);
                setFilePreviewUrl(null);
                setFormError(null);
              }}
              style={{ background: "none", border: "none", cursor: "pointer" }}
            >
              <Icon name="close" size={18} color="var(--text-muted)" />
            </button>
          </div>

          <form onSubmit={handleSaveToPatientHistory}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {t("pt.doc.docType")}
                </label>
                <select
                  value={docType}
                  onChange={e => setDocType(e.target.value)}
                  style={{ width: "100%", padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", background: "#fff", color: "var(--text-primary)" }}
                >
                  <option value="Prescription">Prescription</option>
                  <option value="Lab Report">Lab Report</option>
                  <option value="Medical Report">Medical Report</option>
                  <option value="Discharge Summary">Discharge Summary</option>
                  <option value="AB Report">AB Report</option>
                  <option value="Diagnostic Scan">Diagnostic Scan</option>
                  <option value="Clinical Summary">Clinical Summary</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {t("pt.doc.docName")}
                </label>
                <input
                  value={docName}
                  onChange={e => setDocName(e.target.value)}
                  style={{ width: "100%", padding: "0.65rem 0.9rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", background: "#fff", color: "var(--text-primary)" }}
                  placeholder="e.g. Blood Report Mar 2024"
                />
              </div>
            </div>

            {/* Hidden native input */}
            <input
              id="patient-doc-file-input"
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.png,.jpg,.jpeg,.webp,.svg,.doc,.docx"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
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

            {/* Drop Zone / Selected File Preview */}
            {!selectedFile ? (
              <label
                htmlFor="patient-doc-file-input"
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{
                  display: "block",
                  border: isDragging ? "2.5px dashed var(--forest)" : "2px dashed var(--border-color)",
                  borderRadius: "12px",
                  padding: "2rem",
                  textAlign: "center",
                  cursor: "pointer",
                  background: isDragging ? "#E8F5E3" : "var(--parchment)",
                  transition: "all 0.2s",
                }}
              >
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#fff", margin: "0 auto 0.6rem", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--border-color)" }}>
                  <Icon name="upload" size={24} color="var(--forest)" />
                </div>
                <p style={{ color: "var(--text-primary)", fontSize: "0.9rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                  {isDragging ? "Drop your file here" : t("common.dropFile")}
                </p>
                <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginBottom: "0.75rem" }}>
                  {t("common.fileHint")}
                </p>
                <span className="btn-outline" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.35rem 0.85rem", fontSize: "0.78rem", background: "#fff", pointerEvents: "none" }}>
                  <Icon name="plus" size={13} color="var(--forest)" /> Browse from Device
                </span>
              </label>
            ) : (
              <div style={{ border: "1px solid var(--border-color)", borderRadius: "12px", padding: "1rem", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  {filePreviewUrl ? (
                    <img src={filePreviewUrl} alt="Preview" style={{ width: 48, height: 48, borderRadius: "8px", objectFit: "cover", border: "1px solid #ddd" }} />
                  ) : (
                    <div style={{ width: 48, height: 48, borderRadius: "8px", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--border-color)" }}>
                      <Icon name="file" size={24} color="var(--forest)" />
                    </div>
                  )}
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary)" }}>{selectedFile.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>{formatFileSize(selectedFile.size)} · Ready for OCR</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <label htmlFor="patient-doc-file-input" className="btn-outline" style={{ padding: "0.3rem 0.65rem", fontSize: "0.75rem", cursor: "pointer" }}>
                    Change
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setFilePreviewUrl(null);
                      setExtractedText("");
                      setOcrError(null);
                    }}
                    style={{ background: "#FEE2E2", color: "#DC2626", border: "1px solid #FCA5A5", borderRadius: "6px", padding: "0.3rem 0.65rem", fontSize: "0.75rem", cursor: "pointer", fontWeight: 600 }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            {/* Extract Text Button & OCR Progress */}
            {selectedFile && (
              <div style={{ marginTop: "1rem" }}>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={handleExtractText}
                    disabled={isExtracting}
                    className="btn-primary"
                    style={{
                      fontSize: "0.85rem",
                      background: "var(--forest)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      opacity: isExtracting ? 0.7 : 1,
                    }}
                  >
                    <Icon name="search" size={14} color="var(--cream)" />
                    {isExtracting ? (ocrProgress || "Extracting text...") : "Extract Text"}
                  </button>

                  {isExtracting && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "var(--forest)" }}>
                      <div style={{ width: 14, height: 14, border: "2px solid #ccc", borderTopColor: "var(--forest)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                      <span>{ocrProgress}</span>
                    </div>
                  )}
                </div>

                {ocrError && (
                  <div style={{ background: "#FEF2F2", border: "1px solid #FCA5A5", color: "#B91C1C", borderRadius: "8px", padding: "0.6rem 0.85rem", fontSize: "0.78rem", marginTop: "0.75rem" }}>
                    {ocrError}
                  </div>
                )}
              </div>
            )}

            {/* Extracted Text (Editable Textarea) */}
            {extractedText && (
              <div style={{ marginTop: "1.25rem", background: "#fff", border: "1.5px solid var(--border-color)", borderRadius: "10px", padding: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--forest)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Extracted Text
                  </label>
                  <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                    Readable & Editable before saving
                  </span>
                </div>
                <textarea
                  value={extractedText}
                  onChange={e => setExtractedText(e.target.value)}
                  rows={8}
                  placeholder="Extracted text from document will appear here..."
                  style={{
                    width: "100%",
                    padding: "0.75rem 0.9rem",
                    border: "1px solid var(--border-color)",
                    borderRadius: "8px",
                    fontSize: "0.85rem",
                    fontFamily: "'Inter', sans-serif",
                    lineHeight: 1.6,
                    color: "var(--text-primary)",
                    background: "var(--parchment)",
                    resize: "vertical",
                  }}
                />
              </div>
            )}

            {formError && (
              <div style={{ background: "#FEF2F2", border: "1px solid #FCA5A5", color: "#B91C1C", borderRadius: "8px", padding: "0.6rem 0.85rem", fontSize: "0.78rem", marginTop: "0.85rem" }}>
                {formError}
              </div>
            )}

            <div style={{ display: "flex", gap: "1rem", marginTop: "1.25rem" }}>
              <button
                type="submit"
                disabled={isSaving || !selectedFile || !extractedText.trim()}
                className="btn-primary"
                style={{
                  fontSize: "0.85rem",
                  opacity: isSaving || !selectedFile || !extractedText.trim() ? 0.6 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.45rem",
                }}
              >
                <Icon name="check" size={14} color="var(--cream)" />
                {isSaving ? "Saving to Patient History…" : "Save to Patient History"}
              </button>
              <button
                type="button"
                className="btn-outline"
                style={{ fontSize: "0.85rem" }}
                onClick={() => {
                  setUploading(false);
                  setSelectedFile(null);
                  setFilePreviewUrl(null);
                  setExtractedText("");
                  setFormError(null);
                  setOcrError(null);
                }}
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>
            {t("pt.doc.uploadedDocs")} ({docList.length})
          </h3>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
            Encrypted & linked to ABHA ID 43-1234-5678-9012
          </span>
        </div>
        {docList.map((doc, i) => (
          <div key={doc.id} style={{ padding: "1rem 1.5rem", borderBottom: i < docList.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1, minWidth: 260 }}>
              {doc.previewUrl && !doc.name.toLowerCase().endsWith(".pdf") && doc.fileType !== "application/pdf" ? (
                <img
                  src={doc.previewUrl}
                  alt="thumbnail"
                  style={{ width: 42, height: 42, borderRadius: "8px", objectFit: "cover", border: "1px solid #ddd", cursor: "pointer", flexShrink: 0 }}
                  onClick={() => setPreviewModalDoc(doc)}
                />
              ) : (
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: "10px",
                    background: doc.name.toLowerCase().endsWith(".pdf") || doc.fileType === "application/pdf" ? "rgba(220, 38, 38, 0.1)" : "var(--parchment)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: (doc.previewUrl || doc.extractedText) ? "pointer" : "default",
                    flexShrink: 0,
                  }}
                  onClick={() => (doc.previewUrl || doc.extractedText) && setPreviewModalDoc(doc)}
                  title={doc.previewUrl || doc.extractedText ? "Click to view document text" : undefined}
                >
                  <Icon name="file" size={20} color={doc.name.toLowerCase().endsWith(".pdf") || doc.fileType === "application/pdf" ? "#DC2626" : "var(--forest)"} />
                </div>
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <span>{doc.name}</span>
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                  {doc.id} · {doc.date} {doc.size ? `· ${doc.size}` : ""}
                </div>
                {doc.extractedText && (
                  <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: "0.25rem", maxWidth: "480px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span style={{ fontWeight: 600, color: "var(--forest)" }}>Extracted Text: </span>
                    {doc.extractedText.slice(0, 85)}…
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexShrink: 0 }}>
              <Badge label={doc.status} color={doc.status === "Approved" ? "green" : doc.status === "Saved in Cloud" ? "sage" : "gold"} />
              <Badge label={doc.type} color="bark" />

              {/* View Extracted Text / View Document */}
              {(doc.extractedText || doc.previewUrl) && (
                <button
                  type="button"
                  onClick={() => setPreviewModalDoc(doc)}
                  className="btn-outline"
                  style={{ padding: "0.3rem 0.65rem", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.35rem" }}
                  title="View document content"
                >
                  <Icon name="search" size={13} color="var(--forest)" />
                  {doc.extractedText ? "View Extracted Text" : "View"}
                </button>
              )}

              {/* Only show download if a local file exists or an explicit cloud storage URL exists */}
              {(doc.file || doc.storageUrl) && (
                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  style={{ background: "none", border: "none", cursor: "pointer", padding: "0.25rem" }}
                  title="Download document"
                >
                  <Icon name="download" size={17} color="var(--forest)" />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDelete(doc.id)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#EF4444", padding: "0.25rem" }}
                title="Delete document"
              >
                <Icon name="close" size={16} color="#EF4444" />
              </button>
            </div>
          </div>
        ))}
      </Card>

      {/* Document Inspection & Extracted Text Modal */}
      {previewModalDoc && (
        <div
          className="modal-overlay"
          onClick={() => {
            setPreviewModalDoc(null);
            setCopiedText(false);
          }}
          style={{ zIndex: 9999 }}
        >
          <div
            className="modal-content"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: 800, width: "95%", padding: 0, overflow: "hidden", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
          >
            <div style={{ padding: "0.85rem 1.25rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 600, fontSize: "0.95rem", color: "var(--text-primary)" }}>{previewModalDoc.name}</span>
                <Badge label={previewModalDoc.type} color="bark" />
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{previewModalDoc.date}</span>
                {typeof previewModalDoc.confidence === "number" && (
                  <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "0.15rem 0.45rem", borderRadius: "6px", background: "#E8F5E3", color: "var(--forest)", border: "1px solid var(--sage)" }}>
                    {previewModalDoc.confidence}% OCR
                  </span>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                {previewModalDoc.previewUrl && (
                  <a
                    href={previewModalDoc.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline"
                    style={{ fontSize: "0.74rem", padding: "0.25rem 0.65rem", textDecoration: "none", display: "flex", alignItems: "center", gap: "0.3rem" }}
                  >
                    Open Original ↗
                  </a>
                )}
                <button
                  onClick={() => {
                    setPreviewModalDoc(null);
                    setCopiedText(false);
                  }}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem", padding: "0.2rem", color: "#666" }}
                  aria-label="Close modal"
                >
                  ✕
                </button>
              </div>
            </div>

            <div style={{ overflowY: "auto", padding: "1.25rem", background: "var(--parchment)", display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Optional Visual File Preview (if present) */}
              {previewModalDoc.previewUrl && (
                previewModalDoc.fileType === "application/pdf" || previewModalDoc.name.toLowerCase().endsWith(".pdf") ? (
                  <div style={{ height: "400px", border: "1px solid var(--border-color)", borderRadius: "8px", overflow: "hidden", background: "#fff" }}>
                    <iframe
                      src={previewModalDoc.previewUrl}
                      title={previewModalDoc.name}
                      style={{ width: "100%", height: "100%", border: "none" }}
                    />
                  </div>
                ) : (
                  <div style={{ display: "flex", justifyContent: "center", alignItems: "center", background: "#fff", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "0.75rem" }}>
                    <img
                      src={previewModalDoc.previewUrl}
                      alt={previewModalDoc.name}
                      style={{ maxWidth: "100%", maxHeight: "45vh", objectFit: "contain", borderRadius: "4px" }}
                    />
                  </div>
                )
              )}

              {/* Extracted Text Section */}
              {previewModalDoc.extractedText ? (
                <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "10px", padding: "1.25rem", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <Icon name="file" size={15} color="var(--forest)" />
                      <span style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--forest)", fontWeight: 700 }}>
                        Extracted Medical Text Content
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (previewModalDoc.extractedText) {
                          navigator.clipboard.writeText(previewModalDoc.extractedText);
                          setCopiedText(true);
                          setTimeout(() => setCopiedText(false), 2000);
                        }
                      }}
                      className="btn-outline"
                      style={{ fontSize: "0.72rem", padding: "0.25rem 0.6rem", display: "flex", alignItems: "center", gap: "0.3rem" }}
                    >
                      <Icon name="check" size={12} color={copiedText ? "var(--forest)" : "var(--text-muted)"} />
                      {copiedText ? "Copied!" : "Copy Text"}
                    </button>
                  </div>
                  <pre style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-primary)", whiteSpace: "pre-wrap", fontFamily: "'Inter', sans-serif", lineHeight: 1.6, maxHeight: "50vh", overflowY: "auto" }}>
                    {previewModalDoc.extractedText}
                  </pre>
                </div>
              ) : !previewModalDoc.previewUrl && (
                <div style={{ padding: "2.5rem 1.5rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem", background: "#fff", borderRadius: "10px", border: "1px solid var(--border-color)" }}>
                  No extracted text or file preview available for this historical record.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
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
            <div style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 600, color: "var(--text-primary)" }}>{auth.currentUser?.displayName || "Patient"}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginTop: "0.1rem" }}>{t("pt.pro.patientId")}: {auth.currentUser?.uid || "N/A"}</div>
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
function Timeline() {
  const patientId = auth.currentUser?.uid || "";

  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTimeline() {
      if (!patientId) {
        setEvents([]);
        setLoading(false);
        return;
      }
      try {
        const [records, prescriptions, appointments] =
          await Promise.all([
            getPatientMedicalRecords(patientId),
            getPatientPrescriptions(patientId),
            getPatientAppointments(patientId),
          ]);

        const timelineEvents = [
          ...records.map((record) => ({
            id: `record-${record.id}`,
            type: "Medical Record",
            title:
              record.title ||
              record.chiefComplaint ||
              "Medical Consultation",
            description:
              record.diagnosis ||
              record.medicalHistory ||
              record.notes ||
              "",
            date: record.visitDate,
            doctor: record.doctorName || "Doctor",
          })),

          ...prescriptions.map((prescription) => ({
            id: `prescription-${prescription.id}`,
            type: "Prescription",
            title: prescription.medicine || "Prescription",
            description:
              `${prescription.dosage || ""} ${
                prescription.frequency || ""
              } ${prescription.duration || ""}`.trim(),
            date: prescription.prescriptionDate,
            doctor: prescription.doctorName || "Doctor",
          })),

          ...appointments.map((appointment) => ({
            id: `appointment-${appointment.id}`,
            type: "Appointment",
            title: "OPD Appointment",
            description: appointment.status,
            date: appointment.appointmentDate,
            doctor:
              appointment.doctorName || "Doctor",
            time: appointment.appointmentTime,
          })),
        ];

        timelineEvents.sort(
          (a, b) =>
            new Date(b.date).getTime() -
            new Date(a.date).getTime()
        );

        setEvents(timelineEvents);
      } catch (error) {
        console.error(
          "Failed to load timeline:",
          error
        );
      } finally {
        setLoading(false);
      }
    }

    loadTimeline();
  }, []);

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Medical Timeline"
        sub="Your complete medical journey in chronological order"
      />

      <Card style={{ padding: "1.5rem" }}>
        {loading ? (
          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            Loading timeline...
          </div>
        ) : events.length === 0 ? (
          <div
            style={{
              padding: "2rem",
              textAlign: "center",
              color: "var(--text-muted)",
            }}
          >
            No medical events found.
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
            }}
          >
            {events.map((event, index) => (
              <div
                key={event.id}
                style={{
                  display: "flex",
                  gap: "1rem",
                  paddingBottom:
                    index === events.length - 1
                      ? 0
                      : "1.5rem",
                }}
              >
                {/* Timeline line */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    width: "20px",
                  }}
                >
                  <div
                    style={{
                      width: "12px",
                      height: "12px",
                      borderRadius: "50%",
                      background: "var(--forest)",
                      marginTop: "5px",
                      flexShrink: 0,
                    }}
                  />

                  {index !== events.length - 1 && (
                    <div
                      style={{
                        width: "2px",
                        flex: 1,
                        background:
                          "var(--border-color)",
                        marginTop: "4px",
                      }}
                    />
                  )}
                </div>

                {/* Event */}
                <div
                  style={{
                    flex: 1,
                    paddingBottom:
                      index === events.length - 1
                        ? 0
                        : "0.5rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent:
                        "space-between",
                      alignItems: "flex-start",
                      gap: "1rem",
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 600,
                          textTransform:
                            "uppercase",
                          letterSpacing: "0.05em",
                          color:
                            "var(--forest)",
                        }}
                      >
                        {event.type}
                      </span>

                      <h3
                        style={{
                          fontFamily:
                            "'Lora', serif",
                          fontSize: "1rem",
                          margin:
                            "0.25rem 0",
                          color:
                            "var(--text-primary)",
                        }}
                      >
                        {event.title}
                      </h3>

                      {event.description && (
                        <p
                          style={{
                            fontSize:
                              "0.8rem",
                            color:
                              "var(--text-secondary)",
                            margin: 0,
                            lineHeight: 1.5,
                          }}
                        >
                          {event.description}
                        </p>
                      )}

                      <p
                        style={{
                          fontSize:
                            "0.75rem",
                          color:
                            "var(--text-muted)",
                          marginTop:
                            "0.35rem",
                        }}
                      >
                        {event.doctor}
                        {event.time
                          ? ` · ${event.time}`
                          : ""}
                      </p>
                    </div>

                    <span
                      style={{
                        fontSize:
                          "0.72rem",
                        color:
                          "var(--text-muted)",
                        whiteSpace:
                          "nowrap",
                      }}
                    >
                      {event.date}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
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
    { id: "timeline", label: "Timeline", icon: "clock" },
    { id: "documents", label: t("nav.documentsLab"), icon: "upload" },
    { id: "profile", label: t("nav.abhaProfile"), icon: "user" },
    { id: "settings", label: t("nav.settings"), icon: "settings" },
  ];

  return (
<PortalLayout
  userLabel={auth.currentUser?.displayName || "Patient"}
  userSub={t("portal.patient") + " · " + (auth.currentUser?.uid || "N/A")}
  userInitials={(auth.currentUser?.displayName || "P")
    .split(" ")
    .map(name => name[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()}
  navItems={navItems}
  activeSection={section}
  onSelect={s => setSection(s as Section)}
  onLogout={onLogout}
>
      {section === "dashboard" && <Dashboard onGo={setSection} />}
      {section === "appointments" && <PatientAppointments />}
      {section === "records" && <MyRecords />}
      {section === "prescriptions" && <Prescriptions />}
      {section === "timeline" && <Timeline />}
      {section === "documents" && <Documents />}
      {section === "profile" && <AbhaProfile onViewRecords={() => setSection("records")} />}
      {section === "settings" && <PatientSettings onLogout={onLogout} />}
    </PortalLayout>
  );
}
