import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../../firebase";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import {
  RECORDS,
  PRESCRIPTIONS,
  APPOINTMENTS,
  DOCUMENTS,
} from "../../data/sampleData";

type Section =
  | "dashboard"
  | "appointments"
  | "records"
  | "prescriptions"
  | "documents"
  | "profile"
  | "settings";

interface PatientProfile {
  fullName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  city?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  emergencyRelationship?: string;
  abhaId?: string;
  patientId?: string;
}

interface Props {
  userName: string;
  onLogout: () => void;
  profile?: PatientProfile;
}

/* ─── Helpers ─── */

const Card = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) => (

  <div
    style={{
      background: "#fff",
      border: "1px solid var(--border-color)",
      borderRadius: "14px",
      ...style,
    }}
  >
    {children}
  </div>
);

const SectionHeader = ({
  title,
  sub,
}: {
  title: string;
  sub?: string;
}) => (

  <div style={{ marginBottom: "1.75rem" }}>
    <h1
      style={{
        fontFamily: "'Lora', serif",
        fontSize: "1.65rem",
        fontWeight: 600,
        color: "var(--text-primary)",
      }}
    >
      {title}
    </h1>


    {sub && (
      <p
        style={{
          color: "var(--text-muted)",
          fontSize: "0.875rem",
          marginTop: "0.25rem",
        }}
      >
        {sub}
      </p>
    )}


  </div>
);

const Badge = ({
  label,
  color,
}: {
  label: string;
  color: string;
}) => <span className={`badge badge-${color}`}>{label}</span>;

const getInitials = (name: string) => {
  const words = name.trim().split(/\s+/);

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

/* ─── Dashboard ─── */

function Dashboard({
  onGo,
  userName,
}: {
  onGo: (s: Section) => void;
  userName: string;
}) {
  const upcoming = APPOINTMENTS.filter(
    (a) =>
      a.patientId === "AYU-2026-00126" &&
      a.status === "Scheduled"
  );

  const recent = RECORDS.slice(0, 2);

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title={`Welcome back, ${userName}`}
        sub="Here's a summary of your health journey."
      />


      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        {[
          {
            label: "Health Records",
            value: RECORDS.length,
            icon: "file",
            color: "var(--forest)",
            action: () => onGo("records"),
          },
          {
            label: "Upcoming Appointments",
            value: upcoming.length,
            icon: "calendar",
            color: "var(--gold)",
            action: () => onGo("appointments"),
          },
          {
            label: "Documents on File",
            value: DOCUMENTS.length,
            icon: "upload",
            color: "var(--bark)",
            action: () => onGo("documents"),
          },
        ].map((s) => (
          <div
            key={s.label}
            onClick={s.action}
            style={{
              background: "#fff",
              border: "1px solid var(--border-color)",
              borderRadius: "14px",
              padding: "1.25rem",
              cursor: "pointer",
              transition: "all 0.2s",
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
                <Icon name={s.icon} size={18} color={s.color} />
              </div>

              <div
                style={{
                  fontFamily: "'Lora', serif",
                  fontSize: "1.6rem",
                  fontWeight: 700,
                  color: s.color,
                }}
              >
                {s.value}
              </div>
            </div>

            <div
              style={{
                fontSize: "0.82rem",
                color: "var(--text-secondary)",
                fontWeight: 500,
              }}
            >
              {s.label}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.5rem",
        }}
      >
        {/* Recent records */}
        <Card>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid var(--border-color)",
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
              Recent Records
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
              View all
            </button>
          </div>

          {recent.map((r) => (
            <div
              key={r.id}
              style={{
                padding: "1rem 1.5rem",
                borderBottom: "1px solid var(--border-color)",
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
                  background:
                    r.status === "ongoing"
                      ? "var(--gold)"
                      : "var(--sage)",
                  marginTop: "0.3rem",
                  flexShrink: 0,
                }}
              />

              <div>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    color: "var(--text-primary)",
                  }}
                >
                  {r.problem}
                </div>

                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                    marginTop: "0.15rem",
                  }}
                >
                  {r.date} · {r.doctor}
                </div>
              </div>
            </div>
          ))}
        </Card>

        {/* Upcoming appointments */}
        <Card>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid var(--border-color)",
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
              Upcoming Appointments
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
              Book new
            </button>
          </div>

          {upcoming.length === 0 && (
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

          {upcoming.map((a) => (
            <div
              key={a.id}
              style={{
                padding: "1rem 1.5rem",
                borderBottom: "1px solid var(--border-color)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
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
                    {a.type}
                  </div>

                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                      marginTop: "0.15rem",
                    }}
                  >
                    {a.date} at {a.time}
                  </div>

                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                      marginTop: "0.1rem",
                    }}
                  >
                    {a.doctor}
                  </div>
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
  const [selected, setSelected] = useState<
    (typeof RECORDS)[0] | null

  >(null);

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="My Health Records"
        sub="Click any record to view complete case history."
      />


      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        {RECORDS.map((rec) => (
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
                        ? "Ongoing"
                        : "Resolved"
                    }
                    color={
                      rec.status === "ongoing" ? "gold" : "green"
                    }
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
                  ].map((m) => (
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

              <Icon
                name="arrow-right"
                size={20}
                color="var(--sage)"
              />
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div
          className="modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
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
                      ? "Ongoing"
                      : "Resolved"
                  }
                  color={
                    selected.status === "ongoing"
                      ? "gold"
                      : "green"
                  }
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
                  {selected.id} · {selected.date} ·{" "}
                  {selected.doctor}
                </p>
              </div>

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

            <div
              style={{
                padding: "1.5rem 1.75rem",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "1.25rem",
              }}
            >
              {[
                ["When it started", selected.started],
                ["Location / Area", selected.location],
                ["Dosha Assessment", selected.dosha],
                ["Prakriti", selected.prakriti],
                ["Vikriti", selected.vikriti],
                ["Agni", selected.agni],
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
                  How it developed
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
                  Symptoms
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                  }}
                >
                  {selected.symptoms.map((s) => (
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
                  Diagnosis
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
                  Treatment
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
                  Diet & Lifestyle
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
              <Icon
                name="calendar"
                size={15}
                color="var(--forest)"
              />

              <span
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                }}
              >
                Follow-up:{" "}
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
  const [booked, setBooked] = useState(false);
  const myApts = APPOINTMENTS.filter(
    (a) => a.patientId === "AYU-2026-00126"
  );

  const slots = [
    "09:00 AM",
    "10:30 AM",
    "12:00 PM",
    "02:30 PM",
    "04:00 PM",
  ];

  const [selectedSlot, setSelectedSlot] = useState("");

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Appointments"
        sub="Book and manage your consultations."
      />


      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1.4fr",
          gap: "1.5rem",
        }}
      >
        {/* Book */}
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
              ? "Appointment Confirmed!"
              : "Book OPD Consultation"}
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

              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "0.875rem",
                  lineHeight: 1.6,
                }}
              >
                Your slot with Dr. Priya Sharma at{" "}
                <strong>{selectedSlot}</strong> is confirmed.
              </p>

              <button
                className="btn-outline"
                style={{ marginTop: "1rem", width: "100%" }}
                onClick={() => {
                  setBooked(false);
                  setSelectedSlot("");
                }}
              >
                Book Another Slot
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
                  defaultValue="2024-03-22"
                  style={{
                    width: "100%",
                    padding: "0.65rem 0.9rem",
                    border: "1.5px solid var(--border-color)",
                    borderRadius: "10px",
                    fontSize: "0.875rem",
                    color: "var(--text-primary)",
                    background: "#fff",
                  }}
                />
              </div>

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
                  Available OPD Slots
                </label>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.5rem",
                  }}
                >
                  {slots.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedSlot(s)}
                      style={{
                        padding: "0.5rem",
                        borderRadius: "8px",
                        border: `1.5px solid ${selectedSlot === s
                          ? "var(--forest)"
                          : "var(--border-color)"
                          }`,
                        background:
                          selectedSlot === s
                            ? "var(--forest)"
                            : "#fff",
                        color:
                          selectedSlot === s
                            ? "var(--cream)"
                            : "var(--text-secondary)",
                        fontSize: "0.8rem",
                        cursor: "pointer",
                        fontWeight:
                          selectedSlot === s ? 600 : 400,
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <button
                className="btn-primary"
                disabled={!selectedSlot}
                onClick={() => setBooked(true)}
                style={{
                  width: "100%",
                  justifyContent: "center",
                  opacity: selectedSlot ? 1 : 0.5,
                }}
              >
                Book Slot
              </button>
            </div>
          )}
        </Card>

        {/* History */}
        <Card>
          <div
            style={{
              padding: "1.25rem 1.5rem",
              borderBottom: "1px solid var(--border-color)",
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

          {myApts.map((a) => (
            <div
              key={a.id}
              style={{
                padding: "1rem 1.5rem",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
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
                  {a.type}
                </div>

                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                    marginTop: "0.15rem",
                  }}
                >
                  {a.date} at {a.time}
                </div>

                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                    marginTop: "0.1rem",
                  }}
                >
                  {a.doctor}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                  gap: "0.4rem",
                }}
              >
                <Badge
                  label={a.status}
                  color={
                    a.status === "Scheduled"
                      ? "sage"
                      : a.status === "Completed"
                        ? "green"
                        : "bark"
                  }
                />

                {a.status === "Scheduled" && (
                  <div
                    style={{
                      display: "flex",
                      gap: "0.4rem",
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
                      }}
                    >
                      Cancel
                    </button>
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
  const [detailOpen, setDetailOpen] = useState(false);
  const rx = PRESCRIPTIONS[0];

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Prescriptions"
        sub="Your prescribed treatments and medicines."
      />


      <Card style={{ overflow: "hidden" }}>
        <div
          style={{
            background: "var(--forest)",
            padding: "1.5rem 1.75rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.15rem",
                fontWeight: 600,
                color: "var(--cream)",
              }}
            >
              {rx.hospital}
            </div>

            <div
              style={{
                color: "rgba(247,242,232,0.55)",
                fontSize: "0.78rem",
                marginTop: "0.15rem",
              }}
            >
              {rx.hospitalAddress}
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <div
              style={{
                color: "var(--gold-light)",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              {rx.doctorName}
            </div>

            <div
              style={{
                color: "rgba(247,242,232,0.5)",
                fontSize: "0.72rem",
              }}
            >
              {rx.qualification}
            </div>

            <div
              style={{
                color: "rgba(247,242,232,0.4)",
                fontSize: "0.68rem",
              }}
            >
              Reg: {rx.registration}
            </div>
          </div>
        </div>

        <div style={{ padding: "1.5rem 1.75rem" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: "1rem",
              background: "var(--parchment)",
              borderRadius: "10px",
              padding: "1rem 1.25rem",
              marginBottom: "1.5rem",
            }}
          >
            {[
              ["Record ID", rx.id],
              [
                "Patient",
                rx.patientName + " (Age " + rx.age + ")",
              ],
              ["Patient ID", rx.patientId],
              ["Date", rx.date],
            ].map(([k, v]) => (
              <div key={k}>
                <div
                  style={{
                    fontSize: "0.65rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.07em",
                    color: "var(--text-muted)",
                    marginBottom: "0.2rem",
                  }}
                >
                  {k}
                </div>

                <div
                  style={{
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    fontSize: "0.82rem",
                  }}
                >
                  {v}
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              fontSize: "0.68rem",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--gold)",
              fontWeight: 600,
              marginBottom: "0.75rem",
            }}
          >
            Prescribed Medicines
          </div>

          <div
            style={{
              border: "1px solid var(--border-color)",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.845rem",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "var(--cream)",
                    borderBottom:
                      "1px solid var(--border-color)",
                  }}
                >
                  {[
                    "Medicine",
                    "Form",
                    "Dosage",
                    "Frequency",
                    "Duration",
                    "Timing",
                  ].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "0.65rem 0.9rem",
                        textAlign: "left",
                        fontWeight: 600,
                        color: "var(--text-secondary)",
                        fontSize: "0.72rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rx.medicines.map((m, i) => (
                  <tr
                    key={i}
                    style={{
                      borderBottom:
                        i < rx.medicines.length - 1
                          ? "1px solid var(--border-color)"
                          : "none",
                    }}
                  >
                    <td
                      style={{
                        padding: "0.85rem 0.9rem",
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      {m.name}
                    </td>

                    <td
                      style={{
                        padding: "0.85rem 0.9rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {m.form}
                    </td>

                    <td
                      style={{
                        padding: "0.85rem 0.9rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {m.dosage}
                    </td>

                    <td
                      style={{
                        padding: "0.85rem 0.9rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {m.frequency}
                    </td>

                    <td
                      style={{
                        padding: "0.85rem 0.9rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {m.duration}
                    </td>

                    <td
                      style={{
                        padding: "0.85rem 0.9rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {m.timing}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: "flex",
              gap: "1rem",
              marginTop: "1.25rem",
            }}
          >
            <button
              className="btn-primary"
              onClick={() => setDetailOpen(true)}
              style={{ fontSize: "0.85rem" }}
            >
              View Complete Details
            </button>

            <button
              className="btn-outline"
              style={{
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
              }}
            >
              <Icon
                name="printer"
                size={15}
                color="var(--forest)"
              />
              Print
            </button>
          </div>
        </div>
      </Card>

      {detailOpen && (
        <div
          className="modal-overlay"
          onClick={() => setDetailOpen(false)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 680 }}
          >
            <div
              style={{
                padding: "1.5rem 1.75rem",
                borderBottom:
                  "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: "'Lora', serif",
                    fontSize: "1.25rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  Complete Prescription Details
                </h2>

                <p
                  style={{
                    color: "var(--text-muted)",
                    fontSize: "0.78rem",
                    marginTop: "0.2rem",
                  }}
                >
                  {rx.id} · {rx.date}
                </p>
              </div>

              <button
                onClick={() => setDetailOpen(false)}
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

            <div style={{ padding: "1.5rem 1.75rem" }}>
              <div
                style={{
                  fontSize: "0.68rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--gold)",
                  fontWeight: 600,
                  marginBottom: "0.5rem",
                }}
              >
                Anupana (Adjuvants)
              </div>

              <div
                style={{
                  border: "1px solid var(--border-color)",
                  borderRadius: "10px",
                  overflow: "hidden",
                  marginBottom: "1.25rem",
                }}
              >
                {rx.medicines.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "0.65rem 1rem",
                      borderBottom:
                        i < rx.medicines.length - 1
                          ? "1px solid var(--border-color)"
                          : "none",
                      fontSize: "0.845rem",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      {m.name}
                    </span>

                    <span
                      style={{
                        color: "var(--text-secondary)",
                      }}
                    >
                      Anupana: {m.anupana}
                    </span>
                  </div>
                ))}
              </div>

              {[
                [
                  "Treatment Overview",
                  rx.detailInfo.overview,
                ],
                [
                  "Procedures & Application",
                  rx.detailInfo.procedure,
                ],
                [
                  "Contraindications",
                  rx.detailInfo.contraindications,
                ],
                ["Pathya (Suitable)", rx.detailInfo.pathya],
                ["Apathya (Avoid)", rx.detailInfo.apathya],
                ["Notes", rx.detailInfo.notes],
              ].map(([k, v]) => (
                <div key={k} style={{ marginBottom: "1.1rem" }}>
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
                      lineHeight: 1.65,
                    }}
                  >
                    {v}
                  </div>
                </div>
              ))}

              <div
                style={{
                  background: "var(--parchment)",
                  borderRadius: "10px",
                  padding: "0.875rem 1.25rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.6rem",
                }}
              >
                <Icon
                  name="calendar"
                  size={15}
                  color="var(--forest)"
                />

                <span
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                  }}
                >
                  Follow-up:{" "}
                  <strong style={{ color: "var(--forest)" }}>
                    {rx.detailInfo.followup}
                  </strong>
                </span>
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
  const [uploading, setUploading] = useState(false);

  return (
    <div style={{ padding: "2.5rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "1.75rem",
        }}
      >
        <SectionHeader
          title="Documents & Lab Reports"
          sub="Upload and manage your health documents."
        />


        <button
          className="btn-primary"
          style={{ fontSize: "0.85rem" }}
          onClick={() => setUploading(true)}
        >
          <Icon
            name="upload"
            size={15}
            color="var(--cream)"
          />
          Upload
        </button>
      </div>

      {uploading && (
        <Card
          style={{
            padding: "1.75rem",
            marginBottom: "1.5rem",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "1rem",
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
              Upload Document
            </h3>

            <button
              onClick={() => setUploading(false)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              <Icon
                name="close"
                size={18}
                color="var(--text-muted)"
              />
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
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
                Document Type
              </label>

              <select
                style={{
                  width: "100%",
                  padding: "0.65rem 0.9rem",
                  border: "1.5px solid var(--border-color)",
                  borderRadius: "10px",
                  fontSize: "0.875rem",
                  background: "#fff",
                  color: "var(--text-primary)",
                }}
              >
                <option>Lab Report</option>
                <option>Prescription</option>
                <option>Diagnostic Scan</option>
                <option>Clinical Prescription</option>
              </select>
            </div>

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
                Document Name
              </label>

              <input
                style={{
                  width: "100%",
                  padding: "0.65rem 0.9rem",
                  border: "1.5px solid var(--border-color)",
                  borderRadius: "10px",
                  fontSize: "0.875rem",
                  background: "#fff",
                  color: "var(--text-primary)",
                }}
                placeholder="e.g. Blood Report Mar 2024"
              />
            </div>
          </div>

          <div
            style={{
              border: "2px dashed var(--border-color)",
              borderRadius: "12px",
              padding: "2rem",
              textAlign: "center",
              cursor: "pointer",
            }}
          >
            <Icon
              name="upload"
              size={32}
              color="var(--text-muted)"
            />

            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.875rem",
                marginTop: "0.75rem",
              }}
            >
              Drop file here or click to browse
            </p>

            <p
              style={{
                color: "var(--border-color)",
                fontSize: "0.75rem",
                marginTop: "0.25rem",
              }}
            >
              PDF, JPG, PNG — max 10 MB
            </p>
          </div>

          <div
            style={{
              display: "flex",
              gap: "1rem",
              marginTop: "1rem",
            }}
          >
            <button
              className="btn-primary"
              style={{ fontSize: "0.85rem" }}
            >
              Upload Document
            </button>

            <button
              className="btn-outline"
              style={{ fontSize: "0.85rem" }}
              onClick={() => setUploading(false)}
            >
              Cancel
            </button>
          </div>
        </Card>
      )}

      <Card>
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid var(--border-color)",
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
            Uploaded Documents
          </h3>
        </div>

        {DOCUMENTS.map((doc, i) => (
          <div
            key={doc.id}
            style={{
              padding: "1rem 1.5rem",
              borderBottom:
                i < DOCUMENTS.length - 1
                  ? "1px solid var(--border-color)"
                  : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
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

              <div>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    color: "var(--text-primary)",
                  }}
                >
                  {doc.name}
                </div>

                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                    marginTop: "0.15rem",
                  }}
                >
                  {doc.id} · {doc.date} · {doc.size}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
              }}
            >
              <Badge label={doc.status} color="green" />
              <Badge label={doc.type} color="bark" />

              <button
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--forest)",
                }}
              >
                <Icon
                  name="download"
                  size={17}
                  color="var(--forest)"
                />
              </button>
            </div>
          </div>
        ))}
      </Card>
    </div>


  );
}

/* ─── ABHA Profile ─── */

function AbhaProfile({
  onViewRecords,
  userName,
  profile,
}: {
  onViewRecords: () => void;
  userName: string;
  profile?: PatientProfile;
}) {
  const initials = getInitials(userName);
  const [displayedProfile, setDisplayedProfile] = useState<PatientProfile>(profile || {});
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [editForm, setEditForm] = useState({
    fullName: displayedProfile?.fullName || userName || "",
    phone: displayedProfile?.phone || "",
    dateOfBirth: displayedProfile?.dateOfBirth || "",
    gender: displayedProfile?.gender || "",
    bloodGroup: displayedProfile?.bloodGroup || "",
    address: displayedProfile?.address || "",
    city: displayedProfile?.city || "",
    emergencyName: displayedProfile?.emergencyName || "",
    emergencyPhone: displayedProfile?.emergencyPhone || "",
    emergencyRelationship: displayedProfile?.emergencyRelationship || "",
  });

  useEffect(() => {
    setEditForm({
      fullName: displayedProfile?.fullName || userName || "",
      phone: displayedProfile?.phone || "",
      dateOfBirth: displayedProfile?.dateOfBirth || "",
      gender: displayedProfile?.gender || "",
      bloodGroup: displayedProfile?.bloodGroup || "",
      address: displayedProfile?.address || "",
      city: displayedProfile?.city || "",
      emergencyName: displayedProfile?.emergencyName || "",
      emergencyPhone: displayedProfile?.emergencyPhone || "",
      emergencyRelationship: displayedProfile?.emergencyRelationship || "",
    });
  }, [profile, userName]);

  useEffect(() => {
    setDisplayedProfile(profile || {});
  }, [profile]);

  const saveProfile = async () => {
    const user = auth.currentUser;
    if (!user) {
      setProfileMessage("You must be signed in to update your profile.");
      return;
    }

    setSaving(true);
    setProfileMessage("");

    try {
      await updateDoc(doc(db, "users", user.uid), {
        fullName: editForm.fullName.trim(),
        name: editForm.fullName.trim(),
        phone: editForm.phone.trim(),
        dateOfBirth: editForm.dateOfBirth,
        gender: editForm.gender,
        bloodGroup: editForm.bloodGroup,
        address: editForm.address.trim(),
        city: editForm.city.trim(),
        emergencyName: editForm.emergencyName.trim(),
        emergencyPhone: editForm.emergencyPhone.trim(),
        emergencyRelationship: editForm.emergencyRelationship.trim(),
        updatedAt: serverTimestamp(),
      });

      setDisplayedProfile((current) => ({ ...current, ...editForm }));
      setEditing(false);
      setProfileMessage("Profile updated successfully.");
    } catch (error) {
      console.error("Error updating profile:", error);
      setProfileMessage("Unable to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof typeof editForm, value: string) => {
    setEditForm((current) => ({ ...current, [field]: value }));
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Not provided";


    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return dateString;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });


  };

  const calculateAge = (dateString?: string) => {
    if (!dateString) return "Not provided";


    const birthDate = new Date(dateString);

    if (Number.isNaN(birthDate.getTime())) return "Not provided";

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return `${age} years`;


  };

  const personalInformation = [
    ["Date of Birth", formatDate(displayedProfile?.dateOfBirth)],
    ["Age", calculateAge(displayedProfile?.dateOfBirth)],
    ["Gender", displayedProfile?.gender || "Not provided"],
    ["Blood Group", displayedProfile?.bloodGroup || "Not provided"],
    ["Phone", displayedProfile?.phone || "Not provided"],
    ["Email", displayedProfile?.email || "Not provided"],
    ["Address", displayedProfile?.address || "Not provided"],
    ["City", displayedProfile?.city || "Not provided"],
  ];

  return (
    <div style={{ padding: "2.5rem", maxWidth: 680 }}>
      <SectionHeader
        title="ABHA & Profile"
        sub="Ayushman Bharat Health Account and your personal information."
      />


      {/* ABHA card */}
      <div
        style={{
          background:
            "linear-gradient(135deg, var(--forest) 0%, var(--forest-light) 100%)",
          borderRadius: "18px",
          padding: "1.75rem 2rem",
          marginBottom: "1.5rem",
          color: "var(--cream)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "1.25rem",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "0.68rem",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: "rgba(247,242,232,0.55)",
                marginBottom: "0.25rem",
              }}
            >
              ABHA ID
            </div>

            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: "1.2rem",
                fontWeight: 700,
                color: "var(--gold-light)",
                letterSpacing: "0.1em",
              }}
            >
              43-1234-5678-9012
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Badge label="Linked" color="sage" />
            <Badge label="AIIA Verified" color="gold" />
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: "1rem",
          }}
        >
          {[
            ["ABHA Sync", "Operational"],
            ["Consent Engine", "Active"],
            ["Health Index", "Enabled"],
          ].map(([k, v]) => (
            <div key={k}>
              <div
                style={{
                  fontSize: "0.65rem",
                  color: "rgba(247,242,232,0.45)",
                  marginBottom: "0.2rem",
                }}
              >
                {k}
              </div>

              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  color: "rgba(247,242,232,0.85)",
                }}
              >
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Personal info */}
      <Card
        style={{
          padding: "1.5rem 1.75rem",
          marginBottom: "1.25rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            marginBottom: "1.5rem",
            paddingBottom: "1.25rem",
            borderBottom: "1px solid var(--border-color)",
          }}
        >
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: "50%",
              background: "var(--forest)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.4rem",
                fontWeight: 700,
                color: "var(--cream)",
              }}
            >
              {initials}
            </span>
          </div>

          <div>
            <div
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.2rem",
                fontWeight: 600,
                color: "var(--text-primary)",
              }}
            >
              {userName}
            </div>

            <div
              style={{
                color: "var(--text-muted)",
                fontSize: "0.82rem",
                marginTop: "0.1rem",
              }}
            >
              AYU-2026-00126
            </div>

            <Badge label="Active Patient" color="sage" />
          </div>
        </div>

        <div
          style={{
            fontSize: "0.68rem",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            color: "var(--gold)",
            fontWeight: 600,
            marginBottom: "1rem",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "1rem",
            }}
          >
            <span>Personal & Contact Information</span>
            <button
              type="button"
              onClick={() => {
                setProfileMessage("");
                setEditing(true);
              }}
              className="btn-outline"
              style={{ padding: "0.55rem 1rem", fontSize: "0.8rem" }}
            >
              Edit Profile
            </button>
          </div>
        </div>

        {profileMessage && (
          <div
            style={{
              background: "var(--parchment)",
              color: "var(--forest)",
              borderRadius: "8px",
              padding: "0.7rem 0.9rem",
              marginBottom: "1rem",
              fontSize: "0.82rem",
            }}
          >
            {profileMessage}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "0.85rem",
          }}
        >
          {personalInformation.map(([k, v]) => (
            <div key={k}>
              <div
                style={{
                  fontSize: "0.68rem",
                  color: "var(--text-muted)",
                  marginBottom: "0.15rem",
                }}
              >
                {k}
              </div>

              <div
                style={{
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  fontSize: "0.85rem",
                }}
              >
                {k === "Email" ? v : v}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Medical history — clickable to records */}
      <div
        className="record-card"
        onClick={onViewRecords}
        style={{ cursor: "pointer" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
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
              Medical & Clinical History
            </div>

            <div
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1rem",
                fontWeight: 600,
                color: "var(--text-primary)",
                marginBottom: "0.4rem",
              }}
            >
              3 Health Records on File
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.4rem",
                flexWrap: "wrap",
              }}
            >
              {RECORDS.map((r) => (
                <Badge
                  key={r.id}
                  label={r.problem}
                  color="bark"
                />
              ))}
            </div>
          </div>

          <Icon
            name="arrow-right"
            size={22}
            color="var(--forest)"
          />
        </div>

        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.78rem",
            marginTop: "0.6rem",
          }}
        >
          Click to view complete health records →
        </p>
      </div>

      {/* Prakriti */}
      <Card
        style={{
          padding: "1.5rem 1.75rem",
          marginTop: "1.25rem",
        }}
      >
        <div
          style={{
            fontSize: "0.68rem",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            color: "var(--gold)",
            fontWeight: 600,
            marginBottom: "1rem",
          }}
        >
          Ayurvedic Constitution (Prakriti)
        </div>

        <div
          style={{
            display: "flex",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          {[
            ["Vata", 55, "var(--bark)"],
            ["Pitta", 30, "var(--forest)"],
            ["Kapha", 15, "var(--sage)"],
          ].map(([d, pct, col]) => (
            <div
              key={d as string}
              style={{ flex: 1, minWidth: 120 }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "0.3rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  {d}
                </span>

                <span
                  style={{
                    fontSize: "0.72rem",
                    color: "var(--text-muted)",
                  }}
                >
                  {pct}%
                </span>
              </div>

              <div
                style={{
                  height: 6,
                  background: "var(--cream-dark)",
                  borderRadius: 3,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: col as string,
                    borderRadius: 3,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ABHA features */}
      <Card
        style={{
          padding: "1.5rem 1.75rem",
          marginTop: "1.25rem",
        }}
      >
        <div
          style={{
            fontSize: "0.68rem",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            color: "var(--gold)",
            fontWeight: 600,
            marginBottom: "1rem",
          }}
        >
          ABHA Health Data Sharing
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          {[
            [
              "ABHA Health Data Sharing Authorization",
              "Authorized",
            ],
            [
              "ABHA Consent Engine",
              "Active — 2 consents given",
            ],
            ["Digital Health Index", "Profile 82% complete"],
          ].map(([k, v]) => (
            <div
              key={k}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.75rem 0",
                borderBottom: "1px solid var(--border-color)",
              }}
            >
              <span
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-primary)",
                }}
              >
                {k}
              </span>

              <Badge label={v as string} color="green" />
            </div>
          ))}
        </div>
      </Card>

      {editing && (
        <div
          className="modal-overlay"
          onClick={() => !saving && setEditing(false)}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{ maxWidth: 680 }}
          >
            <div
              style={{
                padding: "1.25rem 1.5rem",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2
                style={{
                  fontFamily: "'Lora', serif",
                  fontSize: "1.25rem",
                  color: "var(--text-primary)",
                }}
              >
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => !saving && setEditing(false)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "1.4rem",
                  cursor: saving ? "not-allowed" : "pointer",
                  color: "var(--text-muted)",
                }}
              >
                ×
              </button>
            </div>

            <div
              style={{
                padding: "1.5rem",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "1rem",
              }}
            >
              {[
                ["fullName", "Full Name", "text"],
                ["phone", "Phone", "tel"],
                ["dateOfBirth", "Date of Birth", "date"],
                ["gender", "Gender", "text"],
                ["bloodGroup", "Blood Group", "text"],
                ["city", "City", "text"],
                ["emergencyName", "Emergency Contact Name", "text"],
                ["emergencyPhone", "Emergency Contact Phone", "tel"],
                ["emergencyRelationship", "Emergency Relationship", "text"],
              ].map(([field, label, type]) => (
                <label
                  key={field}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.35rem",
                    fontSize: "0.78rem",
                    color: "var(--text-secondary)",
                    fontWeight: 600,
                  }}
                >
                  {label}
                  <input
                    type={type}
                    value={editForm[field as keyof typeof editForm]}
                    onChange={(event) =>
                      updateField(field as keyof typeof editForm, event.target.value)
                    }
                    style={{
                      width: "100%",
                      padding: "0.7rem 0.8rem",
                      border: "1px solid var(--border-color)",
                      borderRadius: "8px",
                      fontSize: "0.85rem",
                      color: "var(--text-primary)",
                      background: "#fff",
                    }}
                  />
                </label>
              ))}

              <label
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.35rem",
                  fontSize: "0.78rem",
                  color: "var(--text-secondary)",
                  fontWeight: 600,
                }}
              >
                Address
                <textarea
                  value={editForm.address}
                  onChange={(event) => updateField("address", event.target.value)}
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "0.7rem 0.8rem",
                    border: "1px solid var(--border-color)",
                    borderRadius: "8px",
                    fontSize: "0.85rem",
                    color: "var(--text-primary)",
                    background: "#fff",
                    resize: "vertical",
                  }}
                />
              </label>
            </div>

            <div
              style={{
                padding: "1rem 1.5rem",
                borderTop: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "flex-end",
                gap: "0.75rem",
              }}
            >
              <button
                type="button"
                className="btn-outline"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={saveProfile}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>


  );
}

/* ─── Settings ─── */

function PatientSettings() {
  return (
    <div style={{ padding: "2.5rem", maxWidth: 560 }}>
      <SectionHeader title="Settings" />


      {[
        {
          section: "Account",
          items: [
            "Change Password",
            "Email Notifications",
            "SMS Alerts",
          ],
        },
        {
          section: "Privacy & Data",
          items: [
            "ABHA Data Sharing Preferences",
            "Download My Data",
            "Delete Account",
          ],
        },
        {
          section: "Support",
          items: ["Help Center", "Reset Demo Records"],
        },
      ].map((g) => (
        <Card
          key={g.section}
          style={{
            marginBottom: "1.25rem",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "1rem 1.5rem",
              borderBottom: "1px solid var(--border-color)",
              fontSize: "0.68rem",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--gold)",
              fontWeight: 600,
            }}
          >
            {g.section}
          </div>

          {g.items.map((item, i) => (
            <div
              key={item}
              style={{
                padding: "0.875rem 1.5rem",
                borderBottom:
                  i < g.items.length - 1
                    ? "1px solid var(--border-color)"
                    : "none",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                cursor: "pointer",
              }}
            >
              <span
                style={{
                  fontSize: "0.875rem",
                  color: "var(--text-primary)",
                }}
              >
                {item}
              </span>

              <Icon
                name="chevron-right"
                size={16}
                color="var(--text-muted)"
              />
            </div>
          ))}
        </Card>
      ))}
    </div>


  );
}

/* ─── Firebase Medical Case Manager ─── */

interface MedicalCase {
  id: string;
  patientId: string;
  patientName: string;
  title: string;
  complaint: string;
  symptoms: string;
  medicalHistory: string;
  medications: string;
  allergies: string;
  notes: string;
  createdAt?: any;
}

type MedicalCaseForm = {
  title: string;
  complaint: string;
  symptoms: string;
  medicalHistory: string;
  medications: string;
  allergies: string;
  notes: string;
};

const emptyCaseForm: MedicalCaseForm = {
  title: "",
  complaint: "",
  symptoms: "",
  medicalHistory: "",
  medications: "",
  allergies: "",
  notes: "",
};

function CaseManager({ patientName }: { patientName: string }) {
  const [showForm, setShowForm] = useState(false);
  const [cases, setCases] = useState<MedicalCase[]>([]);
  const [selectedCase, setSelectedCase] = useState<MedicalCase | null>(null);

  const [form, setForm] = useState<MedicalCaseForm>(emptyCaseForm);

  const [editingCaseId, setEditingCaseId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">(
    "success"
  );

  /*
  
  - Convert Firestore timestamp into a readable date.
  - Handles both Firestore Timestamp objects and normal dates.
    */
  const formatDate = (createdAt: any) => {
    if (!createdAt) {
      return "Date not available";
    }


    try {



      const date = createdAt?.toDate
        ? createdAt.toDate()
        : new Date(createdAt);

      if (Number.isNaN(date.getTime())) {
        return "Date not available";
      }

      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "Date not available";
    }


  };

  /*
  
  - Display a temporary success or error message.
    */
  const showMessage = (
    text: string,
    type: "success" | "error" = "success"
  ) => {
    setMessage(text);
    setMessageType(type);


    window.setTimeout(() => {



      setMessage("");
    }, 4000);


  };

  /*
  
  - Load only the cases belonging to the currently signed-in user.
    */
  const loadCases = async () => {
    const user = auth.currentUser;


    if (!user) {



      setCases([]);
      setLoading(false);
      showMessage("Please sign in again to view your medical records.", "error");
      return;
    }

    setLoading(true);

    try {
      const casesQuery = query(
        collection(db, "medicalCases"),
        where("patientId", "==", user.uid),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(casesQuery);

      const loadedCases = snapshot.docs.map(
        (item) =>
          ({
            id: item.id,
            ...item.data(),
          }) as MedicalCase
      );

      setCases(loadedCases);
    } catch (error) {
      console.error("Error loading medical cases:", error);

      /*
       * If the ordered query requires a Firestore index,
       * retry without orderBy.
       */
      try {
        const fallbackQuery = query(
          collection(db, "medicalCases"),
          where("patientId", "==", user.uid)
        );

        const snapshot = await getDocs(fallbackQuery);

        const loadedCases = snapshot.docs.map(
          (item) =>
            ({
              id: item.id,
              ...item.data(),
            }) as MedicalCase
        );

        // Sort locally if createdAt is available.
        loadedCases.sort((a, b) => {
          const dateA = a.createdAt?.toMillis
            ? a.createdAt.toMillis()
            : 0;

          const dateB = b.createdAt?.toMillis
            ? b.createdAt.toMillis()
            : 0;

          return dateB - dateA;
        });

        setCases(loadedCases);
      } catch (fallbackError) {
        console.error("Fallback loading error:", fallbackError);
        showMessage(
          "Unable to load your medical cases. Please try again.",
          "error"
        );
      }
    } finally {
      setLoading(false);
    }


  };

  useEffect(() => {
    loadCases();
  }, []);

  /*
  
  - Update one form field.
    */
  const updateField = (
    field: keyof MedicalCaseForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /*
  
  - Open a blank form for creating a new case.
    */
  const openCreateForm = () => {
    setEditingCaseId(null);
    setForm(emptyCaseForm);
    setMessage("");
    setShowForm(true);
  };

  /*
  
  - Open the form with existing data for editing.
    */
  const openEditForm = (medicalCase: MedicalCase) => {
    setEditingCaseId(medicalCase.id);


    setForm({



      title: medicalCase.title || "",
      complaint: medicalCase.complaint || "",
      symptoms: medicalCase.symptoms || "",
      medicalHistory: medicalCase.medicalHistory || "",
      medications: medicalCase.medications || "",
      allergies: medicalCase.allergies || "",
      notes: medicalCase.notes || "",
    });

    setSelectedCase(null);
    setMessage("");
    setShowForm(true);


  };

  /*
  
  - Close the form and reset its state.
    */
  const closeForm = () => {
    setShowForm(false);
    setEditingCaseId(null);
    setForm(emptyCaseForm);
  };

  /*
  
  - Create a new case or update an existing case.
    */
  const saveCase = async (event: React.FormEvent) => {
    event.preventDefault();


    const user = auth.currentUser;



    if (!user) {
      showMessage(
        "Please log in again before saving a medical case.",
        "error"
      );
      return;
    }

    if (!form.title.trim() || !form.complaint.trim()) {
      showMessage(
        "Please enter a case title and main complaint.",
        "error"
      );
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      /*
       * Use the best available patient name.
       *
       * Priority:
       * 1. Firebase displayName
       * 2. Name passed from the portal
       * 3. Email prefix
       * 4. Patient
       */
      const resolvedPatientName =
        user.displayName ||
        (patientName && patientName !== "Patient"
          ? patientName
          : "") ||
        user.email?.split("@")[0] ||
        "Patient";

      const caseData = {
        patientId: user.uid,
        patientName: resolvedPatientName,
        ...form,
      };

      if (editingCaseId) {
        /*
         * Update existing medical case.
         */
        await updateDoc(
          doc(db, "medicalCases", editingCaseId),
          caseData
        );

        showMessage("Medical case updated successfully.");
      } else {
        /*
         * Create new medical case.
         */
        await addDoc(collection(db, "medicalCases"), {
          ...caseData,
          createdAt: serverTimestamp(),
        });

        showMessage("Medical case saved successfully.");
      }

      closeForm();
      await loadCases();
    } catch (error) {
      console.error("Error saving medical case:", error);

      showMessage(
        "Unable to save the medical case. Please try again.",
        "error"
      );
    } finally {
      setSaving(false);
    }


  };

  /*
  
  - Delete a medical case after confirmation.
    */
  const deleteCase = async (medicalCase: MedicalCase) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${medicalCase.title}"? This action cannot be undone.`
    );


    if (!confirmed) {



      return;
    }

    const user = auth.currentUser;

    if (!user) {
      showMessage(
        "Please log in again before deleting a case.",
        "error"
      );
      return;
    }

    /*
     * Extra client-side protection.
     * Firestore rules must also enforce ownership.
     */
    if (medicalCase.patientId !== user.uid) {
      showMessage(
        "You are not allowed to delete this medical case.",
        "error"
      );
      return;
    }

    setDeletingId(medicalCase.id);

    try {
      await deleteDoc(doc(db, "medicalCases", medicalCase.id));

      if (selectedCase?.id === medicalCase.id) {
        setSelectedCase(null);
      }

      showMessage("Medical case deleted successfully.");
      await loadCases();
    } catch (error) {
      console.error("Error deleting medical case:", error);

      showMessage(
        "Unable to delete the medical case. Please try again.",
        "error"
      );
    } finally {
      setDeletingId(null);
    }


  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.7rem 0.85rem",
    border: "1.5px solid var(--border-color)",
    borderRadius: "10px",
    fontSize: "0.875rem",
    color: "var(--text-primary)",
    background: "#fff",
    boxSizing: "border-box",
    fontFamily: "inherit",
  };

  /*
  
  - Search by title, complaint, symptoms, or medical history.
    */
  const filteredCases = cases.filter((medicalCase) => {
    const searchableText = [
      medicalCase.title,
      medicalCase.complaint,
      medicalCase.symptoms,
      medicalCase.medicalHistory,
      medicalCase.medications,
      medicalCase.allergies,
      medicalCase.notes,
    ]
      .join(" ")
      .toLowerCase();


    return searchableText.includes(searchTerm.toLowerCase());


  });

  return (
    <div style={{ padding: "2.5rem" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <SectionHeader
          title="My Health Records"
          sub="Create, view, and manage your personal medical case records."
        />


        <button
          className="btn-primary"
          onClick={showForm ? closeForm : openCreateForm}
        >
          <Icon
            name={showForm ? "close" : "plus"}
            size={15}
            color="var(--cream)"
          />
          {showForm ? "Close Form" : "Create Case"}
        </button>
      </div>

      {/* Success/error message */}
      {message && (
        <div
          style={{
            background:
              messageType === "error"
                ? "#FDECEC"
                : "var(--parchment)",
            color:
              messageType === "error"
                ? "#A33A3A"
                : "var(--forest)",
            padding: "0.85rem 1rem",
            borderRadius: "10px",
            marginBottom: "1rem",
            fontSize: "0.875rem",
          }}
        >
          {message}
        </div>
      )}

      {/* Create/Edit form */}
      {showForm && (
        <Card
          style={{
            padding: "1.5rem",
            marginBottom: "1.5rem",
          }}
        >
          <h3
            style={{
              fontFamily: "'Lora', serif",
              marginBottom: "1rem",
              color: "var(--text-primary)",
            }}
          >
            {editingCaseId
              ? "Edit Medical Case"
              : "Create a Medical Case"}
          </h3>

          <form onSubmit={saveCase}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "1rem",
              }}
            >
              {[
                ["title", "Case Title", "e.g. Fever and fatigue"],
                [
                  "complaint",
                  "Main Complaint",
                  "What is the main health concern?",
                ],
                [
                  "symptoms",
                  "Symptoms",
                  "List symptoms separated by commas",
                ],
                [
                  "medicalHistory",
                  "Previous Medical History",
                  "Previous illnesses, surgeries, etc.",
                ],
                [
                  "medications",
                  "Current Medications",
                  "Medicines currently being taken",
                ],
                [
                  "allergies",
                  "Allergies",
                  "Known medicine or food allergies",
                ],
              ].map(([field, label, placeholder]) => (
                <div key={field}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      marginBottom: "0.35rem",
                      textTransform: "uppercase",
                    }}
                  >
                    {label}
                  </label>

                  <input
                    required={
                      field === "title" || field === "complaint"
                    }
                    value={form[field as keyof MedicalCaseForm]}
                    onChange={(event) =>
                      updateField(
                        field as keyof MedicalCaseForm,
                        event.target.value
                      )
                    }
                    placeholder={placeholder}
                    style={inputStyle}
                  />
                </div>
              ))}
            </div>

            <div style={{ marginTop: "1rem" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                  marginBottom: "0.35rem",
                  textTransform: "uppercase",
                }}
              >
                Additional Notes
              </label>

              <textarea
                value={form.notes}
                onChange={(event) =>
                  updateField("notes", event.target.value)
                }
                placeholder="Any additional information"
                rows={4}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.75rem",
                marginTop: "1rem",
              }}
            >
              <button
                type="submit"
                className="btn-primary"
                disabled={saving}
              >
                {saving
                  ? editingCaseId
                    ? "Updating..."
                    : "Saving..."
                  : editingCaseId
                    ? "Update Medical Case"
                    : "Save Medical Case"}
              </button>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                style={{
                  padding: "0.7rem 1rem",
                  borderRadius: "10px",
                  border: "1px solid var(--border-color)",
                  background: "#fff",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Search bar */}
      <div
        style={{
          display: "flex",
          gap: "0.75rem",
          marginBottom: "1.25rem",
        }}
      >
        <input
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search your medical cases..."
          style={{
            ...inputStyle,
            maxWidth: "420px",
          }}
        />

        {searchTerm && (
          <button
            onClick={() => setSearchTerm("")}
            style={{
              padding: "0.7rem 1rem",
              borderRadius: "10px",
              border: "1px solid var(--border-color)",
              background: "#fff",
              color: "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Saved cases */}
      <Card>
        <div
          style={{
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid var(--border-color)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h3
            style={{
              fontFamily: "'Lora', serif",
              color: "var(--text-primary)",
            }}
          >
            Saved Cases
          </h3>

          <span
            style={{
              fontSize: "0.8rem",
              color: "var(--text-muted)",
            }}
          >
            {filteredCases.length}{" "}
            {filteredCases.length === 1 ? "case" : "cases"}
          </span>
        </div>

        {loading ? (
          <div
            style={{
              padding: "1.5rem",
              color: "var(--text-muted)",
            }}
          >
            Loading your cases...
          </div>
        ) : filteredCases.length === 0 ? (
          <div
            style={{
              padding: "2rem 1.5rem",
              color: "var(--text-muted)",
              textAlign: "center",
            }}
          >
            {searchTerm
              ? "No cases match your search."
              : "No saved cases yet. Click “Create Case” to add your first medical case."}
          </div>
        ) : (
          filteredCases.map((medicalCase) => (
            <div
              key={medicalCase.id}
              style={{
                padding: "1.25rem 1.5rem",
                borderBottom: "1px solid var(--border-color)",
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
                <div
                  style={{
                    flex: 1,
                    cursor: "pointer",
                  }}
                  onClick={() => setSelectedCase(medicalCase)}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: "var(--text-primary)",
                      fontSize: "1rem",
                    }}
                  >
                    {medicalCase.title}
                  </div>

                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--text-secondary)",
                      marginTop: "0.35rem",
                    }}
                  >
                    {medicalCase.complaint}
                  </div>

                  {medicalCase.symptoms && (
                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "var(--text-muted)",
                        marginTop: "0.35rem",
                      }}
                    >
                      Symptoms: {medicalCase.symptoms}
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--text-muted)",
                      marginTop: "0.5rem",
                    }}
                  >
                    Created: {formatDate(medicalCase.createdAt)}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "0.5rem",
                    flexShrink: 0,
                  }}
                >
                  <button
                    onClick={() => setSelectedCase(medicalCase)}
                    style={{
                      padding: "0.45rem 0.7rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)",
                      background: "#fff",
                      color: "var(--forest)",
                      cursor: "pointer",
                      fontSize: "0.78rem",
                    }}
                  >
                    View
                  </button>

                  <button
                    onClick={() => openEditForm(medicalCase)}
                    style={{
                      padding: "0.45rem 0.7rem",
                      borderRadius: "8px",
                      border: "1px solid var(--border-color)",
                      background: "#fff",
                      color: "var(--forest)",
                      cursor: "pointer",
                      fontSize: "0.78rem",
                    }}
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => deleteCase(medicalCase)}
                    disabled={deletingId === medicalCase.id}
                    style={{
                      padding: "0.45rem 0.7rem",
                      borderRadius: "8px",
                      border: "1px solid #E7BABA",
                      background: "#FFF7F7",
                      color: "#A33A3A",
                      cursor:
                        deletingId === medicalCase.id
                          ? "not-allowed"
                          : "pointer",
                      fontSize: "0.78rem",
                    }}
                  >
                    {deletingId === medicalCase.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </Card>

      {/* Detailed case modal */}
      {selectedCase && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedCase(null)}
        >
          <div
            className="modal-content"
            onClick={(event) => event.stopPropagation()}
            style={{
              maxWidth: 700,
              maxHeight: "85vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                padding: "1.5rem 1.75rem",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "1rem",
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: "'Lora', serif",
                    fontSize: "1.3rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  {selectedCase.title}
                </h2>

                <p
                  style={{
                    color: "var(--text-muted)",
                    fontSize: "0.78rem",
                    marginTop: "0.3rem",
                  }}
                >
                  Created: {formatDate(selectedCase.createdAt)}
                </p>
              </div>

              <button
                onClick={() => setSelectedCase(null)}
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

            <div
              style={{
                padding: "1.5rem 1.75rem",
                display: "flex",
                flexDirection: "column",
                gap: "1.2rem",
              }}
            >
              {[
                ["Main Complaint", selectedCase.complaint],
                ["Symptoms", selectedCase.symptoms],
                ["Previous Medical History", selectedCase.medicalHistory],
                ["Current Medications", selectedCase.medications],
                ["Allergies", selectedCase.allergies],
                ["Additional Notes", selectedCase.notes],
              ].map(([label, value]) => (
                <div key={label}>
                  <div
                    style={{
                      fontSize: "0.68rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: "var(--gold)",
                      fontWeight: 600,
                      marginBottom: "0.3rem",
                    }}
                  >
                    {label}
                  </div>

                  <div
                    style={{
                      color: value
                        ? "var(--text-primary)"
                        : "var(--text-muted)",
                      fontSize: "0.875rem",
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {value || "Not provided"}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                padding: "1rem 1.75rem",
                borderTop: "1px solid var(--border-color)",
                display: "flex",
                justifyContent: "flex-end",
                gap: "0.75rem",
              }}
            >
              <button
                onClick={() => openEditForm(selectedCase)}
                className="btn-primary"
              >
                Edit Case
              </button>

              <button
                onClick={() => deleteCase(selectedCase)}
                style={{
                  padding: "0.7rem 1rem",
                  borderRadius: "10px",
                  border: "1px solid #E7BABA",
                  background: "#FFF7F7",
                  color: "#A33A3A",
                  cursor: "pointer",
                }}
              >
                Delete Case
              </button>
            </div>
          </div>
        </div>
      )}
    </div>


  );
}
/* ─── Portal Root ─── */

export default function PatientPortal({
  userName,
  profile,
  onLogout,
}: Props) {
  const [section, setSection] =
    useState<Section>("dashboard");

  const displayName = profile?.fullName || userName || "Patient";
  const userInitials = getInitials(displayName);

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: "home",
    },
    {
      id: "appointments",
      label: "Appointments",
      icon: "calendar",
    },
    {
      id: "records",
      label: "My Records",
      icon: "file",
    },
    {
      id: "prescriptions",
      label: "Prescriptions",
      icon: "pill",
    },
    {
      id: "documents",
      label: "Documents & Lab",
      icon: "upload",
    },
    {
      id: "profile",
      label: "ABHA & Profile",
      icon: "user",
    },
    {
      id: "settings",
      label: "Settings",
      icon: "settings",
    },
  ];

  return (
    <PortalLayout
      userLabel={displayName}
      userSub={`Patient · ${profile?.patientId || "ID not assigned"}`}
      userInitials={userInitials}
      navItems={navItems}
      activeSection={section}
      onSelect={(s) => setSection(s as Section)}
      onLogout={onLogout}
    >
      {section === "dashboard" && (
        <Dashboard
          userName={displayName}
          onGo={setSection}
        />
      )}


      {section === "appointments" && <PatientAppointments />}

      {section === "records" && <CaseManager patientName={displayName} />}

      {section === "prescriptions" && <Prescriptions />}

      {section === "documents" && <Documents />}

      {section === "profile" && (
        <AbhaProfile
          userName={displayName}
          profile={profile}
          onViewRecords={() => setSection("records")}
        />
      )}

      {section === "settings" && <PatientSettings />}
    </PortalLayout>


  );
}
