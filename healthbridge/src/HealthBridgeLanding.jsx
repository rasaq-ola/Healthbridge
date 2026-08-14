import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const NAV_LINKS = [
  { label: "Features", id: "features" },
  { label: "How it works", id: "how-it-works" },
  { label: "For doctors", id: "for-doctors" },
  { label: "Pricing", id: "pricing" },
];

const STATS = [
  { value: "50K+", label: "Active users" },
  { value: "800+", label: "Verified doctors" },
  { value: "4.9★", label: "App rating" },
  { value: "< 2min", label: "Avg. response time" },
];

const FEATURES = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="13" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M9 14h10M14 9v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    ),
    title: "Health education hub",
    desc: "Thousands of medically reviewed articles on conditions, drugs, prevention and wellness — searchable, readable, trustworthy.",
    color: "#0F6E56",
    bg: "#E1F5EE",
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect x="4" y="6" width="20" height="16" rx="3" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M9 13h4M9 17h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <circle cx="20" cy="10" r="3" fill="currentColor" opacity=".2" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M19.5 10h1M20 9.5v1" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
      </svg>
    ),
    title: "AI symptom checker",
    desc: "Describe how you feel in plain language. Our AI asks the right questions, triages urgency, and guides your next step.",
    color: "#534AB7",
    bg: "#EEEDFE",
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path d="M14 4C9.58 4 6 7.58 6 12c0 6.5 8 13 8 13s8-6.5 8-13c0-4.42-3.58-8-8-8z" stroke="currentColor" strokeWidth="1.5"/>
        <circle cx="14" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
      </svg>
    ),
    title: "Nearby doctor connect",
    desc: "Matched to verified doctors near you by location and specialty. Book teleconsult or in-person — in minutes, not days.",
    color: "#993C1D",
    bg: "#FAECE7",
  },
];

const HOW_STEPS = [
  { num: "01", title: "Describe your symptoms", desc: "Chat naturally with our AI. No forms, no jargon — just tell it how you feel." },
  { num: "02", title: "Get instant triage", desc: "The AI assesses urgency and suggests likely causes with clear, safe guidance." },
  { num: "03", title: "Connect to a doctor", desc: "If you need a professional, we match you to a verified nearby doctor instantly." },
  { num: "04", title: "Feel better, stay informed", desc: "Your health history lives in your profile. Track, learn, and stay ahead." },
];

const TESTIMONIALS = [
  { name: "Adaeze O.", role: "Lagos, user", text: "I used to google my symptoms and panic. HealthBridge gave me a calm, clear answer at midnight when I couldn't reach my doctor." },
  { name: "Dr. Emeka N.", role: "General Practitioner, Ibadan", text: "The platform sends me patients who are already informed. Consultations are faster and my schedule is full." },
  { name: "Tunde B.", role: "HR Manager, Abuja", text: "We rolled this out as a company wellness benefit. Our staff absences dropped 30% in the first quarter." },
];

const PLANS = [
  { name: "Free", price: "₦0", period: "/mo", features: ["Unlimited health articles", "3 AI checks per month", "Doctor directory access"], cta: "Get started", highlight: false },
  { name: "Premium", price: "₦3,500", period: "/mo", features: ["Unlimited AI symptom checks", "Full symptom history", "Priority doctor matching", "Family profiles (up to 5)"], cta: "Start free trial", highlight: true },
  { name: "Corporate", price: "Custom", period: "", features: ["Everything in Premium", "Employee dashboard", "Dedicated doctor pool", "Billing & analytics"], cta: "Contact us", highlight: false },
];

function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, inView];
}

function FadeIn({ children, delay = 0, style = {} }) {
  const [ref, inView] = useInView();
  return (
    <div ref={ref} style={{
      opacity: inView ? 1 : 0,
      transform: inView ? "translateY(0)" : "translateY(24px)",
      transition: `opacity 0.6s ease ${delay}s, transform 0.6s ease ${delay}s`,
      ...style
    }}>
      {children}
    </div>
  );
}

export default function HealthBridgeLanding() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  <button onClick={() => navigate("/signup")}>Get Started</button>

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const s = styles(scrolled);

  return (
    <div style={s.root}>
      {/* NAV */}
      <nav style={s.nav}>
        <div style={s.navInner}>
          <div style={s.logo}>
            <div style={s.logoMark}>+</div>
            <span style={s.logoText}>HealthBridge</span>
          </div>
          <div style={s.navLinks}>
            {NAV_LINKS.map(link => (
              <a key={link.id} href={`#${link.id}`} style={s.navLink}>
                {link.label}
              </a>
))}
          </div>
          <div style={s.navActions}>
            <button onClick={() => navigate("/login")} style={{ ...s.navSignin, border: "none", cursor: "pointer" }}>
              Sign in
            </button>
            <button onClick={() => navigate("/signup")} style={{ ...s.navCta, border: "none", cursor: "pointer" }}>
              Get started
            </button>
          </div>
          <button style={s.hamburger} onClick={() => setMenuOpen(o => !o)}>
            <span style={{ ...s.bar, transform: menuOpen ? "rotate(45deg) translate(4px, 4px)" : "none" }} />
            <span style={{ ...s.bar, opacity: menuOpen ? 0 : 1 }} />
            <span style={{ ...s.bar, transform: menuOpen ? "rotate(-45deg) translate(4px, -4px)" : "none" }} />
          </button>
        </div>
        {menuOpen && (
          <div style={s.mobileMenu}>
            {NAV_LINKS.map(link => (
              <a key={link.id} href={`#${link.id}`} style={s.mobileLink}>
                {link.label}
             </a>
))}
            <a href="#" style={s.mobileCta}>Get started free</a>
          </div>
        )}
      </nav>

      {/* HERO */}
      <section style={s.hero}>
        <div style={s.heroDecor} />
        <div style={s.heroDecor2} />
        <div style={s.container}>
          <div style={s.heroBadge}>
            <span style={s.heroBadgeDot} />
            Now live in Lagos & Ibadan
          </div>
          <h1 style={s.heroH1}>
            Your health,<br />
            <em style={s.heroEm}>understood.</em>
          </h1>
          <p style={s.heroSub}>
            HealthBridge gives you trusted health information, an AI that listens to your symptoms, and a direct line to verified doctors near you — all in one place.
          </p>
          <div style={s.heroCtas}>
            <button onClick={() => navigate("/signup")} style={{ ...s.ctaPrimary, border: "none", cursor: "pointer" }}>
              Check your symptoms
            </button>

            <button onClick={() => navigate("/signup")} style={{ ...s.ctaSecondary, border: "none", cursor: "pointer" }}>
              Find a doctor →
            </button>
          </div>
          <div style={s.heroDisclaimer}>
            Free to use · No medical jargon · Available 24/7
          </div>
        </div>
      </section>

      {/* STATS */}
      <section style={s.statsBar}>
        <div style={s.statsGrid}>
          {STATS.map((st, i) => (
            <FadeIn key={st.label} delay={i * 0.08}>
              <div style={s.statItem}>
                <div style={s.statValue}>{st.value}</div>
                <div style={s.statLabel}>{st.label}</div>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={s.section}>
        <div style={s.container}>
          <FadeIn>
            <div style={s.sectionLabel}>What we do</div>
            <h2 style={s.sectionH2}>Everything you need,<br />one trusted platform</h2>
          </FadeIn>
          <div style={s.featuresGrid}>
            {FEATURES.map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.1}>
                <div style={s.featureCard}>
                  <div style={{ ...s.featureIcon, color: f.color, background: f.bg }}>{f.icon}</div>
                  <h3 style={s.featureTitle}>{f.title}</h3>
                  <p style={s.featureDesc}>{f.desc}</p>
                  <a href="#" style={{ ...s.featureLink, color: f.color }}>Learn more →</a>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" style={s.sectionAlt}>
        <div style={s.container}>
          <FadeIn>
            <div style={s.sectionLabel}>How it works</div>
            <h2 style={s.sectionH2}>From symptom to solution<br />in minutes</h2>
          </FadeIn>
          <div style={s.stepsGrid}>
            {HOW_STEPS.map((step, i) => (
              <FadeIn key={step.num} delay={i * 0.1}>
                <div style={s.stepCard}>
                  <div style={s.stepNum}>{step.num}</div>
                  <h3 style={s.stepTitle}>{step.title}</h3>
                  <p style={s.stepDesc}>{step.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="for-doctors" style={s.section}>
        <div style={s.container}>
          <FadeIn>
            <div style={s.sectionLabel}>Trusted by real people</div>
            <h2 style={s.sectionH2}>What our users say</h2>
          </FadeIn>
          <div style={s.testimonialsGrid}>
            {TESTIMONIALS.map((t, i) => (
              <FadeIn key={t.name} delay={i * 0.1}>
                <div style={s.testimonialCard}>
                  <p style={s.testimonialText}>"{t.text}"</p>
                  <div style={s.testimonialAuthor}>
                    <div style={s.testimonialAvatar}>{t.name[0]}</div>
                    <div>
                      <div style={s.testimonialName}>{t.name}</div>
                      <div style={s.testimonialRole}>{t.role}</div>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" style={s.sectionAlt}>
        <div style={s.container}>
          <FadeIn>
            <div style={s.sectionLabel}>Pricing</div>
            <h2 style={s.sectionH2}>Simple, honest pricing</h2>
          </FadeIn>
          <div style={s.pricingGrid}>
            {PLANS.map((plan, i) => (
              <FadeIn key={plan.name} delay={i * 0.1}>
                <div style={plan.highlight ? s.planCardHL : s.planCard}>
                  {plan.highlight && <div style={s.planBadge}>Most popular</div>}
                  <div style={s.planName}>{plan.name}</div>
                  <div style={s.planPrice}>
                    {plan.price}<span style={s.planPeriod}>{plan.period}</span>
                  </div>
                  <ul style={s.planFeatures}>
                    {plan.features.map(f => (
                      <li key={f} style={s.planFeature}>
                        <span style={s.planCheck}>✓</span>{f}
                      </li>
                    ))}
                  </ul>
                  <a href="#" style={plan.highlight ? s.planCtaHL : s.planCta}>{plan.cta}</a>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section style={s.ctaBanner}>
        <div style={s.container}>
          <FadeIn>
            <h2 style={s.ctaBannerH}>Ready to take control of your health?</h2>
            <p style={s.ctaBannerSub}>Join thousands of Nigerians already using HealthBridge. It's free to start.</p>
            <a href="#" style={s.ctaBannerBtn}>Get started for free</a>
          </FadeIn>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={s.footer}>
        <div style={s.footerInner}>
          <div style={s.footerLogo}>
            <div style={s.logoMark}>+</div>
            <span style={s.logoText}>HealthBridge</span>
          </div>
          <div style={s.footerLinks}>
            {["About", "Privacy", "Terms", "Contact", "For doctors"].map(l => (
              <a key={l} href="#" style={s.footerLink}>{l}</a>
            ))}
          </div>
          <div style={s.footerDisclaimer}>
            HealthBridge provides health information and AI triage guidance. It is not a substitute for professional medical advice, diagnosis, or treatment.
          </div>
          <div style={s.footerCopy}>© 2026 HealthBridge. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}

function styles(scrolled) {
  const GREEN = "#0A5C47";
  const GREEN_LIGHT = "#E1F5EE";
  const GREEN_MID = "#1D9E75";
  const CREAM = "#FAFAF7";
  const DARK = "#111810";
  const GRAY = "#6B7280";

  return {
    root: { fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif", background: CREAM, color: DARK, margin: 0, padding: 0 },

    // NAV
    nav: { position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, background: scrolled ? "rgba(250,250,247,0.95)" : "transparent", backdropFilter: scrolled ? "blur(12px)" : "none", borderBottom: scrolled ? "1px solid rgba(0,0,0,0.06)" : "none", transition: "all 0.3s ease" },
    navInner: { maxWidth: 1200, margin: "0 auto", padding: "0 24px", height: 68, display: "flex", alignItems: "center", gap: 32 },
    logo: { display: "flex", alignItems: "center", gap: 8, textDecoration: "none" },
    logoMark: { width: 32, height: 32, background: GREEN, color: "#fff", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 300, lineHeight: 1 },
    logoText: { fontSize: 17, fontWeight: 600, color: DARK, letterSpacing: "-0.3px" },
    navLinks: { display: "flex", gap: 28, marginLeft: "auto" },
    navLink: { fontSize: 14, color: GRAY, textDecoration: "none", fontWeight: 450, transition: "color 0.2s" },
    navActions: { display: "flex", gap: 12, alignItems: "center" },
    navSignin: { fontSize: 14, color: DARK, textDecoration: "none", fontWeight: 500 },
    navCta: { fontSize: 14, background: GREEN, color: "#fff", padding: "8px 18px", borderRadius: 8, textDecoration: "none", fontWeight: 500, transition: "background 0.2s" },
    hamburger: { display: "none", flexDirection: "column", gap: 4, background: "none", border: "none", cursor: "pointer", padding: 4 },
    bar: { width: 22, height: 2, background: DARK, borderRadius: 2, transition: "all 0.25s" },
    mobileMenu: { background: CREAM, borderTop: "1px solid rgba(0,0,0,0.06)", padding: "16px 24px 24px", display: "flex", flexDirection: "column", gap: 16 },
    mobileLink: { fontSize: 16, color: DARK, textDecoration: "none", fontWeight: 500 },
    mobileCta: { fontSize: 15, background: GREEN, color: "#fff", padding: "12px 20px", borderRadius: 10, textDecoration: "none", fontWeight: 600, textAlign: "center", marginTop: 8 },

    // HERO
    hero: { paddingTop: 160, paddingBottom: 100, position: "relative", overflow: "hidden" },
    heroDecor: { position: "absolute", top: -120, right: -120, width: 500, height: 500, borderRadius: "50%", background: GREEN_LIGHT, opacity: 0.6 },
    heroDecor2: { position: "absolute", bottom: -60, left: -80, width: 300, height: 300, borderRadius: "50%", background: "#FEF9EE", opacity: 0.8 },
    container: { maxWidth: 1200, margin: "0 auto", padding: "0 24px", position: "relative" },
    heroBadge: { display: "inline-flex", alignItems: "center", gap: 7, background: GREEN_LIGHT, color: GREEN, fontSize: 13, fontWeight: 500, padding: "6px 14px", borderRadius: 20, marginBottom: 28 },
    heroBadgeDot: { width: 7, height: 7, borderRadius: "50%", background: GREEN_MID },
    heroH1: { fontSize: "clamp(46px, 7vw, 82px)", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-2px", margin: "0 0 24px", maxWidth: 680 },
    heroEm: { fontStyle: "italic", color: GREEN_MID, fontFamily: "'DM Serif Display', Georgia, serif" },
    heroSub: { fontSize: "clamp(16px, 2vw, 19px)", color: GRAY, lineHeight: 1.65, maxWidth: 540, margin: "0 0 36px" },
    heroCtas: { display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 },
    ctaPrimary: { background: GREEN, color: "#fff", padding: "14px 28px", borderRadius: 10, textDecoration: "none", fontWeight: 600, fontSize: 16, display: "inline-block" },
    ctaSecondary: { color: GREEN, padding: "14px 4px", textDecoration: "none", fontWeight: 600, fontSize: 16, display: "inline-flex", alignItems: "center" },
    heroDisclaimer: { fontSize: 13, color: "#9CA3AF", marginTop: 4 },

    // STATS
    statsBar: { borderTop: "1px solid rgba(0,0,0,0.06)", borderBottom: "1px solid rgba(0,0,0,0.06)", background: "#fff", padding: "40px 24px" },
    statsGrid: { maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 24 },
    statItem: { textAlign: "center" },
    statValue: { fontSize: 36, fontWeight: 700, color: GREEN, letterSpacing: "-1px" },
    statLabel: { fontSize: 14, color: GRAY, marginTop: 4 },

    // SECTIONS
    section: { padding: "100px 0" },
    sectionAlt: { padding: "100px 0", background: "#fff" },
    sectionLabel: { fontSize: 13, fontWeight: 600, color: GREEN_MID, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 12 },
    sectionH2: { fontSize: "clamp(32px, 4vw, 50px)", fontWeight: 700, letterSpacing: "-1.2px", lineHeight: 1.1, margin: "0 0 60px" },

    // FEATURES
    featuresGrid: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 28 },
    featureCard: { background: "#fff", border: "1px solid rgba(0,0,0,0.07)", borderRadius: 16, padding: 32, display: "flex", flexDirection: "column", gap: 16 },
    featureIcon: { width: 56, height: 56, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center" },
    featureTitle: { fontSize: 19, fontWeight: 600, margin: 0, letterSpacing: "-0.3px" },
    featureDesc: { fontSize: 15, color: GRAY, lineHeight: 1.65, margin: 0, flex: 1 },
    featureLink: { fontSize: 14, fontWeight: 600, textDecoration: "none" },

    // HOW IT WORKS
    stepsGrid: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 24 },
    stepCard: { display: "flex", flexDirection: "column", gap: 12 },
    stepNum: { fontSize: 36, fontWeight: 800, color: GREEN_LIGHT, letterSpacing: "-1px", lineHeight: 1 },
    stepTitle: { fontSize: 17, fontWeight: 600, margin: 0, letterSpacing: "-0.2px" },
    stepDesc: { fontSize: 14, color: GRAY, lineHeight: 1.65, margin: 0 },

    // TESTIMONIALS
    testimonialsGrid: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24 },
    testimonialCard: { background: CREAM, borderRadius: 16, padding: 28, display: "flex", flexDirection: "column", gap: 20 },
    testimonialText: { fontSize: 15, color: DARK, lineHeight: 1.7, margin: 0, fontStyle: "italic" },
    testimonialAuthor: { display: "flex", alignItems: "center", gap: 12 },
    testimonialAvatar: { width: 40, height: 40, borderRadius: "50%", background: GREEN, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 600 },
    testimonialName: { fontSize: 14, fontWeight: 600, color: DARK },
    testimonialRole: { fontSize: 12, color: GRAY },

    // PRICING
    pricingGrid: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24, alignItems: "start" },
    planCard: { background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 16, padding: 32, display: "flex", flexDirection: "column", gap: 20 },
    planCardHL: { background: GREEN, border: "none", borderRadius: 16, padding: 32, display: "flex", flexDirection: "column", gap: 20, position: "relative" },
    planBadge: { position: "absolute", top: -14, left: "50%", transform: "translateX(-50%)", background: "#FAEEDA", color: "#633806", fontSize: 12, fontWeight: 600, padding: "4px 14px", borderRadius: 20, whiteSpace: "nowrap" },
    planName: { fontSize: 15, fontWeight: 600, color: "inherit" },
    planPrice: { fontSize: 38, fontWeight: 800, letterSpacing: "-1.5px", color: "inherit" },
    planPeriod: { fontSize: 15, fontWeight: 400, opacity: 0.7 },
    planFeatures: { listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10, flex: 1 },
    planFeature: { fontSize: 14, display: "flex", gap: 8, alignItems: "flex-start", opacity: 0.85 },
    planCheck: { color: GREEN_MID, fontWeight: 700, flexShrink: 0 },
    planCta: { display: "block", textAlign: "center", padding: "12px", borderRadius: 10, border: `1.5px solid ${GREEN}`, color: GREEN, textDecoration: "none", fontWeight: 600, fontSize: 15 },
    planCtaHL: { display: "block", textAlign: "center", padding: "12px", borderRadius: 10, background: "#fff", color: GREEN, textDecoration: "none", fontWeight: 600, fontSize: 15 },

    // CTA BANNER
    ctaBanner: { background: GREEN, padding: "100px 0", textAlign: "center" },
    ctaBannerH: { fontSize: "clamp(28px, 4vw, 46px)", fontWeight: 700, color: "#fff", letterSpacing: "-1px", margin: "0 0 16px" },
    ctaBannerSub: { fontSize: 17, color: "rgba(255,255,255,0.75)", margin: "0 0 36px" },
    ctaBannerBtn: { background: "#fff", color: GREEN, padding: "14px 32px", borderRadius: 10, textDecoration: "none", fontWeight: 700, fontSize: 16, display: "inline-block" },

    // FOOTER
    footer: { background: DARK, padding: "48px 0" },
    footerInner: { maxWidth: 1200, margin: "0 auto", padding: "0 24px", display: "flex", flexDirection: "column", gap: 20 },
    footerLogo: { display: "flex", alignItems: "center", gap: 8 },
    footerLinks: { display: "flex", gap: 24, flexWrap: "wrap" },
    footerLink: { fontSize: 14, color: "rgba(255,255,255,0.5)", textDecoration: "none" },
    footerDisclaimer: { fontSize: 12, color: "rgba(255,255,255,0.3)", lineHeight: 1.6, maxWidth: 640 },
    footerCopy: { fontSize: 12, color: "rgba(255,255,255,0.3)" },
  };
}