import { useState, useEffect } from "react";

const T = {
  green:"#0A5C47", greenMid:"#1D9E75", greenLight:"#E1F5EE",
  cream:"#FAFAF7", dark:"#111810", gray:"#6B7280",
  grayLight:"#F3F4F0", border:"rgba(0,0,0,0.08)",
  urgent:"#DC2626", urgentBg:"#FEF2F2",
  amber:"#D97706", amberBg:"#FFFBEB",
  blue:"#185FA5", blueBg:"#E6F1FB",
};

function getToken() { return localStorage.getItem("accessToken") || ""; }
function getUser()  {
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
}

async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
      ...(options.headers || {}),
    },
    credentials: "include",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ─── Back button ──────────────────────────────────────────────────
function BackButton() {
  return (
    <button onClick={() => window.history.back()}
      style={{ display:"inline-flex", alignItems:"center", gap:6, background:"none", border:"none", cursor:"pointer", color:T.gray, fontSize:13, fontWeight:500, fontFamily:"inherit", padding:0 }}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M10 3L5 8l5 5" stroke={T.gray} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      Back
    </button>
  );
}

// ─── Shared UI ────────────────────────────────────────────────────
function Badge({ label, color, bg, size=12 }) {
  return <span style={{ fontSize:size, fontWeight:600, padding:"3px 10px", borderRadius:20, background:bg, color, whiteSpace:"nowrap" }}>{label}</span>;
}
function Stars({ rating }) {
  return (
    <span style={{ display:"inline-flex", gap:1 }}>
      {[1,2,3,4,5].map(i => (
        <svg key={i} width="12" height="12" viewBox="0 0 12 12">
          <polygon points="6,1 7.5,4.5 11,5 8.5,7.5 9,11 6,9.5 3,11 3.5,7.5 1,5 4.5,4.5"
            fill={i <= Math.round(rating||0) ? T.amber : "#E5E7EB"} />
        </svg>
      ))}
    </span>
  );
}
function DoctorAvatar({ name, color="#0A5C47", size=52 }) {
  const initials = name
    ? name.trim().split(" ").filter(Boolean).map(w=>w[0]).slice(0,2).join("").toUpperCase()
    : "Dr";
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:color+"22", color, border:`2px solid ${color}33`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.28, fontWeight:700, flexShrink:0 }}>
      {initials}
    </div>
  );
}

// ─── BOOKING MODAL ────────────────────────────────────────────────
const TIME_SLOTS = ["8:00 AM","9:00 AM","10:00 AM","11:00 AM","12:00 PM",
                    "2:00 PM","3:00 PM","4:00 PM","5:00 PM","6:00 PM"];

function getUpcomingDates(minDaysAhead = 3) {
  // patients must book at least 3 days in advance
  const dates = [];
  const d = new Date();
  for (let i = minDaysAhead; i < minDaysAhead + 14; i++) {
    const dd = new Date(d);
    dd.setDate(d.getDate() + i);
    const label = dd.toLocaleDateString("en-NG", { weekday:"short", day:"numeric", month:"short" });
    dates.push({ label, value: dd.toISOString().split("T")[0] });
  }
  return dates;
}

function BookingModal({ doctor, onClose, isEmergency = false }) {
  const [step,        setStep]        = useState(1);
  const [consultType, setConsultType] = useState(isEmergency ? "teleconsult" : null);
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedSlot,setSelectedSlot]= useState(null);
  const [reason,      setReason]      = useState("");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [done,        setDone]        = useState(false);
  const [availability, setAvailability] = useState({});
  const [loadingSlots, setLoadingSlots] = useState(false);

  const dates = isEmergency ? [] : getUpcomingDates(3);
  const user  = getUser();

  // Emergency uses today immediately
  const emergencyFee = doctor.fee ? doctor.fee * 3 : 15000;

  const handleConfirm = async () => {
    if (!user) { window.location.href = "/login"; return; }
    setLoading(true); setError("");
    try {
      await apiFetch("/api/appointments", {
        method: "POST",
        body: JSON.stringify({
          doctorId:      doctor.id,
          type:          consultType || "teleconsult",
          scheduledDate: isEmergency ? new Date().toISOString().split("T")[0] : dates[selectedDay].value,
          scheduledTime: isEmergency ? new Date().toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"}) : selectedSlot,
          reason,
          isEmergency,
        }),
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // useEffect to fetch availability when it mounts:
  useEffect(() => {
  if (isEmergency) return;
  setLoadingSlots(true);
  fetch(`/api/doctors/${doctor.id}/availability`, {
    headers: { Authorization: `Bearer ${getToken()}` },
    credentials: "include",
  })
    .then(r => r.json())
    .then(data => setAvailability(data.availability || {}))
    .catch(() => {})
    .finally(() => setLoadingSlots(false));
  }, [doctor.id, isEmergency]);

  if (done) return (
    <div style={overlay} onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={modal}>
        <div style={{ padding:"24px", textAlign:"center" }}>
          <div style={{ width:60, height:60, background:isEmergency?"#FEF2F2":T.greenLight, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none"><path d="M5 13l5 5 11-11" stroke={isEmergency?T.urgent:T.green} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
          <div style={{ fontSize:18, fontWeight:700, color:T.dark, marginBottom:8 }}>
            {isEmergency ? "Emergency booking confirmed!" : "Booking confirmed!"}
          </div>
          <div style={{ fontSize:13, color:T.gray, lineHeight:1.65, marginBottom:20 }}>
            {isEmergency
              ? `Emergency consultation with ${doctor.fullName} has been requested. They will connect with you shortly. Fee: ₦${emergencyFee.toLocaleString()} (non-refundable).`
              : `Your appointment with ${doctor.fullName} is booked for ${dates[selectedDay]?.label} at ${selectedSlot}. The doctor will see this in their dashboard.`
            }
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={onClose} style={{ flex:1, background:T.grayLight, color:T.dark, border:"none", borderRadius:10, padding:"11px", fontSize:14, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>Close</button>
            <a href="/dashboard" style={{ flex:2, background:isEmergency?T.urgent:T.green, color:"#fff", borderRadius:10, padding:"11px", fontSize:14, fontWeight:600, textDecoration:"none", display:"flex", alignItems:"center", justifyContent:"center" }}>
              View my appointments →
            </a>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={overlay} onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={modal}>
        {/* Header */}
        <div style={{ padding:"20px 22px 0", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <DoctorAvatar name={doctor.fullName} size={40} />
            <div>
              <div style={{ fontSize:15, fontWeight:700, color:T.dark }}>{doctor.fullName}</div>
              <div style={{ fontSize:12, color:T.gray }}>{doctor.specialty?.[0] || "General Practitioner"}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background:T.grayLight, border:"none", borderRadius:"50%", width:32, height:32, cursor:"pointer", fontSize:18, color:T.gray, display:"flex", alignItems:"center", justifyContent:"center" }}>×</button>
        </div>

        {isEmergency && (
          <div style={{ margin:"14px 22px 0", background:T.urgentBg, border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:12, color:T.urgent }}>
            🚨 <strong>Emergency consultation</strong> — immediate connection, cannot be cancelled, fee of <strong>₦{emergencyFee.toLocaleString()}</strong> applies.
          </div>
        )}

        {/* Progress bar — not for emergency */}
        {!isEmergency && step < 4 && (
          <div style={{ display:"flex", gap:6, padding:"14px 22px 0" }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ flex:1, height:4, borderRadius:2, background:i<=step?T.green:T.grayLight, transition:"background 0.3s" }} />
            ))}
          </div>
        )}

        <div style={{ padding:"18px 22px 22px" }}>

          {/* Emergency — skip to confirm directly */}
          {isEmergency && (
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ fontSize:15, fontWeight:700, color:T.dark }}>Confirm emergency consultation</div>
              <div style={{ background:T.grayLight, borderRadius:12, padding:"14px 16px", display:"flex", flexDirection:"column", gap:8 }}>
                {[
                  { label:"Doctor",   value:doctor.fullName },
                  { label:"Type",     value:"Immediate teleconsult" },
                  { label:"Timing",   value:"Now (within minutes)" },
                  { label:"Fee",      value:`₦${emergencyFee.toLocaleString()} (non-refundable)` },
                ].map(r => (
                  <div key={r.label} style={{ display:"flex", justifyContent:"space-between", fontSize:13 }}>
                    <span style={{ color:T.gray }}>{r.label}</span>
                    <span style={{ fontWeight:600, color:T.dark }}>{r.value}</span>
                  </div>
                ))}
              </div>
              <div>
                <label style={{ fontSize:12, fontWeight:600, color:T.gray, display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.4px" }}>Describe your emergency</label>
                <textarea value={reason} onChange={e=>setReason(e.target.value)} placeholder="Briefly describe your emergency symptoms…" rows={3}
                  style={{ width:"100%", boxSizing:"border-box", borderRadius:10, border:`1.5px solid ${T.border}`, padding:"10px 12px", fontSize:13, fontFamily:"inherit", color:T.dark, resize:"none", outline:"none", lineHeight:1.55 }} />
              </div>
              {error && <div style={{ background:T.urgentBg, border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:12, color:T.urgent }}>{error}</div>}
              <button onClick={handleConfirm} disabled={loading || !reason.trim()}
                style={{ background:loading||!reason.trim()?T.gray:T.urgent, color:"#fff", border:"none", borderRadius:10, padding:"12px", fontSize:14, fontWeight:600, cursor:loading||!reason.trim()?"not-allowed":"pointer", fontFamily:"inherit" }}>
                {loading ? "Booking…" : "🚨 Confirm emergency booking"}
              </button>
            </div>
          )}

          {/* Step 1 — consult type */}
          {!isEmergency && step === 1 && (
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ fontSize:16, fontWeight:700, color:T.dark }}>How would you like to consult?</div>
              <div style={{ background:T.greenLight, border:`1px solid ${T.greenMid}44`, borderRadius:10, padding:"10px 14px", fontSize:12, color:T.green }}>
                📅 Bookings require at least <strong>3 days notice</strong>. Earliest available: <strong>{dates[0]?.label}</strong>
              </div>
              {[
                { val:"teleconsult", label:"Video / Teleconsult", sub:"Consult from anywhere via video call", enabled:doctor.teleconsult!==false },
                { val:"inperson",   label:"In-person visit",     sub:doctor.clinicAddress||"Visit the clinic", enabled:doctor.inPerson===true },
              ].map(opt => (
                <button key={opt.val} disabled={!opt.enabled} onClick={() => setConsultType(opt.val)}
                  style={{ border:`1.5px solid ${consultType===opt.val?T.greenMid:T.border}`, borderRadius:12, padding:"13px 15px", display:"flex", alignItems:"center", gap:12, cursor:opt.enabled?"pointer":"not-allowed", background:consultType===opt.val?T.greenLight:"#fff", opacity:opt.enabled?1:0.4, fontFamily:"inherit", transition:"all 0.15s", textAlign:"left" }}>
                  <div style={{ width:18, height:18, borderRadius:"50%", border:`2px solid ${consultType===opt.val?T.greenMid:T.border}`, background:consultType===opt.val?T.greenMid:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    {consultType===opt.val && <div style={{ width:7, height:7, borderRadius:"50%", background:"#fff" }} />}
                  </div>
                  <div>
                    <div style={{ fontSize:14, fontWeight:600, color:T.dark }}>{opt.label}</div>
                    <div style={{ fontSize:12, color:T.gray, marginTop:2 }}>{opt.sub}</div>
                  </div>
                </button>
              ))}
              <button disabled={!consultType} onClick={() => setStep(2)}
                style={{ background:consultType?T.green:T.grayLight, color:consultType?"#fff":T.gray, border:"none", borderRadius:10, padding:"12px", fontSize:14, fontWeight:600, cursor:consultType?"pointer":"not-allowed", fontFamily:"inherit" }}>
                Continue →
              </button>
            </div>
          )}

          {/* Step 2 — date & time */}
          {!isEmergency && step === 2 && (
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ fontSize:16, fontWeight:700, color:T.dark }}>Choose a date & time</div>
              <div style={{ display:"flex", gap:7, overflowX:"auto", paddingBottom:4 }}>
                {dates.map((d, i) => (
                  <button key={i} onClick={() => { setSelectedDay(i); setSelectedSlot(null); }}
                    style={{ flexShrink:0, display:"flex", flexDirection:"column", alignItems:"center", gap:2, padding:"9px 13px", borderRadius:10, border:`1.5px solid ${selectedDay===i?T.greenMid:T.border}`, background:selectedDay===i?T.greenLight:"#fff", cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" }}>
                    <span style={{ fontSize:11, color:selectedDay===i?T.green:T.gray, fontWeight:600 }}>{d.label.split(",")[0]}</span>
                    <span style={{ fontSize:14, fontWeight:700, color:selectedDay===i?T.green:T.dark }}>{d.value.split("-")[2]}</span>
                    <span style={{ fontSize:9, color:selectedDay===i?T.greenMid:T.gray }}>{d.label.split(" ").slice(-1)[0]}</span>
                  </button>
                ))}
              </div>
    {loadingSlots ? (
        <div style={{ textAlign:"center", padding:"20px 0", color:T.gray, fontSize:13 }}>
          Loading available slots…
        </div>
      ) : (
        <>
          {(() => {
            // Get the day name for the selected date
            const selectedDateObj = new Date(dates[selectedDay]?.value);
            const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
            const dayName  = dayNames[selectedDateObj.getDay()];
            const daySlots = availability[dayName] || {};
            const openSlots = TIME_SLOTS.filter(slot => daySlots[slot] === true);

            if (openSlots.length === 0) return (
              <div style={{ background:T.amberBg, border:"1px solid #FDE68A", borderRadius:10,
                padding:"14px 16px", fontSize:13, color:T.amber, textAlign:"center" }}>
                Dr. {doctor.fullName} has no available slots on this day.<br/>
                <span style={{ fontSize:12 }}>Please choose a different date.</span>
              </div>
            );

            return (
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:7 }}>
                {openSlots.map(slot => (
                  <button key={slot} onClick={() => setSelectedSlot(slot)}
                    style={{ padding:"9px", borderRadius:9,
                      border:`1.5px solid ${selectedSlot===slot?T.greenMid:T.border}`,
                      background:selectedSlot===slot?T.greenLight:"#fff",
                      fontSize:12, fontWeight:500,
                      color:selectedSlot===slot?T.green:T.dark,
                      cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" }}>
                    {slot}
                  </button>
                ))}
              </div>
            );
          })()}
        </>
      )}
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => setStep(1)} style={{ flex:1, background:T.grayLight, color:T.dark, border:"none", borderRadius:10, padding:"11px", fontSize:14, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>← Back</button>
                <button disabled={!selectedSlot} onClick={() => setStep(3)}
                  style={{ flex:2, background:selectedSlot?T.green:T.grayLight, color:selectedSlot?"#fff":T.gray, border:"none", borderRadius:10, padding:"11px", fontSize:14, fontWeight:600, cursor:selectedSlot?"pointer":"not-allowed", fontFamily:"inherit" }}>
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* Step 3 — confirm */}
          {!isEmergency && step === 3 && (
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ fontSize:16, fontWeight:700, color:T.dark }}>Confirm your booking</div>
              <div style={{ background:T.grayLight, borderRadius:12, padding:"14px 16px", display:"flex", flexDirection:"column", gap:9 }}>
                {[
                  { label:"Doctor",     value:doctor.fullName },
                  { label:"Type",       value:consultType==="teleconsult"?"Video / Teleconsult":"In-person visit" },
                  { label:"Date",       value:dates[selectedDay]?.label },
                  { label:"Time",       value:selectedSlot },
                  { label:"Fee",        value:doctor.fee>0?`₦${Number(doctor.fee).toLocaleString()}`:"Free / TBD" },
                  { label:"Cancellation", value:"Free up to 1 day before · Charges apply closer to appointment" },
                ].map(r => (
                  <div key={r.label} style={{ display:"flex", justifyContent:"space-between", fontSize:13, gap:12 }}>
                    <span style={{ color:T.gray, flexShrink:0 }}>{r.label}</span>
                    <span style={{ fontWeight:600, color:T.dark, textAlign:"right" }}>{r.value}</span>
                  </div>
                ))}
              </div>
              <div>
                <label style={{ fontSize:12, fontWeight:600, color:T.gray, display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.4px" }}>
                  Reason for visit <span style={{ color:T.gray, fontWeight:400, textTransform:"none" }}>(optional)</span>
                </label>
                <textarea value={reason} onChange={e=>setReason(e.target.value)} placeholder="Briefly describe your symptoms or concern…" rows={3}
                  style={{ width:"100%", boxSizing:"border-box", borderRadius:10, border:`1.5px solid ${T.border}`, padding:"10px 12px", fontSize:13, fontFamily:"inherit", color:T.dark, resize:"none", outline:"none", lineHeight:1.55 }} />
              </div>
              {!user && (
                <div style={{ background:T.urgentBg, border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:12, color:T.urgent }}>
                  You need to be logged in to book. <a href="/login" style={{ fontWeight:700, color:T.urgent }}>Sign in →</a>
                </div>
              )}
              {error && <div style={{ background:T.urgentBg, border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:12, color:T.urgent }}>{error}</div>}
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => setStep(2)} style={{ flex:1, background:T.grayLight, color:T.dark, border:"none", borderRadius:10, padding:"11px", fontSize:14, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>← Back</button>
                <button onClick={handleConfirm} disabled={loading||!user}
                  style={{ flex:2, background:loading||!user?T.gray:T.green, color:"#fff", border:"none", borderRadius:10, padding:"11px", fontSize:14, fontWeight:600, cursor:loading||!user?"not-allowed":"pointer", fontFamily:"inherit" }}>
                  {loading?"Booking…":"Confirm booking"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const overlay = { position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200, padding:20 };
const modal   = { background:"#fff", borderRadius:20, width:"100%", maxWidth:480, maxHeight:"90vh", overflowY:"auto" };

// ─── DOCTOR CARD ──────────────────────────────────────────────────
function DoctorCard({ doctor, onBook, onEmergency }) {
  const [hovered, setHovered] = useState(false);
  const colors = ["#0A5C47","#534AB7","#D4537E","#D85A30","#185FA5","#1D9E75"];
  const color  = colors[doctor.fullName?.charCodeAt(0) % colors.length] || "#0A5C47";
  const isUnderReview = doctor.underReview;

  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      style={{ background:"#fff", border:`1px solid ${hovered&&!isUnderReview?T.greenMid:T.border}`, borderRadius:16, padding:"20px 22px", display:"flex", flexDirection:"column", gap:14, transition:"border-color 0.2s, box-shadow 0.2s", boxShadow:hovered&&!isUnderReview?"0 4px 20px rgba(10,92,71,0.08)":"none", opacity:isUnderReview?0.85:1 }}>

      {/* Top row */}
      <div style={{ display:"flex", gap:13, alignItems:"flex-start" }}>
        <DoctorAvatar name={doctor.fullName} color={color} size={52} />
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
            <div>
              <div style={{ fontSize:16, fontWeight:700, color:T.dark, letterSpacing:"-0.2px" }}>{doctor.fullName}</div>
              <div style={{ fontSize:12, color:T.gray, marginTop:2 }}>{doctor.specialty?.[0] || "General Practitioner"}</div>
            </div>
            {isUnderReview
              ? <Badge label="Under review" color={T.amber} bg={T.amberBg} />
              : <Badge label="Verified ✓" color={T.greenMid} bg={T.greenLight} />
            }
          </div>
          {doctor.rating > 0 && (
            <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:6 }}>
              <Stars rating={doctor.rating} />
              <span style={{ fontSize:12, color:T.gray }}>({doctor.reviewCount||0} reviews)</span>
            </div>
          )}
        </div>
      </div>

      {doctor.bio && <p style={{ fontSize:13, color:T.gray, lineHeight:1.65, margin:0 }}>{doctor.bio}</p>}

      <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
        {doctor.clinicAddress && <span style={{ fontSize:12, color:T.gray }}>📍 {doctor.clinicAddress}</span>}
        {doctor.teleconsult !== false && <Badge label="Teleconsult" color="#185FA5" bg="#E6F1FB" />}
        {doctor.inPerson               && <Badge label="In-person"  color="#3B6D11" bg="#EAF3DE" />}
        {doctor.emergencyAvailable     && <Badge label="🚨 Emergency" color={T.urgent} bg={T.urgentBg} />}
      </div>

      {doctor.licenseNumber && (
        <div style={{ fontSize:11, color:T.gray }}>Licence: <strong style={{ color:T.dark }}>{doctor.licenseNumber}</strong></div>
      )}

      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", paddingTop:4, borderTop:`1px solid ${T.border}`, gap:8, flexWrap:"wrap" }}>
        <div>
          {doctor.fee > 0
            ? <span style={{ fontSize:15, fontWeight:700, color:T.dark }}>₦{Number(doctor.fee).toLocaleString()}</span>
            : <span style={{ fontSize:13, color:T.gray }}>Fee not set</span>
          }
        </div>
        <div style={{ display:"flex", gap:8 }}>
          {doctor.emergencyAvailable && !isUnderReview && (
            <button onClick={() => onEmergency(doctor)}
              style={{ background:T.urgentBg, color:T.urgent, border:`1px solid #FECACA`, borderRadius:10, padding:"8px 14px", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
              🚨 Emergency
            </button>
          )}
          <button
            onClick={() => !isUnderReview && onBook(doctor)}
            disabled={isUnderReview}
            style={{ background:isUnderReview?T.grayLight:T.green, color:isUnderReview?T.gray:"#fff", border:"none", borderRadius:10, padding:"9px 18px", fontSize:13, fontWeight:600, cursor:isUnderReview?"not-allowed":"pointer", fontFamily:"inherit", transition:"background 0.15s" }}
            title={isUnderReview?"This doctor is under review and cannot be booked yet":"Book appointment"}
          >
            {isUnderReview ? "Under review" : "Book now"}
          </button>
        </div>
      </div>

      {isUnderReview && (
        <div style={{ fontSize:11, color:T.amber, background:T.amberBg, borderRadius:8, padding:"7px 10px" }}>
          This doctor is currently under review. You can view their profile but cannot book until they are verified.
        </div>
      )}
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────
const SPECIALTIES = ["All specialties","General Practitioner","Cardiologist","Paediatrician","Dermatologist","Psychiatrist","Gynaecologist"];

export default function DoctorsPage() {
  const [doctors,        setDoctors]        = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState("");
  const [search,         setSearch]         = useState("");
  const [specialty,      setSpecialty]      = useState("All specialties");
  const [consultFilter,  setConsultFilter]  = useState("Any type");
  const [bookingDoctor,  setBookingDoctor]  = useState(null);
  const [emergencyDoc,   setEmergencyDoc]   = useState(null);

  useEffect(() => {
    fetch("/api/doctors", { headers: { Authorization: `Bearer ${getToken()}` }, credentials:"include" })
      .then(r => r.json())
      .then(data => setDoctors(Array.isArray(data) ? data : []))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const verifiedCount   = doctors.filter(d => !d.underReview).length;
  const underReviewCount= doctors.filter(d =>  d.underReview).length;

  const filtered = doctors.filter(d => {
    if (search) {
      const q = search.toLowerCase();
      if (!d.fullName?.toLowerCase().includes(q) && !d.specialty?.[0]?.toLowerCase().includes(q) && !d.clinicAddress?.toLowerCase().includes(q)) return false;
    }
    if (specialty !== "All specialties" && d.specialty?.[0] !== specialty) return false;
    if (consultFilter === "Teleconsult" && d.teleconsult === false) return false;
    if (consultFilter === "In-person"   && !d.inPerson) return false;
    return true;
  });

  return (
    <div style={{ minHeight:"100vh", background:T.cream, fontFamily:"'DM Sans','Helvetica Neue',sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;}
        input::placeholder{color:#9CA3AF;}
        select{appearance:none;-webkit-appearance:none;cursor:pointer;}
        ::-webkit-scrollbar{width:4px;height:4px;}
        ::-webkit-scrollbar-thumb{background:rgba(0,0,0,0.12);border-radius:2px;}
        textarea::placeholder{color:#9CA3AF;}
        textarea{outline:none;}
      `}</style>

      {/* Header */}
      <header style={{ background:"#fff", borderBottom:`1px solid ${T.border}`, padding:"0 24px", height:60, display:"flex", alignItems:"center", justifyContent:"space-between", position:"sticky", top:0, zIndex:50 }}>
        <a href="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none" }}>
          <div style={{ width:30, height:30, background:T.green, borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:18, fontWeight:300 }}>+</div>
          <span style={{ fontSize:16, fontWeight:600, color:T.dark, letterSpacing:"-0.3px" }}>HealthBridge</span>
        </a>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <a href="/dashboard" style={{ fontSize:13, color:T.gray, textDecoration:"none", fontWeight:500 }}>My dashboard</a>
          <a href="/symptom-checker" style={{ fontSize:13, background:T.green, color:"#fff", padding:"7px 16px", borderRadius:8, textDecoration:"none", fontWeight:600 }}>Check symptoms first</a>
        </div>
      </header>

      <div style={{ maxWidth:1100, margin:"0 auto", padding:"28px 20px" }}>

        {/* Back button */}
        <BackButton />

        {/* Title */}
        <div style={{ marginBottom:20 }}>
          <h1 style={{ fontSize:"clamp(24px,4vw,36px)", fontWeight:700, color:T.dark, letterSpacing:"-0.8px", margin:"0 0 6px" }}>
            Find the right doctor
          </h1>
          {loading
            ? <p style={{ fontSize:14, color:T.gray, margin:0 }}>Loading doctors…</p>
            : <p style={{ fontSize:14, color:T.gray, margin:0 }}>
                <strong style={{ color:T.green }}>{verifiedCount} verified</strong> doctor{verifiedCount!==1?"s":""} available
                {underReviewCount>0 && <span style={{ color:T.amber }}> · {underReviewCount} under review (not bookable)</span>}
              </p>
          }
        </div>

        {/* Emergency banner */}
        <div style={{ background:T.urgentBg, border:"1px solid #FECACA", borderRadius:12, padding:"12px 18px", marginBottom:20, display:"flex", gap:12, alignItems:"center" }}>
          <span style={{ fontSize:20 }}>🚨</span>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:700, color:T.urgent }}>Medical emergency?</div>
            <div style={{ fontSize:12, color:T.urgent }}>Look for doctors with the 🚨 Emergency badge. Emergency consultations are immediate but non-refundable.</div>
          </div>
        </div>

        {/* Search + filters */}
        <div style={{ background:"#fff", borderRadius:14, border:`1px solid ${T.border}`, padding:"14px 18px", marginBottom:24, display:"flex", flexWrap:"wrap", gap:10, alignItems:"center" }}>
          <div style={{ flex:"1 1 200px", position:"relative", minWidth:180 }}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>
              <circle cx="7" cy="7" r="5" stroke={T.gray} strokeWidth="1.4"/>
              <path d="M11 11l3 3" stroke={T.gray} strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, specialty…"
              style={{ width:"100%", padding:"9px 12px 9px 33px", borderRadius:9, border:`1.5px solid ${T.border}`, fontSize:13, color:T.dark, fontFamily:"inherit", outline:"none", background:T.grayLight }} />
          </div>
          <div style={{ position:"relative" }}>
            <select value={specialty} onChange={e => setSpecialty(e.target.value)}
              style={{ padding:"9px 28px 9px 12px", borderRadius:9, border:`1.5px solid ${T.border}`, fontSize:12, color:T.dark, fontFamily:"inherit", background:T.grayLight, outline:"none" }}>
              {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
            </select>
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>
              <path d="M3 4.5l3 3 3-3" stroke={T.gray} strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div style={{ position:"relative" }}>
            <select value={consultFilter} onChange={e => setConsultFilter(e.target.value)}
              style={{ padding:"9px 28px 9px 12px", borderRadius:9, border:`1.5px solid ${T.border}`, fontSize:12, color:T.dark, fontFamily:"inherit", background:T.grayLight, outline:"none" }}>
              {["Any type","Teleconsult","In-person"].map(c => <option key={c}>{c}</option>)}
            </select>
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>
              <path d="M3 4.5l3 3 3-3" stroke={T.gray} strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

        {error && <div style={{ background:T.urgentBg, border:"1px solid #FECACA", borderRadius:12, padding:"14px 18px", fontSize:14, color:T.urgent, marginBottom:20 }}>Could not load doctors: {error}</div>}
        {loading && <div style={{ textAlign:"center", padding:"80px 0", color:T.gray, fontSize:14 }}>Loading doctors…</div>}
        {!loading && filtered.length === 0 && !error && (
          <div style={{ textAlign:"center", padding:"80px 0", color:T.gray }}>
            <div style={{ fontSize:36, marginBottom:12 }}>🔍</div>
            <div style={{ fontSize:17, fontWeight:600, color:T.dark, marginBottom:8 }}>No doctors found</div>
            <div style={{ fontSize:14 }}>Try adjusting your filters or search term.</div>
          </div>
        )}

        {!loading && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))", gap:18 }}>
            {filtered.map(doc => (
              <DoctorCard key={doc.id} doctor={doc} onBook={setBookingDoctor} onEmergency={setEmergencyDoc} />
            ))}
          </div>
        )}
      </div>

      {bookingDoctor  && <BookingModal doctor={bookingDoctor}  onClose={() => setBookingDoctor(null)}  isEmergency={false} />}
      {emergencyDoc   && <BookingModal doctor={emergencyDoc}   onClose={() => setEmergencyDoc(null)}   isEmergency={true}  />}
    </div>
  );
}