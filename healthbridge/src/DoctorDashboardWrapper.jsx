
// Add this import at the TOP of HealthBridgeDoctorDashboard.jsx;
// import DoctorProfileSetup from "./DoctorProfileSetup";
//
// Then replace the existing `export default function DoctorDashboard()` with this:

import DoctorProfileSetup from "./DoctorProfileSetup";

// REPLACE the export default function DoctorDashboard() { ... } with this entire block:
export default function DoctorDashboard() {
  const [tab,          setTab]         = useState("overview");
  const [doctor,       setDoctor]      = useState(null);
  const [appointments, setAppointments]= useState([]);
  const [loading,      setLoading]     = useState(true);
  const [showSetup,    setShowSetup]   = useState(false);

  const loadData = useCallback(async () => {
    const stored = getStoredUser();
    if (!stored || stored.role !== "doctor") {
      window.location.href = "/login";
      return;
    }
    setDoctor(stored);

    // Show setup wizard if profile not yet completed
    if (!stored.profileComplete) {
      setShowSetup(true);
      setLoading(false);
      return;
    }

    try {
      const appts = await apiFetch("/api/appointments");
      setAppointments(appts);
    } catch (err) {
      console.error("Failed to load appointments:", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Show setup wizard for new doctors
  if (showSetup && doctor) {
    return (
      <DoctorProfileSetup
        doctor={doctor}
        onComplete={(updatedDoctor) => {
          setDoctor(updatedDoctor);
          setShowSetup(false);
          setLoading(true);
          loadData();
        }}
      />
    );
  }

  if (loading) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"sans-serif", color:"#6B7280" }}>
      Loading your dashboard…
    </div>
  );

  const initials  = getInitials(doctor?.fullName);
  const firstName = getFirstName(doctor?.fullName);

  return (
    // ... rest of the JSX is unchanged — keep everything from <div style={{minHeight:"100vh"...> onwards
  "");
}