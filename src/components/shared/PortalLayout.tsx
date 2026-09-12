import Icon from "./Icon";
import { useT, LANGUAGES } from "../../i18n";

interface NavItem { id: string; label: string; icon: string; badge?: number }

interface Props {
  userLabel: string;
  userSub: string;
  userInitials: string;
  navItems: NavItem[];
  activeSection: string;
  onSelect: (s: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function PortalLayout({ userLabel, userSub, userInitials, navItems, activeSection, onSelect, onLogout, children }: Props) {
  const { t, lang, setLang } = useT();
  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>
      {/* Sidebar */}
      <aside style={{ background: "var(--forest)", width: 240, flexShrink: 0, display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh", overflowY: "auto" }}>
        {/* Logo */}
        <div style={{ padding: "1.5rem 1.25rem 1rem", borderBottom: "1px solid rgba(247,242,232,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
            <div style={{ background: "var(--gold)", borderRadius: "8px", padding: "0.3rem 0.4rem", display: "flex" }}>
              <Icon name="lotus" size={18} color="#fff" />
            </div>
            <span style={{ fontFamily: "'Lora', serif", fontSize: "1.1rem", fontWeight: 600, color: "var(--cream)" }}>AyurCase</span>
          </div>
          {/* User chip */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", background: "rgba(247,242,232,0.07)", borderRadius: "10px", padding: "0.6rem 0.75rem" }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--gold)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <span style={{ color: "#fff", fontSize: "0.7rem", fontWeight: 700 }}>{userInitials}</span>
            </div>
            <div style={{ overflow: "hidden" }}>
              <div style={{ color: "var(--cream)", fontSize: "0.82rem", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{userLabel}</div>
              <div style={{ color: "rgba(247,242,232,0.45)", fontSize: "0.68rem" }}>{userSub}</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "0.75rem 0" }}>
          {navItems.map(item => (
            <div
              key={item.id}
              onClick={() => onSelect(item.id)}
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: "0.6rem", padding: "0.65rem 1rem", borderRadius: "10px",
                margin: "0.1rem 0.6rem", cursor: "pointer", transition: "all 0.2s",
                color: activeSection === item.id ? "var(--gold-light)" : "rgba(247,242,232,0.62)",
                background: activeSection === item.id ? "rgba(184,150,62,0.18)" : "transparent",
                borderLeft: activeSection === item.id ? "3px solid var(--gold)" : "3px solid transparent",
                fontSize: "0.845rem", fontWeight: activeSection === item.id ? 600 : 400,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <Icon name={item.icon} size={16} color="currentColor" />
                {item.label}
              </div>
              {item.badge != null && item.badge > 0 && (
                <span style={{ background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, borderRadius: "100px", padding: "0.1rem 0.45rem", minWidth: 18, textAlign: "center" }}>{item.badge}</span>
              )}
            </div>
          ))}
        </nav>

        {/* Bottom */}
        <div style={{ padding: "0.75rem 0.6rem", borderTop: "1px solid rgba(247,242,232,0.08)" }}>
          <div style={{ padding: "0.5rem 1rem 0" }}>
            <select
              value={lang}
              onChange={e => setLang(e.target.value as any)}
              aria-label="Select language"
              style={{
                width: "100%", background: "rgba(247,242,232,0.08)", border: "1px solid rgba(247,242,232,0.15)",
                borderRadius: "8px", color: "rgba(247,242,232,0.7)", fontSize: "0.78rem", padding: "0.45rem 0.6rem",
                cursor: "pointer", outline: "none", fontFamily: "'Inter', sans-serif",
              }}
            >
              {LANGUAGES.map(l => <option key={l.code} value={l.code} style={{ background: "#2C4A1E", color: "#F7F2E8" }}>{l.label}</option>)}
            </select>
          </div>
          <div
            onClick={onLogout}
            style={{ display: "flex", alignItems: "center", gap: "0.6rem", padding: "0.65rem 1rem", borderRadius: "10px", cursor: "pointer", color: "rgba(247,242,232,0.45)", fontSize: "0.845rem", transition: "all 0.2s" }}
          >
            <Icon name="logout" size={16} color="currentColor" />
            {t('common.signOut')}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, background: "var(--cream)", overflowY: "auto", minHeight: "100vh" }}>
        {children}
      </main>
    </div>
  );
}
