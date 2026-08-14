import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import HealthBridgeLanding  from "./HealthBridgeLanding";
import Healthbridgeauth     from "./Healthbridgeauth.jsx";
import SymptomChecker       from "./HealthBridgeSymptomChecker";
import DoctorsPage          from "./HealthBridgeDoctors";
import Dashboard            from "./HealthBridgeDashboard";
import DoctorDashboard      from "./Healthbridgedoctordashboard";

// Redirects to /login if not logged in at all
function PrivateRoute({ children }) {
  return localStorage.getItem("accessToken")
    ? children
    : <Navigate to="/login" replace />;
}

// Redirects to /dashboard if logged in but NOT a doctor
function DoctorRoute({ children }) {
  const token = localStorage.getItem("accessToken");
  const role  = localStorage.getItem("userRole");
  if (!token) return <Navigate to="/login" replace />;
  if (role !== "doctor") return <Navigate to="/dashboard" replace />;
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/"        element={<HealthBridgeLanding />} />
        <Route path="/login"   element={<Healthbridgeauth initialMode="login" />} />
        <Route path="/signup"  element={<Healthbridgeauth initialMode="signup" />} />
        <Route path="/doctors" element={<DoctorsPage />} />

        {/* Patient only */}
        <Route path="/symptom-checker"  element={<PrivateRoute><SymptomChecker /></PrivateRoute>} />
        <Route path="/dashboard"        element={<PrivateRoute><Dashboard /></PrivateRoute>} />

        {/* Doctor only */}
        <Route path="/doctor/dashboard" element={<DoctorRoute><DoctorDashboard /></DoctorRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;