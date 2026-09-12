import { useState } from "react";
import Icon from "../components/shared/Icon";
import { useT } from "../i18n";

interface Props {
  role: "patient" | "doctor";
  onBack: () => void;
  onSuccess: (role: "patient" | "doctor") => void;
}

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.7rem 0.9rem", border: "1.5px solid var(--border-color)",
  borderRadius: "10px", fontSize: "0.875rem", color: "var(--text-primary)",
  background: "#fff", outline: "none", fontFamily: "'Inter', sans-serif",
};
const labelStyle: React.CSSProperties = {
  display: "block", fontSize: "0.72rem", fontWeight: 600, color: "var(--text-secondary)",
  marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em",
};

function Field({ label, type = "text", placeholder }: { label: string; type?: string; placeholder?: string }) {
  const [v, setV] = useState("");
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input style={inputStyle} type={type} placeholder={placeholder} value={v} onChange={e => setV(e.target.value)} />
    </div>
  );
}

export default function Register({ role, onBack, onSuccess }: Props) {
  const { t } = useT();
  const [step, setStep] = useState(0);
  const isDoctor = role === "doctor";

  const patientSteps = [t("reg.personalInfo"), t("reg.contactId"), t("reg.medicalBackground")];
  const doctorSteps = [t("reg.personalInfo"), t("reg.credentials"), t("reg.institution")];
  const steps = isDoctor ? doctorSteps : patientSteps;

  return (
    <div style={{ minHeight: "100vh", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
      <div style={{ background: "#fff", borderRadius: "20px", boxShadow: "0 20px 60px rgba(44,74,30,0.12)", width: "100%", maxWidth: 520, overflow: "hidden" }}>
        {/* Header */}
        <div style={{ background: "var(--forest)", padding: "1.75rem 2rem" }}>
          <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "none", border: "none", color: "rgba(247,242,232,0.55)", fontSize: "0.8rem", cursor: "pointer", marginBottom: "1rem", padding: 0 }}>
            <Icon name="back" size={14} color="currentColor" /> {t("auth.backToLogin")}
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ background: "var(--gold)", borderRadius: "8px", padding: "0.3rem 0.4rem", display: "flex" }}>
              <Icon name="lotus" size={18} color="#fff" />
            </div>
            <span style={{ fontFamily: "'Lora', serif", fontSize: "1.1rem", fontWeight: 600, color: "var(--cream)" }}>AyurCase</span>
          </div>
          <h2 style={{ fontFamily: "'Lora', serif", color: "var(--cream)", fontSize: "1.2rem", fontWeight: 600, marginTop: "0.75rem" }}>
            {role === "patient" ? t("reg.patientTitle") : t("reg.doctorTitle")}
          </h2>
          {isDoctor && <p style={{ color: "rgba(247,242,232,0.55)", fontSize: "0.78rem", marginTop: "0.2rem" }}>{t("reg.doctorSub")}</p>}
        </div>

        {/* Step bar */}
        <div style={{ display: "flex", padding: "1.25rem 2rem 0" }}>
          {steps.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <div style={{ width: 26, height: 26, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.72rem", fontWeight: 700, background: i < step ? "var(--sage)" : i === step ? "var(--forest)" : "var(--border-color)", color: i <= step ? "#fff" : "var(--text-muted)" }}>
                  {i < step ? <Icon name="check" size={13} color="#fff" /> : i + 1}
                </div>
                <span style={{ fontSize: "0.72rem", fontWeight: i === step ? 600 : 400, color: i === step ? "var(--text-primary)" : "var(--text-muted)", display: "none" }}>{s}</span>
              </div>
              {i < steps.length - 1 && <div style={{ flex: 1, height: 1, background: i < step ? "var(--sage)" : "var(--border-color)", margin: "0 0.4rem" }} />}
            </div>
          ))}
        </div>

        <div style={{ padding: "1.25rem 2rem" }}>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)", marginBottom: "1.25rem" }}>{steps[step]}</h3>

          {/* Patient fields */}
          {!isDoctor && step === 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div style={{ gridColumn: "span 2" }}><Field label={t("reg.fullName")} placeholder="Your full name" /></div>
              <Field label={t("reg.dob")} type="date" />
              <Field label={t("reg.placeholderGender")} placeholder="Male / Female / Other" />
              <Field label={t("reg.bloodGroup")} placeholder="B+, A+, O-, …" />
              <Field label={t("reg.abhaIdOpt")} placeholder="XX-XXXX-XXXX-XXXX" />
            </div>
          )}
          {!isDoctor && step === 1 && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <Field label="Phone" type="tel" placeholder="+91 98000 00000" />
              <Field label="Email" type="email" placeholder="you@example.com" />
              <div style={{ gridColumn: "span 2" }}><Field label="Address" placeholder="Full address" /></div>
              <Field label={t("reg.emergencyName")} placeholder="Relative name" />
              <Field label={t("reg.relationship")} placeholder="Parent / Spouse / …" />
              <div style={{ gridColumn: "span 2" }}><Field label={t("reg.emergencyPhone")} type="tel" placeholder="+91 98000 00000" /></div>
            </div>
          )}
          {!isDoctor && step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <Field label={t("reg.allergies")} placeholder="Medications, substances, foods (if any)" />
              <Field label={t("reg.chronicConditions")} placeholder="Diabetes, hypertension, etc." />
              <Field label={t("reg.currentMeds")} placeholder="Any ongoing medicines" />
              <div>
                <label style={labelStyle}>{t("reg.createPassword")}</label>
                <input style={inputStyle} type="password" placeholder="Create a password" />
              </div>
            </div>
          )}

          {/* Doctor fields */}
          {isDoctor && step === 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div style={{ gridColumn: "span 2" }}><Field label={t("reg.fullName")} placeholder="Dr. Your Name" /></div>
              <Field label="Phone" type="tel" placeholder="+91 98000 00000" />
              <Field label="Email" type="email" placeholder="name@institution.gov.in" />
              <Field label={t("reg.dob")} type="date" />
              <Field label={t("reg.placeholderGender")} placeholder="Male / Female / Other" />
            </div>
          )}
          {isDoctor && step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <Field label={t("reg.qualification")} placeholder="BAMS, MD Ayurveda, PhD…" />
              <Field label={t("reg.specialization")} placeholder="Kayachikitsa, Panchakarma, Streeroga…" />
              <Field label={t("reg.regNumber")} placeholder="State Council Reg. No." />
              <Field label={t("reg.yearsExp")} type="number" placeholder="e.g. 8" />
            </div>
          )}
          {isDoctor && step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <Field label={t("reg.institutionName")} placeholder="All India Institute of Ayurveda, etc." />
              <Field label={t("reg.institutionAddress")} placeholder="Full address" />
              <div style={{ background: "var(--parchment)", borderRadius: "10px", padding: "0.9rem 1rem" }}>
                <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  <strong style={{ color: "var(--forest)" }}>{t("reg.aiiaNote")}</strong>
                </div>
              </div>
              <div>
                <label style={labelStyle}>{t("reg.createPassword")}</label>
                <input style={inputStyle} type="password" placeholder="Create a password" />
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5rem" }}>
            <button className="btn-outline" onClick={() => step > 0 ? setStep(s => s - 1) : onBack()} style={{ visibility: step === 0 ? "hidden" : "visible" }}>← {step === 0 ? t("common.back") : t("common.previous")}</button>
            {step < steps.length - 1
              ? <button className="btn-primary" onClick={() => setStep(s => s + 1)}>{t("common.continue")} →</button>
              : <button className="btn-gold" onClick={() => onSuccess(role)}>{isDoctor ? t("reg.submitVerification") : t("reg.createAccount")}</button>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
