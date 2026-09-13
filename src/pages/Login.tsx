import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import Icon from "../components/shared/Icon";
import { useT } from "../i18n";
import { auth } from "../firebase";

type LoginMode = "password" | "otp" | "abha";
type Role = "patient" | "doctor" | "admin";

interface Props {
  initialRole?: Role;
  onLogin: (role: Role) => void;
  onRegister: (role: "patient" | "doctor") => void;
  onBack: () => void;
}

export default function Login({ onLogin, onRegister, onBack }: Props) {
  const { t } = useT();
  const [role, setRole] = useState<Role>("patient");
  const [mode, setMode] = useState<LoginMode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [abhaId, setAbhaId] = useState("");
  const [remember, setRemember] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");

  const DEMO_CREDS: Record<Role, { email: string; password: string }> = {
    patient: { email: "patient@example.com", password: "demo123" },
    doctor: { email: "doctor@hospital.gov.in", password: "demo123" },
    admin: { email: "admin@aiia.gov.in", password: "demo123" },
  };

  const handleLogin = async () => {
  setError("");

  if (mode === "password") {
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);

      // Firebase authentication successful
      onLogin(role);
    } catch (error) {
      console.error("Firebase login failed:", error);
      setError("Invalid email or password.");
    }
  } else {
    // OTP / ABHA are still demo flows for now
    onLogin(role);
  }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "0.7rem 0.9rem", border: "1.5px solid var(--border-color)",
    borderRadius: "10px", fontSize: "0.875rem", color: "var(--text-primary)",
    background: "#fff", outline: "none", fontFamily: "'Inter', sans-serif",
    transition: "border-color 0.2s", boxSizing: "border-box",
  };

  const roleLabels: Record<Role, string> = {
    patient: t("auth.role_patient"),
    doctor: t("auth.role_doctor"),
    admin: t("auth.role_admin"),
  };

  const roleLabel = (r: Role) =>
    r === "patient" ? t('auth.rolePatient') : r === "doctor" ? t('auth.roleDoctor') : t('auth.roleAdmin');

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--parchment)", padding: "1rem" }}>
      <div style={{ background: "#fff", borderRadius: "20px", boxShadow: "0 20px 60px rgba(44,74,30,0.12)", width: "100%", maxWidth: 460, overflow: "hidden" }}>
        {/* Header */}
        <div style={{ background: "var(--forest)", padding: "2rem 2rem 1.75rem" }}>
          <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "none", border: "none", color: "rgba(247,242,232,0.55)", fontSize: "0.8rem", cursor: "pointer", marginBottom: "1.25rem", padding: 0 }}>
            <Icon name="back" size={14} color="currentColor" /> {t('common.back')}
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.25rem" }}>
            <div style={{ background: "var(--gold)", borderRadius: "8px", padding: "0.3rem 0.4rem", display: "flex" }}>
              <Icon name="lotus" size={18} color="#fff" />
            </div>
            <span style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 600, color: "var(--cream)" }}>AyurCase</span>
          </div>
          <p style={{ color: "rgba(247,242,232,0.55)", fontSize: "0.82rem" }}>{t('auth.signInTitle')}</p>
        </div>

        <div style={{ padding: "1.75rem 2rem" }}>
          {/* Role selector */}
          <div style={{ display: "flex", background: "var(--cream)", borderRadius: "10px", padding: "0.25rem", marginBottom: "1.5rem", gap: "0.25rem" }}>
            {(["patient", "doctor", "admin"] as Role[]).map(r => (
              <button
                key={r}
                onClick={() => setRole(r)}
                style={{
                  flex: 1, padding: "0.5rem", borderRadius: "8px", border: "none", cursor: "pointer",
                  background: role === r ? "var(--forest)" : "transparent",
                  color: role === r ? "var(--cream)" : "var(--text-secondary)",
                  fontSize: "0.8rem", fontWeight: role === r ? 600 : 400,
                  transition: "all 0.2s",
                }}
              >
                {roleLabel(r)}
              </button>
            ))}
          </div>

          {/* Login mode tabs */}
          <div style={{ display: "flex", gap: "0.25rem", marginBottom: "1.25rem", borderBottom: "1px solid var(--border-color)" }}>
            {([["password", t('auth.passwordMode')], ["otp", t('auth.otpMode')], ["abha", t('auth.abhaMode')]] as [LoginMode, string][]).map(([m, label]) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(""); }}
                style={{
                  padding: "0.5rem 0.875rem", border: "none", background: "none", cursor: "pointer",
                  fontSize: "0.8rem", fontWeight: mode === m ? 600 : 400,
                  color: mode === m ? "var(--forest)" : "var(--text-muted)",
                  borderBottom: mode === m ? "2px solid var(--forest)" : "2px solid transparent",
                  marginBottom: "-1px", transition: "all 0.2s",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Password mode */}
          {mode === "password" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t('auth.emailOrMobile')}</label>
                <input style={inputStyle} type="text" placeholder={DEMO_CREDS[role].email} value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t('auth.password')}</label>
                <input style={inputStyle} type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} style={{ accentColor: "var(--forest)" }} />
                <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>{t('auth.rememberSession')}</span>
              </label>
            </div>
          )}

          {/* OTP mode */}
          {mode === "otp" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t('auth.aadhaarMobile')}</label>
                <input style={inputStyle} type="tel" placeholder="+91 98000 00000" />
              </div>
              {!otpSent ? (
                <button onClick={() => setOtpSent(true)} className="btn-outline" style={{ width: "100%", padding: "0.7rem", textAlign: "center" }}>{t('auth.sendOtp')}</button>
              ) : (
                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t('auth.enterOtp')}</label>
                  <input style={{ ...inputStyle, letterSpacing: "0.2em", textAlign: "center", fontSize: "1.1rem" }} type="text" maxLength={6} placeholder="• • • • • •" value={otp} onChange={e => setOtp(e.target.value)} />
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.4rem" }}>{t('auth.otpSent')}</p>
                </div>
              )}
            </div>
          )}

          {/* ABHA mode */}
          {mode === "abha" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t('auth.abhaId')}</label>
                <input style={inputStyle} type="text" placeholder="XX-XXXX-XXXX-XXXX" value={abhaId} onChange={e => setAbhaId(e.target.value)} />
              </div>
              <div style={{ background: "var(--parchment)", borderRadius: "12px", padding: "1rem", display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                <Icon name="qr" size={32} color="var(--forest)" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "var(--text-primary)", marginBottom: "0.2rem" }}>{t('auth.scanAbha')}</div>
                  <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", lineHeight: 1.5 }}>{t('auth.scanAbhaSub')}</p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginTop: "0.75rem", background: "#FEE2E2", border: "1px solid #FCA5A5", borderRadius: "8px", padding: "0.6rem 0.9rem", fontSize: "0.82rem", color: "#991B1B" }}>
              {error}
            </div>
          )}

          <div style={{ marginTop: "1rem", background: "var(--parchment)", borderRadius: "8px", padding: "0.6rem 0.9rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>
            <strong style={{ color: "var(--text-secondary)" }}>{t('auth.demo')}:</strong> {DEMO_CREDS[role].email} / {DEMO_CREDS[role].password}
          </div>

          <button className="btn-primary" onClick={handleLogin} style={{ width: "100%", justifyContent: "center", marginTop: "1.25rem", padding: "0.8rem" }}>
            {t('auth.signIn')} {roleLabel(role)}
          </button>

          {role !== "admin" && (
            <p style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
              {t('auth.noAccount')}{" "}
              <button onClick={() => onRegister(role as "patient" | "doctor")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--forest)", fontWeight: 600, fontSize: "0.82rem" }}>
                {t('auth.registerAs')} {role === "patient" ? t('auth.rolePatient') : t('auth.roleDoctor')}
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
