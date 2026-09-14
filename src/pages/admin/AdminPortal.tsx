import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import {
  DOCTOR_PATIENTS,
  AUDIT_LOGS,
} from "../../data/sampleData";

import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../../firebase";

type Section =
  | "overview"
  | "patients"
  | "doctors"
  | "verification"
  | "security"
  | "settings";

interface Props {
  onLogout: () => void;
}

/* =========================================================
   FIRESTORE TYPES
========================================================= */

interface FirestoreUser {
  id: string;
  uid?: string;
  role?: string;
  fullName?: string;
  name?: string;
  email?: string;
  phone?: string;
  status?: string;
  verificationStatus?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  [key: string]: unknown;
}

interface FirestoreDoctor extends FirestoreUser {
  specialization?: string;
  registrationNumber?: string;
  experience?: string;
  clinicName?: string;
  clinicAddress?: string;
  qualification?: string;
  institution?: string;
  gender?: string;
  dateOfBirth?: string;
  address?: string;
}

/* =========================================================
   COMMON STYLES
========================================================= */

const cardStyle: CSSProperties = {
  background: "#fff",
  border: "1px solid var(--border-color)",
  borderRadius: "14px",
};

const Card = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) => {
  return (
    <div style={{ ...cardStyle, ...style }}>
      {children}
    </div>
  );
};

const Badge = ({
  label,
  color,
}: {
  label: string;
  color: "green" | "gold" | "bark" | "red";
}) => {
  const colors: Record<
    "green" | "gold" | "bark" | "red",
    CSSProperties
  > = {
    green: {
      background: "#DCFCE7",
      color: "#166534",
    },
    gold: {
      background: "#FEF3C7",
      color: "#92400E",
    },
    bark: {
      background: "#EDE9E3",
      color: "#6B4F3A",
    },
    red: {
      background: "#FEE2E2",
      color: "#991B1B",
    },
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: "999px",
        padding: "0.25rem 0.65rem",
        fontSize: "0.7rem",
        fontWeight: 600,
        whiteSpace: "nowrap",
        ...colors[color],
      }}
    >
      {label}
    </span>
  );
};

const SectionHeader = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) => {
  return (
    <div style={{ marginBottom: "1.75rem" }}>
      <h1
        style={{
          fontFamily: "'Lora', serif",
          fontSize: "1.65rem",
          fontWeight: 600,
          color: "var(--text-primary)",
          margin: 0,
        }}
      >
        {title}
      </h1>

      {subtitle && (
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "0.875rem",
            marginTop: "0.35rem",
            marginBottom: 0,
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};

/* =========================================================
   FIRESTORE HELPERS
========================================================= */

const getDoctorName = (doctor: FirestoreDoctor): string => {
  return doctor.fullName || doctor.name || "Unnamed Doctor";
};

const getVerificationStatus = (
  doctor: FirestoreDoctor
): string => {
  return (
    doctor.verificationStatus ||
    doctor.status ||
    "pending"
  ).toLowerCase();
};

const getStatusLabel = (status: string): string => {
  if (status === "approved" || status === "verified") {
    return "Approved";
  }

  if (status === "rejected") {
    return "Rejected";
  }

  return "Pending";
};

const getStatusColor = (
  status: string
): "green" | "gold" | "bark" | "red" => {
  if (status === "approved" || status === "verified") {
    return "green";
  }

  if (status === "rejected") {
    return "red";
  }

  return "gold";
};

/* =========================================================
   FETCH DOCTORS FROM FIRESTORE
========================================================= */

function useFirestoreDoctors() {
  const [doctors, setDoctors] = useState<FirestoreDoctor[]>(
    []
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      setError("");

      const usersSnapshot = await getDocs(
        collection(db, "users")
      );

      const allUsers: FirestoreUser[] =
        usersSnapshot.docs.map((userDoc) => {
          const data = userDoc.data() as Record<
            string,
            unknown
          >;

          return {
            id: userDoc.id,
            ...data,
          } as FirestoreUser;
        });

      const doctorUsers: FirestoreDoctor[] = allUsers
        .filter(
          (user) =>
            String(user.role || "").toLowerCase() === "doctor"
        )
        .map((user) => user as FirestoreDoctor);

      setDoctors(doctorUsers);
    } catch (error) {
      console.error("Error fetching doctors:", error);

      setError(
        "Unable to load doctors. Please check your Firebase connection and Firestore security rules."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  return {
    doctors,
    setDoctors,
    loading,
    error,
    refreshDoctors: fetchDoctors,
  };
}

/* =========================================================
   OVERVIEW
========================================================= */

function Overview() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPatients: 0,
    totalDoctors: 0,
    approvedDoctors: 0,
    pendingDoctors: 0,
    rejectedDoctors: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError("");

        const usersSnapshot = await getDocs(
          collection(db, "users")
        );

        const users: FirestoreUser[] =
          usersSnapshot.docs.map((userDoc) => {
            const data = userDoc.data() as Record<
              string,
              unknown
            >;

            return {
              id: userDoc.id,
              ...data,
            } as FirestoreUser;
          });

        const doctors = users.filter(
          (user) =>
            String(user.role || "").toLowerCase() === "doctor"
        );

        const patients = users.filter(
          (user) =>
            String(user.role || "").toLowerCase() ===
            "patient"
        );

        const approvedDoctors = doctors.filter((doctor) => {
          const status = String(
            doctor.verificationStatus ||
              doctor.status ||
              ""
          ).toLowerCase();

          return (
            status === "approved" || status === "verified"
          );
        });

        const pendingDoctors = doctors.filter((doctor) => {
          const status = String(
            doctor.verificationStatus ||
              doctor.status ||
              "pending"
          ).toLowerCase();

          return status === "pending";
        });

        const rejectedDoctors = doctors.filter((doctor) => {
          const status = String(
            doctor.verificationStatus ||
              doctor.status ||
              ""
          ).toLowerCase();

          return status === "rejected";
        });

        setStats({
          totalUsers: users.length,
          totalPatients: patients.length,
          totalDoctors: doctors.length,
          approvedDoctors: approvedDoctors.length,
          pendingDoctors: pendingDoctors.length,
          rejectedDoctors: rejectedDoctors.length,
        });
      } catch (error) {
        console.error("Error fetching admin statistics:", error);

        setError(
          "Unable to load dashboard data. Please check your Firebase connection and Firestore rules."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      icon: "users",
      iconColor: "var(--forest)",
    },
    {
      label: "Total Patients",
      value: stats.totalPatients,
      icon: "users",
      iconColor: "var(--bark)",
    },
    {
      label: "Registered Doctors",
      value: stats.totalDoctors,
      icon: "stethoscope",
      iconColor: "var(--sage)",
    },
    {
      label: "Pending Verification",
      value: stats.pendingDoctors,
      icon: "alert-circle",
      iconColor: "var(--gold)",
    },
  ];

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Admin Overview"
        subtitle="Monitor users, doctors, and platform activity."
      />

      {error && (
        <div
          style={{
            background: "#FEE2E2",
            color: "#991B1B",
            padding: "1rem",
            borderRadius: "10px",
            marginBottom: "1.5rem",
            fontSize: "0.875rem",
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        {statCards.map((stat) => (
          <Card
            key={stat.label}
            style={{
              padding: "1.25rem",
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
                marginBottom: "0.75rem",
              }}
            >
              <Icon
                name={stat.icon}
                size={18}
                color={stat.iconColor}
              />
            </div>

            <div
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.8rem",
                fontWeight: 700,
                color: stat.iconColor,
              }}
            >
              {loading ? "..." : stat.value}
            </div>

            <div
              style={{
                fontSize: "0.78rem",
                fontWeight: 500,
                color: "var(--text-secondary)",
                marginTop: "0.25rem",
              }}
            >
              {stat.label}
            </div>
          </Card>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.5rem",
        }}
      >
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
                margin: 0,
                color: "var(--text-primary)",
              }}
            >
              Doctor Verification Summary
            </h3>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "1rem 1.5rem",
              borderBottom: "1px solid var(--border-color)",
            }}
          >
            <span
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.875rem",
              }}
            >
              Approved Doctors
            </span>

            <strong style={{ color: "#166534" }}>
              {loading ? "..." : stats.approvedDoctors}
            </strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "1rem 1.5rem",
              borderBottom: "1px solid var(--border-color)",
            }}
          >
            <span
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.875rem",
              }}
            >
              Pending Doctors
            </span>

            <strong style={{ color: "#92400E" }}>
              {loading ? "..." : stats.pendingDoctors}
            </strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "1rem 1.5rem",
            }}
          >
            <span
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.875rem",
              }}
            >
              Rejected Doctors
            </span>

            <strong style={{ color: "#991B1B" }}>
              {loading ? "..." : stats.rejectedDoctors}
            </strong>
          </div>
        </Card>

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
                margin: 0,
                color: "var(--text-primary)",
              }}
            >
              Firebase Database
            </h3>
          </div>

          <div
            style={{
              padding: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: loading
                  ? "var(--gold)"
                  : error
                  ? "#DC2626"
                  : "var(--sage)",
              }}
            />

            <span
              style={{
                fontSize: "0.875rem",
                color: "var(--text-secondary)",
              }}
            >
              {loading
                ? "Loading Firestore..."
                : error
                ? "Connection error"
                : "Connected to Firestore"}
            </span>
          </div>

          <div
            style={{
              padding: "0 1.5rem 1.5rem",
              color: "var(--text-muted)",
              fontSize: "0.78rem",
            }}
          >
            User information is loaded from the{" "}
            <strong>users</strong> collection.
          </div>
        </Card>
      </div>
    </div>
  );
}

/* =========================================================
   PATIENT MANAGEMENT
========================================================= */

function PatientManagement() {
  const [search, setSearch] = useState("");

  const patients = DOCTOR_PATIENTS.filter((patient) => {
    const searchValue = search.toLowerCase();

    return (
      !search ||
      patient.name.toLowerCase().includes(searchValue) ||
      patient.id.toLowerCase().includes(searchValue)
    );
  });

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Patient Registry"
        subtitle="View and manage registered patient records."
      />

      <div
        style={{
          position: "relative",
          marginBottom: "1.5rem",
          maxWidth: "420px",
        }}
      >
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search patients..."
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "0.7rem 0.9rem 0.7rem 2.3rem",
            border: "1.5px solid var(--border-color)",
            borderRadius: "10px",
            fontSize: "0.875rem",
            background: "#fff",
            color: "var(--text-primary)",
          }}
        />

        <div
          style={{
            position: "absolute",
            left: "0.75rem",
            top: "50%",
            transform: "translateY(-50%)",
          }}
        >
          <Icon
            name="search"
            size={15}
            color="var(--text-muted)"
          />
        </div>
      </div>

      <Card>
        <div style={{ overflowX: "auto" }}>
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
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                {[
                  "Patient Name",
                  "Patient ID",
                  "Issue",
                  "Status",
                  "Last Visit",
                  "ABHA",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "0.75rem 1.25rem",
                      textAlign: "left",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      fontSize: "0.7rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {patients.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      padding: "2rem",
                      textAlign: "center",
                      color: "var(--text-muted)",
                    }}
                  >
                    No patients found.
                  </td>
                </tr>
              ) : (
                patients.map((patient, index) => (
                  <tr
                    key={patient.id}
                    style={{
                      borderBottom:
                        index < patients.length - 1
                          ? "1px solid var(--border-color)"
                          : "none",
                    }}
                  >
                    <td
                      style={{
                        padding: "0.875rem 1.25rem",
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      {patient.name}
                    </td>

                    <td
                      style={{
                        padding: "0.875rem 1.25rem",
                        color: "var(--text-muted)",
                        fontSize: "0.75rem",
                      }}
                    >
                      {patient.id}
                    </td>

                    <td
                      style={{
                        padding: "0.875rem 1.25rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {patient.issue}
                    </td>

                    <td
                      style={{
                        padding: "0.875rem 1.25rem",
                      }}
                    >
                      <Badge
                        label={patient.status}
                        color={
                          patient.status === "Active"
                            ? "green"
                            : "gold"
                        }
                      />
                    </td>

                    <td
                      style={{
                        padding: "0.875rem 1.25rem",
                        color: "var(--text-muted)",
                        fontSize: "0.78rem",
                      }}
                    >
                      {patient.lastVisit}
                    </td>

                    <td
                      style={{
                        padding: "0.875rem 1.25rem",
                        color: "var(--forest)",
                        fontSize: "0.75rem",
                      }}
                    >
                      {patient.abha}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* =========================================================
   REGISTERED DOCTORS
========================================================= */

function DoctorManagement() {
  const { doctors, loading, error } =
    useFirestoreDoctors();

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Registered Doctors"
        subtitle="View all doctors registered on the platform."
      />

      {error && (
        <div
          style={{
            background: "#FEE2E2",
            color: "#991B1B",
            padding: "1rem",
            borderRadius: "10px",
            marginBottom: "1.5rem",
            fontSize: "0.875rem",
          }}
        >
          {error}
        </div>
      )}

      <Card>
        <div style={{ overflowX: "auto" }}>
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
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                {[
                  "Doctor",
                  "Email",
                  "Specialization",
                  "Registration Number",
                  "Status",
                  "Clinic",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "0.75rem 1.25rem",
                      textAlign: "left",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      fontSize: "0.7rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      padding: "2rem",
                      textAlign: "center",
                      color: "var(--text-muted)",
                    }}
                  >
                    Loading registered doctors...
                  </td>
                </tr>
              ) : doctors.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      padding: "2rem",
                      textAlign: "center",
                      color: "var(--text-muted)",
                    }}
                  >
                    No doctors have registered yet.
                  </td>
                </tr>
              ) : (
                doctors.map((doctor, index) => {
                  const status =
                    getVerificationStatus(doctor);

                  return (
                    <tr
                      key={doctor.id}
                      style={{
                        borderBottom:
                          index < doctors.length - 1
                            ? "1px solid var(--border-color)"
                            : "none",
                      }}
                    >
                      <td
                        style={{
                          padding: "0.875rem 1.25rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {getDoctorName(doctor)}

                        <div
                          style={{
                            color: "var(--text-muted)",
                            fontSize: "0.7rem",
                            marginTop: "0.25rem",
                          }}
                        >
                          ID: {doctor.id}
                        </div>
                      </td>

                      <td
                        style={{
                          padding: "0.875rem 1.25rem",
                          color: "var(--text-muted)",
                          fontSize: "0.78rem",
                        }}
                      >
                        {doctor.email || "Not provided"}
                      </td>

                      <td
                        style={{
                          padding: "0.875rem 1.25rem",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {doctor.specialization ||
                          "Not provided"}
                      </td>

                      <td
                        style={{
                          padding: "0.875rem 1.25rem",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {doctor.registrationNumber ||
                          "Not provided"}
                      </td>

                      <td
                        style={{
                          padding: "0.875rem 1.25rem",
                        }}
                      >
                        <Badge
                          label={getStatusLabel(status)}
                          color={getStatusColor(status)}
                        />
                      </td>

                      <td
                        style={{
                          padding: "0.875rem 1.25rem",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {doctor.clinicName ||
                          "Not provided"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* =========================================================
   DOCTOR VERIFICATION
========================================================= */

function DoctorVerification() {
  const {
    doctors,
    setDoctors,
    loading,
    error,
  } = useFirestoreDoctors();

  const [processingId, setProcessingId] =
    useState<string | null>(null);

  const pendingDoctors = doctors.filter(
    (doctor) =>
      getVerificationStatus(doctor) === "pending"
  );

  const processedDoctors = doctors.filter(
    (doctor) =>
      getVerificationStatus(doctor) !== "pending"
  );

  /*
   * Approve or reject a doctor.
   *
   * IMPORTANT:
   * We update BOTH "status" and "verificationStatus"
   * so registration, Admin Portal, and Login all use
   * the same account state.
   */
  const updateDoctorStatus = async (
    doctorId: string,
    newStatus: "approved" | "rejected"
  ) => {
    try {
      setProcessingId(doctorId);

      await updateDoc(doc(db, "users", doctorId), {
        status: newStatus,
        verificationStatus: newStatus,
        updatedAt: serverTimestamp(),
      });

      setDoctors((previousDoctors) =>
        previousDoctors.map((doctor) =>
          doctor.id === doctorId
            ? {
                ...doctor,
                status: newStatus,
                verificationStatus: newStatus,
              }
            : doctor
        )
      );

      console.log(
        `Doctor ${doctorId} successfully marked as ${newStatus}`
      );
    } catch (error) {
      console.error(
        "Error updating doctor status:",
        error
      );

      window.alert(
        "Unable to update doctor status. Check your Firestore security rules and browser console."
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Doctor Verification"
        subtitle="Review and approve newly registered doctors."
      />

      {error && (
        <div
          style={{
            background: "#FEE2E2",
            color: "#991B1B",
            padding: "1rem",
            borderRadius: "10px",
            marginBottom: "1.5rem",
            fontSize: "0.875rem",
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <Card
          style={{
            padding: "3rem",
            textAlign: "center",
          }}
        >
          <p style={{ color: "var(--text-muted)" }}>
            Loading verification requests...
          </p>
        </Card>
      ) : pendingDoctors.length === 0 ? (
        <Card
          style={{
            padding: "3rem",
            textAlign: "center",
          }}
        >
          <Icon
            name="check"
            size={40}
            color="var(--sage)"
          />

          <p
            style={{
              color: "var(--text-muted)",
              marginTop: "0.75rem",
            }}
          >
            No pending doctor verification requests.
          </p>
        </Card>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          {pendingDoctors.map((doctor) => {
            const isProcessing =
              processingId === doctor.id;

            const doctorDetails = [
              ["Email", doctor.email || "Not provided"],
              ["Phone", doctor.phone || "Not provided"],
              [
                "Specialization",
                doctor.specialization || "Not provided",
              ],
              [
                "Registration Number",
                doctor.registrationNumber || "Not provided",
              ],
              [
                "Experience",
                doctor.experience
                  ? `${doctor.experience} years`
                  : "Not provided",
              ],
              [
                "Clinic",
                doctor.clinicName || "Not provided",
              ],
              [
                "Clinic Address",
                doctor.clinicAddress ||
                  doctor.address ||
                  "Not provided",
              ],
              [
                "Qualification",
                doctor.qualification || "Not provided",
              ],
              [
                "Institution",
                doctor.institution || "Not provided",
              ],
            ];

            return (
              <Card
                key={doctor.id}
                style={{
                  padding: "1.5rem 1.75rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "1.5rem",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.6rem",
                        marginBottom: "1rem",
                      }}
                    >
                      <h3
                        style={{
                          fontFamily: "'Lora', serif",
                          fontSize: "1.1rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                          margin: 0,
                        }}
                      >
                        {getDoctorName(doctor)}
                      </h3>

                      <Badge
                        label="Pending"
                        color="gold"
                      />
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(3, minmax(0, 1fr))",
                        gap: "1rem",
                      }}
                    >
                      {doctorDetails.map(
                        ([label, value]) => (
                          <div key={label}>
                            <div
                              style={{
                                fontSize: "0.65rem",
                                textTransform: "uppercase",
                                letterSpacing: "0.07em",
                                color: "var(--text-muted)",
                                marginBottom: "0.25rem",
                              }}
                            >
                              {label}
                            </div>

                            <div
                              style={{
                                fontSize: "0.82rem",
                                fontWeight: 500,
                                color: "var(--text-primary)",
                                wordBreak: "break-word",
                              }}
                            >
                              {value}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.65rem",
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateDoctorStatus(
                          doctor.id,
                          "approved"
                        )
                      }
                      disabled={isProcessing}
                      style={{
                        background: "var(--forest)",
                        color: "#fff",
                        border: "none",
                        borderRadius: "999px",
                        padding: "0.6rem 1.1rem",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        cursor: isProcessing
                          ? "not-allowed"
                          : "pointer",
                        opacity: isProcessing ? 0.6 : 1,
                      }}
                    >
                      {isProcessing
                        ? "Saving..."
                        : "Approve"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateDoctorStatus(
                          doctor.id,
                          "rejected"
                        )
                      }
                      disabled={isProcessing}
                      style={{
                        background: "#FEE2E2",
                        color: "#991B1B",
                        border: "none",
                        borderRadius: "999px",
                        padding: "0.6rem 1.1rem",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        cursor: isProcessing
                          ? "not-allowed"
                          : "pointer",
                        opacity: isProcessing ? 0.6 : 1,
                      }}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {processedDoctors.length > 0 && (
        <div style={{ marginTop: "2rem" }}>
          <h3
            style={{
              fontFamily: "'Lora', serif",
              fontSize: "1rem",
              fontWeight: 600,
              color: "var(--text-secondary)",
              marginBottom: "0.75rem",
            }}
          >
            Processed Doctors
          </h3>

          <Card>
            {processedDoctors.map((doctor, index) => {
              const status =
                getVerificationStatus(doctor);

              return (
                <div
                  key={doctor.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.9rem 1.5rem",
                    borderBottom:
                      index < processedDoctors.length - 1
                        ? "1px solid var(--border-color)"
                        : "none",
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontWeight: 600,
                        fontSize: "0.875rem",
                        color: "var(--text-primary)",
                        marginRight: "0.5rem",
                      }}
                    >
                      {getDoctorName(doctor)}
                    </span>

                    <span
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {doctor.specialization ||
                        "No specialization"}
                    </span>
                  </div>

                  <Badge
                    label={getStatusLabel(status)}
                    color={getStatusColor(status)}
                  />
                </div>
              );
            })}
          </Card>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SECURITY / AUDIT
========================================================= */

function Security() {
  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Security & Audit"
        subtitle="Review platform activity and audit events."
      />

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
              margin: 0,
            }}
          >
            Audit Trail
          </h3>

          <button
            type="button"
            style={{
              background: "none",
              border: "1px solid var(--border-color)",
              borderRadius: "8px",
              padding: "0.4rem 0.75rem",
              fontSize: "0.75rem",
              cursor: "pointer",
              color: "var(--text-secondary)",
            }}
          >
            Export Logs
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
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
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                {[
                  "Action",
                  "User",
                  "IP Address",
                  "Timestamp",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "0.65rem 1.25rem",
                      textAlign: "left",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                      fontSize: "0.7rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {AUDIT_LOGS.map((log, index) => (
                <tr
                  key={log.id}
                  style={{
                    borderBottom:
                      index < AUDIT_LOGS.length - 1
                        ? "1px solid var(--border-color)"
                        : "none",
                  }}
                >
                  <td
                    style={{
                      padding: "0.875rem 1.25rem",
                      fontWeight: 600,
                      color: "var(--text-primary)",
                    }}
                  >
                    {log.action}
                  </td>

                  <td
                    style={{
                      padding: "0.875rem 1.25rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {log.user}
                  </td>

                  <td
                    style={{
                      padding: "0.875rem 1.25rem",
                      color: "var(--text-muted)",
                      fontSize: "0.75rem",
                    }}
                  >
                    {log.ip}
                  </td>

                  <td
                    style={{
                      padding: "0.875rem 1.25rem",
                      color: "var(--text-muted)",
                      fontSize: "0.78rem",
                    }}
                  >
                    {log.time}
                  </td>

                  <td
                    style={{
                      padding: "0.875rem 1.25rem",
                    }}
                  >
                    <Badge
                      label={log.status}
                      color={
                        log.status === "Success"
                          ? "green"
                          : "bark"
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* =========================================================
   SETTINGS
========================================================= */

function AdminSettings() {
  const groups = [
    {
      title: "Platform",
      items: [
        "General Settings",
        "ABHA Integration Config",
        "AIIA Institutional Access",
      ],
    },
    {
      title: "Security",
      items: [
        "Session Management",
        "Two-Factor Authentication",
        "IP Allowlist",
      ],
    },
    {
      title: "Data",
      items: [
        "Backup & Recovery",
        "Reset Demo Data",
        "Export Data",
      ],
    },
  ];

  return (
    <div
      style={{
        padding: "2.5rem",
        maxWidth: "600px",
      }}
    >
      <SectionHeader title="Settings" />

      {groups.map((group) => (
        <Card
          key={group.title}
          style={{
            marginBottom: "1.25rem",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "0.875rem 1.5rem",
              borderBottom: "1px solid var(--border-color)",
              fontSize: "0.65rem",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--gold)",
              fontWeight: 600,
            }}
          >
            {group.title}
          </div>

          {group.items.map((item, index) => (
            <div
              key={item}
              style={{
                padding: "0.95rem 1.5rem",
                borderBottom:
                  index < group.items.length - 1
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

/* =========================================================
   MAIN ADMIN PORTAL
========================================================= */

export default function AdminPortal({
  onLogout,
}: Props) {
  const [section, setSection] =
    useState<Section>("overview");

  const { doctors, loading } = useFirestoreDoctors();

  const pendingCount = doctors.filter(
    (doctor) =>
      getVerificationStatus(doctor) === "pending"
  ).length;

  return (
    <PortalLayout
      userLabel="Admin"
      userSub="Administrator"
      userInitials="AD"
      navItems={[
        {
          id: "overview",
          label: "Overview",
          icon: "home",
        },
        {
          id: "patients",
          label: "Patient Registry",
          icon: "users",
        },
        {
          id: "doctors",
          label: "Registered Doctors",
          icon: "stethoscope",
        },
        {
          id: "verification",
          label: "Doctor Verification",
          icon: "shield",
          badge: loading ? 0 : pendingCount,
        },
        {
          id: "security",
          label: "Security & Audit",
          icon: "activity",
        },
        {
          id: "settings",
          label: "Settings",
          icon: "settings",
        },
      ]}
      activeSection={section}
      onSelect={(selectedSection) =>
        setSection(selectedSection as Section)
      }
      onLogout={onLogout}
    >
      {section === "overview" && <Overview />}

      {section === "patients" && <PatientManagement />}

      {section === "doctors" && <DoctorManagement />}

      {section === "verification" && (
        <DoctorVerification />
      )}

      {section === "security" && <Security />}

      {section === "settings" && <AdminSettings />}
    </PortalLayout>
  );
}
//anish bhadwe