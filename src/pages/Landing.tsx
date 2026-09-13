import Icon from "../components/shared/Icon";
import { useT, LANGUAGES } from "../i18n";

function HeroBotanical() {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      <svg
        className="leaf-float-1"
        style={{
          position: "absolute",
          top: "-4%",
          left: "-2%",
          width: 360,
          opacity: 0.14,
        }}
        viewBox="0 0 400 500"
        fill="none"
      >
        <line
          x1="200"
          y1="480"
          x2="200"
          y2="60"
          stroke="#7FBA6A"
          strokeWidth="5"
        />

        {[80, 130, 180, 230, 280, 330].map((y, i) => (
          <g key={y}>
            <ellipse
              cx={i % 2 === 0 ? 165 : 235}
              cy={y}
              rx={38}
              ry={16}
              transform={`rotate(${i % 2 === 0 ? -35 : 35
                } ${i % 2 === 0 ? 165 : 235} ${y})`}
              fill="#6BAD55"
            />

            <ellipse
              cx={i % 2 === 0 ? 145 : 255}
              cy={y - 8}
              rx={22}
              ry={10}
              transform={`rotate(${i % 2 === 0 ? -50 : 50
                } ${i % 2 === 0 ? 145 : 255} ${y - 8})`}
              fill="#5A9E44"
            />

            <line
              x1="200"
              y1={y}
              x2={i % 2 === 0 ? 155 : 245}
              y2={y - 6}
              stroke="#4A8A34"
              strokeWidth="2"
              opacity="0.7"
            />
          </g>
        ))}
      </svg>

      <svg
        className="leaf-float-2 shimmer"
        style={{
          position: "absolute",
          top: "20%",
          right: "4%",
          width: 240,
          opacity: 0.09,
        }}
        viewBox="0 0 240 240"
        fill="none"
      >
        {[0, 40, 80, 120, 160, 200, 240, 280, 320].map(
          (deg, i) => (
            <ellipse
              key={i}
              cx="120"
              cy="120"
              rx="72"
              ry="24"
              transform={`rotate(${deg} 120 120) translate(0 -48)`}
              fill="#D4AE5A"
            />
          ),
        )}

        <circle
          cx="120"
          cy="120"
          r="28"
          fill="#B8963E"
          opacity="0.6"
        />

        <circle
          cx="120"
          cy="120"
          r="14"
          fill="#D4AE5A"
          opacity="0.9"
        />
      </svg>

      <svg
        className="leaf-float-3"
        style={{
          position: "absolute",
          bottom: "10%",
          left: "3%",
          width: 220,
          opacity: 0.11,
        }}
        viewBox="0 0 220 220"
        fill="none"
      >
        <ellipse
          cx="110"
          cy="110"
          rx="90"
          ry="30"
          transform="rotate(-25 110 110)"
          fill="#7FBA6A"
        />

        <ellipse
          cx="80"
          cy="95"
          rx="70"
          ry="22"
          transform="rotate(15 80 95)"
          fill="#5A9E44"
        />

        <line
          x1="20"
          y1="130"
          x2="180"
          y2="85"
          stroke="#4A8A34"
          strokeWidth="3"
          opacity="0.6"
        />

        {[40, 65, 90, 115, 140, 165].map((x, i) => (
          <line
            key={i}
            x1={x}
            y1={i % 2 === 0 ? 105 : 118}
            x2={x + 10}
            y2={i % 2 === 0 ? 90 : 132}
            stroke="#4A8A34"
            strokeWidth="1.5"
            opacity="0.6"
          />
        ))}
      </svg>

      <svg
        className="leaf-float-4 shimmer"
        style={{
          position: "absolute",
          bottom: "20%",
          right: "10%",
          width: 110,
          opacity: 0.07,
        }}
        viewBox="0 0 110 110"
        fill="none"
      >
        <ellipse
          cx="55"
          cy="82"
          rx="44"
          ry="17"
          fill="#D4AE5A"
        />

        <path
          d="M16 82 Q11 50 55 44 Q99 50 94 82Z"
          fill="#B8963E"
        />

        <line
          x1="44"
          y1="22"
          x2="77"
          y2="60"
          stroke="#D4AE5A"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <svg
        className="leaf-float-5"
        style={{
          position: "absolute",
          top: "55%",
          left: "45%",
          width: 120,
          opacity: 0.08,
        }}
        viewBox="0 0 120 120"
        fill="none"
      >
        <ellipse
          cx="60"
          cy="60"
          rx="50"
          ry="18"
          transform="rotate(-40 60 60)"
          fill="#7FBA6A"
        />

        <ellipse
          cx="60"
          cy="60"
          rx="38"
          ry="14"
          transform="rotate(30 60 60)"
          fill="#5A9E44"
        />
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(circle, rgba(212,174,90,0.08) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      {[
        { top: "12%", left: "22%", r: 5 },
        { top: "68%", left: "18%", r: 3 },
        { top: "40%", right: "22%", r: 5 },
        { top: "78%", right: "30%", r: 4 },
        { top: "22%", left: "58%", r: 3 },
        { top: "50%", left: "38%", r: 4 },
        { top: "85%", left: "55%", r: 3 },
        { top: "8%", right: "28%", r: 4 },
      ].map((dot, i) => (
        <div
          key={i}
          className="shimmer"
          style={{
            position: "absolute",
            ...dot,
            width: dot.r * 2,
            height: dot.r * 2,
            background: "rgba(212,174,90,0.4)",
            borderRadius: "50%",
          }}
        />
      ))}

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 40%, transparent 25%, rgba(8,18,4,0.6) 100%)",
        }}
      />
    </div>
  );
}

interface Props {
  onLogin: (role?: "patient" | "doctor" | "admin" | null) => void;
  onRegister: (role?: "patient" | "doctor") => void;
}

export default function Landing({ onLogin }: Props) {
  const { t, lang, setLang } = useT();

  return (
    <div
      style={{
        fontFamily: "'Inter', sans-serif",
        background: "var(--cream)",
        minHeight: "100vh",
      }}
    >
      {/* Fixed navigation */}
      <nav
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 40,
          padding: "1rem 2.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "rgba(26,46,14,0.88)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <div
            style={{
              background: "var(--gold)",
              borderRadius: "8px",
              padding: "0.3rem 0.4rem",
              display: "flex",
            }}
          >
            <Icon name="lotus" size={20} color="#fff" />
          </div>

          <span
            style={{
              fontFamily: "'Lora', serif",
              fontSize: "1.25rem",
              fontWeight: 600,
              color: "var(--cream)",
              letterSpacing: "-0.02em",
            }}
          >
            AyurCase
          </span>
        </div>

        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            alignItems: "center",
          }}
        >
          <button
            type="button"
            className="btn-outline"
            style={{
              color: "var(--cream)",
              borderColor: "rgba(247,242,232,0.35)",
              padding: "0.45rem 1.1rem",
              fontSize: "0.82rem",
            }}
            onClick={() => onLogin(null)}
          >
            {t("landing.signIn")}
          </button>

          <button
            type="button"
            className="btn-gold"
            style={{
              padding: "0.45rem 1.1rem",
              fontSize: "0.82rem",
            }}
            onClick={() => onLogin(null)}
          >
            {t("landing.getStarted")}
          </button>

          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as any)}
            aria-label="Select language"
            style={{
              background: "rgba(247,242,232,0.08)",
              border: "1px solid rgba(247,242,232,0.25)",
              borderRadius: "8px",
              color: "rgba(247,242,232,0.8)",
              fontSize: "0.78rem",
              padding: "0.4rem 0.5rem",
              cursor: "pointer",
              outline: "none",
            }}
          >
            {LANGUAGES.map((language) => (
              <option
                key={language.code}
                value={language.code}
                style={{ background: "#1a2e0e" }}
              >
                {language.label}
              </option>
            ))}
          </select>
        </div>
      </nav>

      {/* Hero section */}
      <section
        className="hero-bg"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          paddingTop: 80,
        }}
      >
        <HeroBotanical />

        <div
          style={{
            position: "relative",
            zIndex: 2,
            textAlign: "center",
            maxWidth: 780,
            padding: "2rem 1.5rem",
          }}
        >
          <div
            className="fade-up"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "rgba(184,150,62,0.18)",
              border: "1px solid rgba(212,174,90,0.3)",
              borderRadius: "100px",
              padding: "0.3rem 1rem",
              marginBottom: "2rem",
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "var(--gold-light)",
              }}
            />

            <span
              style={{
                color: "var(--gold-light)",
                fontSize: "0.75rem",
                fontWeight: 500,
                letterSpacing: "0.09em",
                textTransform: "uppercase",
              }}
            >
              {t("landing.tagline")}
            </span>
          </div>

          <h1
            className="fade-up-2"
            style={{
              fontFamily: "'Lora', serif",
              fontSize: "clamp(2.6rem, 5.5vw, 4.25rem)",
              fontWeight: 700,
              color: "#F7F2E8",
              lineHeight: 1.14,
              marginBottom: "1.4rem",
              letterSpacing: "-0.02em",
            }}
          >
            {t("landing.heroTitle")}
            <br />
            <em
              style={{
                color: "var(--gold-light)",
                fontStyle: "italic",
              }}
            >
              {t("landing.heroTitleEm")}
            </em>
          </h1>

          <p
            className="fade-up-3"
            style={{
              color: "rgba(247,242,232,0.7)",
              fontSize: "1.1rem",
              lineHeight: 1.75,
              marginBottom: "2.25rem",
              maxWidth: 520,
              margin: "0 auto 2.25rem",
            }}
          >
            {t("landing.heroSub")}
          </p>

          <div
            className="fade-up-4"
            style={{
              display: "flex",
              gap: "0.875rem",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              className="btn-gold"
              style={{
                fontSize: "0.95rem",
                padding: "0.85rem 2.1rem",
              }}
              onClick={() => onLogin("patient")}
            >
              {t("landing.patientPortalBtn")}
            </button>

            <button
              type="button"
              className="btn-outline"
              style={{
                fontSize: "0.95rem",
                padding: "0.85rem 2.1rem",
                color: "var(--cream)",
                borderColor: "rgba(247,242,232,0.35)",
              }}
              onClick={() => onLogin("doctor")}
            >
              {t("landing.doctorPortalBtn")}
            </button>
          </div>

          <div
            className="fade-up-4"
            style={{
              display: "flex",
              gap: "2.5rem",
              justifyContent: "center",
              marginTop: "4.5rem",
              flexWrap: "wrap",
            }}
          >
            {[
              ["12,000+", t("landing.stat.patients")],
              ["350+", t("landing.stat.practitioners")],
              ["AIIA", t("landing.stat.certified")],
              ["98%", t("landing.stat.satisfaction")],
            ].map(([number, label]) => (
              <div key={label} style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: "'Lora', serif",
                    fontSize: "1.75rem",
                    fontWeight: 700,
                    color: "var(--gold-light)",
                  }}
                >
                  {number}
                </div>

                <div
                  style={{
                    color: "rgba(247,242,232,0.45)",
                    fontSize: "0.7rem",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    marginTop: "0.2rem",
                  }}
                >
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            bottom: "1.75rem",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.4rem",
          }}
        >
          <span
            style={{
              color: "rgba(247,242,232,0.3)",
              fontSize: "0.65rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            {t("landing.scroll")}
          </span>

          <div
            style={{
              width: 1,
              height: 36,
              background:
                "linear-gradient(to bottom, rgba(212,174,90,0.4), transparent)",
            }}
          />
        </div>
      </section>

      {/* Features section */}
      <section
        style={{
          padding: "6rem 2.5rem",
          background: "var(--parchment)",
        }}
      >
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div
            style={{
              textAlign: "center",
              marginBottom: "3.5rem",
            }}
          >
            <h2
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "2.25rem",
                fontWeight: 600,
                color: "var(--text-primary)",
                marginBottom: "0.875rem",
              }}
            >
              {t("landing.featureTitle")}
            </h2>

            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: "1rem",
                maxWidth: 460,
                margin: "0 auto",
                lineHeight: 1.7,
              }}
            >
              {t("landing.featureSub")}
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit,minmax(280px,1fr))",
              gap: "1.25rem",
            }}
          >
            {[
              {
                icon: "clipboard",
                title: t("landing.feat.caseTaking"),
                desc: t("landing.feat.caseTakingDesc"),
              },
              {
                icon: "file",
                title: t("landing.feat.records"),
                desc: t("landing.feat.recordsDesc"),
              },
              {
                icon: "pill",
                title: t("landing.feat.prescriptions"),
                desc: t("landing.feat.prescriptionsDesc"),
              },
              {
                icon: "mic",
                title: t("landing.feat.voice"),
                desc: t("landing.feat.voiceDesc"),
              },
              {
                icon: "calendar",
                title: t("landing.feat.appointments"),
                desc: t("landing.feat.appointmentsDesc"),
              },
              {
                icon: "qr",
                title: t("landing.feat.abha"),
                desc: t("landing.feat.abhaDesc"),
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="card-hover"
                style={{
                  background: "#fff",
                  border: "1px solid var(--border-color)",
                  borderRadius: "16px",
                  padding: "1.75rem",
                }}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    background: "var(--cream)",
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "1.1rem",
                  }}
                >
                  <Icon
                    name={feature.icon}
                    size={21}
                    color="var(--forest)"
                  />
                </div>

                <h3
                  style={{
                    fontFamily: "'Lora', serif",
                    fontSize: "1.05rem",
                    fontWeight: 600,
                    marginBottom: "0.55rem",
                    color: "var(--text-primary)",
                  }}
                >
                  {feature.title}
                </h3>

                <p
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: "0.875rem",
                    lineHeight: 1.65,
                  }}
                >
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Portals section */}
      <section
        style={{
          padding: "5rem 2.5rem",
          background: "#fff",
        }}
      >
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div
            style={{
              textAlign: "center",
              marginBottom: "2.5rem",
            }}
          >
            <h2
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "2rem",
                fontWeight: 600,
                color: "var(--text-primary)",
                marginBottom: "0.6rem",
              }}
            >
              Choose Your Portal
            </h2>

            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.95rem",
              }}
            >
              Access the platform through your dedicated portal.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: "2rem",
            }}
          >
            {[
              {
                label: t("landing.portal.patient"),
                desc: t("landing.portal.patientDesc"),
                icon: "user",
                role: "patient" as const,
                action: t("landing.portal.patientBtn"),
              },
              {
                label: t("landing.portal.doctor"),
                desc: t("landing.portal.doctorDesc"),
                icon: "stethoscope",
                role: "doctor" as const,
                action: t("landing.portal.doctorBtn"),
              },
              {
                label: t("landing.portal.admin"),
                desc: t("landing.portal.adminDesc"),
                icon: "shield",
                role: "admin" as const,
                action: t("landing.portal.adminBtn"),
              },
            ].map((portal) => (
              <div
                key={portal.label}
                style={{
                  background: "var(--parchment)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "20px",
                  padding: "2rem",
                }}
              >
                <div
                  style={{
                    width: 50,
                    height: 50,
                    background: "var(--forest)",
                    borderRadius: "14px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "1.25rem",
                  }}
                >
                  <Icon
                    name={portal.icon}
                    size={24}
                    color="var(--cream)"
                  />
                </div>

                <h3
                  style={{
                    fontFamily: "'Lora', serif",
                    fontSize: "1.25rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    marginBottom: "0.6rem",
                  }}
                >
                  {portal.label}
                </h3>

                <p
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: "0.875rem",
                    lineHeight: 1.65,
                    marginBottom: "1.5rem",
                  }}
                >
                  {portal.desc}
                </p>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ fontSize: "0.875rem" }}
                  onClick={() => onLogin(portal.role)}
                >
                  {portal.action}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          background: "var(--forest)",
          padding: "2rem 2.5rem",
        }}
      >
        <div
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <div
              style={{
                background: "var(--gold)",
                borderRadius: "7px",
                padding: "0.25rem 0.35rem",
                display: "flex",
              }}
            >
              <Icon name="lotus" size={16} color="#fff" />
            </div>

            <span
              style={{
                fontFamily: "'Lora', serif",
                color: "var(--cream)",
                fontSize: "1rem",
                fontWeight: 600,
              }}
            >
              AyurCase
            </span>
          </div>

          <div
            style={{
              display: "flex",
              gap: "1.5rem",
              flexWrap: "wrap",
            }}
          >
            {[
              {
                key: "patient",
                label: t("portal.patient"),
              },
              {
                key: "doctor",
                label: t("portal.practitioner"),
              },
            ].map((link) => (
              <button
                key={link.key}
                type="button"
                onClick={() => onLogin(link.key as "patient" | "doctor")}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "rgba(247,242,232,0.5)",
                  fontSize: "0.8rem",
                }}
              >
                {link.label}
              </button>
            ))}
          </div>

          <span
            style={{
              color: "rgba(247,242,232,0.3)",
              fontSize: "0.78rem",
            }}
          >
            {t("landing.footerTagline")}
          </span>
        </div>
      </footer>
    </div>
  );
}