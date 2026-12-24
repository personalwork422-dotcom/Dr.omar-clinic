import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Menu, X, Plus } from "lucide-react";

const treatments = [
  { id: "01", name: "Preventive care", detail: "Routine examinations, professional cleaning and gum health." },
  { id: "02", name: "Restorative dentistry", detail: "Options for repairing damaged teeth and restoring function." },
  { id: "03", name: "Cosmetic dentistry", detail: "A considered discussion of whitening, veneers and smile planning." },
  { id: "04", name: "Dental implants", detail: "Assessment and planning for replacing missing teeth." },
  { id: "05", name: "Orthodontics", detail: "Guidance on options for tooth alignment and bite concerns." },
  { id: "06", name: "Children’s dentistry", detail: "Age-appropriate visits, prevention and oral-health guidance." },
];

const questions = [
  ["What happens at a first appointment?", "A first visit is an opportunity to explain your concerns, discuss your dental history and understand what an examination may involve. The clinic should confirm its exact appointment process before this page goes live."],
  ["How do I know which treatment I need?", "You do not need to choose a treatment before speaking with a dentist. Suitability depends on an individual assessment and a discussion of the available options."],
  ["Can I ask about costs before treatment?", "Yes. Ask the clinic for a clear estimate and an explanation of what is included before agreeing to treatment. Pricing has not been supplied for this website."],
];

function Wordmark() {
  return <a className="wordmark" href="#home" aria-label="Dr. Omar Dental Clinic home"><span className="wordmark-icon">o</span><span>DR. OMAR <small>DENTAL PRACTICE</small></span></a>;
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState<number | null>(0);
  const closeMenu = () => setMenuOpen(false);

  return <div className="site" id="home">
    <header className="header">
      <Wordmark />
      <nav className={menuOpen ? "navigation navigation-open" : "navigation"} aria-label="Main navigation">
        <a href="#approach" onClick={closeMenu}>Approach</a>
        <a href="#care" onClick={closeMenu}>Dental care</a>
        <a href="#visit" onClick={closeMenu}>Your visit</a>
        <a href="#questions" onClick={closeMenu}>Questions</a>
      </nav>
      <a className="header-link" href="#contact">Clinic details <ArrowUpRight size={14}/></a>
      <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close navigation" : "Open navigation"}>{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <main>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-rail"><span>CAIRO · DENTAL CARE</span><span className="rail-rule"/><span>01 / 04</span></div>
        <div className="hero-content">
          <p className="eyebrow"><span/> A DENTAL PRACTICE BUILT AROUND PEOPLE</p>
          <h1 id="hero-title">Care that<br/>starts with<br/><em>you.</em></h1>
          <div className="hero-bottom">
            <p>Good dental care is more than a treatment. It is being heard, understanding your options and knowing what happens next.</p>
            <a className="round-link" href="#approach" aria-label="Discover our approach"><ArrowDownRight size={23}/></a>
          </div>
        </div>
        <div className="hero-image">
          <img src="https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=1800&q=88" alt="Contemporary dental treatment room" />
          <span className="image-index">A MORE PERSONAL APPROACH TO DENTAL CARE</span>
        </div>
        <div className="hero-bottomline"><span>DR. OMAR DENTAL PRACTICE</span><span>THOUGHTFUL CARE. CLEAR CONVERSATIONS.</span><a href="#approach">SCROLL TO EXPLORE <ArrowDownRight size={13}/></a></div>
      </section>

      <section className="approach section" id="approach">
        <div className="section-marker"><span>01</span><i/> THE APPROACH</div>
        <div className="approach-grid">
          <h2>There is no<br/>one-size-fits-all<br/><em>smile.</em></h2>
          <div className="approach-copy"><p className="lead">Every person arrives with a different concern. The starting point should always be a proper conversation.</p><p>Take the time to explain what is bothering you. Ask what an examination involves. Understand the choices before making a decision. That is the experience this practice should be built to offer.</p><a className="inline-link" href="#visit">What to expect at your visit <ArrowUpRight size={15}/></a></div>
        </div>
        <div className="approach-photo"><img src="https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=1700&q=85" alt="Dental instruments arranged in a clinical setting"/><div className="photo-note"><span>THE SMALL DETAILS</span><b>Make a difference.</b></div></div>
      </section>

      <section className="care section" id="care">
        <div className="section-marker"><span>02</span><i/> AREAS OF DENTAL CARE</div>
        <div className="care-heading"><h2>What brings<br/>you <em>here?</em></h2><p>You do not need to know the name of a procedure. Start with what you would like help with, and discuss the appropriate options with your dentist.</p></div>
        <div className="care-list">{treatments.map(item => <article className="care-row" key={item.id}><span className="care-number">{item.id}</span><h3>{item.name}</h3><p>{item.detail}</p><a href="#contact" aria-label={"Clinic information about " + item.name}><ArrowUpRight size={19}/></a></article>)}</div>
        <p className="care-footnote">This is an initial overview, not a confirmed service catalogue. The clinic must verify the treatments offered before publication.</p>
      </section>

      <section className="statement">
        <div className="statement-photo"><img src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1500&q=85" alt="Bright dental clinic interior"/></div>
        <div className="statement-copy"><span className="statement-label">A BETTER KIND OF APPOINTMENT</span><p>Understand first.<br/>Decide with confidence.<br/><em>Move at your pace.</em></p><span className="statement-end">THE STANDARD EVERY PATIENT SHOULD EXPECT</span></div>
      </section>

      <section className="visit section" id="visit">
        <div className="section-marker"><span>03</span><i/> YOUR FIRST VISIT</div>
        <div className="visit-grid"><div><h2>Know what<br/>comes <em>next.</em></h2><p className="visit-intro">A first appointment should leave you with a clearer picture of your oral health and the options available to you.</p></div><div className="visit-steps"><article><span>01</span><div><h3>Start with your concerns</h3><p>Explain what you have noticed and what you would like help with.</p></div></article><article><span>02</span><div><h3>Understand the assessment</h3><p>Your dentist can explain what they are checking and why.</p></div></article><article><span>03</span><div><h3>Discuss the options</h3><p>Ask about benefits, limitations, costs and alternatives before deciding.</p></div></article></div></div>
      </section>

      <section className="questions section" id="questions">
        <div className="section-marker"><span>04</span><i/> USEFUL INFORMATION</div>
        <div className="questions-grid"><div><h2>Good to<br/><em>know.</em></h2><p>Clear answers to a few common questions. The clinic’s own policies and details should be confirmed before launch.</p></div><div className="question-list">{questions.map(([question, answer], index) => <article className={activeQuestion === index ? "question active" : "question"} key={question}><button onClick={() => setActiveQuestion(activeQuestion === index ? null : index)} aria-expanded={activeQuestion === index}><span>{question}</span><Plus size={18}/></button>{activeQuestion === index && <p>{answer}</p>}</article>)}</div></div>
      </section>

      <section className="contact" id="contact">
        <div className="contact-left"><span className="section-marker"><span>05</span><i/> GETTING IN TOUCH</span><h2>Let’s start<br/>with a <em>conversation.</em></h2><p>Clinic contact and appointment information will appear here once verified. No booking requests are currently being collected through this demonstration website.</p></div>
        <div className="contact-panel"><span className="panel-label">DR. OMAR DENTAL PRACTICE</span><div className="contact-line"><span>LOCATION</span><b>Clinic address to be confirmed</b></div><div className="contact-line"><span>PHONE</span><b>Clinic number to be confirmed</b></div><div className="contact-line"><span>APPOINTMENTS</span><b>Booking channel to be connected</b></div><span className="panel-foot">CONFIRMED DETAILS WILL REPLACE THESE NOTES BEFORE LAUNCH.</span></div>
      </section>
    </main>

    <footer className="footer"><Wordmark/><span>© {new Date().getFullYear()} DR. OMAR DENTAL PRACTICE</span><a href="#home">BACK TO TOP <ArrowUpRight size={13}/></a></footer>
  </div>;
}