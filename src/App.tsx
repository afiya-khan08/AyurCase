import { useState } from "react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PatientPortal from "./pages/patient/PatientPortal";
import DoctorPortal from "./pages/doctor/DoctorPortal";
import AdminPortal from "./pages/admin/AdminPortal";

type View = "landing" | "login" | "register-patient" | "register-doctor" | "patient" | "doctor" | "admin";
type Role = "patient" | "doctor" | "admin";

export default function App() {
  const [view, setView] = useState<View>("landing");
  const [loginRole, setLoginRole] = useState<Role>("patient");

  const handleLogin = (role: Role) => {
    if (role === "patient") setView("patient");
    else if (role === "doctor") setView("doctor");
    else setView("admin");
  };

  const goToLogin = (role: Role) => {
    setLoginRole(role);
    setView("login");
  };

  return (
    <div style={{ minHeight: "100vh" }}>
      {view === "landing" && (
        <Landing onPortal={(role) => {
          if (role === "patient") setLoginRole("patient");
          else if (role === "doctor") setLoginRole("doctor");
          else if (role === "admin") setLoginRole("admin");
          setView("login");
        }} />
      )}
      {view === "login" && (
        <Login
          initialRole={loginRole}
          onLogin={handleLogin}
          onRegister={role => setView(role === "patient" ? "register-patient" : "register-doctor")}
          onBack={() => setView("landing")}
        />
      )}
      {view === "register-patient" && (
        <Register role="patient" onBack={() => setView("login")} onSuccess={() => setView("patient")} />
      )}
      {view === "register-doctor" && (
        <Register role="doctor" onBack={() => setView("login")} onSuccess={() => setView("login")} />
      )}
      {view === "patient" && <PatientPortal onLogout={() => setView("landing")} />}
      {view === "doctor" && <DoctorPortal onLogout={() => setView("landing")} />}
      {view === "admin" && <AdminPortal onLogout={() => setView("landing")} />}
    </div>
  );
}
