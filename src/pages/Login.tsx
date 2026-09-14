import { useEffect, useState } from "react";

import {
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";

import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import Icon from "../components/shared/Icon";
import { auth, db } from "../firebase";

type LoginMode = "password" | "otp" | "abha";
type Role = "patient" | "doctor" | "admin";

interface Props {
  selectedRole?: Role | null;
  onLogin: (role: Role) => void;
  onRegister: (role: "patient" | "doctor") => void;
  onBack: () => void;
}

export default function Login({
  selectedRole,
  onLogin,
  onRegister,
  onBack,
}: Props) {
  const [role, setRole] = useState<Role>(selectedRole ?? "patient");

  useEffect(() => {
    if (selectedRole) {
      setRole(selectedRole);
      setError("");
      setSuccessMessage("");
    }
  }, [selectedRole]);
  const [mode, setMode] = useState<LoginMode>("password");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [abhaId, setAbhaId] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isResettingPassword, setIsResettingPassword] =
    useState(false);

  const [showPassword, setShowPassword] = useState(false);

  /*
   * Email/password login
   */
  const handleLogin = async () => {
    setError("");
    setSuccessMessage("");

    if (mode === "abha") {
      setError(
        "ABHA login is not connected yet. Please use email and password for now.",
      );
      return;
    }

    if (mode === "otp") {
      setError(
        "OTP login is not connected yet. Please use email and password for now.",
      );
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setIsLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );

      const user = userCredential.user;

      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        setError(
          "Your authentication account exists, but your user profile was not found.",
        );

        await signOut(auth);
        return;
      }

      const userData = userDoc.data();
      const registeredRole = userData.role as Role;

      // Doctor approval is stored in verificationStatus by the Admin Portal.
      // Keep status as a legacy fallback for older user documents.
      const accountStatus = String(
        userData.verificationStatus ?? userData.status ?? "pending"
      ).toLowerCase();

      if (
        registeredRole !== "patient" &&
        registeredRole !== "doctor" &&
        registeredRole !== "admin"
      ) {
        setError(
          "Your account has an invalid user role. Please contact the administrator.",
        );

        await signOut(auth);
        return;
      }

      if (registeredRole !== role) {
        setError(
          `This account is registered as a ${registeredRole}. Please select the correct role.`,
        );

        await signOut(auth);
        return;
      }

      if (registeredRole === "doctor") {
        if (accountStatus === "rejected") {
          setError(
            "Your doctor registration was rejected by the administrator. Please contact the administrator for more information.",
          );

          await signOut(auth);
          return;
        }

        if (
          accountStatus !== "approved" &&
          accountStatus !== "verified"
        ) {
          setError(
            "Your doctor account is awaiting administrator verification. You cannot access the doctor portal yet.",
          );

          await signOut(auth);
          return;
        }
      }

      onLogin(registeredRole);
    } catch (firebaseError: any) {
      console.error("Login error:", firebaseError);

      if (
        firebaseError.code === "auth/invalid-credential" ||
        firebaseError.code === "auth/wrong-password" ||
        firebaseError.code === "auth/user-not-found"
      ) {
        setError("Incorrect email or password.");
      } else if (firebaseError.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (firebaseError.code === "auth/too-many-requests") {
        setError(
          "Too many unsuccessful attempts. Please wait and try again later.",
        );
      } else if (firebaseError.code === "auth/user-disabled") {
        setError(
          "This account has been disabled. Please contact the administrator.",
        );
      } else {
        setError(
          "Login failed. Please check your details and try again.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  /*
   * Forgot password
   *
   * Firebase sends a password-reset email to the
   * entered email address.
   */
  const handleForgotPassword = async () => {
    setError("");
    setSuccessMessage("");

    if (!email.trim()) {
      setError(
        "Please enter your email address first, then click Forgot password.",
      );
      return;
    }

    setIsResettingPassword(true);

    try {
      await sendPasswordResetEmail(auth, email.trim());

      setSuccessMessage(
        "Password reset email sent. Please check your inbox and spam folder.",
      );
    } catch (firebaseError: any) {
      console.error("Password reset error:", firebaseError);

      if (firebaseError.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (
        firebaseError.code === "auth/user-not-found"
      ) {
        setError(
          "No account was found with this email address.",
        );
      } else if (
        firebaseError.code === "auth/too-many-requests"
      ) {
        setError(
          "Too many reset requests. Please wait and try again later.",
        );
      } else if (
        firebaseError.code === "auth/network-request-failed"
      ) {
        setError(
          "Network error. Please check your internet connection and try again.",
        );
      } else {
        setError(
          "Unable to send the password reset email. Please try again.",
        );
      }
    } finally {
      setIsResettingPassword(false);
    }
  };

  /*
   * Google login
   *
   * Patient:
   * - New Google users can automatically receive a patient profile.
   *
   * Doctor:
   * - Google account must already belong to a registered doctor.
   * - Doctor must be approved by an administrator.
   *
   * Admin:
   * - Google login is not allowed.
   */
  const handleGoogleLogin = async () => {
    setError("");
    setSuccessMessage("");

    if (role === "admin") {
      setError(
        "Google sign-in is not available for administrator accounts. Please use email and password.",
      );
      return;
    }

    if (isLoading || isGoogleLoading) {
      return;
    }

    setIsGoogleLoading(true);

    try {
      const provider = new GoogleAuthProvider();

      provider.setCustomParameters({
        prompt: "select_account",
      });

      const userCredential = await signInWithPopup(
        auth,
        provider,
      );

      const user = userCredential.user;

      console.log(
        "Google authentication successful:",
        user.uid,
      );

      console.log("Google account:", user.email);

      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      /*
       * PATIENT GOOGLE LOGIN
       */
      if (role === "patient") {
        /*
         * New Google patient
         */
        if (!userDoc.exists()) {
          await setDoc(userDocRef, {
            fullName:
              user.displayName || "Google Patient",

            email: user.email || "",

            photoURL: user.photoURL || "",

            role: "patient",

            status: "active",

            authProvider: "google",

            createdAt: serverTimestamp(),
          });

          console.log(
            "New Google patient profile created.",
          );

          onLogin("patient");
          return;
        }

        /*
         * Existing Google patient
         */
        const userData = userDoc.data();

        const registeredRole = userData.role as Role;

        if (registeredRole !== "patient") {
          setError(
            `This Google account is registered as a ${registeredRole}. Please select the correct role.`,
          );

          await signOut(auth);
          return;
        }

        onLogin("patient");
        return;
      }

      /*
       * DOCTOR GOOGLE LOGIN
       */
      if (role === "doctor") {
        /*
         * Doctor profile must already exist
         */
        if (!userDoc.exists()) {
          setError(
            "This Google account is not registered as a doctor. Please complete Doctor Registration first.",
          );

          await signOut(auth);
          return;
        }

        const doctorData = userDoc.data();

        const registeredRole = doctorData.role as Role;

        // Admin approval is stored in verificationStatus.
        // status is kept only as a fallback for older doctor profiles.
        const accountStatus = String(
          doctorData.verificationStatus ??
            doctorData.status ??
            "pending"
        ).toLowerCase();

        /*
         * Check role
         */
        if (registeredRole !== "doctor") {
          setError(
            `This Google account is registered as a ${registeredRole}. Please select the correct role.`,
          );

          await signOut(auth);
          return;
        }

        /*
         * Check administrator approval
         */
        if (
          accountStatus === "rejected"
        ) {
          setError(
            "Your doctor registration was rejected by the administrator. Please contact the administrator for more information.",
          );

          await signOut(auth);
          return;
        }

        if (
          accountStatus !== "approved" &&
          accountStatus !== "verified"
        ) {
          setError(
            "Your doctor account is awaiting administrator verification. You cannot access the doctor portal yet.",
          );

          await signOut(auth);
          return;
        }

        /*
         * Update only non-approval login metadata.
         *
         * IMPORTANT:
         * Do not write status/verificationStatus here.
         * Administrator approval must remain controlled by the Admin Portal.
         */
        await setDoc(
          userDocRef,
          {
            lastLoginAt: serverTimestamp(),
          },
          {
            merge: true,
          },
        );

        console.log(
          "Approved doctor logged in with Google:",
          user.email,
        );

        onLogin("doctor");
        return;
      }
    } catch (firebaseError: any) {
      console.error(
        "Google login error:",
        firebaseError,
      );

      if (
        firebaseError?.code ===
        "auth/popup-closed-by-user"
      ) {
        setError("Google sign-in was cancelled.");
      } else if (
        firebaseError?.code ===
        "auth/popup-blocked"
      ) {
        setError(
          "The Google sign-in popup was blocked. Please allow popups for this website and try again.",
        );
      } else if (
        firebaseError?.code ===
        "auth/cancelled-popup-request"
      ) {
        setError(
          "Another Google sign-in popup is already open.",
        );
      } else if (
        firebaseError?.code ===
        "auth/network-request-failed"
      ) {
        setError(
          "Network error. Please check your internet connection and try again.",
        );
      } else if (
        firebaseError?.code ===
        "auth/account-exists-with-different-credential"
      ) {
        setError(
          "An account already exists with this email using another sign-in method. Please use email and password.",
        );
      } else if (
        firebaseError?.code === "permission-denied"
      ) {
        setError(
          "You signed in successfully, but Firebase denied access to your user profile. Please check the Firestore security rules.",
        );
      } else {
        setError(
          firebaseError?.message ||
          "Google sign-in failed. Please try again.",
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const anyLoading = isLoading || isGoogleLoading;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--parchment)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: "20px",
          boxShadow: "0 20px 60px rgba(44,74,30,0.12)",
          width: "100%",
          maxWidth: 460,
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "var(--forest)",
            padding: "1.75rem 2rem",
          }}
        >
          <button
            type="button"
            onClick={onBack}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              background: "none",
              border: "none",
              color: "rgba(247,242,232,0.55)",
              fontSize: "0.8rem",
              cursor: "pointer",
              marginBottom: "1rem",
              padding: 0,
            }}
          >
            <Icon
              name="back"
              size={14}
              color="currentColor"
            />
            Back
          </button>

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
              <Icon
                name="lotus"
                size={18}
                color="#fff"
              />
            </div>

            <span
              style={{
                fontFamily: "'Lora', serif",
                fontSize: "1.1rem",
                fontWeight: 600,
                color: "var(--cream)",
              }}
            >
              AyurCase
            </span>
          </div>

          <h2
            style={{
              fontFamily: "'Lora', serif",
              color: "var(--cream)",
              fontSize: "1.3rem",
              fontWeight: 600,
              marginTop: "0.75rem",
            }}
          >
            Welcome back
          </h2>

          <p
            style={{
              color: "rgba(247,242,232,0.65)",
              fontSize: "0.8rem",
              marginTop: "0.25rem",
            }}
          >
            Sign in to access your AyurCase portal.
          </p>
        </div>

        <div style={{ padding: "1.5rem 2rem" }}>
          {/* Role selection */}
          <label
            style={{
              display: "block",
              fontSize: "0.72rem",
              fontWeight: 600,
              color: "var(--text-secondary)",
              marginBottom: "0.5rem",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Login as
          </label>

          {selectedRole ? (
            <div
              style={{
                padding: "0.65rem 0.8rem",
                borderRadius: "8px",
                border: "1.5px solid var(--forest)",
                background: "var(--parchment)",
                color: "var(--forest)",
                fontSize: "0.78rem",
                fontWeight: 700,
                marginBottom: "1.25rem",
                textTransform: "capitalize",
                textAlign: "center",
              }}
            >
              Logging in as {selectedRole}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "0.5rem",
                marginBottom: "1.25rem",
              }}
            >
              {(["patient", "doctor", "admin"] as Role[]).map(
                (item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => {
                      setRole(item);
                      setError("");
                      setSuccessMessage("");
                    }}
                    style={{
                      padding: "0.65rem 0.4rem",
                      borderRadius: "8px",
                      border:
                        role === item
                          ? "1.5px solid var(--forest)"
                          : "1.5px solid var(--border-color)",
                      background:
                        role === item
                          ? "var(--parchment)"
                          : "#fff",
                      color:
                        role === item
                          ? "var(--forest)"
                          : "var(--text-secondary)",
                      fontSize: "0.78rem",
                      fontWeight: role === item ? 700 : 500,
                      cursor: "pointer",
                      textTransform: "capitalize",
                    }}
                  >
                    {item}
                  </button>
                ),
              )}
            </div>
          )}

          {/* Login mode tabs */}
          <div
            style={{
              display: "flex",
              borderBottom:
                "1px solid var(--border-color)",
              marginBottom: "1.25rem",
            }}
          >
            {[
              ["password", "Password"],
              ["otp", "Mobile OTP"],
              ["abha", "ABHA ID"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                onClick={() => {
                  setMode(value as LoginMode);
                  setError("");
                  setSuccessMessage("");
                }}
                style={{
                  flex: 1,
                  padding: "0.7rem 0.2rem",
                  border: "none",
                  borderBottom:
                    mode === value
                      ? "2px solid var(--forest)"
                      : "2px solid transparent",
                  background: "none",
                  color:
                    mode === value
                      ? "var(--forest)"
                      : "var(--text-muted)",
                  fontSize: "0.78rem",
                  fontWeight:
                    mode === value ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Error message */}
          {error && (
            <div
              style={{
                background: "#fff0f0",
                border: "1px solid #e0a0a0",
                color: "#a33",
                borderRadius: "8px",
                padding: "0.75rem",
                marginBottom: "1rem",
                fontSize: "0.82rem",
                lineHeight: 1.4,
              }}
            >
              {error}
            </div>
          )}

          {/* Success message */}
          {successMessage && (
            <div
              style={{
                background: "#effaf0",
                border: "1px solid #a8d5aa",
                color: "#286b32",
                borderRadius: "8px",
                padding: "0.75rem",
                marginBottom: "1rem",
                fontSize: "0.82rem",
                lineHeight: 1.4,
              }}
            >
              {successMessage}
            </div>
          )}

          {/* Password login */}
          {mode === "password" && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
              }}
            >
              {/* Email */}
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
                  Email Address
                </label>

                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                    setSuccessMessage("");
                  }}
                  style={{
                    width: "100%",
                    padding: "0.7rem 0.9rem",
                    border:
                      "1.5px solid var(--border-color)",
                    borderRadius: "10px",
                    fontSize: "0.875rem",
                    color: "var(--text-primary)",
                    background: "#fff",
                    outline: "none",
                    fontFamily: "'Inter', sans-serif",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Password */}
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
                  Password
                </label>

                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <input
                    type={
                      showPassword ? "text" : "password"
                    }
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                      setSuccessMessage("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleLogin();
                      }
                    }}
                    style={{
                      width: "100%",
                      padding: "0.7rem 3rem 0.7rem 0.9rem",
                      border:
                        "1.5px solid var(--border-color)",
                      borderRadius: "10px",
                      fontSize: "0.875rem",
                      color: "var(--text-primary)",
                      background: "#fff",
                      outline: "none",
                      fontFamily: "'Inter', sans-serif",
                      boxSizing: "border-box",
                    }}
                  />

                  {/* Show/hide password button */}
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (previous) => !previous,
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    title={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    style={{
                      position: "absolute",
                      right: "0.65rem",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: "0.25rem",
                      fontSize: "1rem",
                      color: "var(--forest)",
                      lineHeight: 1,
                    }}
                  >
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>

                {/* Forgot password link */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "0.5rem",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={isResettingPassword}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      color: "var(--forest)",
                      cursor: isResettingPassword
                        ? "wait"
                        : "pointer",
                      fontSize: "0.82rem",
                      textDecoration: "underline",
                      opacity: isResettingPassword
                        ? 0.6
                        : 1,
                    }}
                  >
                    {isResettingPassword
                      ? "Sending reset email..."
                      : "Forgot password?"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* OTP placeholder */}
          {mode === "otp" && (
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
                Mobile Number
              </label>

              <input
                type="tel"
                placeholder="+91 98000 00000"
                style={{
                  width: "100%",
                  padding: "0.7rem 0.9rem",
                  border:
                    "1.5px solid var(--border-color)",
                  borderRadius: "10px",
                  fontSize: "0.875rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
          )}

          {/* ABHA placeholder */}
          {mode === "abha" && (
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
                ABHA ID
              </label>

              <input
                type="text"
                placeholder="XX-XXXX-XXXX-XXXX"
                value={abhaId}
                onChange={(e) => setAbhaId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.7rem 0.9rem",
                  border:
                    "1.5px solid var(--border-color)",
                  borderRadius: "10px",
                  fontSize: "0.875rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
          )}

          {/* Sign-in button */}
          <button
            type="button"
            className="btn-primary"
            onClick={handleLogin}
            disabled={anyLoading}
            style={{
              width: "100%",
              marginTop: "1.5rem",
              opacity: anyLoading ? 0.7 : 1,
            }}
          >
            {isLoading ? "Signing in..." : "Sign In →"}
          </button>

          {/* Google sign-in divider and button */}
          {mode === "password" && (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  margin: "1.25rem 0",
                }}
              >
                <div
                  style={{
                    flex: 1,
                    height: 1,
                    background: "var(--border-color)",
                  }}
                />

                <span
                  style={{
                    fontSize: "0.72rem",
                    color: "var(--text-muted)",
                    textTransform: "uppercase",
                  }}
                >
                  or
                </span>

                <div
                  style={{
                    flex: 1,
                    height: 1,
                    background: "var(--border-color)",
                  }}
                />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={anyLoading}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.7rem",
                  padding: "0.75rem 1rem",
                  border: "1.5px solid var(--border-color)",
                  borderRadius: "10px",
                  background: "#fff",
                  color: "var(--text-primary)",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  cursor: anyLoading
                    ? "not-allowed"
                    : "pointer",
                  opacity: anyLoading ? 0.7 : 1,
                  transition: "background 0.2s ease",
                }}
              >
                {/* Google G logo */}
                <span
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    color: "#4285F4",
                  }}
                >
                  G
                </span>

                {isGoogleLoading
                  ? "Connecting to Google..."
                  : "Continue with Google"}
              </button>

              <p
                style={{
                  fontSize: "0.7rem",
                  color: "var(--text-muted)",
                  textAlign: "center",
                  marginTop: "0.6rem",
                  lineHeight: 1.4,
                }}
              >
                {role === "doctor"
                  ? "Verified and approved doctors can sign in with Google."
                  : role === "admin"
                    ? "Administrators must use email and password."
                    : "Sign in securely using your Google account."}
              </p>
            </>
          )}

          {/* Registration links */}
          <div
            style={{
              textAlign: "center",
              marginTop: "1.5rem",
              paddingTop: "1.25rem",
              borderTop:
                "1px solid var(--border-color)",
            }}
          >
            <p
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginBottom: "0.75rem",
              }}
            >
              Don't have an account?
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "1rem",
              }}
            >
              <button
                type="button"
                onClick={() => onRegister("patient")}
                style={{
                  border: "none",
                  background: "none",
                  color: "var(--forest)",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                Patient Registration
              </button>

              <button
                type="button"
                onClick={() => onRegister("doctor")}
                style={{
                  border: "none",
                  background: "none",
                  color: "var(--forest)",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                Doctor Registration
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}