import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "./firebase";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";

import PatientPortal from "./pages/patient/PatientPortal";
import DoctorPortal from "./pages/doctor/DoctorPortal";
import AdminPortal from "./pages/admin/AdminPortal";

type Role = "patient" | "doctor" | "admin";

type Screen =
  | "landing"
  | "login"
  | "register"
  | "patient"
  | "doctor"
  | "admin";

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");

  const [registerRole, setRegisterRole] = useState<
    "patient" | "doctor"
  >("patient");

  // Stores the portal selected before opening the login page.
  // null means the user can choose Patient, Doctor, or Admin in Login.
  const [loginRole, setLoginRole] = useState<Role | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  /*
   * The Login component handles an explicit login.
   * This ref prevents onAuthStateChanged from racing with that
   * login and redirecting the user back to the landing page.
   */
  const initialAuthCheckDone = useRef(false);

  /*
   * =========================================================
   * CHECK CURRENT FIREBASE AUTHENTICATION STATE
   * =========================================================
   *
   * This runs whenever Firebase detects a login/logout
   * or when the page is refreshed with an existing session.
   */
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        /*
         * Only the first Firebase auth event is used to restore
         * an existing session after a page refresh.
         */
        if (!initialAuthCheckDone.current) {
          initialAuthCheckDone.current = true;

          if (!user) {
            setAuthError("");
            setIsLoading(false);
            setScreen("landing");
            return;
          }

          try {
            const userDocument = await getDoc(
              doc(db, "users", user.uid),
            );

            if (!userDocument.exists()) {
              setAuthError(
                "Your account exists, but your user profile was not found.",
              );
              await signOut(auth);
              setScreen("landing");
              return;
            }

            const userData = userDocument.data();
            const role = userData.role as Role;

            if (role === "patient") {
              setAuthError("");
              setScreen("patient");
              return;
            }

            if (role === "doctor") {
              const verificationStatus = String(
                userData.verificationStatus ??
                  userData.status ??
                  "pending",
              ).toLowerCase();

              if (verificationStatus === "pending") {
                setAuthError(
                  "Your doctor account is awaiting verification by an administrator.",
                );
                await signOut(auth);
                setScreen("landing");
                return;
              }

              if (verificationStatus === "rejected") {
                setAuthError(
                  "Your doctor registration was rejected. Please contact the administrator.",
                );
                await signOut(auth);
                setScreen("landing");
                return;
              }

              if (
                verificationStatus === "approved" ||
                verificationStatus === "verified"
              ) {
                setAuthError("");
                setScreen("doctor");
                return;
              }

              setAuthError(
                "Your doctor account has an invalid verification status. Please contact the administrator.",
              );
              await signOut(auth);
              setScreen("landing");
              return;
            }

            if (role === "admin") {
              setAuthError("");
              setScreen("admin");
              return;
            }

            setAuthError(
              "Your account has an invalid user role. Please contact the administrator.",
            );
            await signOut(auth);
            setScreen("landing");
          } catch (error: any) {
            console.error(
              "Error restoring Firebase session:",
              error,
            );

            setAuthError(
              error?.code === "permission-denied"
                ? "Firebase denied access to your user profile. Check the Firestore rules for the users collection."
                : "Unable to load your profile. Please check your internet connection.",
            );

            await signOut(auth);
            setScreen("landing");
          } finally {
            setIsLoading(false);
          }

          return;
        }

        /*
         * After the initial auth check, Login.tsx and
         * handleLoginSuccess() control successful logins.
         *
         * We only react here to an actual logout.
         */
        if (!user) {
          setAuthError("");
          setScreen("landing");
        }
      },
    );

    return () => unsubscribe();
  }, []);

  /*
   * =========================================================
   * OPEN LOGIN
   * =========================================================
   */
  const handleOpenLogin = (role?: Role | null) => {
  setAuthError("");

  // Accept only valid role strings.
  // This prevents a browser click event from being stored as a role.
  const validRole =
    role === "patient" ||
    role === "doctor" ||
    role === "admin"
      ? role
      : null;

  setLoginRole(validRole);
  setScreen("login");
};

  /*
   * =========================================================
   * OPEN REGISTRATION
   * =========================================================
   */
  const handleOpenRegister = (
    role: "patient" | "doctor" = "patient",
  ) => {
    setAuthError("");
    setRegisterRole(role);
    setScreen("register");
  };

  /*
   * =========================================================
   * BACK TO LANDING PAGE
   * =========================================================
   */
  const handleBackToLanding = () => {
    setAuthError("");
    setScreen("landing");
  };

  /*
   * =========================================================
   * REGISTRATION SUCCESS
   * =========================================================
   */
  const handleRegistrationSuccess = (
    role: "patient" | "doctor",
  ) => {
    setAuthError("");

    /*
     * Patients can immediately access the portal.
     */
    if (role === "patient") {
      setScreen("patient");
      return;
    }

    /*
     * Doctors must wait for administrator approval.
     */
    setScreen("landing");
  };

  /*
   * =========================================================
   * LOGIN SUCCESS
   * =========================================================
   *
   * Login.tsx authenticates the Firebase account.
   * This function then loads the Firestore profile and
   * decides which portal the user should enter.
   */
  const handleLoginSuccess = async () => {
    setAuthError("");

    /*
     * Login.tsx has already authenticated the user.
     * Read the profile using the Firebase Auth UID.
     */
    const user = auth.currentUser;

    if (!user) {
      setAuthError(
        "Login succeeded, but no authenticated user was found.",
      );
      setScreen("landing");
      return;
    }

    try {
      const userDocument = await getDoc(
        doc(db, "users", user.uid),
      );

      if (!userDocument.exists()) {
        setAuthError(
          "Your Firebase account exists, but your user profile was not found in Firestore.",
        );
        await signOut(auth);
        setScreen("landing");
        return;
      }

      const userData = userDocument.data();
      const role = userData.role as Role;

      /*
       * PATIENT
       *
       * Patients do not need administrator approval.
       * A valid patient profile is enough to enter the portal.
       */
      if (role === "patient") {
        setAuthError("");
        setScreen("patient");
        return;
      }

      /*
       * DOCTOR
       */
      if (role === "doctor") {
        const verificationStatus = String(
          userData.verificationStatus ??
            userData.status ??
            "pending",
        ).toLowerCase();

        if (verificationStatus === "pending") {
          setAuthError(
            "Your doctor account is still awaiting administrator verification.",
          );
          await signOut(auth);
          setScreen("landing");
          return;
        }

        if (verificationStatus === "rejected") {
          setAuthError(
            "Your doctor registration was rejected. Please contact the administrator.",
          );
          await signOut(auth);
          setScreen("landing");
          return;
        }

        if (
          verificationStatus === "approved" ||
          verificationStatus === "verified"
        ) {
          setAuthError("");
          setScreen("doctor");
          return;
        }

        setAuthError(
          "Your doctor account has an invalid verification status. Please contact the administrator.",
        );
        await signOut(auth);
        setScreen("landing");
        return;
      }

      /*
       * ADMIN
       */
      if (role === "admin") {
        setAuthError("");
        setScreen("admin");
        return;
      }

      /*
       * INVALID ROLE
       */
      setAuthError(
        "Invalid account role. Please contact the administrator.",
      );
      await signOut(auth);
      setScreen("landing");
    } catch (error: any) {
      console.error("Error after login:", error);

      if (error?.code === "permission-denied") {
        setAuthError(
          "Login succeeded, but Firebase denied access to your user profile. Check the Firestore rules for users/{uid}.",
        );
      } else {
        setAuthError(
          "Unable to load your account details. Please try again.",
        );
      }

      await signOut(auth);
      setScreen("landing");
    }
  };

  /*
   * =========================================================
   * LOGOUT
   * =========================================================
   */
  const handleLogout = async () => {
    try {
      await signOut(auth);

      /*
       * Clear all authentication-related state.
       */
      setAuthError("");
      setScreen("landing");
    } catch (error) {
      console.error(
        "Logout error:",
        error,
      );

      setAuthError(
        "Unable to log out. Please try again.",
      );
    }
  };

  /*
   * =========================================================
   * FIREBASE LOADING SCREEN
   * =========================================================
   */
  if (isLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--parchment)",
          color: "var(--forest)",
          fontFamily: "'Inter', sans-serif",
          fontSize: "1rem",
        }}
      >
        Loading AyurCase...
      </div>
    );
  }

  /*
   * =========================================================
   * LANDING PAGE
   * =========================================================
   */
  if (screen === "landing") {
    return (
      <div>
        {authError && (
          <div
            style={{
              position: "fixed",
              top: "1rem",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 1000,
              width: "min(90%, 500px)",
              background: "#fff0f0",
              border: "1px solid #e0a0a0",
              color: "#a33",
              borderRadius: "8px",
              padding: "0.85rem 1rem",
              fontSize: "0.85rem",
              boxShadow:
                "0 5px 20px rgba(0,0,0,0.08)",
            }}
          >
            {authError}
          </div>
        )}

        <Landing
          onLogin={handleOpenLogin}
          onRegister={handleOpenRegister}
        />
      </div>
    );
  }

  /*
   * =========================================================
   * LOGIN PAGE
   * =========================================================
   */
  if (screen === "login") {
    return (
      <Login
        selectedRole={loginRole}
        onBack={handleBackToLanding}
        onLogin={handleLoginSuccess}
        onRegister={handleOpenRegister}
      />
    );
  }

  /*
   * =========================================================
   * REGISTRATION PAGE
   * =========================================================
   */
  if (screen === "register") {
    return (
      <Register
        role={registerRole}
        onBack={handleBackToLanding}
        onSuccess={handleRegistrationSuccess}
      />
    );
  }

  /*
   * =========================================================
   * PATIENT PORTAL
   * =========================================================
   */
  if (screen === "patient") {
    return (
      <PatientPortal
        onLogout={handleLogout}
      />
    );
  }

  /*
   * =========================================================
   * DOCTOR PORTAL
   * =========================================================
   */
  if (screen === "doctor") {
    return (
      <DoctorPortal
        onLogout={handleLogout}
      />
    );
  }

  /*
   * =========================================================
   * ADMIN PORTAL
   * =========================================================
   */
  if (screen === "admin") {
    return (
      <AdminPortal
        onLogout={handleLogout}
      />
    );
  }

  return null;
}