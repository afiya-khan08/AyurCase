import { useEffect, useMemo, useState } from "react";
import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "../../firebase";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";

/**
 * Patient Portal - profile/authentication only.
 *
 * Intentionally does NOT read or write:
 * - appointments
 * - medicalCases / cases
 * - records
 * - prescriptions
 * - documents
 *
 * Those areas can be implemented independently by another contributor.
 */

type Section = "dashboard" | "profile" | "settings";

type PatientProfile = {
  uid?: string;
  fullName?: string;
  name?: string;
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
  role?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
};

type Props = {
  userName?: string;
  onLogout: () => void;
  profile?: PatientProfile;
};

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
      borderRadius: 14,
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

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.68rem",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "var(--gold)",
  fontWeight: 600,
  marginBottom: "0.4rem",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "0.72rem 0.85rem",
  border: "1px solid var(--border-color)",
  borderRadius: 9,
  background: "#fff",
  color: "var(--text-primary)",
  outline: "none",
  fontSize: "0.875rem",
};

const getInitials = (name: string) => {
  const cleaned = name.trim();
  if (!cleaned) return "PT";
  const words = cleaned.split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

const getDisplayName = (profile: PatientProfile | null, authUser: typeof auth.currentUser) =>
  profile?.fullName ||
  profile?.name ||
  authUser?.displayName ||
  authUser?.email?.split("@")[0] ||
  "Patient";

function usePatientProfile(externalProfile?: PatientProfile) {
  const [profile, setProfile] = useState<PatientProfile | null>(
    externalProfile || null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = async () => {
    const user = auth.currentUser;
    if (!user) {
      setProfile(null);
      setLoading(false);
      setError("Please sign in again.");
      return null;
    }

    setLoading(true);
    setError("");

    try {
      // Read the user's own document directly: users/{Firebase Auth UID}.
      // This avoids querying the entire users collection and matches the
      // Firebase security model for a signed-in patient.
      const snapshot = await getDoc(doc(db, "users", user.uid));
      const firebaseProfile: PatientProfile = snapshot.exists()
        ? ({ uid: user.uid, ...snapshot.data() } as PatientProfile)
        : {
            uid: user.uid,
            fullName: user.displayName || "",
            email: user.email || "",
            role: "patient",
          };

      setProfile(firebaseProfile);
      return firebaseProfile;
    } catch (err) {
      console.error("Unable to load patient profile:", err);
      setError("Unable to load your profile. Please try again.");
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // The authenticated Firebase user is the source of truth for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { profile, setProfile, loading, error, reload: loadProfile };
}

function Dashboard({
  profile,
  loading,
  onGo,
}: {
  profile: PatientProfile | null;
  loading: boolean;
  onGo: (section: Section) => void;
}) {
  const user = auth.currentUser;
  const name = getDisplayName(profile, user);

  if (loading) {
    return (
      <div style={{ padding: "2.5rem" }}>
        <Card style={{ padding: "2.5rem", textAlign: "center" }}>
          Loading your profile...
        </Card>
      </div>
    );
  }

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title={`Welcome, ${name}`}
        sub="Your patient portal is connected to your Firebase profile."
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1rem",
          marginBottom: "1.25rem",
        }}
      >
        <Card style={{ padding: "1.4rem" }}>
          <div style={labelStyle}>Patient ID</div>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {profile?.patientId || "Not provided"}
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: ".75rem", marginTop: ".4rem" }}>
            Taken from your Firebase user profile.
          </p>
        </Card>

        <Card style={{ padding: "1.4rem" }}>
          <div style={labelStyle}>Email</div>
          <div style={{ fontSize: "1rem", fontWeight: 600, wordBreak: "break-word" }}>
            {profile?.email || user?.email || "Not provided"}
          </div>
        </Card>

        <Card style={{ padding: "1.4rem" }}>
          <div style={labelStyle}>Account Role</div>
          <div style={{ fontSize: "1rem", fontWeight: 600 }}>
            {profile?.role || "patient"}
          </div>
        </Card>
      </div>

      <Card style={{ padding: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: "50%",
              background: "var(--forest)",
              color: "var(--cream)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {getInitials(name)}
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontFamily: "'Lora', serif", margin: 0 }}>
              {name}
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: ".8rem", marginTop: ".25rem" }}>
              {profile?.phone || "Phone not provided"}
            </p>
          </div>
          <button className="btn-outline" onClick={() => onGo("profile")}>
            Edit Profile
          </button>
        </div>
      </Card>

      <Card
        style={{
          padding: "1.25rem 1.5rem",
          marginTop: "1.25rem",
          background: "var(--parchment)",
        }}
      >
        <div style={labelStyle}>Connected Firebase Profile</div>
        <p style={{ color: "var(--text-secondary)", fontSize: ".82rem", lineHeight: 1.6 }}>
          This version intentionally contains no appointment, medical-case, or
          medical-record database logic, so it can coexist safely with another
          contributor's implementation of those features.
        </p>
      </Card>
    </div>
  );
}

function PatientProfilePage({
  profile,
  setProfile,
  reload,
}: {
  profile: PatientProfile | null;
  setProfile: React.Dispatch<React.SetStateAction<PatientProfile | null>>;
  reload: () => Promise<PatientProfile | null>;
}) {
  const user = auth.currentUser;
  const [form, setForm] = useState<PatientProfile>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  useEffect(() => {
    setForm({ ...(profile || {}) });
  }, [profile]);

  const update = (field: keyof PatientProfile, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveProfile = async () => {
    if (!user) {
      setMessage("Please log in again before saving your profile.");
      setMessageType("error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const profileRef = doc(db, "users", user.uid);

      const updates: Record<string, unknown> = {
        fullName: form.fullName || form.name || "",
        phone: form.phone || "",
        dateOfBirth: form.dateOfBirth || "",
        gender: form.gender || "",
        bloodGroup: form.bloodGroup || "",
        address: form.address || "",
        city: form.city || "",
        emergencyName: form.emergencyName || "",
        emergencyPhone: form.emergencyPhone || "",
        emergencyRelationship: form.emergencyRelationship || "",
        abhaId: form.abhaId || "",
        updatedAt: serverTimestamp(),
      };

      await updateDoc(profileRef, updates);

      const refreshed = await reload();
      if (refreshed) setProfile(refreshed);

      setMessage("Profile updated successfully.");
      setMessageType("success");
    } catch (err) {
      console.error("Unable to update patient profile:", err);
      setMessage("Unable to update your profile. Please try again.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  const fields: Array<[string, keyof PatientProfile, string]> = [
    ["Full Name", "fullName", "text"],
    ["Phone", "phone", "tel"],
    ["Date of Birth", "dateOfBirth", "date"],
    ["Gender", "gender", "text"],
    ["Blood Group", "bloodGroup", "text"],
    ["Address", "address", "text"],
    ["City", "city", "text"],
    ["ABHA ID", "abhaId", "text"],
    ["Emergency Contact Name", "emergencyName", "text"],
    ["Emergency Contact Phone", "emergencyPhone", "tel"],
    ["Emergency Relationship", "emergencyRelationship", "text"],
  ];

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="My Profile"
        sub="Update the information stored in your Firebase user profile."
      />

      {message && (
        <div
          style={{
            padding: ".8rem 1rem",
            borderRadius: 10,
            marginBottom: "1rem",
            background: messageType === "success" ? "#E8F5E3" : "#FEE2E2",
            color: messageType === "success" ? "var(--forest)" : "#991B1B",
          }}
        >
          {message}
        </div>
      )}

      <Card style={{ padding: "1.75rem", maxWidth: 900 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "1.1rem",
          }}
        >
          <div>
            <label style={labelStyle}>Firebase Account Email</label>
            <input
              style={{ ...inputStyle, background: "var(--cream)" }}
              value={profile?.email || user?.email || ""}
              readOnly
            />
          </div>

          <div>
            <label style={labelStyle}>Patient ID</label>
            <input
              style={{ ...inputStyle, background: "var(--cream)" }}
              value={profile?.patientId || ""}
              readOnly
            />
          </div>

          {fields.map(([label, key, type]) => (
            <div
              key={key}
              style={{ gridColumn: key === "address" ? "span 2" : undefined }}
            >
              <label style={labelStyle}>{label}</label>
              <input
                style={inputStyle}
                type={type}
                value={String(form[key] || "")}
                onChange={(event) => update(key, event.target.value)}
              />
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: "1.5rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border-color)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button className="btn-primary" disabled={saving} onClick={saveProfile}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </Card>
    </div>
  );
}

function SettingsPage({ onLogout }: { onLogout: () => void }) {
  const user = auth.currentUser;

  return (
    <div style={{ padding: "2.5rem" }}>
      <SectionHeader
        title="Settings"
        sub="Account information and session controls."
      />

      <Card style={{ padding: "1.5rem", maxWidth: 700 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Icon name="settings" size={24} color="var(--forest)" />
          <div>
            <div style={{ fontWeight: 600 }}>Signed-in account</div>
            <div style={{ color: "var(--text-muted)", fontSize: ".8rem", marginTop: ".25rem" }}>
              {user?.email || "No email available"}
            </div>
          </div>
        </div>

        <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border-color)" }}>
          <button className="btn-outline" onClick={onLogout}>
            Log Out
          </button>
        </div>
      </Card>
    </div>
  );
}

export default function PatientPortal({ onLogout, profile: externalProfile }: Props) {
  const [section, setSection] = useState<Section>("dashboard");
  const { profile, setProfile, loading, error, reload } = usePatientProfile(externalProfile);

  const user = auth.currentUser;
  const displayName = useMemo(
    () => getDisplayName(profile, user),
    [profile, user],
  );

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "home" },
    { id: "profile", label: "My Profile", icon: "user" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

  return (
    <PortalLayout
      userLabel={displayName}
      userSub={profile?.patientId || "Patient"}
      userInitials={getInitials(displayName)}
      navItems={navItems}
      activeSection={section}
      onSelect={(value) => setSection(value as Section)}
      onLogout={onLogout}
    >
      {error && (
        <div
          style={{
            margin: "1.5rem 2.5rem 0",
            padding: ".8rem 1rem",
            borderRadius: 10,
            background: "#FEE2E2",
            color: "#991B1B",
          }}
        >
          {error}
        </div>
      )}

      {section === "dashboard" && (
        <Dashboard profile={profile} loading={loading} onGo={setSection} />
      )}
      {section === "profile" && (
        <PatientProfilePage
          profile={profile}
          setProfile={setProfile}
          reload={reload}
        />
      )}
      {section === "settings" && <SettingsPage onLogout={onLogout} />}
    </PortalLayout>
  );
}
