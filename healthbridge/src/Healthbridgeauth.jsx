import { useState } from "react";

const GREEN      = "#0A5C47";
const GREEN_MID  = "#1D9E75";
const GREEN_LIGHT= "#E1F5EE";
const CREAM      = "#FAFAF7";
const DARK       = "#111810";
const GRAY       = "#6B7280";
const ERROR      = "#DC2626";
const AMBER      = "#D97706";
const AMBER_BG   = "#FFFBEB";

// ─── Shared components ────────────────────────────────────────────
function Logo() {
  return (
    <a href="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none" }}>
      <div style={{ width:32, height:32, background:GREEN, color:"#fff", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, fontWeight:300 }}>+</div>
      <span style={{ fontSize:17, fontWeight:600, color:DARK, letterSpacing:"-0.3px" }}>HealthBridge</span>
    </a>
  );
}

function InputField({ label, type="text", value, onChange, error, placeholder, hint, autoComplete }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      {label && <label style={{ fontSize:13, fontWeight:500, color:DARK }}>{label}</label>}
      <div style={{ position:"relative" }}>
        <input
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          style={{
            width:"100%", boxSizing:"border-box",
            padding: isPassword ? "11px 44px 11px 14px" : "11px 14px",
            borderRadius:10,
            border:`1.5px solid ${error ? ERROR : "rgba(0,0,0,0.12)"}`,
            fontSize:15, color:DARK, background:"#fff",
            outline:"none", transition:"border-color 0.2s",
            fontFamily:"inherit",
          }}
          onFocus={e => { if (!error) e.target.style.borderColor = GREEN_MID; }}
          onBlur={e  => { if (!error) e.target.style.borderColor = "rgba(0,0,0,0.12)"; }}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(s => !s)}
            style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:GRAY, fontSize:13, fontWeight:500, padding:0 }}>
            {show ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {error  && <span style={{ fontSize:12, color:ERROR }}>{error}</span>}
      {hint && !error && <span style={{ fontSize:12, color:GRAY }}>{hint}</span>}
    </div>
  );
}

// ─── PASSWORD STRENGTH — works for both patient and doctor ────────
function PasswordStrength({ password }) {
  if (!password) return null;
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score  = checks.filter(Boolean).length;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["#e5e7eb", ERROR, AMBER, "#10B981", GREEN_MID];
  const tips   = [
    !checks[0] && "8+ characters",
    !checks[1] && "uppercase letter",
    !checks[2] && "a number",
    !checks[3] && "special character",
  ].filter(Boolean);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <div style={{ display:"flex", gap:4 }}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{ flex:1, height:3, borderRadius:2, background:i<=score?colors[score]:"#e5e7eb", transition:"background 0.3s" }}/>
        ))}
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontSize:12, color:colors[score], fontWeight:500 }}>{labels[score]}</span>
        {tips.length > 0 && score < 4 && (
          <span style={{ fontSize:11, color:GRAY }}>Add: {tips.slice(0,2).join(", ")}</span>
        )}
      </div>
    </div>
  );
}

function SocialButton({ icon, label }) {
  return (
    <button type="button"
      style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:8, padding:"10px 16px", borderRadius:10, border:"1.5px solid rgba(0,0,0,0.1)", background:"#fff", fontSize:14, fontWeight:500, color:DARK, cursor:"pointer", transition:"background 0.2s", fontFamily:"inherit" }}
      onMouseEnter={e => e.currentTarget.style.background = CREAM}
      onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
      {icon}{label}
    </button>
  );
}

function Divider() {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:12 }}>
      <div style={{ flex:1, height:1, background:"rgba(0,0,0,0.08)" }}/>
      <span style={{ fontSize:13, color:GRAY }}>or</span>
      <div style={{ flex:1, height:1, background:"rgba(0,0,0,0.08)" }}/>
    </div>
  );
}

// ─── ROLE TOGGLE ──────────────────────────────────────────────────
function RoleToggle({ role, onChange, labels }) {
  return (
    <div style={{ display:"flex", background:CREAM, borderRadius:10, padding:4, gap:4 }}>
      {labels.map(r => (
        <button key={r.val} type="button" onClick={() => onChange(r.val)}
          style={{ flex:1, padding:"8px", borderRadius:8, border:"none", fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s",
            background: role===r.val ? "#fff"        : "transparent",
            color:      role===r.val ? DARK          : GRAY,
            boxShadow:  role===r.val ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
          }}>
          {r.label}
        </button>
      ))}
    </div>
  );
}

// ─── LOGIN FORM ───────────────────────────────────────────────────
function LoginForm({ onSwitch }) {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [role,     setRole]     = useState("user");
  const [errors,   setErrors]   = useState({});
  const [loading,  setLoading]  = useState(false);

  const validate = () => {
    const e = {};
    if (!email)                         e.email    = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) e.email  = "Enter a valid email";
    if (!password)                      e.password = "Password is required";
    return e;
  };

  const handleSubmit = async ev => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({}); setLoading(true);

    try {
      const res  = await fetch("/api/auth/login", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        credentials:"include",
        body: JSON.stringify({ email, password, role }),  // ← send selected role
      });
      const data = await res.json();

      if (!res.ok) {
        // FIX #18 — specific message for wrong role
        if (res.status === 403 && data.correctRole) {
          setErrors({
            role: `This email is registered as a ${data.correctRole}. Please select "${data.correctRole === "doctor" ? "Doctor" : "Patient / User"}" above.`
          });
        } else {
          setErrors({ password: data.error || "Invalid email or password." });
        }
        return;
      }

      // Save everything to localStorage
      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("userRole",    data.user.role);
      localStorage.setItem("user",        JSON.stringify(data.user));

      // Redirect based on server-returned role
      window.location.href = data.user.role === "doctor" ? "/doctor/dashboard" : "/dashboard";

    } catch {
      setErrors({ password: "Cannot reach server. Is your backend running?" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display:"flex", flexDirection:"column", gap:18 }}>
      <div style={{ display:"flex", gap:10 }}>
        <SocialButton icon={<GoogleIcon/>} label="Google"/>
        <SocialButton icon={<AppleIcon/>}  label="Apple"/>
      </div>
      <Divider/>

      {/* Role selector */}
      <div>
        <div style={{ fontSize:13, fontWeight:500, color:DARK, marginBottom:8 }}>Signing in as</div>
        <RoleToggle
          role={role}
          onChange={r => { setRole(r); setErrors({}); }}
          labels={[{ val:"user", label:"Patient / User" }, { val:"doctor", label:"Doctor" }]}
        />
        {errors.role && (
          <div style={{ marginTop:8, background:AMBER_BG, border:`1px solid ${AMBER}44`, borderRadius:8, padding:"8px 12px", fontSize:13, color:AMBER }}>
            ⚠ {errors.role}
          </div>
        )}
      </div>

      <InputField
        label="Email address" type="email" value={email}
        onChange={v => { setEmail(v); setErrors(er => ({ ...er, email:"" })); }}
        placeholder="you@example.com" error={errors.email} autoComplete="email"
      />

      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <label style={{ fontSize:13, fontWeight:500, color:DARK }}>Password</label>
          <a href="#" style={{ fontSize:13, color:GREEN_MID, textDecoration:"none", fontWeight:500 }}>Forgot password?</a>
        </div>
        <InputField
          type="password" value={password}
          onChange={v => { setPassword(v); setErrors(er => ({ ...er, password:"" })); }}
          placeholder="Your password" error={errors.password} autoComplete="current-password"
        />
      </div>

      <button type="submit" disabled={loading}
        style={{ background:loading?"#9CA3AF":GREEN, color:"#fff", border:"none", borderRadius:10, padding:"13px", fontSize:15, fontWeight:600, cursor:loading?"not-allowed":"pointer", fontFamily:"inherit" }}>
        {loading ? "Signing in…" : `Sign in as ${role === "doctor" ? "Doctor" : "Patient"}`}
      </button>

      <div style={{ textAlign:"center", fontSize:14, color:GRAY }}>
        Don't have an account?{" "}
        <button type="button" onClick={onSwitch}
          style={{ color:GREEN_MID, fontWeight:600, background:"none", border:"none", cursor:"pointer", fontSize:14, padding:0, fontFamily:"inherit" }}>
          Create one
        </button>
      </div>
    </form>
  );
}

// ─── SIGNUP FORM ──────────────────────────────────────────────────
function SignupForm({ onSwitch }) {
  const [form,    setForm]    = useState({ fullName:"", email:"", password:"", confirm:"", role:"user", licence:"" });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [agreed,  setAgreed]  = useState(false);

  const set = k => v => { setForm(f => ({ ...f, [k]:v })); setErrors(e => ({ ...e, [k]:"" })); };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim())            e.fullName = "Full name is required";
    else if (form.role==="doctor" && form.fullName.trim().split(" ").length < 2)
                                           e.fullName = "Please enter your full name as it appears on your National ID";
    if (!form.email)                       e.email    = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password)                    e.password = "Password is required";
    else if (form.password.length < 8)    e.password = "Must be at least 8 characters";
    if (!form.confirm)                     e.confirm  = "Please confirm your password";
    else if (form.confirm !== form.password) e.confirm = "Passwords don't match";
    if (form.role==="doctor" && !form.licence?.trim()) e.licence = "Licence number is required for doctors";
    if (!agreed)                           e.agreed   = "You must accept the terms";
    return e;
  };

  const handleSubmit = async ev => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({}); setLoading(true);

    try {
      const res  = await fetch("/api/auth/register", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          fullName:      form.fullName.trim(),
          email:         form.email,
          password:      form.password,
          role:          form.role,
          licenseNumber: form.licence || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        // Handle specific errors
        if (data.error?.includes("licence") || data.error?.includes("license")) {
          setErrors({ licence: data.error });
        } else if (data.error?.includes("Email")) {
          setErrors({ email: data.error });
        } else {
          setErrors({ email: data.error || "Registration failed" });
        }
        return;
      }

      // Save user to localStorage on signup too
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      setSuccess(true);

    } catch {
      setErrors({ email: "Cannot reach server. Is your backend running?" });
    } finally {
      setLoading(false);
    }
  };

  // ── Success screen — different for doctor vs patient ──
  if (success) return (
    <div style={{ textAlign:"center", padding:"40px 0" }}>
      <div style={{ width:64, height:64, background:form.role==="doctor"?AMBER_BG:GREEN_LIGHT, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px" }}>
        {form.role === "doctor"
          ? <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="12" stroke={AMBER} strokeWidth="2"/><path d="M14 8v6M10 12h8" stroke={AMBER} strokeWidth="2" strokeLinecap="round"/></svg>
          : <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><path d="M6 14l6 6 10-12" stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        }
      </div>

      {form.role === "doctor" ? (
        <>
          <div style={{ fontSize:20, fontWeight:700, marginBottom:8, color:DARK }}>Registration received!</div>
          <div style={{ fontSize:14, color:GRAY, lineHeight:1.65, maxWidth:320, margin:"0 auto 16px" }}>
            Your application as a doctor is <strong style={{ color:DARK }}>under review</strong>. We will verify your licence number and send an email to <strong style={{ color:DARK }}>{form.email}</strong> once approved or rejected.
          </div>
          <div style={{ background:AMBER_BG, border:`1px solid ${AMBER}44`, borderRadius:10, padding:"12px 16px", fontSize:13, color:AMBER, marginBottom:24, maxWidth:320, margin:"0 auto 20px", lineHeight:1.6 }}>
            ⏳ Review typically takes 24–48 hours. Please do not create another account.
          </div>
          <button onClick={onSwitch} style={greenBtn}>Go to login</button>
        </>
      ) : (
        <>
          <div style={{ fontSize:20, fontWeight:700, marginBottom:8, color:DARK }}>Account created!</div>
          <div style={{ fontSize:14, color:GRAY, marginBottom:20, lineHeight:1.65 }}>
            Welcome to HealthBridge. Sign in to access your dashboard.
          </div>
          <button onClick={onSwitch} style={greenBtn}>Sign in now</button>
        </>
      )}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display:"flex", flexDirection:"column", gap:18 }}>
      <div style={{ display:"flex", gap:10 }}>
        <SocialButton icon={<GoogleIcon/>} label="Google"/>
        <SocialButton icon={<AppleIcon/>}  label="Apple"/>
      </div>
      <Divider/>

      {/* Role toggle */}
      <div>
        <div style={{ fontSize:13, fontWeight:500, color:DARK, marginBottom:8 }}>I am registering as</div>
        <RoleToggle
          role={form.role}
          onChange={r => setForm(f => ({ ...f, role:r }))}
          labels={[{ val:"user", label:"I'm a patient" }, { val:"doctor", label:"I'm a doctor" }]}
        />
      </div>

      {/* Full name — note for doctors */}
      <div>
        <InputField
          label="Full name" value={form.fullName} onChange={set("fullName")}
          placeholder={form.role==="doctor"?"As it appears on your National ID":"Your full name"}
          error={errors.fullName}
          hint={form.role==="doctor"?"Must match your National ID and medical licence exactly":""}
        />
      </div>

      <InputField
        label="Email address" type="email" value={form.email}
        onChange={set("email")} placeholder="you@example.com" error={errors.email}
        autoComplete="email"
      />

      {/* FIX #17 — doctor licence field with duplicate licence error */}
      {form.role === "doctor" && (
        <InputField
          label="Medical licence number" value={form.licence||""}
          onChange={v => setForm(f => ({ ...f, licence:v }))}
          placeholder="NMC-XXXX-XXXX"
          error={errors.licence}
          hint="Each licence number can only be registered once. We will verify this before activating your account."
        />
      )}

      {/* Password with strength meter */}
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        <InputField
          label="Password" type="password" value={form.password}
          onChange={set("password")} placeholder="Min. 8 characters"
          error={errors.password} autoComplete="new-password"
        />
        {/* FIX #17 — password strength for BOTH roles */}
        <PasswordStrength password={form.password}/>
      </div>

      <InputField
        label="Confirm password" type="password" value={form.confirm}
        onChange={set("confirm")} placeholder="Re-enter password"
        error={errors.confirm} autoComplete="new-password"
      />

      {/* Terms */}
      <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
        <label style={{ display:"flex", gap:10, alignItems:"flex-start", cursor:"pointer" }}>
          <input type="checkbox" checked={agreed} onChange={e => { setAgreed(e.target.checked); setErrors(er => ({ ...er, agreed:"" })); }}
            style={{ marginTop:2, accentColor:GREEN, width:16, height:16, flexShrink:0 }}/>
          <span style={{ fontSize:13, color:GRAY, lineHeight:1.5 }}>
            I agree to the{" "}
            <a href="#" style={{ color:GREEN_MID, textDecoration:"none", fontWeight:500 }}>Terms of Service</a>{" "}and{" "}
            <a href="#" style={{ color:GREEN_MID, textDecoration:"none", fontWeight:500 }}>Privacy Policy</a>
          </span>
        </label>
        {errors.agreed && <span style={{ fontSize:12, color:ERROR, paddingLeft:26 }}>{errors.agreed}</span>}
      </div>

      <button type="submit" disabled={loading}
        style={{ ...greenBtn, opacity:loading?0.7:1, cursor:loading?"not-allowed":"pointer" }}>
        {loading ? "Creating account…" : "Create account"}
      </button>

      <div style={{ textAlign:"center", fontSize:14, color:GRAY }}>
        Already have an account?{" "}
        <button type="button" onClick={onSwitch}
          style={{ color:GREEN_MID, fontWeight:600, background:"none", border:"none", cursor:"pointer", fontSize:14, padding:0, fontFamily:"inherit" }}>
          Sign in
        </button>
      </div>
    </form>
  );
}

const greenBtn = { background:GREEN, color:"#fff", border:"none", borderRadius:10, padding:"13px", fontSize:15, fontWeight:600, cursor:"pointer", transition:"background 0.2s", fontFamily:"inherit", width:"100%", display:"block" };

// ─── MAIN AUTH PAGE ───────────────────────────────────────────────
export default function AuthPage({ initialMode = "login" }) {
  const [mode, setMode] = useState(initialMode);
  const isLogin = mode === "login";

  return (
    <div style={{ minHeight:"100vh", background:CREAM, fontFamily:"'DM Sans','Helvetica Neue',sans-serif", display:"flex", flexDirection:"column" }}>

      {/* Top nav */}
      <div style={{ padding:"20px 32px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <Logo/>
        <a href="/" style={{ fontSize:14, color:GRAY, textDecoration:"none", fontWeight:500 }}>← Back to home</a>
      </div>

      <div style={{ flex:1, display:"flex", minHeight:0 }}>

        {/* Left panel */}
        <div style={{ display:"none", flex:1, background:GREEN, padding:"60px 56px", flexDirection:"column", justifyContent:"space-between", position:"relative", overflow:"hidden", minWidth:0 }} className="auth-left">
          <div style={{ position:"absolute", top:-80, right:-80, width:320, height:320, borderRadius:"50%", background:"rgba(255,255,255,0.06)" }}/>
          <div style={{ position:"absolute", bottom:-60, left:-60, width:240, height:240, borderRadius:"50%", background:"rgba(255,255,255,0.04)" }}/>
          <div style={{ position:"relative" }}>
            <div style={{ fontSize:13, fontWeight:600, color:"rgba(255,255,255,0.5)", letterSpacing:"1px", textTransform:"uppercase", marginBottom:32 }}>
              {isLogin ? "Welcome back" : "Join HealthBridge"}
            </div>
            <h2 style={{ fontSize:38, fontWeight:700, color:"#fff", letterSpacing:"-1px", lineHeight:1.15, margin:"0 0 20px" }}>
              {isLogin ? "Good to see\nyou again." : "Health knowledge\nstarts here."}
            </h2>
            <p style={{ fontSize:16, color:"rgba(255,255,255,0.65)", lineHeight:1.65, margin:0, maxWidth:340 }}>
              {isLogin
                ? "Sign in to access your health profile, symptom history, and connected doctors."
                : "Create a free account to access trusted health information and AI-powered symptom guidance."}
            </p>
          </div>
          {/* Testimonial */}
          <div style={{ position:"relative", background:"rgba(255,255,255,0.1)", borderRadius:16, padding:"24px 28px" }}>
            <p style={{ fontSize:15, color:"rgba(255,255,255,0.9)", fontStyle:"italic", lineHeight:1.65, margin:"0 0 16px" }}>
              "HealthBridge helped me understand my diagnosis before my appointment. I felt confident asking the right questions."
            </p>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ width:36, height:36, borderRadius:"50%", background:"rgba(255,255,255,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, fontWeight:600, color:"#fff" }}>C</div>
              <div>
                <div style={{ fontSize:13, fontWeight:600, color:"#fff" }}>Chisom A.</div>
                <div style={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>Lagos, Nigeria</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right panel — form */}
        <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", padding:"32px 24px" }}>
          <div style={{ width:"100%", maxWidth:420 }}>
            {/* Mode switcher */}
            <div style={{ display:"flex", background:"rgba(0,0,0,0.05)", borderRadius:12, padding:4, marginBottom:32 }}>
              {[{ val:"login", label:"Sign in" }, { val:"signup", label:"Create account" }].map(m => (
                <button key={m.val} type="button" onClick={() => setMode(m.val)}
                  style={{ flex:1, padding:"9px", borderRadius:9, border:"none", fontSize:14, fontWeight:500, cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s",
                    background: mode===m.val ? "#fff"       : "transparent",
                    color:      mode===m.val ? DARK         : GRAY,
                    boxShadow:  mode===m.val ? "0 1px 4px rgba(0,0,0,0.1)" : "none",
                  }}>
                  {m.label}
                </button>
              ))}
            </div>

            <div style={{ marginBottom:28 }}>
              <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:"-0.5px", margin:"0 0 6px", color:DARK }}>
                {isLogin ? "Welcome back" : "Create your account"}
              </h1>
              <p style={{ fontSize:14, color:GRAY, margin:0 }}>
                {isLogin ? "Sign in to your HealthBridge account." : "Free forever. No credit card required."}
              </p>
            </div>

            {isLogin
              ? <LoginForm  onSwitch={() => setMode("signup")}/>
              : <SignupForm onSwitch={() => setMode("login")} />
            }
          </div>
        </div>
      </div>

      <style>{`
        @media(min-width:768px){ .auth-left{ display:flex !important; } }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        *{ box-sizing:border-box; }
        input::placeholder{ color:#9CA3AF; }
      `}</style>
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────
function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M15.68 8.18c0-.57-.05-1.11-.14-1.64H8v3.1h4.3a3.67 3.67 0 01-1.59 2.41v2h2.57c1.5-1.38 2.4-3.42 2.4-5.87z" fill="#4285F4"/>
      <path d="M8 16c2.16 0 3.97-.72 5.29-1.94l-2.57-2c-.71.48-1.63.76-2.72.76-2.09 0-3.86-1.41-4.49-3.31H.85v2.06A8 8 0 008 16z" fill="#34A853"/>
      <path d="M3.51 9.51A4.82 4.82 0 013.26 8c0-.53.09-1.04.25-1.51V4.43H.85A8 8 0 000 8c0 1.29.31 2.51.85 3.57l2.66-2.06z" fill="#FBBC05"/>
      <path d="M8 3.18c1.18 0 2.23.41 3.06 1.2l2.29-2.29A8 8 0 00.85 4.43L3.51 6.5C4.14 4.59 5.91 3.18 8 3.18z" fill="#EA4335"/>
    </svg>
  );
}
function AppleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M11.18 0c.07.9-.26 1.8-.76 2.45-.52.67-1.36 1.18-2.2 1.12-.09-.87.3-1.76.8-2.38C9.55.54 10.43.05 11.18 0zM14 10.7c-.38.87-.56 1.26-1.05 2.03-.68 1.04-1.64 2.34-2.83 2.35-.98.01-1.23-.64-2.56-.63-1.33.01-1.6.64-2.59.63-1.19-.01-2.1-1.2-2.78-2.24C.2 10.7-.18 7.85.87 6.33c.74-1.1 1.9-1.74 3-1.74 1.12 0 1.82.64 2.74.64.9 0 1.44-.64 2.74-.64.98 0 2.02.53 2.76 1.45C9.38 7.22 9.7 10.22 11 10.7H14z"/>
    </svg>
  );
}