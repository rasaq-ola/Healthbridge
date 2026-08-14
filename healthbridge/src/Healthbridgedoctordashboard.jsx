import { useState, useEffect, useRef, useCallback } from "react";
import { apiFetch, getUser as getStoredUser, logout as handleLogout } from "./api";
import DoctorProfileSetup from "./DoctorProfileSetup";

const T = {
  navy:"#0C2340", navyMid:"#1A3F6F", navyLight:"#D6E4F7",
  teal:"#0F6E56", tealMid:"#1D9E75", tealLight:"#D4F0E5",
  cream:"#F4F6FA", white:"#FFFFFF", dark:"#0D1117",
  gray:"#6B7280", grayLight:"#ECEEF2", border:"rgba(12,35,64,0.1)",
  urgent:"#DC2626", urgentBg:"#FEF2F2",
  amber:"#D97706", amberBg:"#FFFBEB",
  blue:"#185FA5", blueBg:"#E6F1FB",
  purple:"#534AB7", purpleBg:"#EEEDFE",
  gold:"#B7860B", goldBg:"#FEF9E7",
};

const MIN_PAYOUT_NGN = 80000;
const PLATFORM_FEE   = 0.15;

function getInitials(name) {
  if (!name) return "?";
  const p = name.trim().split(" ");
  return p.length===1?p[0][0].toUpperCase():(p[0][0]+p[p.length-1][0]).toUpperCase();
}
function getFirstName(name) { return name?.trim().split(" ")[0]||"Doctor"; }
function fmtNGN(n) { return `₦${Number(n||0).toLocaleString()}`; }
function nextPayoutDate() {
  const d=new Date(); d.setDate(d.getDate()+14);
  return d.toLocaleDateString("en-NG",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
}

// ─── FIELD COMPONENTS — outside component (fixes typing bug) ──────
function DField({ label, value, onChange, type="text", readOnly=false }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:4}}>
      <div style={{fontSize:10,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px"}}>{label}</div>
      {readOnly
        ? <div style={{fontSize:13,color:value?T.dark:T.gray,fontWeight:value?500:400}}>{type==="number"?fmtNGN(value):(value||"Not set")}</div>
        : <input type={type} value={value||""} onChange={e=>onChange(e.target.value)}
            style={{padding:"8px 11px",borderRadius:9,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",outline:"none",width:"100%",boxSizing:"border-box"}}/>
      }
    </div>
  );
}
function DTextArea({ label, value, onChange, readOnly=false }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:4}}>
      <div style={{fontSize:10,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px"}}>{label}</div>
      {readOnly
        ? <div style={{fontSize:13,color:value?T.dark:T.gray,lineHeight:1.55}}>{value||"Not set"}</div>
        : <textarea value={value||""} onChange={e=>onChange(e.target.value)} rows={3}
            style={{padding:"8px 11px",borderRadius:9,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",outline:"none",resize:"vertical",lineHeight:1.55,width:"100%",boxSizing:"border-box"}}/>
      }
    </div>
  );
}

// ─── Shared UI ────────────────────────────────────────────────────
function Badge({ label, color, bg, size=12 }) {
  return <span style={{fontSize:size,fontWeight:600,padding:"3px 10px",borderRadius:20,background:bg,color,whiteSpace:"nowrap"}}>{label}</span>;
}
function Card({ children, style={} }) {
  return <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:16,padding:"18px 20px",...style}}>{children}</div>;
}
function SecHead({ title, sub, action, onAction }) {
  return (
    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:14,gap:8}}>
      <div>
        <div style={{fontSize:15,fontWeight:700,color:T.dark,letterSpacing:"-0.2px"}}>{title}</div>
        {sub&&<div style={{fontSize:11,color:T.gray,marginTop:2}}>{sub}</div>}
      </div>
      {action&&<button onClick={onAction} style={{fontSize:11,color:T.tealMid,background:"none",border:`1px solid ${T.tealMid}`,borderRadius:7,padding:"4px 10px",cursor:"pointer",fontWeight:600,fontFamily:"inherit"}}>{action}</button>}
    </div>
  );
}
function StatusBadge({ status }) {
  const m={
    confirmed:{color:T.blue,bg:T.blueBg,label:"Confirmed"},
    pending:{color:T.amber,bg:T.amberBg,label:"Pending"},
    completed:{color:T.tealMid,bg:T.tealLight,label:"Completed"},
    cancelled:{color:T.gray,bg:T.grayLight,label:"Cancelled"},
  };
  const c=m[status]||m.cancelled;
  return <Badge label={c.label} color={c.color} bg={c.bg}/>;
}
function PatientAvatar({ name, size=40 }) {
  return (
    <div style={{width:size,height:size,borderRadius:"50%",background:T.navyLight,color:T.navy,border:`2px solid ${T.navyMid}33`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.3,fontWeight:700,flexShrink:0}}>
      {getInitials(name||"?")}
    </div>
  );
}
function Overlay({ onClose, children, wide }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:300,padding:16}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:T.white,borderRadius:18,width:"100%",maxWidth:wide?640:440,maxHeight:"85vh",overflowY:"auto"}}>{children}</div>
    </div>
  );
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

// ─── REPORT MODAL ─────────────────────────────────────────────────
const REPORT_CATS = [
  "Patient no-show","Abusive language or behaviour","Fraudulent booking",
  "Inappropriate content","Harassment","Other",
];
function ReportModal({ onClose, context="" }) {
  const [cat,     setCat]     = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);

  const submit = async () => {
    if (!cat||!details.trim()) return;
    setLoading(true);
    await new Promise(r=>setTimeout(r,900));
    setLoading(false); setDone(true);
  };

  if (done) return (
    <Overlay onClose={onClose}>
      <div style={{padding:"28px 24px",textAlign:"center"}}>
        <div style={{fontSize:40,marginBottom:14}}>🛡️</div>
        <div style={{fontSize:18,fontWeight:700,color:T.dark,marginBottom:8}}>Report submitted</div>
        <div style={{fontSize:13,color:T.gray,lineHeight:1.65,marginBottom:20}}>
          Our team will review your report within 48 hours. All reports are confidential.
        </div>
        <button onClick={onClose} style={btnNavy}>Close</button>
      </div>
    </Overlay>
  );

  return (
    <Overlay onClose={onClose}>
      <div style={{padding:"20px 22px 24px"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <div style={{fontSize:16,fontWeight:700,color:T.dark}}>Submit a report</div>
          <button onClick={onClose} style={closeBtn}>×</button>
        </div>
        {context&&<div style={{background:T.grayLight,borderRadius:8,padding:"8px 12px",fontSize:12,color:T.gray,marginBottom:12}}>{context}</div>}
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div>
            <div style={lblStyle}>Category <span style={{color:T.urgent}}>*</span></div>
            <select value={cat} onChange={e=>setCat(e.target.value)}
              style={{width:"100%",padding:"9px 12px",borderRadius:9,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",color:cat?T.dark:T.gray,outline:"none"}}>
              <option value="">Select a reason…</option>
              {REPORT_CATS.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <div style={lblStyle}>Details <span style={{color:T.urgent}}>*</span></div>
            <textarea value={details} onChange={e=>setDetails(e.target.value)} rows={4}
              placeholder="Please describe what happened…"
              style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",borderRadius:9,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",outline:"none",resize:"vertical",lineHeight:1.55}}/>
          </div>
          <div style={{background:T.navyLight,borderRadius:8,padding:"8px 12px",fontSize:12,color:T.navy}}>
            🔒 Reports are confidential. Abuse of the report system may result in account suspension.
          </div>
          <button onClick={submit} disabled={!cat||!details.trim()||loading}
            style={{...btnNavy,opacity:!cat||!details.trim()?0.4:1,cursor:!cat||!details.trim()?"not-allowed":"pointer"}}>
            {loading?"Submitting…":"Submit report"}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

const btnNavy  = {background:T.navy,color:"#fff",border:"none",borderRadius:10,padding:"11px",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit",width:"100%"};
const closeBtn = {background:T.grayLight,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:18,color:T.gray,display:"flex",alignItems:"center",justifyContent:"center"};
const lblStyle = {fontSize:11,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px",display:"block",marginBottom:5};

// ─── UNDER REVIEW BANNER ──────────────────────────────────────────
function UnderReviewBanner() {
  return (
    <div style={{background:T.amberBg,border:`1.5px solid #FDE68A`,borderRadius:14,padding:"18px 22px",display:"flex",gap:14,alignItems:"flex-start"}}>
      <div style={{fontSize:28,flexShrink:0}}>⏳</div>
      <div>
        <div style={{fontSize:15,fontWeight:700,color:T.amber,marginBottom:4}}>Your account is under review</div>
        <div style={{fontSize:13,color:"#92610A",lineHeight:1.65}}>
          We are verifying your medical licence. This typically takes <strong>24–48 hours</strong>.
          You will receive an email once approved or rejected. Some features are limited until then.
        </div>
      </div>
    </div>
  );
}

// ─── BANK MODAL ───────────────────────────────────────────────────
const BANKS = ["Access Bank","First Bank","GTBank","Zenith Bank","UBA","Fidelity Bank","Stanbic IBTC","FCMB","Polaris Bank","Sterling Bank","Wema Bank","Keystone Bank"];
function BankModal({ current, onClose, onSave }) {
  const [form,setForm]=useState(current||{bank:"",accountName:"",accountNumber:""});
  const set=k=>v=>setForm(f=>({...f,[k]:v}));
  const valid=form.bank&&form.accountName.trim().length>2&&form.accountNumber.length===10;
  return (
    <Overlay onClose={onClose}>
      <div style={{padding:"20px 22px 24px"}}>
        <div style={{fontSize:16,fontWeight:700,color:T.dark,marginBottom:16}}>Update bank details</div>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div>
            <div style={lblStyle}>Bank</div>
            <select value={form.bank} onChange={e=>set("bank")(e.target.value)}
              style={{width:"100%",padding:"9px 12px",borderRadius:9,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",color:T.dark,outline:"none"}}>
              <option value="">Select bank</option>
              {BANKS.map(b=><option key={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <div style={lblStyle}>Account number (10 digits)</div>
            <input value={form.accountNumber} onChange={e=>{if(/^\d*$/.test(e.target.value)&&e.target.value.length<=10)set("accountNumber")(e.target.value);}}
              placeholder="NUBAN number" style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",borderRadius:9,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
          </div>
          <div>
            <div style={lblStyle}>Account name</div>
            <input value={form.accountName} onChange={e=>set("accountName")(e.target.value)}
              placeholder="As it appears on your account" style={{width:"100%",boxSizing:"border-box",padding:"9px 12px",borderRadius:9,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
          </div>
          <div style={{background:T.amberBg,borderRadius:9,padding:"9px 12px",fontSize:11,color:T.amber}}>
            Used only for bi-weekly payouts. HealthBridge never charges your account.
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={onClose} style={{flex:1,background:T.grayLight,color:T.dark,border:"none",borderRadius:9,padding:"10px",fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>Cancel</button>
            <button disabled={!valid} onClick={()=>{onSave(form);onClose();}}
              style={{flex:2,background:valid?T.navy:T.grayLight,color:valid?"#fff":T.gray,border:"none",borderRadius:9,padding:"10px",fontSize:13,fontWeight:600,cursor:valid?"pointer":"not-allowed",fontFamily:"inherit"}}>
              Save details
            </button>
          </div>
        </div>
      </div>
    </Overlay>
  );
}

// ─── PAYOUT MODAL ─────────────────────────────────────────────────
function PayoutModal({ balance, onClose }) {
  const [sent,setSent]=useState(false);
  const can=balance>=MIN_PAYOUT_NGN;
  if (sent) return (
    <Overlay onClose={onClose}>
      <div style={{padding:"24px",textAlign:"center"}}>
        <div style={{width:56,height:56,background:T.tealLight,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px"}}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M4 12l4 4 10-10" stroke={T.tealMid} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <div style={{fontSize:17,fontWeight:700,color:T.dark,marginBottom:6}}>Request submitted!</div>
        <div style={{fontSize:13,color:T.gray,lineHeight:1.65,marginBottom:16}}>Payout of <strong>{fmtNGN(balance)}</strong> will be processed on <strong>{nextPayoutDate()}</strong>.</div>
        <button onClick={onClose} style={{...btnNavy,width:"auto",padding:"10px 24px"}}>Done</button>
      </div>
    </Overlay>
  );
  return (
    <Overlay onClose={onClose}>
      <div style={{padding:"20px 22px 24px"}}>
        <div style={{fontSize:16,fontWeight:700,color:T.dark,marginBottom:14}}>Request payout</div>
        <div style={{background:T.cream,borderRadius:12,padding:"14px 16px",marginBottom:14}}>
          <div style={{fontSize:11,color:T.gray,marginBottom:3}}>Available balance (after 15% fee)</div>
          <div style={{fontSize:30,fontWeight:700,color:can?T.tealMid:T.urgent,letterSpacing:"-1px"}}>{fmtNGN(balance)}</div>
        </div>
        {!can
          ? <div style={{background:T.urgentBg,border:"1px solid #FECACA",borderRadius:11,padding:"12px 14px",marginBottom:14}}>
              <div style={{fontSize:13,fontWeight:700,color:T.urgent,marginBottom:4}}>Minimum not reached</div>
              <div style={{fontSize:12,color:T.urgent}}>Need <strong>{fmtNGN(MIN_PAYOUT_NGN-balance)}</strong> more. Minimum: <strong>{fmtNGN(MIN_PAYOUT_NGN)}</strong> (~$50)</div>
              <div style={{height:6,background:"#fff",borderRadius:3,overflow:"hidden",marginTop:8}}>
                <div style={{height:"100%",width:`${Math.min(100,(balance/MIN_PAYOUT_NGN)*100)}%`,background:T.urgent,borderRadius:3}}/>
              </div>
            </div>
          : <div style={{background:T.tealLight,border:`1px solid ${T.tealMid}44`,borderRadius:11,padding:"12px 14px",marginBottom:14}}>
              <div style={{fontSize:12,color:T.teal}}>✓ Threshold reached! Next payout: <strong>{nextPayoutDate()}</strong></div>
            </div>
        }
        <div style={{display:"flex",gap:8}}>
          <button onClick={onClose} style={{flex:1,background:T.grayLight,color:T.dark,border:"none",borderRadius:9,padding:"10px",fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>Close</button>
          <button disabled={!can} onClick={()=>setSent(true)}
            style={{flex:2,background:can?T.navy:T.grayLight,color:can?"#fff":T.gray,border:"none",borderRadius:9,padding:"10px",fontSize:13,fontWeight:600,cursor:can?"pointer":"not-allowed",fontFamily:"inherit"}}>
            {can?"Request payout":"Locked — threshold not met"}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

// ─── PHOTO UPLOAD ─────────────────────────────────────────────────
function PhotoUpload({ photo, onChange }) {
  const ref=useRef();
  const handleFile=f=>{
    if(!f||!f.type.startsWith("image/"))return;
    const r=new FileReader();
    r.onload=e=>onChange(e.target.result);
    r.readAsDataURL(f);
  };
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:10}}>
      <div style={{position:"relative"}}>
        {photo
          ? <img src={photo} alt="profile" style={{width:88,height:88,borderRadius:"50%",objectFit:"cover",border:`3px solid ${T.navy}`}}/>
          : <div style={{width:88,height:88,borderRadius:"50%",background:T.navyLight,border:`3px dashed ${T.navyMid}`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4}}>
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="11" r="5" stroke={T.navyMid} strokeWidth="1.5"/><path d="M4 24c0-5.52 4.48-10 10-10s10 4.48 10 10" stroke={T.navyMid} strokeWidth="1.5" strokeLinecap="round"/></svg>
              <span style={{fontSize:8,color:T.navyMid,fontWeight:600}}>No photo</span>
            </div>
        }
        <button onClick={()=>ref.current.click()} style={{position:"absolute",bottom:0,right:0,width:26,height:26,borderRadius:"50%",background:T.navy,border:"2px solid #fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <svg width="11" height="11" viewBox="0 0 13 13" fill="none"><path d="M9 2L11 4M2 11l1-3L10 1l2 2-7 7-3 1z" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </div>
      <div onClick={()=>ref.current.click()} style={{border:`2px dashed ${T.border}`,borderRadius:10,padding:"10px 18px",textAlign:"center",cursor:"pointer",background:T.cream}}>
        <div style={{fontSize:12,fontWeight:600,color:T.navy}}>Upload real profile photo</div>
        <div style={{fontSize:10,color:T.gray,marginTop:2}}>JPG or PNG · Mandatory</div>
      </div>
      <input ref={ref} type="file" accept="image/*" style={{display:"none"}} onChange={e=>handleFile(e.target.files[0])}/>
      {!photo&&<div style={{fontSize:11,color:T.urgent,fontWeight:500}}>⚠ Photo required before profile goes live</div>}
    </div>
  );
}

// ─── OVERVIEW ─────────────────────────────────────────────────────
function Overview({ doctor, appointments, setTab }) {
  const todayAppts=appointments.filter(a=>{
    const today=new Date().toISOString().split("T")[0];
    return a.scheduledDate===today&&a.status==="confirmed";
  });
  const completed=appointments.filter(a=>a.status==="completed").length;
  const netEarned=Math.round(appointments.filter(a=>a.status==="completed").reduce((s,a)=>s+(a.fee||0),0)*(1-PLATFORM_FEE));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      {doctor?.underReview&&<UnderReviewBanner/>}
      {!doctor?.photo&&(
        <div style={{background:T.urgentBg,border:"1px solid #FECACA",borderRadius:12,padding:"12px 16px",display:"flex",gap:10,alignItems:"center"}}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" stroke={T.urgent} strokeWidth="1.4"/><path d="M9 5v5M9 12.5h.01" stroke={T.urgent} strokeWidth="1.4" strokeLinecap="round"/></svg>
          <div style={{fontSize:12,color:T.urgent}}>
            <strong>Profile photo required</strong> — patients can't see your profile without a photo.{" "}
            <button onClick={()=>setTab("profile")} style={{color:T.urgent,fontWeight:700,background:"none",border:"none",cursor:"pointer",textDecoration:"underline",fontFamily:"inherit",fontSize:12}}>Upload now →</button>
          </div>
        </div>
      )}
      <div style={{background:`linear-gradient(135deg,${T.navy},${T.navyMid})`,borderRadius:16,padding:"22px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
        <div>
          <div style={{fontSize:12,color:"rgba(255,255,255,0.5)",marginBottom:3}}>Good day 👋</div>
          <div style={{fontSize:21,fontWeight:700,color:"#fff",letterSpacing:"-0.4px"}}>Dr. {getFirstName(doctor?.fullName)}</div>
          <div style={{fontSize:13,color:"rgba(255,255,255,0.6)",marginTop:4}}>
            <strong style={{color:"#fff"}}>{todayAppts.length}</strong> appointment{todayAppts.length!==1?"s":""} today · next payout <strong style={{color:"#fff"}}>{nextPayoutDate()}</strong>
          </div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>setTab("availability")} style={{background:"rgba(255,255,255,0.12)",color:"#fff",border:"1px solid rgba(255,255,255,0.25)",borderRadius:9,padding:"8px 14px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Manage slots</button>
          <button onClick={()=>setTab("appointments")} style={{background:"#fff",color:T.navy,border:"none",borderRadius:9,padding:"8px 14px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>View schedule</button>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
        {[
          {label:"Today",        value:todayAppts.length,   unit:"appts", color:T.navy   },
          {label:"Consultations",value:completed,           unit:"total", color:T.tealMid},
          {label:"Rating",       value:doctor?.rating||"—", unit:"/ 5.0", color:T.amber  },
          {label:"Net earned",   value:fmtNGN(netEarned),   unit:"total", color:T.purple },
        ].map(s=>(
          <div key={s.label} style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:12,padding:"14px 16px"}}>
            <div style={{fontSize:10,color:T.gray,marginBottom:4,textTransform:"uppercase",letterSpacing:"0.4px",fontWeight:600}}>{s.label}</div>
            <div style={{fontSize:20,fontWeight:700,color:s.color,letterSpacing:"-0.5px"}}>{s.value}</div>
            <div style={{fontSize:10,color:T.gray,marginTop:2}}>{s.unit}</div>
          </div>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1.2fr 1fr",gap:14}}>
        <Card>
          <SecHead title="Today's schedule" action="Full schedule" onAction={()=>setTab("appointments")}/>
          {todayAppts.length===0
            ? <div style={{textAlign:"center",padding:"20px 0",color:T.gray,fontSize:13}}>No appointments today.</div>
            : <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {todayAppts.map(a=>(
                  <div key={a.id} style={{display:"flex",gap:9,alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${T.border}`}}>
                    <PatientAvatar name={a.patientName} size={34}/>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:600,color:T.dark}}>{a.patientName}</div>
                      <div style={{fontSize:11,color:T.gray}}>{a.scheduledTime} · {a.reason||"Consultation"}</div>
                    </div>
                    <Badge label={a.type==="teleconsult"?"Video":"In-person"} color={T.blue} bg={T.blueBg}/>
                  </div>
                ))}
              </div>
          }
        </Card>
        <Card>
          <SecHead title="Account status"/>
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            {[
              {label:"Licence verified",       ok:!doctor?.underReview},
              {label:"Profile photo uploaded",  ok:!!doctor?.photo},
              {label:"Profile complete",        ok:!!doctor?.bio},
              {label:"Teleconsult enabled",     ok:!!doctor?.teleconsult},
              {label:"First booking received",  ok:appointments.length>0},
            ].map(item=>(
              <div key={item.label} style={{display:"flex",alignItems:"center",gap:8,fontSize:12}}>
                <div style={{width:18,height:18,borderRadius:"50%",background:item.ok?T.tealLight:T.urgentBg,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  {item.ok
                    ? <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M1.5 4.5l2 2 4-4" stroke={T.tealMid} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    : <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M2.5 2.5l4 4M6.5 2.5l-4 4" stroke={T.urgent} strokeWidth="1.4" strokeLinecap="round"/></svg>
                  }
                </div>
                <span style={{color:item.ok?T.dark:T.gray}}>{item.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {/* Recent patient reviews */}
      {appointments.filter(a=>a.patientRating).length>0&&(
        <Card>
          <SecHead title="Recent patient reviews"/>
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            {appointments.filter(a=>a.patientRating).slice(0,3).map(a=>(
              <div key={a.id} style={{background:T.cream,borderRadius:10,padding:"12px 14px"}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                  <PatientAvatar name={a.patientName} size={28}/>
                  <div style={{fontSize:13,fontWeight:600,color:T.dark}}>{a.patientName}</div>
                  <div style={{marginLeft:"auto",fontSize:13}}>{"⭐".repeat(a.patientRating)}</div>
                </div>
                {a.patientComment&&<div style={{fontSize:12,color:T.gray,fontStyle:"italic"}}>"{a.patientComment}"</div>}
                <div style={{fontSize:11,color:T.gray,marginTop:4}}>{a.scheduledDate}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── DOCTOR CANCEL MODAL ──────────────────────────────────────────
function DoctorCancelModal({ appointment, onClose, onCancelled }) {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [done,    setDone]    = useState(false);
  const [result,  setResult]  = useState(null);

  const apptDate = new Date(appointment.scheduledDate);
  const today    = new Date(); today.setHours(0,0,0,0);
  const daysAway = Math.floor((apptDate - today) / 86400000);
  const fee      = appointment.fee || 0;

  // Mirror the server logic so the doctor sees the charge before confirming
  const chargeInfo = () => {
    if (appointment.isEmergency)
      return { pct:100, amt:fee, label:"Cannot cancel — emergency appointment", blocked:true };
    if (daysAway <= 0)  return { pct:100, amt:fee,                      label:"Same-day cancellation — 100% fee forfeited",    blocked:false };
    if (daysAway === 1) return { pct:75,  amt:Math.round(fee*0.75),     label:"1 day before — 75% of fee charged as penalty",  blocked:false };
    if (daysAway === 2) return { pct:50,  amt:Math.round(fee*0.50),     label:"2 days before — 50% of fee charged as penalty", blocked:false };
    if (daysAway === 3) return { pct:25,  amt:Math.round(fee*0.25),     label:"3 days before — 25% of fee charged as penalty", blocked:false };
    if (daysAway <= 7)  return { pct:10,  amt:Math.round(fee*0.10),     label:"4–7 days before — 10% of fee charged as penalty",blocked:false };
    return                     { pct:0,   amt:0,                         label:"More than 7 days before — no penalty",         blocked:false };
  };
  const charge = chargeInfo();

  const handleCancel = async () => {
    setLoading(true); setError("");
    try {
      const res = await apiFetch(
        `/api/appointments/${appointment.id}/doctor-cancel`,
        { method: "PUT" }
      );
      setResult(res);
      setDone(true);
      onCancelled && onCancelled();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) return (
    <Overlay onClose={onClose}>
      <div style={{ padding:"28px 24px", textAlign:"center" }}>
        <div style={{ fontSize:40, marginBottom:14 }}>✅</div>
        <div style={{ fontSize:18, fontWeight:700, color:T.dark, marginBottom:8 }}>
          Appointment cancelled
        </div>
        <div style={{ fontSize:13, color:T.gray, lineHeight:1.65, marginBottom:8 }}>
          {result?.message || "The appointment has been cancelled."}
        </div>
        {charge.pct > 0 && (
          <div style={{ background:T.urgentBg, border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:13, color:T.urgent, marginBottom:16, lineHeight:1.6 }}>
            A penalty of <strong>{fmtNGN(charge.amt)}</strong> ({charge.pct}%) has been recorded
            and will be deducted from your next payout.
          </div>
        )}
        {charge.pct === 0 && (
          <div style={{ background:T.tealLight, border:`1px solid ${T.tealMid}44`, borderRadius:10, padding:"10px 14px", fontSize:13, color:T.teal, marginBottom:16 }}>
            No penalty applied — you cancelled more than 7 days in advance.
          </div>
        )}
        <button onClick={onClose} style={{ ...btnNavy, width:"auto", padding:"10px 28px" }}>
          Done
        </button>
      </div>
    </Overlay>
  );

  return (
    <Overlay onClose={onClose}>
      <div style={{ padding:"20px 22px 24px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
          <div style={{ fontSize:16, fontWeight:700, color:T.dark }}>Cancel appointment</div>
          <button onClick={onClose} style={closeBtn}>×</button>
        </div>

        {/* Appointment summary */}
        <div style={{ background:T.cream, borderRadius:10, padding:"12px 14px", marginBottom:14 }}>
          <div style={{ fontSize:14, fontWeight:600, color:T.dark }}>{appointment.patientName}</div>
          <div style={{ fontSize:12, color:T.gray, marginTop:2 }}>
            {appointment.scheduledDate} · {appointment.scheduledTime} · {appointment.type === "teleconsult" ? "Video" : "In-person"}
          </div>
          <div style={{ fontSize:12, color:T.gray, marginTop:2 }}>
            <strong>{daysAway}</strong> day{daysAway !== 1 ? "s" : ""} away
          </div>
        </div>

        {/* Penalty warning */}
        <div style={{
          background: charge.blocked || charge.pct > 0 ? T.urgentBg : T.tealLight,
          border: `1px solid ${charge.blocked || charge.pct > 0 ? "#FECACA" : T.tealMid + "44"}`,
          borderRadius: 12, padding:"14px 16px", marginBottom:14,
        }}>
          <div style={{ fontSize:14, fontWeight:700, marginBottom:6,
            color: charge.blocked || charge.pct > 0 ? T.urgent : T.teal }}>
            {charge.blocked ? "❌ Cannot cancel" : charge.pct > 0 ? "⚠ Penalty applies" : "✓ No penalty"}
          </div>
          <div style={{ fontSize:13, lineHeight:1.65,
            color: charge.blocked || charge.pct > 0 ? T.urgent : T.teal }}>
            {charge.label}
          </div>
          {!charge.blocked && charge.pct > 0 && (
            <div style={{ fontSize:12, color:T.gray, marginTop:8, lineHeight:1.5 }}>
              You indicated availability for this slot. The patient booked in good faith.
              Cancellation penalties protect patients from last-minute disruptions.
            </div>
          )}
        </div>

        {/* Fee breakdown */}
        {!charge.blocked && charge.pct > 0 && fee > 0 && (
          <div style={{ background:T.grayLight, borderRadius:10, padding:"12px 14px", marginBottom:14 }}>
            <div style={{ fontSize:11, fontWeight:700, color:T.gray, textTransform:"uppercase", letterSpacing:"0.4px", marginBottom:8 }}>
              Penalty breakdown
            </div>
            {[
              { label:"Consultation fee",           value: fmtNGN(fee)          },
              { label:`Penalty (${charge.pct}%)`,   value: fmtNGN(charge.amt)   },
              { label:"Deducted from next payout",  value: fmtNGN(charge.amt)   },
            ].map(r => (
              <div key={r.label} style={{ display:"flex", justifyContent:"space-between", fontSize:13, marginBottom:4 }}>
                <span style={{ color:T.gray }}>{r.label}</span>
                <span style={{ fontWeight:600, color:T.dark }}>{r.value}</span>
              </div>
            ))}
          </div>
        )}

        {/* Penalty scale info */}
        {!charge.blocked && (
          <div style={{ background:T.navyLight, borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
            <div style={{ fontSize:11, fontWeight:700, color:T.navy, textTransform:"uppercase", letterSpacing:"0.4px", marginBottom:6 }}>
              Penalty scale
            </div>
            {[
              { when:"7+ days before",   charge:"No penalty" },
              { when:"4–7 days before",  charge:"10% of fee" },
              { when:"3 days before",    charge:"25% of fee" },
              { when:"2 days before",    charge:"50% of fee" },
              { when:"1 day before",     charge:"75% of fee" },
              { when:"Same day",         charge:"100% of fee forfeited" },
              { when:"Emergency",        charge:"Cannot cancel" },
            ].map(r => (
              <div key={r.when} style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:T.navy, marginBottom:2 }}>
                <span>{r.when}</span>
                <span style={{ fontWeight:600 }}>{r.charge}</span>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div style={{ background:T.urgentBg, border:"1px solid #FECACA", borderRadius:8, padding:"8px 12px", fontSize:12, color:T.urgent, marginBottom:12 }}>
            {error}
          </div>
        )}

        <div style={{ display:"flex", gap:8 }}>
          <button onClick={onClose}
            style={{ flex:1, background:T.grayLight, color:T.dark, border:"none", borderRadius:9, padding:"11px", fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>
            Keep appointment
          </button>
          {!charge.blocked && (
            <button onClick={handleCancel} disabled={loading}
              style={{ flex:2, background:loading ? T.gray : T.urgent, color:"#fff", border:"none", borderRadius:9, padding:"11px", fontSize:13, fontWeight:600, cursor:loading ? "not-allowed" : "pointer", fontFamily:"inherit" }}>
              {loading ? "Cancelling…" : `Confirm cancellation${charge.pct > 0 ? ` (−${fmtNGN(charge.amt)})` : ""}`}
            </button>
          )}
        </div>
      </div>
    </Overlay>
  );
}

// ─── APPOINTMENTS TAB ─────────────────────────────────────────────
function AppointmentsTab({ appointments, onRefresh }) {
  const [filter,      setFilter]      = useState("all");
  const [expanded,    setExpanded]    = useState(null);
  const [notes,       setNotes]       = useState({});
  const [saving,      setSaving]      = useState(null);
  const [savedMap,    setSavedMap]    = useState({});
  const [reportAppt,  setReportAppt]  = useState(null);
  const [cancelAppt,  setCancelAppt]  = useState(null);

  const shown=filter==="all"?appointments:appointments.filter(a=>a.status===filter);

  const saveNotes=async id=>{
    setSaving(id);
    try{
      await apiFetch(`/api/appointments/${id}/notes`,{method:"PUT",body:JSON.stringify({notes:notes[id]})});
      setSavedMap(s=>({...s,[id]:true}));
      onRefresh();
    }catch(err){alert("Failed to save notes: "+err.message);}
    finally{setSaving(null);}
  };
  const confirmAppt=async id=>{
    try{await apiFetch(`/api/appointments/${id}/confirm`,{method:"PUT"});onRefresh();}
    catch(err){alert(err.message);}
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      {reportAppt&&<ReportModal onClose={()=>setReportAppt(null)} context={`Reporting patient: ${reportAppt.patientName} · ${reportAppt.scheduledDate}`}/>}
      {cancelAppt&&<DoctorCancelModal appointment={cancelAppt} onClose={()=>setCancelAppt(null)} onCancelled={()=>{setCancelAppt(null);onRefresh();}}/>}
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {["all","confirmed","pending","completed","cancelled"].map(f=>(
          <button key={f} onClick={()=>setFilter(f)}
            style={{padding:"6px 14px",borderRadius:20,border:`1.5px solid ${filter===f?T.navyMid:T.border}`,background:filter===f?T.navyLight:"transparent",color:filter===f?T.navy:T.gray,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit",textTransform:"capitalize"}}>
            {f}
          </button>
        ))}
      </div>
      {shown.length===0&&(
        <Card><div style={{textAlign:"center",padding:"40px 0",color:T.gray}}>
          <div style={{fontSize:32,marginBottom:12}}>📅</div>
          <div style={{fontSize:15,fontWeight:600,color:T.dark,marginBottom:6}}>No {filter} appointments yet</div>
          <div style={{fontSize:13}}>Patient bookings will appear here in real time.</div>
        </div></Card>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:9}}>
        {shown.map(appt=>{
          const open=expanded===appt.id;
          return(
            <Card key={appt.id} style={{padding:"14px 18px"}}>
              <div style={{display:"flex",gap:11,alignItems:"flex-start",cursor:"pointer"}} onClick={()=>setExpanded(open?null:appt.id)}>
                <PatientAvatar name={appt.patientName} size={40}/>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
                    <div>
                      <div style={{fontSize:14,fontWeight:700,color:T.dark}}>{appt.patientName}</div>
                      <div style={{fontSize:11,color:T.gray,marginTop:1}}>{appt.patientEmail}</div>
                    </div>
                    <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                      {appt.isEmergency&&<Badge label="🚨 Emergency" color={T.urgent} bg={T.urgentBg}/>}
                      <StatusBadge status={appt.status}/>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:6,marginTop:7,flexWrap:"wrap"}}>
                    <Badge label={`${appt.scheduledDate} · ${appt.scheduledTime}`} color={T.dark} bg={T.grayLight}/>
                    <Badge label={appt.type==="teleconsult"?"📹 Video":"🏥 In-person"} color={T.blue} bg={T.blueBg}/>
                    {appt.fee>0&&<Badge label={fmtNGN(appt.fee)} color={T.gold} bg={T.goldBg}/>}
                  </div>
                  {appt.reason&&<div style={{fontSize:12,color:T.gray,marginTop:5}}>Reason: {appt.reason}</div>}
                  {/* Show patient review if left */}
                  {appt.patientRating&&(
                    <div style={{marginTop:8,background:T.amberBg,borderRadius:8,padding:"8px 10px",fontSize:12,color:T.amber}}>
                      Patient rated: {"⭐".repeat(appt.patientRating)}{appt.patientComment&&` — "${appt.patientComment}"`}
                    </div>
                  )}
                </div>
                <span style={{color:T.gray,fontSize:16,transform:open?"rotate(180deg)":"none",transition:"transform 0.2s",flexShrink:0}}>⌄</span>
              </div>
              {open&&(
                <div style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${T.border}`,display:"flex",flexDirection:"column",gap:10}}>
                  <div>
                    <div style={{fontSize:11,fontWeight:700,color:T.gray,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Consultation notes</div>
                    {appt.status==="completed"
                      ? <div style={{background:T.grayLight,borderRadius:8,padding:"10px 12px",fontSize:12,color:T.dark,lineHeight:1.65}}>{appt.doctorNotes||"No notes recorded."}</div>
                      : <>
                          <textarea value={notes[appt.id]||""} onChange={e=>setNotes(n=>({...n,[appt.id]:e.target.value}))}
                            placeholder="Diagnosis, prescription, follow-up plan…" rows={2}
                            style={{width:"100%",boxSizing:"border-box",borderRadius:8,border:`1.5px solid ${T.border}`,padding:"8px 10px",fontSize:12,fontFamily:"inherit",color:T.dark,resize:"vertical",outline:"none"}}/>
                          <button onClick={()=>saveNotes(appt.id)} disabled={!notes[appt.id]?.trim()||saving===appt.id}
                            style={{marginTop:5,background:savedMap[appt.id]?T.tealMid:T.navy,color:"#fff",border:"none",borderRadius:7,padding:"7px 16px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",opacity:!notes[appt.id]?.trim()?0.4:1}}>
                            {saving===appt.id?"Saving…":savedMap[appt.id]?"✓ Saved":"Save notes"}
                          </button>
                        </>
                    }
                  </div>
                  <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                    {appt.status==="pending"&&(
                      <button onClick={()=>confirmAppt(appt.id)}
                        style={{background:T.tealLight,color:T.teal,border:`1px solid ${T.tealMid}55`,borderRadius:8,padding:"7px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                        ✓ Confirm
                      </button>
                    )}
                    {(appt.status==="confirmed"||appt.status==="pending")&&appt.type==="teleconsult"&&(
                      <button style={{background:T.navy,color:"#fff",border:"none",borderRadius:8,padding:"7px 14px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                        📹 Start video call
                      </button>
                    )}
                    {/* Doctor cancel button — shows penalty amount upfront */}
                    {(appt.status==="confirmed"||appt.status==="pending")&&!appt.isEmergency&&(()=>{
                      const apptDate = new Date(appt.scheduledDate);
                      const today    = new Date(); today.setHours(0,0,0,0);
                      const daysAway = Math.floor((apptDate - today) / 86400000);
                      const pct      = daysAway<=0?100:daysAway===1?75:daysAway===2?50:daysAway===3?25:daysAway<=7?10:0;
                      const chargeAmt= Math.round((appt.fee||0)*pct/100);
                      return(
                        <button onClick={()=>setCancelAppt(appt)}
                          style={{background:T.urgentBg,color:T.urgent,border:"1px solid #FECACA",borderRadius:8,padding:"7px 12px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                          {pct > 0 ? `Cancel (−${fmtNGN(chargeAmt)} penalty)` : "Cancel (no penalty)"}
                        </button>
                      );
                    })()}
                    {appt.isEmergency&&(appt.status==="confirmed"||appt.status==="pending")&&(
                      <div style={{fontSize:11,color:T.gray,padding:"7px 0",display:"flex",alignItems:"center",gap:4}}>
                        🔒 Emergency — cannot be cancelled
                      </div>
                    )}
                    <button onClick={()=>setReportAppt(appt)}
                      style={{background:"none",color:T.gray,border:`1px solid ${T.border}`,borderRadius:8,padding:"7px 12px",fontSize:12,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>
                      🚩 Report patient
                    </button>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── PATIENTS TAB ─────────────────────────────────────────────────
function PatientsTab({ appointments }) {
  const [search,setSearch]=useState("");
  const patientMap={};
  appointments.forEach(a=>{
    if(!patientMap[a.patientId]){patientMap[a.patientId]={id:a.patientId,name:a.patientName,email:a.patientEmail,visits:0,lastVisit:a,totalRating:0,ratings:0};}
    patientMap[a.patientId].visits++;
    patientMap[a.patientId].lastVisit=a;
    if(a.patientRating){patientMap[a.patientId].totalRating+=a.patientRating;patientMap[a.patientId].ratings++;}
  });
  const patients=Object.values(patientMap).filter(p=>p.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{position:"relative"}}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",pointerEvents:"none"}}>
          <circle cx="7" cy="7" r="5" stroke={T.gray} strokeWidth="1.4"/><path d="M11 11l3 3" stroke={T.gray} strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search patients…"
          style={{width:"100%",boxSizing:"border-box",padding:"9px 11px 9px 32px",borderRadius:10,border:`1.5px solid ${T.border}`,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
      </div>
      {patients.length===0&&<Card><div style={{textAlign:"center",padding:"40px 0",color:T.gray}}><div style={{fontSize:32,marginBottom:12}}>👤</div><div style={{fontSize:15,fontWeight:600,color:T.dark,marginBottom:6}}>No patients yet</div><div style={{fontSize:13}}>Patients who book appointments with you will appear here.</div></div></Card>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:12}}>
        {patients.map(p=>(
          <Card key={p.id} style={{display:"flex",flexDirection:"column",gap:11}}>
            <div style={{display:"flex",gap:10,alignItems:"center"}}>
              <PatientAvatar name={p.name} size={44}/>
              <div>
                <div style={{fontSize:14,fontWeight:700,color:T.dark}}>{p.name}</div>
                <div style={{fontSize:11,color:T.gray,marginTop:1}}>{p.email}</div>
                <div style={{fontSize:11,color:T.gray,marginTop:1}}>{p.visits} visit{p.visits!==1?"s":""}{p.ratings>0&&` · avg ⭐${(p.totalRating/p.ratings).toFixed(1)}`}</div>
              </div>
            </div>
            <div style={{background:T.cream,borderRadius:9,padding:"9px 11px"}}>
              <div style={{fontSize:10,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px",marginBottom:3}}>Last booking</div>
              <div style={{fontSize:12,color:T.dark,lineHeight:1.45}}>{p.lastVisit.reason||"Consultation"}</div>
              <div style={{fontSize:10,color:T.gray,marginTop:2}}>{p.lastVisit.scheduledDate} · {p.lastVisit.scheduledTime}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── AVAILABILITY ─────────────────────────────────────────────────
const ALL_SLOTS=[];
for(let h=0;h<24;h++){["00","30"].forEach(m=>{const ampm=h<12?"AM":"PM";const h12=h===0?12:h>12?h-12:h;ALL_SLOTS.push(`${h12}:${m} ${ampm}`);});}
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

function AvailabilityTab({ doctorId }) {
  const KEY=`hb_avail_${doctorId}`;
  const init=useCallback(()=>{
    try{const s=localStorage.getItem(KEY);if(s)return JSON.parse(s);}catch{}
    const d={};DAYS.forEach(day=>{d[day]={};ALL_SLOTS.forEach(s=>{d[day][s]=false;});});return d;
  },[KEY]);
  const [en,setEn]=useState(init);
  const [dirty,setDirty]=useState(false);
  const [flash,setFlash]=useState(false);
  const [now,setNow]=useState(new Date());

  // Load from server on mount
  useEffect(()=>{
    apiFetch(`/api/doctors/${doctorId}/availability`)
      .then(data=>{
        if(data.availability&&Object.keys(data.availability).length>0){
          setEn(data.availability);
          localStorage.setItem(KEY,JSON.stringify(data.availability));
        }
      })
      .catch(()=>{});
  },[doctorId,KEY]);

  useEffect(()=>{const t=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(t);},[]);

  const isPast=(day,slot)=>{
    const todayName=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][now.getDay()];
    if(day!==todayName)return false;
    const[timePart,ampm]=slot.split(" ");
    const[hStr,mStr]=timePart.split(":");
    let h=parseInt(hStr);const m=parseInt(mStr);
    if(ampm==="PM"&&h!==12)h+=12;
    if(ampm==="AM"&&h===12)h=0;
    return h<now.getHours()||(h===now.getHours()&&m<=now.getMinutes());
  };

  const toggle=(day,slot)=>{if(isPast(day,slot))return;setEn(e=>({...e,[day]:{...e[day],[slot]:!e[day][slot]}}));setDirty(true);};
  const toggleDay=day=>{const all=ALL_SLOTS.every(s=>en[day]?.[s]||isPast(day,s));setEn(e=>{const n={...e[day]};ALL_SLOTS.forEach(s=>{if(!isPast(day,s))n[s]=!all;});return{...e,[day]:n};});setDirty(true);};

  const save=async()=>{
    try{
      await apiFetch("/api/doctors/availability",{method:"PUT",body:JSON.stringify({availability:en})});
      localStorage.setItem(KEY,JSON.stringify(en));
      setDirty(false);setFlash(true);setTimeout(()=>setFlash(false),2000);
    }catch(err){alert("Failed to save: "+err.message);}
  };

  const total=Object.values(en).reduce((a,d)=>a+Object.values(d).filter(Boolean).length,0);
  const AM=ALL_SLOTS.filter(s=>s.includes("AM")),PM=ALL_SLOTS.filter(s=>s.includes("PM"));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontSize:14,fontWeight:700,color:T.dark}}>{total} open slots / week</div>
          <div style={{fontSize:11,color:T.gray,marginTop:2}}>24h · 7 days · Past slots (today) are greyed out · Saves to server</div>
        </div>
        <button onClick={save} style={{background:flash?T.tealMid:dirty?T.navy:T.grayLight,color:flash||dirty?"#fff":T.gray,border:"none",borderRadius:9,padding:"9px 20px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",transition:"all 0.2s"}}>
          {flash?"✓ Saved!":dirty?"Save availability":"No changes"}
        </button>
      </div>
      {[{label:"🌅 Morning (12:00 AM – 11:30 AM)",slots:AM,hdr:T.navyLight,hdrC:T.navy},
        {label:"🌆 Afternoon & Night (12:00 PM – 11:30 PM)",slots:PM,hdr:T.amberBg,hdrC:T.amber}
      ].map(({label,slots,hdr,hdrC})=>(
        <Card key={label} style={{padding:0,overflow:"hidden"}}>
          <div style={{background:hdr,padding:"9px 16px"}}><span style={{fontSize:12,fontWeight:700,color:hdrC}}>{label}</span></div>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",minWidth:520}}>
              <thead>
                <tr style={{background:T.navy}}>
                  <th style={{padding:"8px 12px",fontSize:10,fontWeight:700,color:"rgba(255,255,255,0.5)",textAlign:"left",width:72}}>Time</th>
                  {DAYS.map(d=>(
                    <th key={d} style={{padding:"8px 5px",fontSize:10,fontWeight:700,color:"#fff",textAlign:"center",cursor:"pointer",userSelect:"none"}} onClick={()=>toggleDay(d)}>
                      <div>{d}</div><div style={{fontSize:8,color:"rgba(255,255,255,0.35)",marginTop:1}}>all</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map((slot,si)=>(
                  <tr key={slot} style={{background:si%2===0?T.white:T.cream}}>
                    <td style={{padding:"5px 12px",fontSize:10,color:T.gray,fontWeight:600,whiteSpace:"nowrap"}}>{slot}</td>
                    {DAYS.map(day=>{
                      const past=isPast(day,slot);
                      return(
                        <td key={day} style={{padding:"4px 3px",textAlign:"center"}}>
                          <div onClick={()=>toggle(day,slot)}
                            style={{width:24,height:24,borderRadius:6,margin:"0 auto",cursor:past?"not-allowed":"pointer",background:past?"#E5E7EB":en[day]?.[slot]?T.tealMid:T.grayLight,border:`1.5px solid ${past?"#D1D5DB":en[day]?.[slot]?T.tealMid:T.border}`,display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.1s",opacity:past?0.4:1}}>
                            {!past&&en[day]?.[slot]&&<svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1.5 5l2 2 5-5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                            {past&&<svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M2 2l4 4M6 2L2 6" stroke="#9CA3AF" strokeWidth="1.2" strokeLinecap="round"/></svg>}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
      <div style={{fontSize:11,color:T.gray,textAlign:"center"}}>Teal = open for booking · Grey X = past time today (not editable)</div>
    </div>
  );
}

// ─── EARNINGS ─────────────────────────────────────────────────────
function EarningsTab({ appointments }) {
  const [bankModal,setBankModal]=useState(false);
  const [payModal,setPayModal]=useState(false);
  const [bank,setBank]=useState(null);
  const completedAppts   = appointments.filter(a=>a.status==="completed");
  const cancelledByDoc   = appointments.filter(a=>a.status==="cancelled"&&a.cancelledBy==="doctor"&&(a.doctorChargeAmt||0)>0);
  const totalGross       = completedAppts.reduce((s,a)=>s+(a.fee||0),0);
  const totalPenalties   = cancelledByDoc.reduce((s,a)=>s+(a.doctorChargeAmt||0),0);
  const totalNet         = Math.max(0, Math.round(totalGross*(1-PLATFORM_FEE)) - totalPenalties);
  const can              = totalNet>=MIN_PAYOUT_NGN;
  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {bankModal&&<BankModal current={bank} onClose={()=>setBankModal(false)} onSave={setBank}/>}
      {payModal&&<PayoutModal balance={totalNet} onClose={()=>setPayModal(false)}/>}
      <div style={{background:`linear-gradient(135deg,${T.navy},${T.navyMid})`,borderRadius:16,padding:"22px 24px",color:"#fff"}}>
        <div style={{fontSize:10,color:"rgba(255,255,255,0.5)",fontWeight:600,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Available balance (after 15% fee)</div>
        <div style={{fontSize:36,fontWeight:700,letterSpacing:"-1.5px",marginBottom:3}}>{fmtNGN(totalNet)}</div>
        <div style={{fontSize:12,color:"rgba(255,255,255,0.55)",marginBottom:14}}>
          From {completedAppts.length} completed consultation{completedAppts.length!==1?"s":""}
          {totalPenalties>0&&<span style={{color:"#FCA5A5"}}> · −{fmtNGN(totalPenalties)} penalties deducted</span>}
        </div>
        <div style={{marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"rgba(255,255,255,0.55)",marginBottom:5}}>
            <span>Payout threshold</span><span>{fmtNGN(totalNet)} / {fmtNGN(MIN_PAYOUT_NGN)}</span>
          </div>
          <div style={{height:5,background:"rgba(255,255,255,0.15)",borderRadius:3,overflow:"hidden"}}>
            <div style={{height:"100%",width:`${Math.min(100,(totalNet/MIN_PAYOUT_NGN)*100)}%`,background:can?T.tealMid:"#F59E0B",borderRadius:3}}/>
          </div>
          {!can&&<div style={{fontSize:10,color:"rgba(255,255,255,0.45)",marginTop:3}}>Need {fmtNGN(MIN_PAYOUT_NGN-totalNet)} more to unlock</div>}
        </div>
        <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>
          <button onClick={()=>setPayModal(true)} style={{background:can?"#fff":"rgba(255,255,255,0.12)",color:can?T.navy:"rgba(255,255,255,0.45)",border:can?"none":"1px solid rgba(255,255,255,0.2)",borderRadius:9,padding:"9px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
            {can?"💳 Request payout":"🔒 Payout locked"}
          </button>
          <button onClick={()=>setBankModal(true)} style={{background:"rgba(255,255,255,0.12)",color:"#fff",border:"1px solid rgba(255,255,255,0.25)",borderRadius:9,padding:"9px 16px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
            {bank?"✓ Update bank":"+ Add bank details"}
          </button>
        </div>
      </div>
      {!bank&&<div style={{background:T.amberBg,border:"1px solid #FDE68A",borderRadius:11,padding:"10px 14px",fontSize:12,color:T.amber}}><strong>Add bank details</strong> to receive payouts. <button onClick={()=>setBankModal(true)} style={{color:T.amber,fontWeight:700,background:"none",border:"none",cursor:"pointer",textDecoration:"underline",fontFamily:"inherit",fontSize:12}}>Add now →</button></div>}

      {/* Penalty deductions warning */}
      {totalPenalties > 0 && (
        <div style={{background:T.urgentBg,border:"1px solid #FECACA",borderRadius:12,padding:"14px 16px"}}>
          <div style={{fontSize:13,fontWeight:700,color:T.urgent,marginBottom:8}}>
            ⚠ Cancellation penalties ({cancelledByDoc.length} cancellation{cancelledByDoc.length!==1?"s":""})
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:10}}>
            {cancelledByDoc.map(a=>(
              <div key={a.id} style={{display:"flex",justifyContent:"space-between",fontSize:12,color:T.urgent}}>
                <span>{a.patientName} · {a.scheduledDate}</span>
                <span style={{fontWeight:700}}>−{fmtNGN(a.doctorChargeAmt)} ({a.doctorChargePct}%)</span>
              </div>
            ))}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:13,borderTop:"1px solid #FECACA",paddingTop:8}}>
            <span style={{color:T.urgent}}>Total deducted from payout</span>
            <span style={{fontWeight:700,color:T.urgent}}>−{fmtNGN(totalPenalties)}</span>
          </div>
          <div style={{fontSize:11,color:T.urgent,marginTop:6}}>
            Penalties are deducted automatically from your next payout. Cancel appointments earlier to reduce or avoid penalties.
          </div>
        </div>
      )}
      {completedAppts.length===0
        ? <Card><div style={{textAlign:"center",padding:"30px 0",color:T.gray}}><div style={{fontSize:28,marginBottom:10}}>💰</div><div style={{fontSize:14,fontWeight:600,color:T.dark,marginBottom:4}}>No earnings yet</div><div style={{fontSize:12}}>Earnings appear here after you complete consultations.</div></div></Card>
        : <Card>
            <SecHead title="Completed consultations"/>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {completedAppts.map(a=>(
                <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${T.border}`,fontSize:13}}>
                  <div>
                    <div style={{fontWeight:600,color:T.dark}}>{a.patientName}</div>
                    <div style={{fontSize:11,color:T.gray,marginTop:2}}>{a.scheduledDate} · {a.scheduledTime}{a.patientRating&&` · ${"⭐".repeat(a.patientRating)}`}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:700,color:T.navy}}>{fmtNGN(Math.round((a.fee||0)*(1-PLATFORM_FEE)))}</div>
                    <div style={{fontSize:10,color:T.gray}}>net</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
      }
      <div style={{fontSize:11,color:T.gray,textAlign:"center",lineHeight:1.7}}>Payouts every two weeks on Mondays · Minimum: {fmtNGN(MIN_PAYOUT_NGN)} (~$50) · Platform fee: 15%</div>
    </div>
  );
}

// ─── PROFILE TAB ──────────────────────────────────────────────────
function ProfileTab({ doctor, onUpdate }) {
  const [editing,setEditing]=useState(false);
  const [saving,setSaving]=useState(false);
  const [saved,setSaved]=useState(false);
  const [photo,setPhoto]=useState(doctor?.photo||null);
  const [showReport,setShowReport]=useState(false);
  const [form,setForm]=useState({
    bio:doctor?.bio||"",
    specialty:doctor?.specialty?.[0]||"",
    clinicName:doctor?.clinicName||"",
    clinicAddress:doctor?.clinicAddress||"",
    fee:doctor?.fee||0,
    teleconsult:doctor?.teleconsult??true,
    inPerson:doctor?.inPerson??false,
  });
  const set=k=>v=>setForm(f=>({...f,[k]:v}));

  const handleSave=async()=>{
    if(!photo){alert("Please upload your profile photo first.");return;}
    setSaving(true);
    try{
      const updated=await apiFetch("/api/doctors/profile",{method:"PUT",body:JSON.stringify({...form,specialty:form.specialty?[form.specialty]:[],photo})});
      localStorage.setItem("user",JSON.stringify(updated));
      onUpdate(updated);setSaved(true);setEditing(false);
      setTimeout(()=>setSaved(false),3000);
    }catch(err){alert("Save failed: "+err.message);}
    finally{setSaving(false);}
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {showReport&&<ReportModal onClose={()=>setShowReport(false)} context="General platform / account report"/>}
      <Card>
        <div style={{display:"flex",gap:20,flexWrap:"wrap",alignItems:"flex-start"}}>
          <PhotoUpload photo={photo} onChange={setPhoto}/>
          <div style={{flex:1,minWidth:180}}>
            <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:6}}>
              <div style={{fontSize:18,fontWeight:700,color:T.dark}}>{doctor?.fullName}</div>
              {doctor?.underReview
                ? <Badge label="Under review" color={T.amber} bg={T.amberBg}/>
                : <Badge label="Verified ✓" color={T.tealMid} bg={T.tealLight}/>
              }
            </div>
            <div style={{fontSize:12,color:T.gray,marginBottom:7}}>
              Licence: <strong style={{color:T.dark}}>{doctor?.licenseNumber||"—"}</strong>
            </div>
            <div style={{fontSize:12,color:T.gray}}>{doctor?.email}</div>
            {doctor?.rating>0&&<div style={{fontSize:12,color:T.amber,marginTop:4}}>{"⭐".repeat(Math.round(doctor.rating))} {doctor.rating} ({doctor.reviewCount} reviews)</div>}
            {!photo&&<div style={{marginTop:8,fontSize:11,color:T.urgent,fontWeight:500}}>⚠ Upload photo to activate profile.</div>}
          </div>
          <div style={{display:"flex",gap:7}}>
            {editing
              ? <>
                  <button onClick={()=>setEditing(false)} style={{background:T.grayLight,color:T.dark,border:"none",borderRadius:9,padding:"8px 14px",fontSize:12,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>Cancel</button>
                  <button onClick={handleSave} disabled={saving} style={{background:T.navy,color:"#fff",border:"none",borderRadius:9,padding:"8px 16px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>{saving?"Saving…":"Save"}</button>
                </>
              : <button onClick={()=>setEditing(true)} style={{background:T.grayLight,color:T.dark,border:"none",borderRadius:9,padding:"8px 16px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Edit profile</button>
            }
          </div>
        </div>
        {saved&&<div style={{marginTop:12,background:T.tealLight,borderRadius:7,padding:"8px 12px",fontSize:12,color:T.tealMid,fontWeight:600}}>✓ Profile saved.</div>}
      </Card>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <Card style={{display:"flex",flexDirection:"column",gap:13}}>
          <SecHead title="Practice details"/>
          <DField label="Specialty"            value={form.specialty}     onChange={set("specialty")}     readOnly={!editing}/>
          <DField label="Clinic name"          value={form.clinicName}    onChange={set("clinicName")}    readOnly={!editing}/>
          <DField label="Clinic address"       value={form.clinicAddress} onChange={set("clinicAddress")} readOnly={!editing}/>
          <DField label="Consultation fee (₦)" value={form.fee}           onChange={v=>set("fee")(Number(v))} type="number" readOnly={!editing}/>
        </Card>
        <Card style={{display:"flex",flexDirection:"column",gap:13}}>
          <SecHead title="Bio & services"/>
          <DTextArea label="Bio" value={form.bio} onChange={set("bio")} readOnly={!editing}/>
          <div>
            <div style={{fontSize:10,fontWeight:600,color:T.gray,textTransform:"uppercase",letterSpacing:"0.4px",marginBottom:6}}>Services</div>
            {editing
              ? <div style={{display:"flex",gap:12}}>
                  {[{k:"teleconsult",l:"Teleconsult"},{k:"inPerson",l:"In-person"}].map(o=>(
                    <label key={o.k} style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:12}}>
                      <input type="checkbox" checked={form[o.k]} onChange={e=>set(o.k)(e.target.checked)} style={{accentColor:T.navy}}/>{o.l}
                    </label>
                  ))}
                </div>
              : <div style={{display:"flex",gap:6}}>
                  {form.teleconsult&&<Badge label="Teleconsult" color={T.blue} bg={T.blueBg}/>}
                  {form.inPerson&&<Badge label="In-person" color={T.tealMid} bg={T.tealLight}/>}
                </div>
            }
          </div>
        </Card>
      </div>
      <Card style={{border:"1px solid #FECACA"}}>
        <div style={{fontSize:14,fontWeight:700,color:T.urgent,marginBottom:10}}>Account</div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <button onClick={()=>setShowReport(true)} style={{fontSize:13,background:"none",border:`1px solid ${T.border}`,borderRadius:8,padding:"8px 16px",cursor:"pointer",fontFamily:"inherit",color:T.gray,fontWeight:500}}>🚩 Report an issue</button>
          <button onClick={handleLogout} style={{fontSize:13,background:"none",border:"1px solid #FECACA",borderRadius:8,padding:"8px 16px",cursor:"pointer",fontFamily:"inherit",color:T.urgent,fontWeight:600}}>Sign out</button>
        </div>
      </Card>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────
const NAV=[
  {id:"overview",     label:"Overview",    I:GridIcon },
  {id:"appointments", label:"Appointments",I:CalIcon  },
  {id:"patients",     label:"Patients",    I:UsersIcon},
  {id:"availability", label:"Availability",I:ClockIcon},
  {id:"earnings",     label:"Earnings",    I:ChartIcon},
  {id:"profile",      label:"My profile",  I:UserIcon },
];
function Sidebar({ tab, setTab, mobile, doctor }) {
  return (
    <aside style={{width:mobile?"100%":220,flexShrink:0,display:"flex",flexDirection:mobile?"row":"column",gap:mobile?2:1,overflowX:mobile?"auto":"visible"}}>
      {NAV.map(({id,label,I})=>{
        const active=tab===id;
        return(
          <button key={id} onClick={()=>setTab(id)}
            style={{display:"flex",alignItems:"center",gap:9,padding:mobile?"7px 12px":"10px 13px",borderRadius:10,border:"none",background:active?T.navyLight:"transparent",color:active?T.navy:T.gray,fontSize:mobile?11:13,fontWeight:active?700:500,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap",transition:"all 0.15s",textAlign:"left",position:"relative"}}>
            <I active={active}/><span>{label}</span>
            {id==="profile"&&!doctor?.photo&&<span style={{width:6,height:6,borderRadius:"50%",background:T.urgent,position:"absolute",top:7,right:7}}/>}
          </button>
        );
      })}
      {!mobile&&(
        <button onClick={handleLogout}
          style={{display:"flex",alignItems:"center",gap:9,padding:"10px 13px",borderRadius:10,border:"none",background:"transparent",color:T.urgent,fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"inherit",textAlign:"left",marginTop:"auto"}}>
          <LogoutIcon/><span>Sign out</span>
        </button>
      )}
    </aside>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────
const TITLES={overview:"Dashboard",appointments:"Appointments",patients:"My patients",availability:"Manage availability",earnings:"Earnings & payouts",profile:"My profile"};

export default function DoctorDashboard() {
  const [tab,          setTab]         = useState("overview");
  const [doctor,       setDoctor]      = useState(null);
  const [appointments, setAppointments]= useState([]);
  const [loading,      setLoading]     = useState(true);
  const [showSetup,    setShowSetup]   = useState(false);

  const loadData=useCallback(async()=>{
    const stored=getStoredUser();
    if(!stored||stored.role!=="doctor"){window.location.href="/login";return;}
    setDoctor(stored);
    if(!stored.profileComplete){setShowSetup(true);setLoading(false);return;}
    try{const appts=await apiFetch("/api/appointments");setAppointments(appts);}
    catch(err){console.error("Failed to load appointments:",err.message);}
    finally{setLoading(false);}
  },[]);

  useEffect(()=>{loadData();},[loadData]);

  if(showSetup&&doctor){
    return(
      <DoctorProfileSetup
        doctor={doctor}
        onComplete={updatedDoctor=>{
          setDoctor(updatedDoctor);
          setShowSetup(false);
          setLoading(true);
          loadData();
        }}
      />
    );
  }

  if(loading) return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"sans-serif",color:T.gray}}>
      Loading your dashboard…
    </div>
  );

  const initials=getInitials(doctor?.fullName);
  const firstName=getFirstName(doctor?.fullName);

  return (
    <div style={{minHeight:"100vh",background:T.cream,fontFamily:"'DM Sans','Helvetica Neue',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        *{box-sizing:border-box;}
        @keyframes fadeSlideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        textarea{outline:none;resize:vertical;}
        textarea::placeholder,input::placeholder{color:#9CA3AF;}
        select{appearance:none;-webkit-appearance:none;}
        ::-webkit-scrollbar{width:4px;height:4px;}
        ::-webkit-scrollbar-thumb{background:rgba(0,0,0,0.12);border-radius:2px;}
      `}</style>
      <header style={{background:T.white,borderBottom:`1px solid ${T.border}`,padding:"0 24px",height:62,display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50}}>
        <a href="/" style={{display:"flex",alignItems:"center",gap:8,textDecoration:"none"}}>
          <div style={{width:32,height:32,background:T.navy,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:19,fontWeight:300}}>+</div>
          <span style={{fontSize:16,fontWeight:700,color:T.dark,letterSpacing:"-0.3px"}}>HealthBridge</span>
        </a>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          <span style={{fontSize:12,fontWeight:600,color:T.navy,background:T.navyLight,padding:"4px 12px",borderRadius:20}}>Doctor portal</span>
          <div style={{width:1,height:18,background:T.border}}/>
          <div style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer"}} onClick={()=>setTab("profile")}>
            {doctor?.photo
              ? <img src={doctor.photo} alt="" style={{width:34,height:34,borderRadius:"50%",objectFit:"cover",border:`2px solid ${T.navy}`}}/>
              : <div style={{width:34,height:34,borderRadius:"50%",background:T.navyLight,color:T.navy,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,border:`2px dashed ${T.navyMid}`}}>{initials}</div>
            }
            <span style={{fontSize:13,fontWeight:600,color:T.dark}}>Dr. {firstName}</span>
          </div>
          <button onClick={handleLogout} style={{fontSize:13,color:T.urgent,background:"none",border:"1px solid #FECACA",borderRadius:8,padding:"6px 14px",cursor:"pointer",fontFamily:"inherit",fontWeight:500}}>Sign out</button>
        </div>
      </header>
      <div style={{maxWidth:1100,margin:"0 auto",padding:"28px 20px"}}>
        <div style={{marginBottom:18,overflowX:"auto"}} className="mobile-nav"><Sidebar tab={tab} setTab={setTab} mobile doctor={doctor}/></div>
        <div style={{display:"flex",gap:24,alignItems:"flex-start"}}>
          <div className="desktop-sidebar" style={{display:"none"}}><Sidebar tab={tab} setTab={setTab} doctor={doctor}/></div>
          <main style={{flex:1,minWidth:0}}>
            <BackButton/>
            <h1 style={{fontSize:"clamp(20px,3vw,26px)",fontWeight:700,color:T.dark,letterSpacing:"-0.5px",margin:"0 0 18px"}}>{TITLES[tab]}</h1>
            <div style={{animation:"fadeSlideUp 0.28s ease"}} key={tab}>
              {tab==="overview"     &&<Overview     doctor={doctor} appointments={appointments} setTab={setTab}/>}
              {tab==="appointments" &&<AppointmentsTab appointments={appointments} onRefresh={loadData}/>}
              {tab==="patients"     &&<PatientsTab  appointments={appointments}/>}
              {tab==="availability" &&<AvailabilityTab doctorId={doctor?.id}/>}
              {tab==="earnings"     &&<EarningsTab  appointments={appointments}/>}
              {tab==="profile"      &&<ProfileTab   doctor={doctor} onUpdate={d=>{setDoctor(d);}}/>}
            </div>
          </main>
        </div>
      </div>
      <style>{`@media(min-width:768px){.mobile-nav{display:none!important}.desktop-sidebar{display:block!important}}`}</style>
    </div>
  );
}

function GridIcon({active}){const c=active?T.navy:T.gray;return<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="1" y="1" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/><rect x="9" y="1" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/><rect x="1" y="9" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/><rect x="9" y="9" width="6" height="6" rx="1.5" stroke={c} strokeWidth="1.3"/></svg>;}
function CalIcon({active}){const c=active?T.navy:T.gray;return<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="1" y="3" width="14" height="12" rx="2" stroke={c} strokeWidth="1.3"/><path d="M1 7h14M5 1v3M11 1v3" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function UsersIcon({active}){const c=active?T.navy:T.gray;return<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="6" cy="5" r="3" stroke={c} strokeWidth="1.3"/><path d="M1 14c0-2.76 2.24-5 5-5s5 2.24 5 5M11 3c1.1.37 2 1.4 2 2.5 0 1.1-.9 2.13-2 2.5M13 10.5c1.66.44 2.5 1.72 2.5 3.5" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function ClockIcon({active}){const c=active?T.navy:T.gray;return<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke={c} strokeWidth="1.3"/><path d="M8 4.5V8l2.5 2.5" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function ChartIcon({active}){const c=active?T.navy:T.gray;return<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M1 12l4-4 3 3 4-6 3 2" stroke={c} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>;}
function UserIcon({active}){const c=active?T.navy:T.gray;return<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="5" r="3" stroke={c} strokeWidth="1.3"/><path d="M2 14c0-3.31 2.69-6 6-6s6 2.69 6 6" stroke={c} strokeWidth="1.3" strokeLinecap="round"/></svg>;}
function LogoutIcon(){return<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3M10 11l3-3-3-3M13 8H6" stroke={T.urgent} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>;}
