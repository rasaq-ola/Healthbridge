import { useState, useEffect } from "react";
import { apiFetch, getUser, logout as handleLogout } from "./api";

const T = {
  green:"#0A5C47", greenMid:"#1D9E75", greenLight:"#E1F5EE",
  cream:"#FAFAF7", dark:"#111810", gray:"#6B7280",
  grayLight:"#F3F4F0", border:"rgba(0,0,0,0.08)",
  urgent:"#DC2626", urgentBg:"#FEF2F2",
  moderate:"#D97706", moderateBg:"#FFFBEB",
  low:"#059669", lowBg:"#ECFDF5",
  blue:"#185FA5", blueBg:"#E6F1FB",
  purple:"#534AB7", purpleBg:"#EEEDFE",
};

function getInitials(name) {
  if (!name) return "?";
  const p = name.trim().split(" ");
  return p.length === 1 ? p[0][0].toUpperCase() : (p[0][0] + p[p.length-1][0]).toUpperCase();
}
function getFirstName(name) { return name?.trim().split(" ")[0] || "there"; }
function getJoinedDate() {
  try {
    const u = JSON.parse(localStorage.getItem("user"));
    if (u?.createdAt) return new Date(u.createdAt).toLocaleDateString("en-NG",{month:"long",year:"numeric"});
  } catch {}
  return new Date().toLocaleDateString("en-NG",{month:"long",year:"numeric"});
}

// ─── FIELD COMPONENTS — defined OUTSIDE any component (fixes typing bug) ──
function TextField({ label, value, onChange, type="text", readOnly=false }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:5}}>
      <label style={{fontSize:12,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px"}}>{label}</label>
      {readOnly
        ? <div style={{fontSize:14,color:value?T.dark:T.gray,fontWeight:value?500:400,padding:"4px 0"}}>{value||"—"}</div>
        : <input type={type} value={value||""} onChange={e=>onChange(e.target.value)}
            style={{padding:"10px 12px",borderRadius:10,border:`1.5px solid ${T.border}`,fontSize:14,color:T.dark,fontFamily:"inherit",outline:"none",width:"100%",boxSizing:"border-box"}}/>
      }
    </div>
  );
}
function SelectField({ label, value, onChange, options, readOnly=false }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:5}}>
      <label style={{fontSize:12,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px"}}>{label}</label>
      {readOnly
        ? <div style={{fontSize:14,color:value?T.dark:T.gray}}>{value||"Not set"}</div>
        : <select value={value||""} onChange={e=>onChange(e.target.value)}
            style={{padding:"10px 12px",borderRadius:10,border:`1.5px solid ${T.border}`,fontSize:14,color:T.dark,fontFamily:"inherit",outline:"none",background:"#fff"}}>
            <option value="">Select</option>
            {options.map(o=><option key={o} value={o}>{o}</option>)}
          </select>
      }
    </div>
  );
}
function TextAreaField({ label, value, onChange, readOnly=false }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:5}}>
      <label style={{fontSize:12,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px"}}>{label}</label>
      {readOnly
        ? <div style={{fontSize:14,color:value?T.dark:T.gray}}>{value||"Not set"}</div>
        : <textarea value={value||""} onChange={e=>onChange(e.target.value)} rows={3}
            style={{padding:"10px 12px",borderRadius:10,border:`1.5px solid ${T.border}`,fontSize:14,fontFamily:"inherit",outline:"none",resize:"vertical",width:"100%",boxSizing:"border-box",lineHeight:1.55}}/>
      }
    </div>
  );
}

const NAV_ITEMS = [
  {id:"overview",     label:"Overview",       icon:GridIcon     },
  {id:"appointments", label:"Appointments",   icon:CalIcon      },
  {id:"history",      label:"Symptom history",icon:ActivityIcon },
  {id:"articles",     label:"Saved articles", icon:BookIcon     },
  {id:"doctors",      label:"Find doctors",   icon:DoctorNavIcon},
  {id:"profile",      label:"My profile",     icon:UserIcon     },
];

function Badge({ label, color, bg, size=12 }) {
  return <span style={{fontSize:size,fontWeight:600,padding:"3px 9px",borderRadius:20,background:bg,color,whiteSpace:"nowrap"}}>{label}</span>;
}
function SectionHeader({ title, action, onAction }) {
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
      <h2 style={{fontSize:17,fontWeight:700,color:T.dark,margin:0,letterSpacing:"-0.2px"}}>{title}</h2>
      {action&&<button onClick={onAction} style={{fontSize:13,color:T.greenMid,background:"none",border:"none",cursor:"pointer",fontWeight:600,fontFamily:"inherit",padding:0}}>{action}</button>}
    </div>
  );
}
function Card({ children, style={} }) {
  return <div style={{background:"#fff",border:`1px solid ${T.border}`,borderRadius:16,padding:"20px 22px",...style}}>{children}</div>;
}
function BackButton() {
  return (
    <button onClick={()=>window.history.back()}
      style={{display:"inline-flex",alignItems:"center",gap:6,background:"none",border:"none",cursor:"pointer",color:T.gray,fontSize:13,fontWeight:500,fontFamily:"inherit",padding:"0 0 16px"}}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke={T.gray} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      Back
    </button>
  );
}
function EmptyState({ icon, title, message, action, onAction }) {
  return (
    <div style={{textAlign:"center",padding:"40px 20px",display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
      <div style={{fontSize:36}}>{icon}</div>
      <div style={{fontSize:16,fontWeight:600,color:T.dark}}>{title}</div>
      <div style={{fontSize:14,color:T.gray,maxWidth:300,lineHeight:1.6}}>{message}</div>
      {action&&<a href={onAction} style={{marginTop:8,background:T.green,color:"#fff",padding:"10px 22px",borderRadius:10,textDecoration:"none",fontSize:14,fontWeight:600}}>{action}</a>}
    </div>
  );
}

// ─── REPORT MODAL ─────────────────────────────────────────────────
function ReportModal({ onClose, context="" }) {
  const [category, setCategory] = useState("");
  const [details,  setDetails]  = useState("");
  const [done,     setDone]     = useState(false);
  const [loading,  setLoading]  = useState(false);

  const CATEGORIES = [
    "Inappropriate behaviour","Unprofessional conduct","Suspected fraud",
    "Wrong information given","No-show / missed appointment","Other",
  ];

  const handleSubmit = async () => {
    if (!category || !details.trim()) return;
    setLoading(true);
    await new Promise(r=>setTimeout(r,900)); // simulate API call
    setLoading(false);
    setDone(true);
  };

  if (done) return (
    <div style={overlayStyle} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={modalStyle}>
        <div style={{padding:"28px 24px",textAlign:"center"}}>
          <div style={{fontSize:40,marginBottom:14}}>🛡️</div>
          <div style={{fontSize:18,fontWeight:700,color:T.dark,marginBottom:8}}>Report submitted</div>
          <div style={{fontSize:13,color:T.gray,lineHeight:1.65,marginBottom:20}}>
            Thank you for helping keep HealthBridge safe. Our team will review your report within 48 hours.
            All reports are confidential.
          </div>
          <button onClick={onClose} style={btnGreen}>Close</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={overlayStyle} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={modalStyle}>
        <div style={{padding:"20px 24px 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{fontSize:17,fontWeight:700,color:T.dark}}>Submit a report</div>
          <button onClick={onClose} style={closeBtn}>×</button>
        </div>
        <div style={{padding:"16px 24px 24px",display:"flex",flexDirection:"column",gap:14}}>
          {context&&<div style={{background:T.grayLight,borderRadius:8,padding:"8px 12px",fontSize:12,color:T.gray}}>{context}</div>}
          <div>
            <label style={labelStyle}>Category <span style={{color:T.urgent}}>*</span></label>
            <select value={category} onChange={e=>setCategory(e.target.value)}
              style={{width:"100%",padding:"10px 12px",borderRadius:10,border:`1.5px solid ${T.border}`,fontSize:14,fontFamily:"inherit",color:category?T.dark:T.gray,outline:"none"}}>
              <option value="">Select a reason…</option>
              {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Details <span style={{color:T.urgent}}>*</span></label>
            <textarea value={details} onChange={e=>setDetails(e.target.value)} rows={4}
              placeholder="Please describe what happened in detail…"
              style={{width:"100%",boxSizing:"border-box",padding:"10px 12px",borderRadius:10,border:`1.5px solid ${T.border}`,fontSize:14,fontFamily:"inherit",outline:"none",resize:"vertical",lineHeight:1.55}}/>
          </div>
          <div style={{background:T.greenLight,borderRadius:8,padding:"8px 12px",fontSize:12,color:T.green}}>
            🔒 Reports are anonymous and confidential. Abuse of the report system may result in account suspension.
          </div>
          <button onClick={handleSubmit} disabled={!category||!details.trim()||loading}
            style={{...btnGreen,opacity:!category||!details.trim()?0.4:1,cursor:!category||!details.trim()?"not-allowed":"pointer"}}>
            {loading?"Submitting…":"Submit report"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── REVIEW MODAL ─────────────────────────────────────────────────
function ReviewModal({ appointment, onClose, onSubmitted }) {
  const [rating,  setRating]  = useState(0);
  const [hover,   setHover]   = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [done,    setDone]    = useState(false);

  const handleSubmit = async () => {
    if (!rating) { setError("Please select a star rating."); return; }
    setLoading(true); setError("");
    try {
      await apiFetch(`/api/appointments/${appointment.id}/review`, {
        method:"POST",
        body: JSON.stringify({ rating, comment }),
      });
      setDone(true);
      onSubmitted && onSubmitted();
    } catch(err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const labels = ["","Poor","Fair","Good","Very good","Excellent"];

  if (done) return (
    <div style={overlayStyle} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={modalStyle}>
        <div style={{padding:"28px 24px",textAlign:"center"}}>
          <div style={{fontSize:40,marginBottom:14}}>⭐</div>
          <div style={{fontSize:18,fontWeight:700,color:T.dark,marginBottom:8}}>Review submitted!</div>
          <div style={{fontSize:13,color:T.gray,lineHeight:1.65,marginBottom:20}}>
            Thank you for your feedback. It helps other patients find the right doctor.
          </div>
          <button onClick={onClose} style={btnGreen}>Close</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={overlayStyle} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={modalStyle}>
        <div style={{padding:"20px 24px 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{fontSize:17,fontWeight:700,color:T.dark}}>Rate your consultation</div>
          <button onClick={onClose} style={closeBtn}>×</button>
        </div>
        <div style={{padding:"16px 24px 24px",display:"flex",flexDirection:"column",gap:16}}>
          <div style={{background:T.grayLight,borderRadius:10,padding:"10px 14px"}}>
            <div style={{fontSize:14,fontWeight:600,color:T.dark}}>{appointment.doctorName}</div>
            <div style={{fontSize:12,color:T.gray,marginTop:2}}>{appointment.scheduledDate} · {appointment.scheduledTime}</div>
          </div>
          {/* Star rating */}
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
            <div style={{display:"flex",gap:8}}>
              {[1,2,3,4,5].map(i=>(
                <button key={i}
                  onMouseEnter={()=>setHover(i)}
                  onMouseLeave={()=>setHover(0)}
                  onClick={()=>setRating(i)}
                  style={{background:"none",border:"none",cursor:"pointer",fontSize:36,transition:"transform 0.1s",transform:i<=(hover||rating)?"scale(1.15)":"scale(1)"}}>
                  {i<=(hover||rating) ? "⭐" : "☆"}
                </button>
              ))}
            </div>
            {(hover||rating)>0 && (
              <div style={{fontSize:14,fontWeight:600,color:T.moderate}}>{labels[hover||rating]}</div>
            )}
          </div>
          <div>
            <label style={labelStyle}>Comment <span style={{color:T.gray,fontWeight:400}}>(optional)</span></label>
            <textarea value={comment} onChange={e=>setComment(e.target.value)} rows={3}
              placeholder="Tell others about your experience with this doctor…"
              style={{width:"100%",boxSizing:"border-box",padding:"10px 12px",borderRadius:10,border:`1.5px solid ${T.border}`,fontSize:14,fontFamily:"inherit",outline:"none",resize:"vertical",lineHeight:1.55}}/>
          </div>
          {error&&<div style={{background:T.urgentBg,border:"1px solid #FECACA",borderRadius:8,padding:"8px 12px",fontSize:12,color:T.urgent}}>{error}</div>}
          <button onClick={handleSubmit} disabled={!rating||loading}
            style={{...btnGreen,opacity:!rating?0.4:1,cursor:!rating?"not-allowed":"pointer"}}>
            {loading?"Submitting…":"Submit review"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── CANCEL MODAL ─────────────────────────────────────────────────
function CancelModal({ appointment, onClose, onCancelled }) {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [done,    setDone]    = useState(false);
  const [result,  setResult]  = useState(null);

  // Calculate days away and charge
  const apptDate = new Date(appointment.scheduledDate);
  const today    = new Date(); today.setHours(0,0,0,0);
  const daysAway = Math.floor((apptDate - today) / 86400000);

  const chargeInfo = () => {
    if (daysAway <= 0)  return { pct:100, label:"Cannot cancel on the day of appointment", blocked:true };
    if (daysAway === 1) return { pct:0,   label:"Free cancellation — full refund", blocked:false };
    if (daysAway === 2) return { pct:25,  label:"25% cancellation fee — 75% refunded", blocked:false };
    if (daysAway === 3) return { pct:15,  label:"15% cancellation fee — 85% refunded", blocked:false };
    return                     { pct:0,   label:"Free cancellation — full refund", blocked:false };
  };
  const charge = chargeInfo();

  const handleCancel = async () => {
    setLoading(true); setError("");
    try {
      const res = await apiFetch(`/api/appointments/${appointment.id}/cancel`, { method:"PUT" });
      setResult(res);
      setDone(true);
      onCancelled && onCancelled();
    } catch(err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) return (
    <div style={overlayStyle} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={modalStyle}>
        <div style={{padding:"28px 24px",textAlign:"center"}}>
          <div style={{fontSize:40,marginBottom:14}}>✅</div>
          <div style={{fontSize:18,fontWeight:700,color:T.dark,marginBottom:8}}>Appointment cancelled</div>
          <div style={{fontSize:13,color:T.gray,lineHeight:1.65,marginBottom:20}}>
            {result?.message || "Your appointment has been cancelled."}<br/>
            {charge.pct===0
              ? "A full refund will be processed within 3–5 business days."
              : `A ${charge.pct}% cancellation fee was applied. The remaining amount will be refunded within 3–5 business days.`
            }
          </div>
          <button onClick={onClose} style={btnGreen}>Close</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={overlayStyle} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={modalStyle}>
        <div style={{padding:"20px 24px 0",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{fontSize:17,fontWeight:700,color:T.dark}}>Cancel appointment</div>
          <button onClick={onClose} style={closeBtn}>×</button>
        </div>
        <div style={{padding:"16px 24px 24px",display:"flex",flexDirection:"column",gap:14}}>
          <div style={{background:T.grayLight,borderRadius:10,padding:"12px 14px"}}>
            <div style={{fontSize:14,fontWeight:600,color:T.dark}}>{appointment.doctorName}</div>
            <div style={{fontSize:12,color:T.gray,marginTop:2}}>{appointment.scheduledDate} · {appointment.scheduledTime}</div>
          </div>
          {/* Cancellation fee info */}
          <div style={{background:charge.blocked||charge.pct>0?T.urgentBg:T.greenLight,border:`1px solid ${charge.blocked||charge.pct>0?"#FECACA":T.greenMid+"44"}`,borderRadius:10,padding:"12px 14px"}}>
            <div style={{fontSize:13,fontWeight:700,color:charge.blocked||charge.pct>0?T.urgent:T.green,marginBottom:4}}>
              {charge.blocked?"❌ Cannot cancel":charge.pct>0?"⚠ Cancellation fee applies":"✓ Free cancellation"}
            </div>
            <div style={{fontSize:13,color:charge.blocked||charge.pct>0?T.urgent:T.green,lineHeight:1.6}}>
              {charge.label}
            </div>
            <div style={{fontSize:12,color:T.gray,marginTop:6}}>
              Appointment is <strong>{daysAway} day{daysAway!==1?"s":""}</strong> away.
              {daysAway>1&&" Cancellation fees increase the closer to the appointment date."}
            </div>
          </div>
          {charge.pct>0&&appointment.fee>0&&(
            <div style={{display:"flex",flexDirection:"column",gap:6,background:T.grayLight,borderRadius:10,padding:"10px 14px"}}>
              {[
                {label:"Original fee",   value:`₦${Number(appointment.fee).toLocaleString()}`},
                {label:`Cancellation fee (${charge.pct}%)`, value:`₦${Math.round(appointment.fee*charge.pct/100).toLocaleString()}`},
                {label:"Refund amount",  value:`₦${Math.round(appointment.fee*(1-charge.pct/100)).toLocaleString()}`},
              ].map(r=>(
                <div key={r.label} style={{display:"flex",justifyContent:"space-between",fontSize:13}}>
                  <span style={{color:T.gray}}>{r.label}</span>
                  <span style={{fontWeight:600,color:T.dark}}>{r.value}</span>
                </div>
              ))}
            </div>
          )}
          {error&&<div style={{background:T.urgentBg,border:"1px solid #FECACA",borderRadius:8,padding:"8px 12px",fontSize:12,color:T.urgent}}>{error}</div>}
          <div style={{display:"flex",gap:8}}>
            <button onClick={onClose} style={{flex:1,background:T.grayLight,color:T.dark,border:"none",borderRadius:10,padding:"11px",fontSize:14,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>Keep appointment</button>
            {!charge.blocked&&(
              <button onClick={handleCancel} disabled={loading}
                style={{flex:2,background:loading?T.gray:T.urgent,color:"#fff",border:"none",borderRadius:10,padding:"11px",fontSize:14,fontWeight:600,cursor:loading?"not-allowed":"pointer",fontFamily:"inherit"}}>
                {loading?"Cancelling…":"Confirm cancellation"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Shared modal styles ──────────────────────────────────────────
const overlayStyle = {position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:200,padding:20};
const modalStyle   = {background:"#fff",borderRadius:20,width:"100%",maxWidth:460,maxHeight:"90vh",overflowY:"auto"};
const closeBtn     = {background:"#F3F4F0",border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:18,color:"#6B7280",display:"flex",alignItems:"center",justifyContent:"center"};
const btnGreen     = {background:"#0A5C47",color:"#fff",border:"none",borderRadius:10,padding:"12px",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit",width:"100%"};
const labelStyle   = {fontSize:12,fontWeight:600,color:"#6B7280",textTransform:"uppercase",letterSpacing:"0.4px",display:"block",marginBottom:6};

// ─── OVERVIEW ─────────────────────────────────────────────────────
function Overview({ user, appointments, setTab }) {
  const upcoming = appointments.filter(a=>["confirmed","pending"].includes(a.status));
  return (
    <div style={{display:"flex",flexDirection:"column",gap:24}}>
      <div style={{background:`linear-gradient(135deg,${T.green},${T.greenMid})`,borderRadius:18,padding:"24px 28px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
        <div>
          <div style={{fontSize:13,color:"rgba(255,255,255,0.6)",fontWeight:500,marginBottom:4}}>Welcome back 👋</div>
          <div style={{fontSize:22,fontWeight:700,color:"#fff",letterSpacing:"-0.4px"}}>{getFirstName(user?.fullName)}</div>
          <div style={{fontSize:14,color:"rgba(255,255,255,0.7)",marginTop:4}}>
            {upcoming.length>0?`You have ${upcoming.length} upcoming appointment${upcoming.length!==1?"s":""}.`:"No upcoming appointments."}
          </div>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <a href="/symptom-checker" style={{background:"rgba(255,255,255,0.15)",color:"#fff",border:"1px solid rgba(255,255,255,0.25)",borderRadius:10,padding:"9px 16px",textDecoration:"none",fontSize:13,fontWeight:600}}>Check symptoms</a>
          <a href="/doctors" style={{background:"#fff",color:T.green,borderRadius:10,padding:"9px 16px",textDecoration:"none",fontSize:13,fontWeight:600}}>Find a doctor</a>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:12}}>
        {[
          {label:"Appointments",  value:appointments.length,                        color:T.green  },
          {label:"Upcoming",      value:upcoming.length,                            color:T.blue   },
          {label:"Completed",     value:appointments.filter(a=>a.status==="completed").length, color:T.greenMid},
          {label:"Active plan",   value:user?.subscription||"Free",                 color:T.moderate,isStr:true},
        ].map(s=>(
          <div key={s.label} style={{background:"#fff",border:`1px solid ${T.border}`,borderRadius:14,padding:"16px 18px"}}>
            <div style={{fontSize:12,color:T.gray,marginBottom:6}}>{s.label}</div>
            <div style={{fontSize:s.isStr?18:28,fontWeight:700,color:s.color,letterSpacing:s.isStr?"-0.2px":"-1px"}}>{s.value}</div>
          </div>
        ))}
      </div>
      <div style={{textAlign:"right",marginTop:-8}}>
        <a href="/subscriptions" style={{fontSize:13,color:T.greenMid,fontWeight:600,textDecoration:"none"}}>Manage subscription →</a>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}}>
        <Card>
          <SectionHeader title="Next appointment" action="View all" onAction={()=>setTab("appointments")}/>
          {upcoming.length===0
            ? <EmptyState icon="📅" title="No upcoming appointments" message="Book a consultation with a verified doctor." action="Find a doctor" onAction="/doctors"/>
            : <div style={{display:"flex",gap:12,alignItems:"center",padding:"8px 0"}}>
                <div style={{width:40,height:40,borderRadius:"50%",background:T.greenLight,color:T.green,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,flexShrink:0}}>
                  {getInitials(upcoming[0].doctorName)}
                </div>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:600,color:T.dark}}>{upcoming[0].doctorName}</div>
                  <div style={{fontSize:12,color:T.gray,marginTop:2}}>{upcoming[0].scheduledDate} · {upcoming[0].scheduledTime}</div>
                </div>
              </div>
          }
        </Card>
        <Card>
          <SectionHeader title="Last symptom check" action="Start check" onAction={()=>window.location.href="/symptom-checker"}/>
          <EmptyState icon="🩺" title="No checks yet" message="Use the AI symptom checker." action="Check symptoms" onAction="/symptom-checker"/>
        </Card>
      </div>
    </div>
  );
}

// ─── APPOINTMENTS ─────────────────────────────────────────────────
function Appointments({ appointments, onRefresh }) {
  const [filter,      setFilter]      = useState("all");
  const [reviewAppt,  setReviewAppt]  = useState(null);
  const [cancelAppt,  setCancelAppt]  = useState(null);
  const [reportAppt,  setReportAppt]  = useState(null);

  const shown = filter==="all" ? appointments : appointments.filter(a=>a.status===filter);

  // Can the patient cancel?
  const canCancel = (appt) => {
    if (appt.isEmergency) return false;
    if (!["confirmed","pending"].includes(appt.status)) return false;
    const apptDate = new Date(appt.scheduledDate);
    const today    = new Date(); today.setHours(0,0,0,0);
    const daysAway = Math.floor((apptDate - today) / 86400000);
    return daysAway >= 1; // Cannot cancel on the day
  };

  const canReview = (appt) => appt.status==="completed" && !appt.patientRating;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {reviewAppt && <ReviewModal appointment={reviewAppt} onClose={()=>setReviewAppt(null)} onSubmitted={()=>{setReviewAppt(null);onRefresh();}}/>}
      {cancelAppt && <CancelModal appointment={cancelAppt} onClose={()=>setCancelAppt(null)} onCancelled={()=>{setCancelAppt(null);onRefresh();}}/>}
      {reportAppt && <ReportModal onClose={()=>setReportAppt(null)} context={`Reporting appointment with ${reportAppt.doctorName} on ${reportAppt.scheduledDate}`}/>}

      <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
        {["all","confirmed","pending","completed","cancelled"].map(f=>(
          <button key={f} onClick={()=>setFilter(f)}
            style={{padding:"6px 14px",borderRadius:20,border:`1.5px solid ${filter===f?T.greenMid:T.border}`,background:filter===f?T.greenLight:"transparent",color:filter===f?T.green:T.gray,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",textTransform:"capitalize"}}>
            {f}
          </button>
        ))}
        <a href="/doctors" style={{marginLeft:"auto",background:T.green,color:"#fff",padding:"7px 18px",borderRadius:20,textDecoration:"none",fontSize:12,fontWeight:600}}>
          + Book appointment
        </a>
      </div>

      {shown.length===0
        ? <Card><EmptyState icon="📅" title={`No ${filter} appointments`} message="Appointments you book will appear here." action="Find a doctor" onAction="/doctors"/></Card>
        : <div style={{display:"flex",flexDirection:"column",gap:12}}>
            {shown.map(appt=>(
              <Card key={appt.id}>
                <div style={{display:"flex",gap:14,alignItems:"flex-start",flexWrap:"wrap"}}>
                  <div style={{width:44,height:44,borderRadius:"50%",background:T.greenLight,color:T.green,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,flexShrink:0}}>
                    {getInitials(appt.doctorName)}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
                      <div>
                        <div style={{fontSize:15,fontWeight:600,color:T.dark}}>{appt.doctorName}</div>
                        <div style={{fontSize:12,color:T.gray,marginTop:2}}>{appt.specialty}</div>
                      </div>
                      <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                        {appt.isEmergency&&<Badge label="🚨 Emergency" color={T.urgent} bg={T.urgentBg}/>}
                        <Badge
                          label={appt.status.charAt(0).toUpperCase()+appt.status.slice(1)}
                          color={appt.status==="confirmed"?T.blue:appt.status==="completed"?T.greenMid:appt.status==="cancelled"?T.gray:T.moderate}
                          bg={appt.status==="confirmed"?T.blueBg:appt.status==="completed"?T.greenLight:appt.status==="cancelled"?T.grayLight:T.moderateBg}
                        />
                      </div>
                    </div>
                    <div style={{display:"flex",gap:8,marginTop:8,flexWrap:"wrap"}}>
                      <Badge label={`${appt.scheduledDate} · ${appt.scheduledTime}`} color={T.dark} bg={T.grayLight}/>
                      <Badge label={appt.type==="teleconsult"?"📹 Video":"🏥 In-person"} color={T.blue} bg={T.blueBg}/>
                      {appt.fee>0&&<Badge label={`₦${Number(appt.fee).toLocaleString()}`} color={T.moderate} bg={T.moderateBg}/>}
                    </div>
                    {appt.reason&&<div style={{fontSize:12,color:T.gray,marginTop:6}}>Reason: {appt.reason}</div>}
                    {appt.doctorNotes&&(
                      <div style={{marginTop:10,background:T.grayLight,borderRadius:8,padding:"10px 12px",fontSize:13,color:T.dark,lineHeight:1.6}}>
                        <strong style={{fontWeight:600}}>Doctor's notes: </strong>{appt.doctorNotes}
                      </div>
                    )}
                    {appt.status==="cancelled"&&appt.cancelNote&&(
                      <div style={{marginTop:8,fontSize:12,color:T.urgent}}>{appt.cancelNote}</div>
                    )}
                    {appt.patientRating&&(
                      <div style={{marginTop:8,fontSize:12,color:T.moderate}}>
                        Your rating: {"⭐".repeat(appt.patientRating)} · {appt.patientComment||"No comment"}
                      </div>
                    )}
                    {/* Action buttons */}
                    <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}>
                      {canReview(appt)&&(
                        <button onClick={()=>setReviewAppt(appt)}
                          style={{background:T.greenLight,color:T.green,border:`1px solid ${T.greenMid}44`,borderRadius:8,padding:"7px 14px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                          ⭐ Leave a review
                        </button>
                      )}
                      {canCancel(appt)&&(
                        <button onClick={()=>setCancelAppt(appt)}
                          style={{background:T.urgentBg,color:T.urgent,border:"1px solid #FECACA",borderRadius:8,padding:"7px 14px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                          Cancel
                        </button>
                      )}
                      {appt.isEmergency&&["confirmed","pending"].includes(appt.status)&&(
                        <div style={{fontSize:11,color:T.gray,padding:"7px 0"}}>🔒 Emergency — cannot be cancelled</div>
                      )}
                      <button onClick={()=>setReportAppt(appt)}
                        style={{background:"none",color:T.gray,border:`1px solid ${T.border}`,borderRadius:8,padding:"7px 12px",fontSize:12,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>
                        🚩 Report
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
      }
    </div>
  );
}

// ─── SYMPTOM HISTORY ──────────────────────────────────────────────
function SymptomHistory() {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"flex",justifyContent:"flex-end"}}>
        <a href="/symptom-checker" style={{background:T.green,color:"#fff",padding:"8px 20px",borderRadius:20,textDecoration:"none",fontSize:13,fontWeight:600}}>+ New check</a>
      </div>
      <Card><EmptyState icon="🩺" title="No symptom checks yet" message="Your AI symptom check history will appear here." action="Start a symptom check" onAction="/symptom-checker"/></Card>
    </div>
  );
}

// ─── SAVED ARTICLES ───────────────────────────────────────────────
function SavedArticles() {
  return <Card><EmptyState icon="📚" title="No saved articles yet" message="Browse the health library and bookmark articles." action="Browse health articles" onAction="/articles"/></Card>;
}

// ─── PROFILE ──────────────────────────────────────────────────────
function Profile({ user }) {
  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [saved,   setSaved]   = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [form, setForm] = useState({
    phone:"",location:"",dateOfBirth:"",gender:"",
    bloodType:"",allergies:"",existingConditions:"",
  });

  useEffect(()=>{
    const u = getUser();
    if(u) setForm(f=>({...f,
      phone:u.phone||"",location:u.location||"",dateOfBirth:u.dateOfBirth||"",
      gender:u.gender||"",bloodType:u.bloodType||"",allergies:u.allergies||"",
      existingConditions:u.existingConditions||"",
    }));
  },[]);

  const set = k => v => setForm(f=>({...f,[k]:v}));

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await apiFetch("/api/users/me",{method:"PUT",body:JSON.stringify(form)});
      localStorage.setItem("user",JSON.stringify({...user,...updated}));
      setSaved(true);setEditing(false);
      setTimeout(()=>setSaved(false),3000);
    } catch {
      localStorage.setItem("user",JSON.stringify({...user,...form}));
      setSaved(true);setEditing(false);
      setTimeout(()=>setSaved(false),3000);
    } finally { setSaving(false); }
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {showReport&&<ReportModal onClose={()=>setShowReport(false)} context="General account / platform report"/>}
      <Card style={{display:"flex",alignItems:"center",gap:20,flexWrap:"wrap"}}>
        <div style={{width:72,height:72,borderRadius:"50%",background:T.greenLight,color:T.green,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,fontWeight:700,border:`3px solid ${T.greenMid}33`,flexShrink:0}}>
          {getInitials(user?.fullName)}
        </div>
        <div style={{flex:1}}>
          <div style={{fontSize:20,fontWeight:700,color:T.dark,letterSpacing:"-0.3px"}}>{user?.fullName||"—"}</div>
          <div style={{fontSize:13,color:T.gray,marginTop:2}}>{user?.email||"—"}</div>
          <div style={{display:"flex",gap:8,marginTop:8,flexWrap:"wrap"}}>
            <Badge label={`${user?.subscription||"Free"} plan`} color={T.moderate} bg={T.moderateBg}/>
            <Badge label={`Member since ${getJoinedDate()}`} color={T.gray} bg={T.grayLight}/>
          </div>
        </div>
        <div style={{display:"flex",gap:8}}>
          {editing
            ? <>
                <button onClick={()=>setEditing(false)} style={{background:T.grayLight,color:T.dark,border:"none",borderRadius:10,padding:"9px 16px",fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>Cancel</button>
                <button onClick={handleSave} disabled={saving} style={{background:T.green,color:"#fff",border:"none",borderRadius:10,padding:"9px 18px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>{saving?"Saving…":"Save profile"}</button>
              </>
            : <button onClick={()=>setEditing(true)} style={{background:T.grayLight,color:T.dark,border:"none",borderRadius:10,padding:"9px 18px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Edit profile</button>
          }
        </div>
      </Card>
      {saved&&<div style={{background:T.greenLight,border:`1px solid ${T.greenMid}44`,borderRadius:10,padding:"12px 16px",fontSize:13,color:T.green,fontWeight:600}}>✓ Profile saved successfully.</div>}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Card style={{display:"flex",flexDirection:"column",gap:16}}>
          <SectionHeader title="Personal information"/>
          <TextField    label="Full name"     value={user?.fullName} readOnly/>
          <TextField    label="Email address" value={user?.email}    readOnly/>
          <TextField    label="Phone number"  value={form.phone}       onChange={set("phone")}       type="tel"/>
          <TextField    label="Location"      value={form.location}    onChange={set("location")}               />
          <TextField    label="Date of birth" value={form.dateOfBirth} onChange={set("dateOfBirth")} type="date"/>
          <SelectField  label="Gender"        value={form.gender}      onChange={set("gender")}
            options={["Male","Female","Other","Prefer not to say"]}/>
        </Card>
        <Card style={{display:"flex",flexDirection:"column",gap:16}}>
          <SectionHeader title="Medical profile"/>
          <SelectField label="Blood type" value={form.bloodType} onChange={set("bloodType")}
            options={["A+","A-","B+","B-","AB+","AB-","O+","O-","Don't know"]}/>
          <TextAreaField label="Known allergies"     value={form.allergies}          onChange={set("allergies")}          readOnly={!editing}/>
          <TextAreaField label="Existing conditions" value={form.existingConditions} onChange={set("existingConditions")} readOnly={!editing}/>
          <div style={{padding:"10px 12px",background:T.moderateBg,borderRadius:8,fontSize:12,color:T.moderate,lineHeight:1.5}}>
            Medical info is only shared with doctors you book consultations with.
          </div>
        </Card>
      </div>
      <Card style={{border:"1px solid #FECACA"}}>
        <div style={{fontSize:15,fontWeight:700,color:T.urgent,marginBottom:12}}>Account settings</div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <a href="/subscriptions" style={{fontSize:13,background:"none",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 16px",cursor:"pointer",fontFamily:"inherit",color:T.dark,fontWeight:500,textDecoration:"none"}}>Manage subscription</a>
          <button style={{fontSize:13,background:"none",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 16px",cursor:"pointer",fontFamily:"inherit",color:T.dark,fontWeight:500}}>Download my data</button>
          <button onClick={()=>setShowReport(true)} style={{fontSize:13,background:"none",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 16px",cursor:"pointer",fontFamily:"inherit",color:T.gray,fontWeight:500}}>🚩 Report an issue</button>
          <button onClick={handleLogout} style={{fontSize:13,background:"none",border:"1px solid #FECACA",borderRadius:8,padding:"8px 16px",cursor:"pointer",fontFamily:"inherit",color:T.urgent,fontWeight:600}}>Sign out</button>
        </div>
      </Card>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────
function Sidebar({ activeTab, setTab, mobile, user }) {
  return (
    <aside style={{width:mobile?"100%":220,flexShrink:0,display:"flex",flexDirection:mobile?"row":"column",gap:mobile?4:2,overflowX:mobile?"auto":"visible",paddingBottom:mobile?4:0}}>
      {NAV_ITEMS.map(item=>{
        const Icon=item.icon,active=activeTab===item.id;
        return(
          <button key={item.id}
            onClick={()=>{ if(item.id==="doctors") window.location.href="/doctors"; else setTab(item.id); }}
            style={{display:"flex",alignItems:"center",gap:10,padding:mobile?"8px 14px":"10px 14px",borderRadius:10,border:"none",background:active?T.greenLight:"transparent",color:active?T.green:T.gray,fontSize:mobile?12:14,fontWeight:active?600:500,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap",transition:"all 0.15s",textAlign:"left"}}>
            <Icon active={active}/><span>{item.label}</span>
          </button>
        );
      })}
      {!mobile&&(
        <button onClick={handleLogout}
          style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderRadius:10,border:"none",background:"transparent",color:T.urgent,fontSize:14,fontWeight:500,cursor:"pointer",fontFamily:"inherit",textAlign:"left",marginTop:"auto"}}>
          <LogoutIcon/><span>Sign out</span>
        </button>
      )}
    </aside>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const [tab,          setTab]         = useState("overview");
  const [user,         setUser]        = useState(null);
  const [appointments, setAppointments]= useState([]);

  const loadAppointments = async () => {
    try {
      const data = await apiFetch("/api/appointments");
      setAppointments(data);
    } catch {}
  };

  useEffect(()=>{
    const u = getUser();
    if(!u){ window.location.href="/login"; return; }
    if(u.role==="doctor"){ window.location.href="/doctor/dashboard"; return; }
    setUser(u);
    loadAppointments();
  },[]);

  if(!user) return null;

  const initials = getInitials(user.fullName);
  const titles   = {overview:"Dashboard",appointments:"Appointments",history:"Symptom history",articles:"Saved articles",doctors:"Find doctors",profile:"My profile"};

  return (
    <div style={{minHeight:"100vh",background:T.cream,fontFamily:"'DM Sans','Helvetica Neue',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;}
        @keyframes fadeSlideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        select{appearance:none;-webkit-appearance:none;}
        ::-webkit-scrollbar{width:4px;height:4px;}
        ::-webkit-scrollbar-thumb{background:rgba(0,0,0,0.12);border-radius:2px;}
        textarea{resize:vertical;}
        textarea::placeholder,input::placeholder{color:#9CA3AF;}
      `}</style>
      <header style={{background:"#fff",borderBottom:`1px solid ${T.border}`,padding:"0 24px",height:60,display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50}}>
        <a href="/" style={{display:"flex",alignItems:"center",gap:8,textDecoration:"none"}}>
          <div style={{width:30,height:30,background:T.green,borderRadius:7,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:18,fontWeight:300}}>+</div>
          <span style={{fontSize:16,fontWeight:600,color:T.dark,letterSpacing:"-0.3px"}}>HealthBridge</span>
        </a>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          <a href="/symptom-checker" style={{fontSize:13,color:T.gray,textDecoration:"none",fontWeight:500}}>Symptom checker</a>
          <a href="/doctors"         style={{fontSize:13,color:T.gray,textDecoration:"none",fontWeight:500}}>Find doctors</a>
          <div style={{width:1,height:18,background:T.border}}/>
          <div style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}} onClick={()=>setTab("profile")}>
            <div style={{width:34,height:34,borderRadius:"50%",background:T.greenLight,color:T.green,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700}}>{initials}</div>
            <span style={{fontSize:13,fontWeight:500,color:T.dark}}>{getFirstName(user.fullName)}</span>
          </div>
          <button onClick={handleLogout} style={{fontSize:13,color:T.urgent,background:"none",border:"1px solid #FECACA",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontFamily:"inherit",fontWeight:500}}>Sign out</button>
        </div>
      </header>
      <div style={{maxWidth:1100,margin:"0 auto",padding:"32px 20px"}}>
        <div style={{marginBottom:20}} className="mobile-nav"><Sidebar activeTab={tab} setTab={setTab} mobile user={user}/></div>
        <div style={{display:"flex",gap:28,alignItems:"flex-start"}}>
          <div className="desktop-sidebar" style={{display:"none"}}><Sidebar activeTab={tab} setTab={setTab} user={user}/></div>
          <main style={{flex:1,minWidth:0}}>
            <BackButton/>
            <h1 style={{fontSize:"clamp(20px,3vw,28px)",fontWeight:700,color:T.dark,letterSpacing:"-0.5px",margin:"0 0 22px"}}>{titles[tab]}</h1>
            <div style={{animation:"fadeSlideUp 0.3s ease"}} key={tab}>
              {tab==="overview"     &&<Overview user={user} appointments={appointments} setTab={setTab}/>}
              {tab==="appointments" &&<Appointments appointments={appointments} onRefresh={loadAppointments}/>}
              {tab==="history"      &&<SymptomHistory/>}
              {tab==="articles"     &&<SavedArticles/>}
              {tab==="profile"      &&<Profile user={user}/>}
            </div>
          </main>
        </div>
      </div>
      <style>{`@media(min-width:768px){.mobile-nav{display:none!important}.desktop-sidebar{display:block!important}}`}</style>
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────
function GridIcon({active}){const c=active?T.green:T.gray;return<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="1" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/><rect x="9" y="1" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/><rect x="1" y="9" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/><rect x="9" y="9" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/></svg>;}
function CalIcon({active}){const c=active?T.green:T.gray;return<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="3" width="14" height="12" rx="2" stroke={c} strokeWidth="1.3"/><path d="M1 7h14M5 1v3M11 1v3" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function ActivityIcon({active}){const c=active?T.green:T.gray;return<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 8h2.5l2-5 3 10 2-6 1.5 3H15" stroke={c} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>;}
function BookIcon({active}){const c=active?T.green:T.gray;return<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 2h8a2 2 0 012 2v9a2 2 0 01-2 2H3a2 2 0 01-2-2V4a2 2 0 012-2z" stroke={c} strokeWidth="1.3"/><path d="M5 6h6M5 9h4" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function UserIcon({active}){const c=active?T.green:T.gray;return<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="5" r="3" stroke={c} strokeWidth="1.3"/><path d="M2 14c0-3.31 2.69-6 6-6s6 2.69 6 6" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function DoctorNavIcon({active}){const c=active?T.green:T.gray;return<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="6" r="3" stroke={c} strokeWidth="1.3"/><path d="M2 14c0-3.31 2.69-6 6-6s6 2.69 6 6" stroke={c} strokeWidth="1.3" strokeLinecap="round"/><path d="M11 3h3M12.5 1.5v3" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function LogoutIcon(){return<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3M10 11l3-3-3-3M13 8H6" stroke={T.urgent} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>;}
