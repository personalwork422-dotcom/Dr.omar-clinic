import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Clock3, Instagram, MapPin, Menu, Phone, Plus, ShieldCheck, Sparkles, Stethoscope, X } from "lucide-react";

const treatments = [
  { number: "01", title: "Preventive dentistry", text: "Thoughtful check-ups and professional cleaning to help protect your oral health.", tags: "Examinations · Cleaning · Gum care" },
  { number: "02", title: "Restorative dentistry", text: "Careful treatment to restore comfort, function and confidence in your smile.", tags: "Fillings · Crowns · Root canal care" },
  { number: "03", title: "Cosmetic dentistry", text: "Explore options that bring balance and a natural-looking finish to your smile.", tags: "Whitening · Veneers · Smile planning" },
  { number: "04", title: "Dental implants", text: "A considered approach to replacing missing teeth, from assessment to aftercare.", tags: "Consultation · Planning · Restoration" },
  { number: "05", title: "Orthodontics", text: "Understand the options for improving the alignment of your teeth and bite.", tags: "Braces · Clear aligners · Reviews" },
  { number: "06", title: "Children’s dentistry", text: "Calm, age-appropriate dental visits that help children build healthy habits.", tags: "First visits · Prevention · Guidance" },
];

const faqs = [
  ["How do I book an appointment?", "Use the appointment request form on this page. The clinic’s confirmed phone or WhatsApp contact can also be added here once provided."],
  ["What should I bring to my first visit?", "Bring any relevant dental records, a list of current medicines, and details of any allergies or medical conditions you would like the dentist to know about."],
  ["Can I ask about a treatment before booking?", "Yes. Use the enquiry form and mention the treatment you would like to discuss. The clinic can confirm the appropriate next step."],
  ["Do you treat children?", "Children’s dental care is included in the services overview. Please mention the child’s age when requesting an appointment so the clinic can advise you."],
];

function Brand() {
  return <a className="brand" href="#top" aria-label="Dr. Omar Dental Clinic home"><span className="brand-symbol">o.</span><span>DR. OMAR <i>DENTAL CLINIC</i></span></a>;
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", service: "General consultation", date: "", message: "" });

  const closeMenu = () => setMenuOpen(false);
  const update = (field: keyof typeof form, value: string) => setForm(current => ({ ...current, [field]: value }));

  function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return <div className="site-shell" id="top">
    <div className="top-note"><span>PERSONAL DENTAL CARE, WITH TIME TO LISTEN.</span><span>DR. OMAR · DENTAL CLINIC</span></div>
    <header className="site-header">
      <Brand />
      <nav className={menuOpen ? "main-nav nav-open" : "main-nav"} aria-label="Main navigation">
        <a href="#approach" onClick={closeMenu}>Our approach</a>
        <a href="#treatments" onClick={closeMenu}>Treatments</a>
        <a href="#doctor" onClick={closeMenu}>Your dentist</a>
        <a href="#faqs" onClick={closeMenu}>FAQs</a>
        <a className="nav-mobile-cta" href="#booking" onClick={closeMenu}>Request an appointment <ArrowUpRight size={15}/></a>
      </nav>
      <a className="header-cta" href="#booking">Request an appointment <ArrowUpRight size={15}/></a>
      <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>{menuOpen ? <X/> : <Menu/>}</button>
    </header>

    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-line"/> A MORE CONSIDERED KIND OF DENTISTRY</div>
          <h1>Good dentistry<br/>starts with <em>listening.</em></h1>
          <p className="hero-lede">Your oral health deserves thoughtful attention, clear explanations and care that feels personal from the very first visit.</p>
          <div className="hero-actions"><a className="button-dark" href="#booking">Book a consultation <ArrowUpRight size={16}/></a><a className="text-link" href="#treatments">Explore treatments <ArrowDown size={15}/></a></div>
          <div className="hero-foot"><span>01 <i>/</i> PERSONAL CARE</span><span>02 <i>/</i> CLEAR GUIDANCE</span><span>03 <i>/</i> CARE THAT CONTINUES</span></div>
        </div>
        <div className="hero-visual">
          <img src="https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=1400&q=85" alt="A calm, contemporary dental treatment room" />
          <div className="visual-caption"><span>CARE, WITHOUT THE RUSH.</span><span>DR. OMAR DENTAL CLINIC</span></div>
          <div className="visual-stamp"><span>YOUR</span><b>SMILE</b><span>MATTERS</span><i>✳</i></div>
        </div>
        <div className="hero-bottomline"><span>THOUGHTFUL CARE. CLEAR CONVERSATIONS.</span><a href="#approach">SCROLL TO EXPLORE <ArrowDown size={13}/></a></div>
      </section>

      <section className="intro-section section-pad" id="approach">
        <div className="section-index">01 <span>—</span> THE APPROACH</div>
        <div className="intro-content">
          <h2>Dentistry should feel<br/>like a <em>conversation,</em><br/>not a checklist.</h2>
          <div className="intro-aside"><p>Every patient arrives with a different story, a different concern and a different idea of what good care looks like. We start by understanding yours.</p><p>From your first consultation to the details of your treatment plan, the aim is simple: make every step clear, considered and centred around you.</p><a className="underlined-link" href="#booking">Let’s talk about your dental health <ArrowUpRight size={15}/></a></div>
        </div>
        <div className="approach-image"><img src="https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=1600&q=85" alt="Dental care tools prepared in a clean clinical setting"/><div className="image-note"><span>THE DETAILS MATTER</span><b>Careful by design.</b></div></div>
      </section>

      <section className="treatments-section section-pad" id="treatments">
        <div className="section-index">02 <span>—</span> TREATMENTS</div>
        <div className="section-heading-row"><div><h2>Care for every<br/><em>stage of your smile.</em></h2></div><p>Whether you’re here for a routine visit or considering a more involved treatment, we’ll help you understand your options before deciding what comes next.</p></div>
        <div className="treatment-list">{treatments.map(item => <article className="treatment-row" key={item.number}><span className="treatment-number">{item.number}</span><div className="treatment-main"><h3>{item.title}</h3><p>{item.text}</p><small>{item.tags}</small></div><a href="#booking" aria-label={"Ask about " + item.title}><ArrowUpRight size={20}/></a></article>)}</div>
        <p className="treatment-disclaimer">Treatment suitability is assessed individually during a consultation. Your dentist will explain the options, benefits and limitations relevant to your needs.</p>
      </section>

      <section className="quote-section">
        <div className="quote-image"><img src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1400&q=85" alt="Bright and welcoming dental clinic interior"/></div>
        <div className="quote-copy"><span className="quote-mark">“</span><h2>Clear advice.<br/>Careful work.<br/><em>No unnecessary pressure.</em></h2><p>A good dental experience is built on trust. You should feel informed, comfortable asking questions, and involved in decisions about your care.</p><a href="#doctor" className="underlined-link">Meet your dentist <ArrowUpRight size={15}/></a></div>
      </section>

      <section className="doctor-section section-pad" id="doctor">
        <div className="section-index">03 <span>—</span> YOUR DENTIST</div>
        <div className="doctor-grid"><div className="doctor-photo"><img src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=1000&q=85" alt="Portrait of a dentist in a clinical setting"/><span>DR. OMAR</span></div><div className="doctor-copy"><span className="eyebrow">A PERSONAL APPROACH TO DENTAL CARE</span><h2>Meet<br/><em>Dr. Omar.</em></h2><p>Good care begins with understanding the person in the chair. Dr. Omar’s clinic is presented around a simple idea: take the time to listen, explain your options and make a plan together.</p><p>Whether you’re maintaining your oral health or exploring a specific treatment, your questions are part of the process.</p><div className="doctor-principles"><div><ShieldCheck size={18}/><span><b>Informed decisions</b><small>Understand your options and next steps.</small></span></div><div><Stethoscope size={18}/><span><b>Individual care</b><small>A plan shaped around your needs.</small></span></div><div><Sparkles size={18}/><span><b>Comfort matters</b><small>A calm, respectful experience.</small></span></div></div><a className="button-dark" href="#booking">Arrange a visit <ArrowUpRight size={16}/></a></div></div>
      </section>

      <section className="visit-section" id="visit">
        <div className="visit-copy"><div className="section-index">04 <span>—</span> YOUR VISIT</div><h2>A little preparation.<br/><em>A more relaxed visit.</em></h2><p>Not sure what to expect? Your first appointment is a chance to talk through what’s bothering you, understand your oral health and agree on the right next step.</p><div className="visit-steps"><div><b>01</b><span><strong>Tell us what brings you in</strong><small>Share your concern and what you would like help with.</small></span></div><div><b>02</b><span><strong>Talk through your options</strong><small>Ask questions and understand the proposed care.</small></span></div><div><b>03</b><span><strong>Agree on a way forward</strong><small>Move ahead when you feel informed and comfortable.</small></span></div></div></div>
        <div className="visit-photo"><img src="https://images.unsplash.com/photo-1629909615957-be38d48fbbe6?auto=format&fit=crop&w=1200&q=85" alt="Welcoming reception area in a modern dental practice"/></div>
      </section>

      <section className="faq-section section-pad" id="faqs">
        <div className="section-index">05 <span>—</span> GOOD TO KNOW</div>
        <div className="faq-grid"><div><h2>Before you<br/><em>come in.</em></h2><p>A few answers to help you feel prepared. If there’s something else on your mind, include it in your appointment request.</p><a href="#booking" className="underlined-link">Ask us a question <ArrowUpRight size={15}/></a></div><div className="faq-list">{faqs.map(([question,answer],index)=><article className={openFaq===index?"faq-item faq-active":"faq-item"} key={question}><button onClick={()=>setOpenFaq(openFaq===index?null:index)} aria-expanded={openFaq===index}><span>{question}</span><Plus size={17}/></button>{openFaq===index&&<p>{answer}</p>}</article>)}</div></div>
      </section>

      <section className="booking-section" id="booking">
        <div className="booking-left"><div className="section-index">06 <span>—</span> APPOINTMENTS</div><h2>Let’s make time<br/>for <em>your smile.</em></h2><p>Tell us a little about what you need. The clinic can follow up to confirm availability and the next step.</p><div className="booking-detail"><Clock3 size={17}/><span><b>Appointment requests</b><small>Submitted requests need confirmation from the clinic.</small></span></div><div className="booking-detail"><MapPin size={17}/><span><b>Clinic location</b><small>Address and directions will be added once confirmed.</small></span></div></div>
        <div className="booking-form-wrap">{submitted ? <div className="form-success"><div><Check size={22}/></div><h3>Thank you, {form.name || "there"}.</h3><p>Your appointment details have been captured in this page preview. The live booking channel still needs the clinic’s confirmed contact details before requests can be delivered.</p><button className="button-dark" onClick={()=>{setSubmitted(false);setForm({name:"",phone:"",service:"General consultation",date:"",message:""});}}>Send another request <ArrowUpRight size={15}/></button></div> : <form className="booking-form" onSubmit={submitRequest}><div className="form-heading"><span>APPOINTMENT ENQUIRY</span><p>Fields marked with * are required.</p></div><label>Your name *<input required value={form.name} onChange={e=>update("name",e.target.value)} placeholder="Full name"/></label><div className="form-two"><label>Phone number *<input required type="tel" value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="+20"/></label><label>Preferred date<input type="date" value={form.date} onChange={e=>update("date",e.target.value)}/></label></div><label>What would you like help with?<span className="select-wrap"><select value={form.service} onChange={e=>update("service",e.target.value)}><option>General consultation</option>{treatments.map(t=><option key={t.number}>{t.title}</option>)}<option>Not sure yet</option></select><ChevronDown size={15}/></span></label><label>Anything we should know?<textarea rows={3} value={form.message} onChange={e=>update("message",e.target.value)} placeholder="A short note (optional)"/></label><button className="button-dark form-submit" type="submit">Send appointment request <ArrowUpRight size={16}/></button><small className="form-privacy">Please do not include sensitive medical information in this enquiry.</small></form>}</div>
      </section>
    </main>

    <footer className="site-footer"><div className="footer-main"><div><Brand/><p>Thoughtful dental care, clear conversations<br/>and a more personal experience.</p></div><div className="footer-nav"><span>EXPLORE</span><a href="#approach">Our approach</a><a href="#treatments">Treatments</a><a href="#doctor">Your dentist</a><a href="#faqs">FAQs</a></div><div className="footer-nav"><span>GET IN TOUCH</span><a href="#booking">Request an appointment</a><a href="#visit">Plan your visit</a><p className="contact-pending">Clinic phone and address to be confirmed</p></div><a className="back-top" href="#top">BACK TO TOP <ArrowUpRight size={14}/></a></div><div className="footer-bottom"><span>© {new Date().getFullYear()} DR. OMAR DENTAL CLINIC</span><span>CARE THAT STARTS WITH A CONVERSATION.</span><span>PRIVACY · ACCESSIBILITY</span></div></footer>
  </div>;
}
