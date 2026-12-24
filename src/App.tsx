import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
import { ArrowDown, ArrowUpRight, Plus, Menu, X, Sparkles, ShieldCheck, Mail, Lock, UserRound, Eye, EyeOff, MessageCircle, Send, Bot } from "lucide-react";

const treatments = [
  { number: "01", title: "Preventive care", text: "Examinations, professional cleaning and everyday gum-health guidance." },
  { number: "02", title: "Restorative dentistry", text: "A considered approach to repairing teeth and restoring function." },
  { number: "03", title: "Cosmetic dentistry", text: "Explore whitening, veneers and smile-planning options with your dentist." },
  { number: "04", title: "Dental implants", text: "Assessment and planning for replacing missing teeth." },
  { number: "05", title: "Orthodontics", text: "Discuss options for tooth alignment and bite concerns." },
  { number: "06", title: "Children’s dentistry", text: "Age-appropriate visits, prevention and oral-health guidance." },
];

const faqs = [
  ["What happens at a first appointment?", "A first visit is a chance to explain your concerns, discuss your dental history and understand what an examination may involve. The clinic should confirm its exact appointment process before this page goes live."],
  ["How do I know which treatment I need?", "You do not need to choose a treatment before speaking with a dentist. Suitability depends on an individual assessment and a discussion of the available options."],
  ["Can I ask about costs before treatment?", "Ask the clinic for a clear estimate and an explanation of what is included before agreeing to treatment. Pricing has not yet been supplied for this website."],
];

function useReveal() {
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -45px 0px" });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
}

function Brand() {
  return <a className="brand" href="#top" aria-label="Dr. Omar Dental Practice">
    <span className="brand-mark">o<span>.</span></span>
    <span className="brand-name">DR. OMAR <small>DENTAL PRACTICE</small></span>
  </a>;
}


type AssistantMessage = { role: "user" | "assistant"; content: string };

function DentalAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<AssistantMessage[]>([
    { role: "assistant", content: "Hello. I can help with general dental questions and explain the services listed on this website. What would you like to know?" },
  ]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || sending) return;
    const nextMessages: AssistantMessage[] = [...messages, { role: "user", content: question }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setSending(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("dental-assistant", {
        body: { messages: nextMessages.slice(-10) },
      });
      if (invokeError) throw invokeError;
      if (typeof data?.reply !== "string") throw new Error(data?.error || "The assistant could not reply.");
      setMessages((current) => [...current, { role: "assistant", content: data.reply }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The assistant is unavailable right now.");
    } finally {
      setSending(false);
    }
  }

  return <div className="dental-ai">
    {open && <section className="dental-ai-panel" aria-label="Dental information assistant">
      <header className="dental-ai-header">
        <span className="dental-ai-avatar"><Bot size={18}/></span>
        <div><b>Dental assistant</b><small>Powered by NVIDIA AI</small></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant"><X size={18}/></button>
      </header>
      <div className="dental-ai-messages" aria-live="polite">
        {messages.map((message, index) => <div className={`dental-ai-message ${message.role}`} key={index}>{message.content}</div>)}
        {sending && <div className="dental-ai-message assistant ai-typing">Thinking…</div>}
        {error && <p className="dental-ai-error" role="alert">{error}</p>}
      </div>
      <form className="dental-ai-compose" onSubmit={sendMessage}>
        <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask a dental question…" maxLength={1200} aria-label="Your question" disabled={sending}/>
        <button type="submit" aria-label="Send question" disabled={sending || !input.trim()}><Send size={17}/></button>
      </form>
      <p className="dental-ai-disclaimer">General information only — not a diagnosis or a substitute for a dentist.</p>
    </section>}
    <button className="dental-ai-launch" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close dental assistant" : "Open dental assistant"}>
      {open ? <X size={20}/> : <MessageCircle size={20}/>}<span>{open ? "Close" : "Ask the assistant"}</span>
    </button>
  </div>;
}

type AuthMode = "signup" | "signin";

function AuthScreen({ mode, onModeChange, onClose }: { mode: AuthMode; onModeChange: (mode: AuthMode) => void; onClose: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const isSignup = mode === "signup";

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      if (data.session?.user.email) setUserEmail(data.session.user.email);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUserEmail(session?.user.email ?? null);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    try {
      if (isSignup) {
        const name = String(form.get("name") ?? "").trim();
        const { data, error: authError } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name }, emailRedirectTo: window.location.origin },
        });
        if (authError) throw authError;
        if (data.session?.user.email) {
          setUserEmail(data.session.user.email);
          setNotice("Your patient account has been created.");
        } else {
          setNotice("Registration received. Check your email for the confirmation link before signing in.");
        }
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        setUserEmail(data.user.email ?? email);
        setNotice("You are signed in.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  }

  async function handleSignOut() {
    setError("");
    setNotice("");
    setLoading(true);
    const { error: authError } = await supabase.auth.signOut();
    if (authError) setError(authError.message);
    else setNotice("You have been signed out.");
    setUserEmail(null);
    setLoading(false);
  }

  return <main className={`auth-screen ${isSignup ? "auth-signup" : "auth-signin"}`}>
    <button className="auth-close" onClick={onClose} aria-label="Return to the clinic website"><X size={18}/></button>
    <div className="auth-shell">
      <section className="auth-welcome">
        <div className="auth-welcome-top"><span className="auth-monogram">o<span>.</span></span><span>DR. OMAR · PATIENT SPACE</span></div>
        <div className="auth-welcome-copy">
          <span className="auth-eyebrow"><i/> YOUR CARE, IN ONE PLACE</span>
          <h1>{isSignup ? <>A better way<br/>to care for<br/><em>your smile.</em></> : <>Good to<br/>see you<br/><em>again.</em></>}</h1>
          <p>{isSignup ? "Create your patient space to keep your details and clinic visits together." : "Sign in to continue to your patient space and manage your clinic details."}</p>
        </div>
        <div className="auth-switch">
          <span>{isSignup ? "Already have an account?" : "New to the clinic?"}</span>
          <button onClick={() => { onModeChange(isSignup ? "signin" : "signup"); setNotice(""); setError(""); }}>{isSignup ? "Sign in" : "Create an account"} <ArrowUpRight size={15}/></button>
        </div>
        <div className="auth-decoration" aria-hidden="true"><span>O</span><i/><b>01 — PERSONAL CARE</b></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-heading"><span className="auth-eyebrow">{userEmail ? "PATIENT ACCOUNT" : isSignup ? "GET STARTED" : "WELCOME BACK"}</span><h2>{userEmail ? "You're signed in" : isSignup ? "Create your account" : "Sign in to your account"}</h2><p>{userEmail ? "Your patient account is connected." : isSignup ? "A few details to get your patient space started." : "Enter your details to access your patient space."}</p></div>
        {userEmail ? <div className="auth-form">
          <p className="auth-notice" role="status">Signed in as <strong>{userEmail}</strong>.</p>
          <button className="auth-submit" type="button" onClick={handleSignOut} disabled={loading}>{loading ? "Signing out…" : "Sign out"} <ArrowUpRight size={17}/></button>
        </div> : <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && <label><span>FULL NAME</span><div className="auth-input"><UserRound size={17}/><input name="name" type="text" placeholder="Your full name" autoComplete="name" required/></div></label>}
          <label><span>EMAIL ADDRESS</span><div className="auth-input"><Mail size={17}/><input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></div></label>
          <label><span>PASSWORD</span><div className="auth-input"><Lock size={17}/><input name="password" type={showPassword ? "text" : "password"} placeholder="At least 8 characters" autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} required/><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
          {isSignup && <label className="auth-consent"><input type="checkbox" required/><span>I agree to the clinic's privacy policy and terms.</span></label>}
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Please wait…" : isSignup ? "Create account" : "Sign in"} <ArrowUpRight size={17}/></button>
          {notice && <p className="auth-notice" role="status">{notice}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
        </form>}
        {error && userEmail && <p className="auth-error" role="alert">{error}</p>}
        {notice && userEmail && <p className="auth-notice" role="status">{notice}</p>}
        <div className="auth-form-footer"><ShieldCheck size={15}/><span>Account access is protected by Supabase authentication. Email confirmation may be required.</span></div>
      </section>
    </div>
    <div className="auth-bottom"><span>DR. OMAR DENTAL PRACTICE</span><button onClick={onClose}>BACK TO WEBSITE <ArrowUpRight size={13}/></button></div>
  </main>;
}

export default function App() {
  useReveal();
  const [menuOpen, setMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const closeMenu = () => setMenuOpen(false);

  if (authMode) return <AuthScreen mode={authMode} onModeChange={setAuthMode} onClose={() => setAuthMode(null)} />;

  return <div className="site-shell" id="top">
    <header className="topbar">
      <Brand />
      <nav className={menuOpen ? "nav nav-open" : "nav"} aria-label="Main navigation">
        <a href="#philosophy" onClick={closeMenu}>Philosophy</a>
        <a href="#care" onClick={closeMenu}>Dental care</a>
        <a href="#experience" onClick={closeMenu}>Your visit</a>
        <a href="#questions" onClick={closeMenu}>Questions</a>
      </nav>
      <button className="nav-cta" type="button" onClick={() => setAuthMode("signup")}>Sign up <ArrowUpRight size={14}/></button>
      <button className="mobile-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <main>
      <section className="hero">
        <div className="hero-image-wrap">
          <img className="hero-image" src="https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=2400&q=90" alt="Modern dental treatment room" />
          <div className="hero-shade"/><div className="hero-tooth" aria-hidden="true"><div className="tooth-shine"/><span>+</span><i/></div>
        </div>
        <div className="hero-topline"><span>DR. OMAR DENTAL PRACTICE</span><span>THOUGHTFUL CARE · CLEAR CONVERSATIONS</span></div>
        <div className="hero-copy">
          <p className="hero-kicker"><span className="kicker-dot"/> A MORE HUMAN APPROACH TO DENTAL CARE</p>
          <h1>Feel good<br/>about your <em>smile.</em></h1>
          <div className="hero-bottom">
            <p>Care should feel clear, considered and personal. Start with a conversation, understand your options, and move forward at your own pace.</p>
            <a className="hero-scroll" href="#philosophy"><span>SCROLL TO EXPLORE</span><ArrowDown size={16}/></a>
          </div>
        </div>
        <div className="hero-glass">
          <Sparkles size={16}/>
          <span><b>Care, without the guesswork.</b><small>A calmer way to approach your dental health.</small></span>
          <ArrowUpRight size={17}/>
        </div>
        <div className="hero-index">01 <i/> 05</div>
      </section>

      <section className="intro section-pad" id="philosophy">
        <div className="eyebrow" data-reveal><span>01</span><i/> THE PHILOSOPHY</div>
        <div className="intro-layout">
          <h2 data-reveal>Good care<br/>begins with<br/><em>being heard.</em></h2>
          <div className="intro-text" data-reveal>
            <p className="intro-lead">Your concerns deserve time. Your questions deserve clear answers. And your care should make sense to you.</p>
            <p>Whether you are visiting for a routine check-up or exploring a treatment, the first step is understanding what matters to you. No pressure to know all the answers before you arrive.</p>
            <a className="text-link" href="#experience">A little about your first visit <ArrowUpRight size={16}/></a>
          </div>
        </div>
        <div className="editorial-image" data-reveal>
          <img src="https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=2000&q=88" alt="Dental equipment prepared for a patient" />
          <div className="image-caption"><span>THE DETAILS MATTER</span><b>Thoughtful at every step.</b></div>
        </div>
      </section>

      <section className="care-section section-pad" id="care">
        <div className="eyebrow" data-reveal><span>02</span><i/> AREAS OF DENTAL CARE</div>
        <div className="care-intro" data-reveal><h2>Whatever brings<br/>you <em>in.</em></h2><p>You do not need to know the name of a procedure. Start with what you would like help with, and discuss the appropriate options with your dentist.</p></div>
        <div className="treatment-list">
          {treatments.map((item) => <article className="treatment" key={item.number} data-reveal>
            <span className="treatment-number">{item.number}</span><h3>{item.title}</h3><p>{item.text}</p><a href="#contact" aria-label={"Ask the clinic about " + item.title}><ArrowUpRight size={20}/></a>
          </article>)}
        </div>
        <p className="disclaimer">Initial treatment overview. The clinic must confirm its current services before publication.</p>
      </section>

      <section className="manifesto">
        <div className="manifesto-image"><img src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1800&q=88" alt="Bright and welcoming dental clinic interior"/></div>
        <div className="manifesto-content">
          <span className="eyebrow light" data-reveal><span>03</span><i/> THE EXPERIENCE</span>
          <h2 data-reveal>More clarity.<br/>Less worry.<br/><em>Better care.</em></h2>
          <p data-reveal>A dental visit should leave you feeling informed, respected and comfortable asking questions.</p>
          <a href="#experience" className="manifesto-link" data-reveal>WHAT TO EXPECT <ArrowDown size={15}/></a>
        </div>
      </section>

      <section className="experience section-pad" id="experience">
        <div className="eyebrow" data-reveal><span>04</span><i/> YOUR FIRST VISIT</div>
        <div className="experience-grid">
          <div className="experience-heading" data-reveal><h2>Know what<br/>comes <em>next.</em></h2><p>A first appointment is a chance to understand your oral health and the options available to you.</p></div>
          <div className="steps">
            <article data-reveal><span>01</span><div><h3>Tell us what’s on your mind</h3><p>Explain what you have noticed and what you would like help with.</p></div></article>
            <article data-reveal><span>02</span><div><h3>Understand the assessment</h3><p>Your dentist can explain what they are checking and why.</p></div></article>
            <article data-reveal><span>03</span><div><h3>Talk through your options</h3><p>Ask about benefits, limitations, costs and alternatives before deciding.</p></div></article>
          </div>
        </div>
      </section>

      <section className="faq-section section-pad" id="questions">
        <div className="eyebrow" data-reveal><span>05</span><i/> GOOD TO KNOW</div>
        <div className="faq-grid">
          <div data-reveal><h2>Questions,<br/><em>answered.</em></h2><p>A few useful things to know before you contact the clinic.</p></div>
          <div className="faq-list">
            {faqs.map(([question, answer], index) => <article className={activeFaq === index ? "faq active" : "faq"} key={question} data-reveal>
              <button onClick={() => setActiveFaq(activeFaq === index ? null : index)} aria-expanded={activeFaq === index}><span>{question}</span><Plus size={19}/></button>
              {activeFaq === index && <p>{answer}</p>}
            </article>)}
          </div>
        </div>
      </section>

      <section className="contact-section" id="contact">
        <div className="contact-heading" data-reveal><span className="eyebrow light"><span>06</span><i/> GET IN TOUCH</span><h2>Start with<br/>a <em>conversation.</em></h2><p>Have a question about visiting the clinic? Contact details will be added once confirmed.</p></div>
        <div className="contact-glass" data-reveal>
          <span className="contact-label">DR. OMAR DENTAL PRACTICE</span>
          <div><small>LOCATION</small><b>Clinic address to be confirmed</b></div>
          <div><small>PHONE</small><b>Clinic number to be confirmed</b></div>
          <div><small>APPOINTMENTS</small><b>Booking channel to be connected</b></div>
          <p>Verified clinic information will replace these notes before launch.</p>
        </div>
      </section>
    </main>

    <footer className="footer"><Brand/><span>© {new Date().getFullYear()} DR. OMAR DENTAL PRACTICE</span><a href="#top">BACK TO TOP <ArrowUpRight size={14}/></a></footer>
    <DentalAssistant/>
  </div>;
}
