import { useState } from "react";
import PortalLayout from "../../components/shared/PortalLayout";
import Icon from "../../components/shared/Icon";
import { useT } from "../../i18n";
import { DOCTOR_PATIENTS, ADMIN_DOCTORS, AUDIT_LOGS } from "../../data/sampleData";

type Section = "overview" | "patients" | "doctors" | "verification" | "security" | "settings";
interface Props { onLogout: () => void }

const Card = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", ...style }}>{children}</div>
);
const Badge = ({ label, color }: { label: string; color: string }) => <span className={`badge badge-${color}`}>{label}</span>;
const SH = ({ title, sub }: { title: string; sub?: string }) => (
  <div style={{ marginBottom: "1.75rem" }}>
    <h1 style={{ fontFamily: "'Lora', serif", fontSize: "1.65rem", fontWeight: 600, color: "var(--text-primary)" }}>{title}</h1>
    {sub && <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: "0.25rem" }}>{sub}</p>}
  </div>
);

function Overview() {
  const { t } = useT();
  const pendingDoctors = ADMIN_DOCTORS.filter(d => d.status === "Pending").length;
  return (
    <div style={{ padding: "2.5rem" }}>
      <SH title={t("adm.over.title")} sub={t("adm.over.sub")} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "1rem", marginBottom: "2rem" }}>
        {[
          { label: t("adm.over.totalPatients"), value: DOCTOR_PATIENTS.length + 120, icon: "users", color: "var(--forest)" },
          { label: t("adm.over.totalDoctors"), value: ADMIN_DOCTORS.length, icon: "stethoscope", color: "var(--bark)" },
          { label: t("adm.over.verifiedDoctors"), value: ADMIN_DOCTORS.filter(d => d.status === "Verified").length, icon: "check", color: "var(--sage)" },
          { label: t("adm.over.pendingVerif"), value: pendingDoctors, icon: "alert-circle", color: "var(--gold)" },
        ].map(s => (
          <div key={s.label} style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", padding: "1.25rem" }}>
            <div style={{ width: 36, height: 36, borderRadius: "10px", background: "var(--parchment)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "0.6rem" }}>
              <Icon name={s.icon} size={18} color={s.color} />
            </div>
            <div style={{ fontFamily: "'Lora', serif", fontSize: "1.8rem", fontWeight: 700, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--text-secondary)", marginTop: "0.2rem" }}>{s.label}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <Card>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("adm.over.registeredToday")}</h3>
          </div>
          <div style={{ padding: "1rem 1.5rem", display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>{t("adm.over.newPatients")}</span>
            <strong>3</strong>
          </div>
          <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>{t("adm.over.newDoctors")}</span>
            <strong>{pendingDoctors}</strong>
          </div>
          <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>{t("adm.over.scheduledAppts")}</span>
            <strong>5</strong>
          </div>
        </Card>
        <Card>
          <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("adm.over.recentAudit")}</h3>
            <button style={{ background: "none", border: "none", cursor: "pointer", color: "var(--forest)", fontSize: "0.78rem", fontWeight: 600 }}>{t("common.viewAll")}</button>
          </div>
          {AUDIT_LOGS.slice(0, 4).map((log, i) => (
            <div key={log.id} style={{ padding: "0.875rem 1.5rem", borderBottom: i < 3 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-primary)", fontWeight: 500 }}>{log.action}</div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{log.user} · {log.time}</div>
              </div>
              <Badge label={log.status} color={log.status === "Success" ? "green" : "bark"} />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function PatientManagement() {
  const { t } = useT();
  const [search, setSearch] = useState("");
  const patients = DOCTOR_PATIENTS.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search));
  return (
    <div style={{ padding: "2.5rem" }}>
      <SH title={t("adm.pat.title")} sub={t("adm.pat.sub")} />
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem" }}>
        <div style={{ flex: 1, position: "relative" }}>
          <input style={{ width: "100%", padding: "0.65rem 0.9rem 0.65rem 2.25rem", border: "1.5px solid var(--border-color)", borderRadius: "10px", fontSize: "0.875rem", background: "#fff", color: "var(--text-primary)" }} placeholder={t("common.search")} value={search} onChange={e => setSearch(e.target.value)} />
          <div style={{ position: "absolute", left: "0.7rem", top: "50%", transform: "translateY(-50%)" }}><Icon name="search" size={15} color="var(--text-muted)" /></div>
        </div>
      </div>
      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.845rem" }}>
          <thead>
            <tr style={{ background: "var(--cream)", borderBottom: "1px solid var(--border-color)" }}>
              {[t("common.name"), "Patient ID", "Issue", "Status", "Last Visit", "ABHA"].map(h => (
                <th key={h} style={{ padding: "0.75rem 1.25rem", textAlign: "left", fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {patients.map((p, i) => (
              <tr key={p.id} style={{ borderBottom: i < patients.length - 1 ? "1px solid var(--border-color)" : "none" }}>
                <td style={{ padding: "0.875rem 1.25rem", fontWeight: 600, color: "var(--text-primary)" }}>{p.name}</td>
                <td style={{ padding: "0.875rem 1.25rem", fontFamily: "'DM Mono', monospace", fontSize: "0.72rem", color: "var(--text-muted)" }}>{p.id}</td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-secondary)", maxWidth: 180 }}>{p.issue}</td>
                <td style={{ padding: "0.875rem 1.25rem" }}><Badge label={p.status} color={p.status === "Active" ? "green" : "gold"} /></td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>{p.lastVisit}</td>
                <td style={{ padding: "0.875rem 1.25rem", fontFamily: "'DM Mono', monospace", fontSize: "0.72rem", color: "var(--forest)" }}>{p.abha}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function DoctorManagement() {
  const { t } = useT();
  return (
    <div style={{ padding: "2.5rem" }}>
      <SH title={t("adm.doc.title")} />
      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.845rem" }}>
          <thead>
            <tr style={{ background: "var(--cream)", borderBottom: "1px solid var(--border-color)" }}>
              {["Doctor","Email","Qualification","Specialization","Status","Patients","Registered"].map(h => (
                <th key={h} style={{ padding: "0.75rem 1.25rem", textAlign: "left", fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ADMIN_DOCTORS.map((d, i) => (
              <tr key={d.id} style={{ borderBottom: i < ADMIN_DOCTORS.length - 1 ? "1px solid var(--border-color)" : "none" }}>
                <td style={{ padding: "0.875rem 1.25rem" }}>
                  <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{d.name}</div>
                  <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{d.id}</div>
                </td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>{d.email}</td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-secondary)" }}>{d.qualification}</td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-secondary)" }}>{d.specialization}</td>
                <td style={{ padding: "0.875rem 1.25rem" }}><Badge label={d.status} color={d.status === "Verified" ? "green" : d.status === "Pending" ? "gold" : "bark"} /></td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-secondary)" }}>{d.patients}</td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>{d.registered}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Verification() {
  const { t } = useT();
  const [doctors, setDoctors] = useState(ADMIN_DOCTORS);
  const pending = doctors.filter(d => d.status === "Pending");
  const approve = (id: string) => setDoctors(ds => ds.map(d => d.id === id ? { ...d, status: "Verified" } : d));
  const reject = (id: string) => setDoctors(ds => ds.map(d => d.id === id ? { ...d, status: "Rejected" } : d));

  return (
    <div style={{ padding: "2.5rem" }}>
      <SH title={t("adm.ver.title")} sub={t("adm.ver.sub")} />
      {pending.length === 0 && (
        <div style={{ background: "#fff", border: "1px solid var(--border-color)", borderRadius: "14px", padding: "3rem", textAlign: "center" }}>
          <Icon name="check" size={40} color="var(--sage)" />
          <p style={{ color: "var(--text-muted)", marginTop: "0.75rem" }}>{t("adm.ver.allProcessed")}</p>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {pending.map(d => (
          <Card key={d.id} style={{ padding: "1.5rem 1.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.35rem" }}>
                  <div style={{ fontFamily: "'Lora', serif", fontSize: "1.05rem", fontWeight: 600, color: "var(--text-primary)" }}>{d.name}</div>
                  <Badge label={t("adm.ver.verificationPending")} color="gold" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "1rem", marginTop: "0.75rem" }}>
                  {[["Email",d.email],["Qualification",d.qualification],["Specialization",d.specialization],["Institution",d.institution],["Registered",d.registered]].map(([k,v]) => (
                    <div key={k as string}>
                      <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--text-muted)", marginBottom: "0.2rem" }}>{k}</div>
                      <div style={{ fontSize: "0.82rem", fontWeight: 500, color: "var(--text-primary)" }}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", flexShrink: 0, marginLeft: "1.5rem" }}>
                <button onClick={() => approve(d.id)} className="btn-primary" style={{ fontSize: "0.82rem", padding: "0.55rem 1.1rem" }}>{t("common.approve")}</button>
                <button onClick={() => reject(d.id)} style={{ background: "#FEE2E2", color: "#991B1B", border: "none", borderRadius: "100px", padding: "0.55rem 1.1rem", fontSize: "0.82rem", cursor: "pointer", fontWeight: 600 }}>{t("common.reject")}</button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      {doctors.filter(d => d.status !== "Pending").length > 0 && (
        <div style={{ marginTop: "2rem" }}>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.75rem" }}>{t("adm.ver.processedSection")}</h3>
          <Card>
            {doctors.filter(d => d.status !== "Pending").map((d, i, arr) => (
              <div key={d.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.875rem 1.5rem", borderBottom: i < arr.length - 1 ? "1px solid var(--border-color)" : "none" }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)", marginRight: "0.5rem" }}>{d.name}</span>
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{d.qualification} · {d.institution}</span>
                </div>
                <Badge label={d.status === "Verified" ? t("common.verified") : t("common.rejected")} color={d.status === "Verified" ? "green" : "bark"} />
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}

function Security() {
  const { t } = useT();
  return (
    <div style={{ padding: "2.5rem" }}>
      <SH title={t("adm.sec.title")} sub={t("adm.sec.sub")} />
      <Card>
        <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text-primary)" }}>{t("adm.sec.auditTrail")}</h3>
          <button style={{ background: "none", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "0.35rem 0.75rem", fontSize: "0.75rem", cursor: "pointer", color: "var(--text-secondary)" }}>{t("common.exportLogs")}</button>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.845rem" }}>
          <thead>
            <tr style={{ background: "var(--cream)", borderBottom: "1px solid var(--border-color)" }}>
              {[t("adm.sec.action"), t("adm.sec.user"), t("adm.sec.ip"), t("adm.sec.timestamp"), "Status"].map(h => (
                <th key={h} style={{ padding: "0.65rem 1.25rem", textAlign: "left", fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AUDIT_LOGS.map((log, i) => (
              <tr key={log.id} style={{ borderBottom: i < AUDIT_LOGS.length - 1 ? "1px solid var(--border-color)" : "none" }}>
                <td style={{ padding: "0.875rem 1.25rem", fontWeight: 600, color: "var(--text-primary)" }}>{log.action}</td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-secondary)" }}>{log.user}</td>
                <td style={{ padding: "0.875rem 1.25rem", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", color: "var(--text-muted)" }}>{log.ip}</td>
                <td style={{ padding: "0.875rem 1.25rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>{log.time}</td>
                <td style={{ padding: "0.875rem 1.25rem" }}><Badge label={log.status} color={log.status === "Success" ? "green" : "bark"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function AdminSettings() {
  const { t } = useT();
  const groups = [
    { section: t("adm.set.platform"), items: [t("adm.set.generalSettings"), "ABHA Integration Config", "AIIA Institutional Access"] },
    { section: t("adm.set.security"), items: [t("adm.set.sessionMgmt"), t("adm.set.twoFactor"), "IP Allowlist"] },
    { section: t("adm.set.data"), items: [t("adm.set.backup"), t("adm.set.resetDemo"), t("adm.set.exportData")] },
  ];
  return (
    <div style={{ padding: "2.5rem", maxWidth: 560 }}>
      <SH title={t("nav.settings")} />
      {groups.map(g => (
        <Card key={g.section} style={{ marginBottom: "1.25rem", overflow: "hidden" }}>
          <div style={{ padding: "0.875rem 1.5rem", borderBottom: "1px solid var(--border-color)", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gold)", fontWeight: 600 }}>{g.section}</div>
          {g.items.map((item, i) => (
            <div key={item} style={{ padding: "0.875rem 1.5rem", borderBottom: i < g.items.length - 1 ? "1px solid var(--border-color)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
              <span style={{ fontSize: "0.875rem", color: "var(--text-primary)" }}>{item}</span>
              <Icon name="chevron-right" size={16} color="var(--text-muted)" />
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
}

export default function AdminPortal({ onLogout }: Props) {
  const { t } = useT();
  const [section, setSection] = useState<Section>("overview");
  const pendingCount = ADMIN_DOCTORS.filter(d => d.status === "Pending").length;

  return (
    <PortalLayout
      userLabel="Admin"
      userSub={t("portal.admin")}
      userInitials="AD"
      navItems={[
        { id: "overview", label: t("nav.overview"), icon: "home" },
        { id: "patients", label: t("nav.patientRegistry"), icon: "users" },
        { id: "doctors", label: t("nav.registeredDoctors"), icon: "stethoscope" },
        { id: "verification", label: t("nav.doctorVerification"), icon: "shield", badge: pendingCount },
        { id: "security", label: t("nav.securityAudit"), icon: "activity" },
        { id: "settings", label: t("nav.settings"), icon: "settings" },
      ]}
      activeSection={section}
      onSelect={s => setSection(s as Section)}
      onLogout={onLogout}
    >
      {section === "overview" && <Overview />}
      {section === "patients" && <PatientManagement />}
      {section === "doctors" && <DoctorManagement />}
      {section === "verification" && <Verification />}
      {section === "security" && <Security />}
      {section === "settings" && <AdminSettings />}
    </PortalLayout>
  );
}
