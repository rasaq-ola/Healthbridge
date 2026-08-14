import { useState } from "react";
import { apiFetch } from "./api";

const T = {
  navy:"#0C2340", navyMid:"#1A3F6F", navyLight:"#D6E4F7",
  teal:"#0F6E56", tealMid:"#1D9E75", tealLight:"#D4F0E5",
  cream:"#F4F6FA", white:"#FFFFFF", dark:"#0D1117",
  gray:"#6B7280", grayLight:"#ECEEF2", border:"rgba(12,35,64,0.1)",
  urgent:"#DC2626", urgentBg:"#FEF2F2",
  amber:"#D97706", amberBg:"#FFFBEB",
};

const SPECIALTIES = [
  "General Practitioner","Cardiologist","Dermatologist","Gynaecologist",
  "Paediatrician","Psychiatrist","Orthopaedic Surgeon","Ophthalmologist",
  "ENT Specialist","Neurologist","Urologist","Gastroenterologist",
  "Oncologist","Endocrinologist","Radiologist","Anaesthesiologist","Other",
];
const LANGUAGES   = ["English","Yoruba","Igbo","Hausa","Pidgin","French"];

// ─── Step indicator ───────────────────────────────────────────────
function Steps({ current, total }) {
  return (
    <div style={{ display:"flex", gap:8, marginBottom:32, justifyContent:"center" }}>
      {Array.from({ length: total }).map((_,i) => (
        <div key={i} style={{
          height: 4, flex:1, maxWidth:80, borderRadius:2,
          background: i < current ? T.tealMid : i === current ? T.navy : T.grayLight,
          transition:"background 0.3s",
        }} />
      ))}
    </div>
  );
}

function Label({ text, required }) {
  return (
    <div style={{ fontSize:12, fontWeight:600, color:T.gray, textTransform:"uppercase", letterSpacing:"0.4px", marginBottom:6 }}>
      {text}{required && <span style={{ color:T.urgent }}> *</span>}
    </div>
  );
}

function Input({ label, value, onChange, placeholder, type="text", required, hint }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <Label text={label} required={required} />
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        style={{ padding:"10px 13px", borderRadius:10, border:`1.5px solid ${T.border}`, fontSize:14, color:T.dark, fontFamily:"inherit", outline:"none", width:"100%", boxSizing:"border-box" }} />
      {hint && <div style={{ fontSize:11, color:T.gray }}>{hint}</div>}
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder, required, hint }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <Label text={label} required={required} />
      <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={4}
        style={{ padding:"10px 13px", borderRadius:10, border:`1.5px solid ${T.border}`, fontSize:14, color:T.dark, fontFamily:"inherit", outline:"none", resize:"vertical", lineHeight:1.6, width:"100%", boxSizing:"border-box" }} />
      {hint && <div style={{ fontSize:11, color:T.gray }}>{hint}</div>}
    </div>
  );
}

function Select({ label, value, onChange, options, required }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <Label text={label} required={required} />
      <div style={{ position:"relative" }}>
        <select value={value} onChange={e=>onChange(e.target.value)}
          style={{ width:"100%", padding:"10px 36px 10px 13px", borderRadius:10, border:`1.5px solid ${T.border}`, fontSize:14, color:value?T.dark:T.gray, fontFamily:"inherit", outline:"none", background:T.white, appearance:"none", WebkitAppearance:"none" }}>
          <option value="">Select…</option>
          {options.map(o=><option key={o} value={o}>{o}</option>)}
        </select>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>
          <path d="M3 4.5l3 3 3-3" stroke={T.gray} strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </div>
    </div>
  );
}

// ─── MAIN SETUP COMPONENT ─────────────────────────────────────────
export default function DoctorProfileSetup({ doctor, onComplete }) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  const [form, setForm] = useState({
    specialty:       "",
    bio:             "",
    clinicName:      "",
    clinicAddress:   "",
    fee:             "",
    teleconsult:     true,
    inPerson:        false,
    languages:       ["English"],
    emergencyAvailable: false,
  });

  const set = k => v => setForm(f => ({ ...f, [k]:v }));

  const toggleLang = lang => {
    setForm(f => ({
      ...f,
      languages: f.languages.includes(lang)
        ? f.languages.filter(l=>l!==lang)
        : [...f.languages, lang],
    }));
  };

  const STEPS = [
    {
      title:    "What kind of doctor are you?",
      subtitle: "Tell patients about your specialty and background.",
      validate: () => {
        if (!form.specialty) return "Please select your specialty.";
        if (!form.bio.trim() || form.bio.trim().length < 50)
          return "Please write a bio of at least 50 characters.";
        return null;
      },
      content: (
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          <Select label="Specialty" value={form.specialty} onChange={set("specialty")} options={SPECIALTIES} required />
          <TextArea label="Professional bio" value={form.bio} onChange={set("bio")} required
            placeholder="e.g. I am a board-certified cardiologist with 10 years of experience in hypertension management and preventive cardiology…"
            hint="Minimum 50 characters. This is what patients will read before booking you." />
        </div>
      ),
    },
    {
      title:    "Where do you practise?",
      subtitle: "Help patients find you and know what to expect.",
      validate: () => {
        if (!form.fee || isNaN(form.fee) || Number(form.fee) < 0)
          return "Please enter a valid consultation fee (enter 0 if free).";
        return null;
      },
      content: (
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          <Input label="Clinic / hospital name" value={form.clinicName} onChange={set("clinicName")}
            placeholder="e.g. Okafor Family Clinic" hint="Leave blank if teleconsult only." />
          <Input label="Clinic address" value={form.clinicAddress} onChange={set("clinicAddress")}
            placeholder="e.g. 14 Allen Avenue, Ikeja, Lagos" hint="Leave blank if teleconsult only." />
          <Input label="Consultation fee (₦)" value={form.fee} onChange={set("fee")} type="number" required
            placeholder="e.g. 5000" hint="Enter 0 if you offer free consultations." />
        </div>
      ),
    },
    {
      title:    "How will you consult?",
      subtitle: "Choose the services you will offer patients. These cannot be changed without admin approval after submission.",
      validate: () => {
        if (!form.teleconsult && !form.inPerson)
          return "You must offer at least one consultation type.";
        if (form.languages.length === 0)
          return "Please select at least one language.";
        return null;
      },
      content: (
        <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
          <div>
            <Label text="Consultation types" required />
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {[
                { key:"teleconsult", label:"Video / Teleconsult",  sub:"Consult patients remotely via video or voice call" },
                { key:"inPerson",    label:"In-person visits",      sub:"Patients visit your clinic or hospital" },
                { key:"emergencyAvailable", label:"Available for emergencies 🚨",
                  sub:"You can be called for urgent same-day consultations (requires admin approval + good rating)" },
              ].map(opt => (
                <label key={opt.key}
                  style={{ display:"flex", gap:12, alignItems:"flex-start", cursor:"pointer", background:form[opt.key]?T.navyLight:T.grayLight, border:`1.5px solid ${form[opt.key]?T.navyMid:T.border}`, borderRadius:12, padding:"12px 14px", transition:"all 0.15s" }}>
                  <input type="checkbox" checked={form[opt.key]} onChange={e=>set(opt.key)(e.target.checked)}
                    style={{ marginTop:3, accentColor:T.navy, width:16, height:16, flexShrink:0 }} />
                  <div>
                    <div style={{ fontSize:14, fontWeight:600, color:T.dark }}>{opt.label}</div>
                    <div style={{ fontSize:12, color:T.gray, marginTop:2 }}>{opt.sub}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
          <div>
            <Label text="Languages you consult in" required />
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {LANGUAGES.map(lang => {
                const sel = form.languages.includes(lang);
                return (
                  <button key={lang} type="button" onClick={() => toggleLang(lang)}
                    style={{ padding:"7px 16px", borderRadius:20, border:`1.5px solid ${sel?T.navyMid:T.border}`, background:sel?T.navyLight:"transparent", color:sel?T.navy:T.gray, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" }}>
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ background:T.amberBg, border:"1px solid #FDE68A", borderRadius:12, padding:"12px 16px", fontSize:12, color:T.amber, lineHeight:1.65 }}>
            ⚠ <strong>Important:</strong> The services you select here are permanent unless you submit a change request to admin. Requests can only be made <strong>1 month after</strong> this setup and require admin approval.
          </div>
        </div>
      ),
    },
  ];

  const currentStep = STEPS[step];

  const handleNext = async () => {
    setError("");
    const err = currentStep.validate();
    if (err) { setError(err); return; }

    if (step < STEPS.length - 1) {
      setStep(s => s + 1);
      return;
    }

    // Final step — save to server
    setSaving(true);
    try {
      const updated = await apiFetch("/api/doctors/profile", {
        method: "PUT",
        body: JSON.stringify({
          specialty:          [form.specialty],
          bio:                form.bio.trim(),
          clinicName:         form.clinicName.trim(),
          clinicAddress:      form.clinicAddress.trim(),
          fee:                Number(form.fee) || 0,
          teleconsult:        form.teleconsult,
          inPerson:           form.inPerson,
          languages:          form.languages,
          emergencyAvailable: form.emergencyAvailable,
        }),
      });
      // Update localStorage
      localStorage.setItem("user", JSON.stringify(updated));
      onComplete(updated);
    } catch (err) {
      setError("Failed to save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ minHeight:"100vh", background:T.cream, fontFamily:"'DM Sans','Helvetica Neue',sans-serif", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:20 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;}
        textarea{outline:none;}
        textarea::placeholder,input::placeholder{color:#9CA3AF;}
        select{cursor:pointer;}
      `}</style>

      <div style={{ width:"100%", maxWidth:560 }}>
        {/* Logo */}
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:32, justifyContent:"center" }}>
          <div style={{ width:32, height:32, background:T.navy, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:19, fontWeight:300 }}>+</div>
          <span style={{ fontSize:17, fontWeight:700, color:T.dark, letterSpacing:"-0.3px" }}>HealthBridge</span>
        </div>

        <div style={{ background:T.white, borderRadius:20, padding:"32px 36px", boxShadow:"0 4px 32px rgba(12,35,64,0.08)" }}>
          <Steps current={step} total={STEPS.length} />

          <div style={{ marginBottom:24 }}>
            <div style={{ fontSize:22, fontWeight:700, color:T.dark, letterSpacing:"-0.4px", marginBottom:6 }}>
              {currentStep.title}
            </div>
            <div style={{ fontSize:14, color:T.gray, lineHeight:1.6 }}>{currentStep.subtitle}</div>
          </div>

          {/* Doctor info pill */}
          <div style={{ background:T.navyLight, borderRadius:10, padding:"10px 14px", marginBottom:20, display:"flex", gap:10, alignItems:"center" }}>
            <div style={{ width:32, height:32, borderRadius:"50%", background:T.navy, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, flexShrink:0 }}>
              {(doctor?.fullName||"?").split(" ").map(w=>w[0]).slice(0,2).join("").toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize:13, fontWeight:600, color:T.navy }}>{doctor?.fullName}</div>
              <div style={{ fontSize:11, color:T.navyMid }}>Licence: {doctor?.licenseNumber}</div>
            </div>
          </div>

          {/* Step content */}
          {currentStep.content}

          {/* Error */}
          {error && (
            <div style={{ marginTop:16, background:T.urgentBg, border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:13, color:T.urgent }}>
              {error}
            </div>
          )}

          {/* Navigation */}
          <div style={{ display:"flex", gap:10, marginTop:24 }}>
            {step > 0 && (
              <button onClick={() => { setError(""); setStep(s=>s-1); }}
                style={{ flex:1, background:T.grayLight, color:T.dark, border:"none", borderRadius:12, padding:"13px", fontSize:14, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>
                ← Back
              </button>
            )}
            <button onClick={handleNext} disabled={saving}
              style={{ flex:2, background:saving?T.gray:T.navy, color:"#fff", border:"none", borderRadius:12, padding:"13px", fontSize:15, fontWeight:700, cursor:saving?"not-allowed":"pointer", fontFamily:"inherit", transition:"background 0.2s" }}>
              {saving ? "Saving…" : step === STEPS.length - 1 ? "Complete setup →" : "Continue →"}
            </button>
          </div>

          <div style={{ marginTop:16, fontSize:12, color:T.gray, textAlign:"center" }}>
            Step {step+1} of {STEPS.length} · You can update most details later from your profile
          </div>
        </div>

        <div style={{ marginTop:20, fontSize:12, color:T.gray, textAlign:"center", lineHeight:1.65 }}>
          Your account is {doctor?.underReview ? "under review" : "active"}. You can still set up your profile while we verify your licence.
        </div>
      </div>
    </div>
  );
}