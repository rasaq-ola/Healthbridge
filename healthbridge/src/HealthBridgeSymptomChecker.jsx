import { useState, useEffect, useRef, useCallback } from "react";
import BackButton from "./BackButton";

// ─── Design tokens ────────────────────────────────────────────────
const T = {
  green:      "#0A5C47",
  greenMid:   "#1D9E75",
  greenLight: "#E1F5EE",
  cream:      "#FAFAF7",
  dark:       "#111810",
  gray:       "#6B7280",
  grayLight:  "#F3F4F0",
  border:     "rgba(0,0,0,0.08)",
  urgent:     "#DC2626",
  urgentBg:   "#FEF2F2",
  moderate:   "#D97706",
  moderateBg: "#FFFBEB",
  low:        "#059669",
  lowBg:      "#ECFDF5",
};

  // ─── System prompt for the AI ─────────────────────────────────────
const SYSTEM_PROMPT = `You are a compassionate and knowledgeable medical triage assistant for HealthBridge, a health platform serving users in Nigeria and West Africa.

Your role:
- Gather symptoms conversationally, one or two follow-up questions at a time
- Ask about duration, severity (1-10), associated symptoms, medical history if relevant
- After gathering enough information (usually 3-5 exchanges), provide a structured assessment

When you have enough information, end your response with a JSON block in this exact format:
<triage>
{
  "urgency": "low" | "moderate" | "urgent",
  "summary": "One sentence summary of the likely issue",
  "conditions": ["Condition 1", "Condition 2"],
  "advice": "Clear, specific home care or next-step advice",
  "seeDoctor": true | false,
  "doctorType": "General Practitioner" | "Cardiologist" | etc (only if seeDoctor is true)
}
</triage>

Rules:
- ALWAYS include a medical disclaimer when giving any assessment
- For chest pain, difficulty breathing, severe bleeding, loss of consciousness — immediately flag as URGENT and recommend emergency services
- Never diagnose definitively — use language like "this could be", "symptoms suggest"
- Be warm, clear, and avoid medical jargon
- Keep responses concise (2-4 sentences before questions)
- Acknowledge the user's concern before asking follow-up questions`;

// ─── Quick-start symptom chips ────────────────────────────────────
const QUICK_STARTS = [
  "I have a headache and fever",
  "My stomach has been hurting",
  "I feel chest tightness",
  "I have a persistent cough",
  "I'm feeling very tired and weak",
  "I have a skin rash",
];

// ─── Helpers ──────────────────────────────────────────────────────
function parseTriageBlock(text) {
  const match = text.match(/<triage>([\s\S]*?)<\/triage>/);
  if (!match) return null;
  try { return JSON.parse(match[1].trim()); } catch { return null; }
}

function cleanText(text) {
  return text.replace(/<triage>[\s\S]*?<\/triage>/, "").trim();
}

function formatTime(date) {
  return date.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
}

// ─── Sub-components ───────────────────────────────────────────────

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "4px 2px" }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: 7, height: 7, borderRadius: "50%", background: T.greenMid,
          animation: "bounce 1.2s ease-in-out infinite",
          animationDelay: `${i * 0.2}s`,
        }} />
      ))}
    </div>
  );
}

function TriageCard({ triage }) {
  const cfg = {
    urgent:   { color: T.urgent,   bg: T.urgentBg,   border: "#FECACA", icon: "!", label: "Urgent" },
    moderate: { color: T.moderate, bg: T.moderateBg, border: "#FDE68A", icon: "~", label: "Moderate" },
    low:      { color: T.low,      bg: T.lowBg,      border: "#A7F3D0", icon: "✓", label: "Low urgency" },
  }[triage.urgency] || {};

  return (
    <div style={{ background: cfg.bg, border: `1.5px solid ${cfg.border}`, borderRadius: 16, padding: "20px 22px", marginTop: 8, display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: cfg.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, flexShrink: 0 }}>
          {cfg.icon}
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: cfg.color, textTransform: "uppercase", letterSpacing: "0.5px" }}>{cfg.label}</div>
          <div style={{ fontSize: 14, color: T.dark, fontWeight: 500, marginTop: 1 }}>{triage.summary}</div>
        </div>
      </div>

      {/* Possible conditions */}
      {triage.conditions?.length > 0 && (
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: T.gray, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 6 }}>Possible conditions</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {triage.conditions.map(c => (
              <span key={c} style={{ background: "#fff", border: `1px solid ${cfg.border}`, borderRadius: 20, padding: "3px 12px", fontSize: 13, color: T.dark }}>
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Advice */}
      {triage.advice && (
        <div style={{ background: "#fff", borderRadius: 10, padding: "12px 14px" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: T.gray, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Recommended action</div>
          <div style={{ fontSize: 14, color: T.dark, lineHeight: 1.6 }}>{triage.advice}</div>
        </div>
      )}

      {/* Doctor CTA */}
      {triage.seeDoctor && (
        <button
          onClick={() => window.location.href = "/doctors"}
          style={{ background: T.green, color: "#fff", border: "none", borderRadius: 10, padding: "11px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "inherit" }}
        >
          <DoctorIcon /> Find a {triage.doctorType || "doctor"} near you →
        </button>
      )}

      {/* Disclaimer */}
      <div style={{ fontSize: 11, color: T.gray, lineHeight: 1.5, borderTop: `1px solid ${cfg.border}`, paddingTop: 10 }}>
        This is AI-generated triage guidance, not a medical diagnosis. Always consult a qualified healthcare professional for personal medical advice.
      </div>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: isUser ? "flex-end" : "flex-start", gap: 6, marginBottom: 4 }}>
      {!isUser && (
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginLeft: 2 }}>
          <div style={{ width: 26, height: 26, background: T.green, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <PlusIcon />
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: T.green }}>HealthBridge AI</span>
        </div>
      )}
      <div style={{
        maxWidth: "80%",
        background: isUser ? T.green : "#fff",
        color: isUser ? "#fff" : T.dark,
        border: isUser ? "none" : `1px solid ${T.border}`,
        borderRadius: isUser ? "18px 18px 4px 18px" : "4px 18px 18px 18px",
        padding: "11px 16px",
        fontSize: 15,
        lineHeight: 1.65,
        wordBreak: "break-word",
      }}>
        {cleanText(msg.content)}
      </div>
      {msg.triage && <TriageCard triage={msg.triage} />}
      <span style={{ fontSize: 11, color: T.gray, marginRight: isUser ? 2 : 0, marginLeft: isUser ? 0 : 2 }}>
        {formatTime(msg.timestamp)}
      </span>
    </div>
  );
}

function EmptyState({ onQuickStart }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, padding: "40px 24px", textAlign: "center" }}>
      <div style={{ width: 72, height: 72, background: T.greenLight, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="15" stroke={T.green} strokeWidth="1.5"/>
          <path d="M10 16h12M16 10v12" stroke={T.green} strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: T.dark, letterSpacing: "-0.4px", margin: "0 0 10px" }}>
        How are you feeling?
      </h2>
      <p style={{ fontSize: 15, color: T.gray, lineHeight: 1.65, maxWidth: 360, margin: "0 0 32px" }}>
        Describe your symptoms and our AI will help assess your situation and guide your next step.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", maxWidth: 480 }}>
        {QUICK_STARTS.map(s => (
          <button key={s} onClick={() => onQuickStart(s)}
            style={{ background: "#fff", border: `1px solid ${T.border}`, borderRadius: 20, padding: "8px 16px", fontSize: 13, color: T.dark, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = T.greenMid; e.currentTarget.style.color = T.green; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.dark; }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────
export default function SymptomChecker() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sessionDone, setSessionDone] = useState(false);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = useCallback(async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    setInput("");
    setError(null);

    const userMsg = { role: "user", content: userText, timestamp: new Date() };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setLoading(true);

    // Build API history (role + content only)
    const apiHistory = nextMessages.map(m => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: apiHistory,
        }),
      });

      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      const rawContent = data.content?.map(b => b.text || "").join("") || "";
      const triage = parseTriageBlock(rawContent);

      const aiMsg = {
        role: "assistant",
        content: rawContent,
        triage,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMsg]);
      if (triage) setSessionDone(true);
    } catch (err) {
      setError("Something went wrong. Please try again.");
      // Remove the user message on failure so they can retry
      setMessages(messages);
    } finally {
      setLoading(false);
    }
  }, [input, messages, loading]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleReset = () => {
    setMessages([]);
    setSessionDone(false);
    setError(null);
    setInput("");
  };

  const autoResize = (e) => {
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  return (
    <div style={{ minHeight: "100vh", background: T.cream, fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif", display: "flex", flexDirection: "column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-6px); opacity: 1; }
        }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        textarea { resize: none; outline: none; }
        textarea::placeholder { color: #9CA3AF; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.12); border-radius: 2px; }
      `}</style>

      {/* ── Header ── */}
      <header style={{ background: "#fff", borderBottom: `1px solid ${T.border}`, padding: "0 24px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <a href="/" style={{ display: "flex", alignItems: "center", gap: 7, textDecoration: "none" }}>
            <div style={{ width: 30, height: 30, background: T.green, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 18, fontWeight: 300 }}>+</div>
            <span style={{ fontSize: 16, fontWeight: 600, color: T.dark, letterSpacing: "-0.3px" }}>HealthBridge</span>
          </a>
          <div style={{ width: 1, height: 20, background: T.border }} />
          <span style={{ fontSize: 14, color: T.gray, fontWeight: 500 }}>Symptom Checker</span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {messages.length > 0 && (
            <button onClick={handleReset}
              style={{ fontSize: 13, color: T.gray, background: "none", border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontFamily: "inherit" }}>
              New session
            </button>
          )}
          <a href="/doctors" style={{ fontSize: 13, background: T.green, color: "#fff", padding: "7px 16px", borderRadius: 8, textDecoration: "none", fontWeight: 600 }}>
            Find a doctor
          </a>
        </div>
        <BackButton />
      </header>

      {/* ── Chat area ── */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
        <div style={{ maxWidth: 720, width: "100%", margin: "0 auto", padding: "24px 20px", flex: 1, display: "flex", flexDirection: "column" }}>

          {messages.length === 0 ? (
            <EmptyState onQuickStart={(s) => { setInput(s); sendMessage(s); }} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ animation: "fadeSlideUp 0.3s ease" }}>
                  <Message msg={msg} />
                </div>
              ))}

              {loading && (
                <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                  <div style={{ width: 26, height: 26, background: T.green, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2 }}>
                    <PlusIcon />
                  </div>
                  <div style={{ background: "#fff", border: `1px solid ${T.border}`, borderRadius: "4px 18px 18px 18px", padding: "11px 16px" }}>
                    <TypingDots />
                  </div>
                </div>
              )}

              {error && (
                <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: T.urgent, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  {error}
                  <button onClick={() => setError(null)} style={{ background: "none", border: "none", color: T.urgent, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 600 }}>Dismiss</button>
                </div>
              )}

              {sessionDone && (
                <div style={{ background: T.greenLight, borderRadius: 12, padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 14, color: T.green, fontWeight: 500 }}>Assessment complete. Need more help?</span>
                  <button onClick={handleReset} style={{ background: T.green, color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                    Start new session
                  </button>
                </div>
              )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input bar ── */}
      <div style={{ background: "#fff", borderTop: `1px solid ${T.border}`, padding: "14px 20px", flexShrink: 0 }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end", background: T.grayLight, borderRadius: 16, padding: "10px 14px", border: `1.5px solid transparent`, transition: "border-color 0.2s" }}
            onFocusCapture={e => e.currentTarget.style.borderColor = T.greenMid}
            onBlurCapture={e => e.currentTarget.style.borderColor = "transparent"}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => { setInput(e.target.value); autoResize(e); }}
              onKeyDown={handleKeyDown}
              placeholder="Describe your symptoms… (e.g. I have a headache and fever since yesterday)"
              rows={1}
              disabled={loading || sessionDone}
              style={{ flex: 1, background: "transparent", border: "none", fontSize: 15, color: T.dark, fontFamily: "inherit", lineHeight: 1.55, maxHeight: 120, padding: 0 }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading || sessionDone}
              style={{ width: 38, height: 38, borderRadius: 10, background: (!input.trim() || loading || sessionDone) ? T.grayLight : T.green, border: "none", cursor: (!input.trim() || loading || sessionDone) ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background 0.2s" }}
            >
              <SendIcon active={!(!input.trim() || loading || sessionDone)} />
            </button>
          </div>
          <div style={{ fontSize: 11, color: T.gray, textAlign: "center", marginTop: 8, lineHeight: 1.5 }}>
            For emergencies, call <strong style={{ fontWeight: 600 }}>199</strong> (Nigeria Emergency) or go to your nearest A&amp;E. This tool does not replace a doctor.
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────
function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M4 7h6M7 4v6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  );
}

function DoctorIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="5" r="3" stroke="#fff" strokeWidth="1.3"/>
      <path d="M2 14c0-3.31 2.69-6 6-6s6 2.69 6 6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round"/>
    </svg>
  );
}

function SendIcon({ active }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M15.5 9L3 3l2.5 6L3 15l12.5-6z" fill={active ? "#fff" : "#9CA3AF"} />
    </svg>
  );
}