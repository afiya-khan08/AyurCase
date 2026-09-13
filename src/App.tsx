import { useEffect, useState } from "react";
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

  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  /*
   * Check whether a user is already logged in.
   * Firebase automatically remembers the authenticated user
   * between page refreshes, depending on its persistence settings.
   */
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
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
          setScreen("landing");
          setIsLoading(false);
          return;
        }

        const userData = userDocument.data();
        const role = userData.role as Role;

        if (role === "patient") {
          setScreen("patient");
        } else if (role === "doctor") {
          if (userData.status === "pending") {
            setAuthError(
              "Your doctor account is awaiting verification by an administrator.",
            );
            setScreen("landing");
          } else if (userData.status === "rejected") {
            setAuthError(
              "Your doctor registration was rejected. Please contact the administrator.",
            );
            setScreen("landing");
          } else {
            setScreen("doctor");
          }
        } else if (role === "admin") {
          setScreen("admin");
        } else {
          setAuthError("Your account has an invalid user role.");
          setScreen("landing");
        }
      } catch (error) {
        console.error("Error loading user profile:", error);

        setAuthError(
          "Unable to load your profile. Please check your internet connection.",
        );

        setScreen("landing");
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  /*
   * Open the login page.
   */
  const handleOpenLogin = () => {
    setAuthError("");
    setScreen("login");
  };

  /*
   * Open the registration page.
   */
  const handleOpenRegister = (
    role: "patient" | "doctor" = "patient",
  ) => {
    setAuthError("");
    setRegisterRole(role);
    setScreen("register");
  };

  /*
   * Return to the landing page.
   */
  const handleBackToLanding = () => {
    setAuthError("");
    setScreen("landing");
  };

  /*
   * Called after registration completes.
   *
   * Patient accounts can enter the patient portal immediately.
   * Doctor accounts remain on the landing page because they require
   * administrator verification first.
   */
  const handleRegistrationSuccess = (
    role: "patient" | "doctor",
  ) => {
    setAuthError("");

    if (role === "patient") {
      setScreen("patient");
    } else {
      setScreen("landing");
    }
  };

  /*
   * Called after Login.tsx successfully signs in the user.
   * This function loads the user's Firestore profile and checks
   * their role and account status.
   */
  const handleLoginSuccess = async () => {
    setAuthError("");

    const user = auth.currentUser;

    if (!user) {
      setAuthError(
        "Login succeeded, but no authenticated user was found.",
      );
      return;
    }

    try {
      const userDocument = await getDoc(
        doc(db, "users", user.uid),
      );

      if (!userDocument.exists()) {
        setAuthError(
          "Your user profile could not be found.",
        );
        return;
      }

      const userData = userDocument.data();
      const role = userData.role as Role;

      if (role === "patient") {
        setScreen("patient");
      } else if (role === "doctor") {
        if (userData.status === "pending") {
          setAuthError(
            "Your doctor account is still awaiting administrator verification.",
          );

          await signOut(auth);
          setScreen("landing");
        } else if (userData.status === "rejected") {
          setAuthError(
            "Your doctor registration was rejected. Please contact the administrator.",
          );

          await signOut(auth);
          setScreen("landing");
        } else {
          setScreen("doctor");
        }
      } else if (role === "admin") {
        setScreen("admin");
      } else {
        setAuthError("Invalid account role.");

        await signOut(auth);
        setScreen("landing");
      }
    } catch (error) {
      console.error("Error after login:", error);

      setAuthError(
        "Unable to load your account details.",
      );
    }
  };

  /*
   * Log the current user out of Firebase.
   */
  const handleLogout = async () => {
    try {
      await signOut(auth);

      setAuthError("");
      setScreen("landing");
    } catch (error) {
      console.error("Logout error:", error);

      setAuthError(
        "Unable to log out. Please try again.",
      );
    }
  };

  /*
   * Loading screen while Firebase checks the authentication state.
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
   * Landing page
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
              boxShadow: "0 5px 20px rgba(0,0,0,0.08)",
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
   * Login page
   */
  if (screen === "login") {
    return (
      <Login
        onBack={handleBackToLanding}
        onLogin={handleLoginSuccess}
        onRegister={handleOpenRegister}
      />
    );
  }

  /*
   * Registration page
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
   * Patient portal
   *
   * user prop removed because PatientPortal.tsx does not
   * currently define a user prop.
   */
  if (screen === "patient") {
    return <PatientPortal onLogout={handleLogout} />;
  }

  /*
   * Doctor portal
   *
   * user prop removed because DoctorPortal.tsx does not
   * currently define a user prop.
   */
  if (screen === "doctor") {
    return <DoctorPortal onLogout={handleLogout} />;
  }

  /*
   * Admin portal
   *
   * user prop removed because AdminPortal.tsx does not
   * currently define a user prop.
   */
  if (screen === "admin") {
    return <AdminPortal onLogout={handleLogout} />;
  }

  return null;
}