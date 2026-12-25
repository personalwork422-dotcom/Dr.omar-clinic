import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { supabase } from "./lib/supabase";
import {
  Activity, CalendarDays, ChevronDown, CircleHelp, ClipboardList, CreditCard,
  LayoutDashboard, LogOut, Menu, Package, Plus, Search, Settings, ShieldCheck,
  Stethoscope, Users, X, ArrowUpRight, Bell, UserRound, CheckCircle2, AlertCircle
} from "lucide-react";
import "./clinic-os.css";

type Role = "owner" | "admin" | "doctor" | "assistant" | "receptionist" | "finance" | "patient";
type Membership = { id: string; clinic_id: string; branch_id: string | null; role: Role; is_active: boolean; clinic: { name: string } | null };
type Branch = { id: string; name: string; address: string | null };
type Patient = { id: string; patient_number: string; full_name: string; phone: string | null; email: string | null; created_at: string };
type Appointment = { id: string; starts_at: string; ends_at: string; status: string; reason: string | null; patient: { full_name: string } | null };
type View = "overview" | "patients" | "appointments" | "clinical" | "billing" | "inventory" | "team" | "settings";
const roleLabels: Record<Role, string> = { owner: "Clinic owner", admin: "Administrator", doctor: "Dentist", assistant: "Dental assistant", receptionist: "Reception", finance: "Finance", patient: "Patient" };

function AuthGate({initialMode,onBack}:{initialMode:"signin"|"signup";onBack:()=>void}) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(), password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin }
        });
        if (signUpError) throw signUpError;
        setMessage(data.session ? "Account created. Your clinic access will appear once the clinic links your account." : "Check your email to confirm your account. Your clinic can then connect your patient or staff access.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (signInError) throw signInError;
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to complete sign in."); }
    finally { setBusy(false); }
  }
  return <main className="auth-page">
    <section className="auth-visual">
      <a className="wordmark" href="#"><span className="wordmark-symbol">c<span>·</span></span><span>CLINIC OS<small>DENTAL PRACTICE, IN SYNC</small></span></a>
      <div className="auth-visual-copy"><span className="eyebrow"><i/> THE PRACTICE WORKSPACE</span><h1>Better care.<br/><em>Clearer days.</em></h1><p>One considered workspace for your team, your patients and the details that keep a practice moving.</p></div>
      <div className="auth-visual-foot"><span>01 / ONE WORKSPACE</span><span>BUILT FOR DENTAL TEAMS</span></div>
    </section>
    <section className="auth-panel">
      <div className="auth-panel-inner">
        <div className="auth-mobile-brand"><span className="wordmark-symbol">c<span>·</span></span> CLINIC OS</div>
        <span className="eyebrow">SECURE WORKSPACE ACCESS</span>
        <h2>{mode === "signin" ? "Welcome back." : "Create your account."}</h2>
        <p className="auth-subtitle">{mode === "signin" ? "Sign in with your clinic account to continue." : "Create a patient account. Staff access is provisioned by a clinic administrator."}</p>
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name" required placeholder="Your full name"/></label>}
          <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required placeholder="name@example.com"/></label>
          <label>Password<span className="password-field"><input type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signin"?"current-password":"new-password"} minLength={8} required placeholder="At least 8 characters"/><button type="button" onClick={()=>setShowPassword(v=>!v)}>{showPassword?"Hide":"Show"}</button></span></label>
          {mode === "signin" && <button className="forgot-link" type="button" onClick={async()=>{setError("");setMessage("");if(!email.trim()){setError("Enter your email address first.");return;}const {error:e}=await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:window.location.origin});if(e)setError(e.message);else setMessage("Password reset instructions have been sent if the account exists.");}}>Forgot password?</button>}
          <button className="primary-button" disabled={busy}>{busy?"Please wait…":mode==="signin"?"Sign in":"Create account"} <ArrowUpRight size={17}/></button>
          {message && <p className="notice success" role="status"><CheckCircle2 size={16}/>{message}</p>}
          {error && <p className="notice error" role="alert"><AlertCircle size={16}/>{error}</p>}
        </form>
        <p className="auth-switch">{mode==="signin"?"New patient?":"Already have an account?"} <button onClick={()=>{setMode(mode==="signin"?"signup":"signin");setError("");setMessage("");}}>{mode==="signin"?"Create an account":"Sign in"}</button></p>
        <div className="auth-security"><ShieldCheck size={17}/><span>Protected sign-in. Staff and patient access use the same authentication system with separate permissions.</span></div>
      </div>
      <footer className="auth-footer">CLINIC OS <span>PRIVATE · SECURE · ROLE-BASED</span></footer>
    </section>
  </main>;
}

function Metric({label,value,detail,icon}:{label:string;value:string;detail:string;icon:ReactNode}) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{detail}</small></article>;
}

function Workspace({userId,email,onSignOut}:{userId:string;email:string;onSignOut:()=>void}) {
  const [membership,setMembership]=useState<Membership|null>(null);
  const [branches,setBranches]=useState<Branch[]>([]);
  const [branchId,setBranchId]=useState("");
  const [patients,setPatients]=useState<Patient[]>([]);
  const [appointments,setAppointments]=useState<Appointment[]>([]);
  const [view,setView]=useState<View>("overview");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [search,setSearch]=useState("");
  const [mobileNav,setMobileNav]=useState(false);
  const [showAddPatient,setShowAddPatient]=useState(false);
  const [newPatient,setNewPatient]=useState({full_name:"",phone:"",email:""});
  const [saving,setSaving]=useState(false);
  const [toast,setToast]=useState("");

  const load = useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const {data:members,error:memberError}=await supabase.from("memberships").select("id,clinic_id,branch_id,role,is_active,clinics(name)").eq("user_id",userId).eq("is_active",true);
      if(memberError)throw memberError;
      const rows=(members??[]) as unknown as Membership[];
      if(!rows.length){setMembership(null);setLoading(false);return;}
      const current=rows[0];setMembership(current);
      const [{data:branchRows,error:branchError},{data:patientRows,error:patientError},{data:appointmentRows,error:appointmentError}]=await Promise.all([
        supabase.from("branches").select("id,name,address").eq("clinic_id",current.clinic_id).eq("is_active",true).order("name"),
        current.role === "finance" ? Promise.resolve({data:[],error:null}) : supabase.from("patients").select("id,patient_number,full_name,phone,email,created_at").eq("clinic_id",current.clinic_id).order("created_at",{ascending:false}).limit(30),
        current.role === "finance" ? Promise.resolve({data:[],error:null}) : supabase.from("appointments").select("id,starts_at,ends_at,status,reason,patients(full_name)").eq("clinic_id",current.clinic_id).gte("starts_at",new Date().toISOString()).order("starts_at").limit(8)
      ]);
      if(branchError)throw branchError;if(patientError)throw patientError;if(appointmentError)throw appointmentError;
      setBranches((branchRows??[]) as Branch[]);setPatients((patientRows??[]) as unknown as Patient[]);
      setAppointments((appointmentRows??[]).map(row=>{const a=row as unknown as {id:string;starts_at:string;ends_at:string;status:string;reason:string|null;patients:{full_name:string}|null};return {...a,patient:a.patients};}) as Appointment[]);
      setBranchId(current.branch_id??(branchRows?.[0]?.id??""));
    }catch(e){setError(e instanceof Error?e.message:"Unable to load clinic workspace.");}
    finally{setLoading(false);}
  },[userId]);
  useEffect(()=>{void load();},[load]);

  const filteredPatients=useMemo(()=>patients.filter(p=>(p.full_name+" "+p.patient_number+" "+(p.phone??"")).toLowerCase().includes(search.toLowerCase())),[patients,search]);
  async function addPatient(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!membership)return;setSaving(true);
    const patientNumber="P-"+Date.now().toString().slice(-7);
    const {error:e}=await supabase.from("patients").insert({clinic_id:membership.clinic_id,branch_id:branchId||null,patient_number:patientNumber,full_name:newPatient.full_name.trim(),phone:newPatient.phone.trim()||null,email:newPatient.email.trim()||null,created_by:userId});
    setSaving(false);
    if(e){setError(e.message);return;}
    setNewPatient({full_name:"",phone:"",email:""});setShowAddPatient(false);setToast("Patient record added.");window.setTimeout(()=>setToast(""),3000);await load();
  }
  const navItems:{id:View;label:string;icon:ReactNode;roles:Role[]}[]=[
    {id:"overview",label:"Overview",icon:<LayoutDashboard/>,roles:["owner","admin","doctor","assistant","receptionist","finance","patient"]},
    {id:"patients",label:"Patients",icon:<Users/>,roles:["owner","admin","doctor","assistant","receptionist","finance"]},
    {id:"appointments",label:"Appointments",icon:<CalendarDays/>,roles:["owner","admin","doctor","assistant","receptionist"]},
    {id:"clinical",label:"Clinical records",icon:<Stethoscope/>,roles:["owner","admin","doctor","assistant"]},
    {id:"billing",label:"Billing",icon:<CreditCard/>,roles:["owner","admin","finance","receptionist"]},
    {id:"inventory",label:"Inventory",icon:<Package/>,roles:["owner","admin","doctor","assistant","finance"]},
    {id:"team",label:"Team & access",icon:<ShieldCheck/>,roles:["owner","admin"]},
    {id:"settings",label:"Settings",icon:<Settings/>,roles:["owner","admin"]}
  ];
  const role=membership?.role??"patient";
  const visibleNav=navItems.filter(item=>item.roles.includes(role));
  if(loading)return <div className="loading-screen"><span className="loader-mark">c<span>·</span></span><p>Preparing your workspace…</p></div>;
  if(!membership)return <div className="no-access"><div className="no-access-mark">c<span>·</span></div><span className="eyebrow">ACCOUNT READY</span><h1>Your clinic access<br/><em>is not connected yet.</em></h1><p>You're signed in as <b>{email}</b>, but no active patient or staff membership is linked to this account. Ask your clinic administrator to invite or connect your account.</p><button className="primary-button" onClick={onSignOut}>Sign out <LogOut size={17}/></button></div>;

  return <div className="workspace">
    <aside className={mobileNav?"sidebar sidebar-open":"sidebar"}>
      <div className="sidebar-brand"><span className="wordmark-symbol">c<span>·</span></span><span>CLINIC OS<small>PRACTICE WORKSPACE</small></span><button className="close-nav" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="clinic-switch"><span className="clinic-avatar">{(membership.clinic?.name??"C").slice(0,1).toUpperCase()}</span><span><b>{membership.clinic?.name??"Your clinic"}</b><small>{branches.find(b=>b.id===branchId)?.name??"All branches"}</small></span><ChevronDown size={15}/></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">{visibleNav.map(item=><button key={item.id} className={view===item.id?"active":""} onClick={()=>{setView(item.id);setMobileNav(false);}}>{item.icon}<span>{item.label}</span>{item.id==="appointments"&&appointments.length>0&&<i>{appointments.length}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-box"><CircleHelp size={17}/><span><b>Need a hand?</b><small>Workspace guide</small></span><ArrowUpRight size={14}/></div><button className="profile-button" onClick={onSignOut}><span className="profile-avatar"><UserRound size={16}/></span><span><b>{email}</b><small>{roleLabels[role]}</small></span><LogOut size={16}/></button></div>
    </aside>
    {mobileNav&&<button className="nav-backdrop" aria-label="Close navigation" onClick={()=>setMobileNav(false)}/>}
    <main className="main-area">
      <header className="workspace-header"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> {navItems.find(n=>n.id===view)?.label}</div><div className="header-actions"><span className="today-label">{new Intl.DateTimeFormat("en",{weekday:"short",day:"numeric",month:"short"}).format(new Date())}</span><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><span className="header-avatar">{email.slice(0,1).toUpperCase()}</span></div></header>
      <div className="page-content">
        {error&&<div className="inline-error" role="alert"><AlertCircle size={16}/>{error}<button onClick={()=>setError("")}><X size={14}/></button></div>}
        {view==="overview"&&<><div className="page-heading"><div><span className="eyebrow">YOUR PRACTICE, AT A GLANCE</span><h1>Good morning.</h1><p>Here’s what’s happening across {membership.clinic?.name??"your clinic"}.</p></div><button className="outline-button" onClick={()=>void load()}><Activity size={16}/> Refresh data</button></div>
          <div className="metric-grid"><Metric label="PATIENT RECORDS" value={String(patients.length)} detail="Latest records available" icon={<Users size={18}/>}/><Metric label="UPCOMING VISITS" value={String(appointments.length)} detail="Scheduled from now" icon={<CalendarDays size={18}/>}/><Metric label="ACTIVE BRANCHES" value={String(branches.length)} detail="Connected clinic locations" icon={<LayoutDashboard size={18}/>}/><Metric label="YOUR ACCESS" value={roleLabels[role]} detail="Assigned workspace role" icon={<ShieldCheck size={18}/>}/></div>
          <div className="dashboard-grid"><section className="panel appointments-panel"><div className="panel-heading"><div><span className="eyebrow">ON THE SCHEDULE</span><h2>Upcoming appointments</h2></div><button className="text-action" onClick={()=>setView("appointments")}>View schedule <ArrowUpRight size={15}/></button></div>
            {appointments.length?appointments.map(a=><article className="appointment-row" key={a.id}><div className="appointment-date"><b>{new Date(a.starts_at).toLocaleDateString("en",{day:"2-digit"})}</b><small>{new Date(a.starts_at).toLocaleDateString("en",{month:"short"})}</small></div><div className="appointment-info"><b>{a.patient?.full_name??"Patient visit"}</b><small>{a.reason??"Dental appointment"}</small></div><span className={"status-pill "+a.status}>{a.status.replace("_"," ")}</span><time>{new Date(a.starts_at).toLocaleTimeString("en",{hour:"2-digit",minute:"2-digit"})}</time></article>):<div className="empty-state"><CalendarDays size={25}/><b>No upcoming appointments</b><span>Appointments added to the schedule will appear here.</span></div>}
          </section><section className="panel quick-panel"><div className="panel-heading"><div><span className="eyebrow">QUICK ACCESS</span><h2>Useful actions</h2></div></div><button onClick={()=>setView("patients")}><span><Users/></span><b>Browse patients</b><ArrowUpRight/></button><button onClick={()=>setView("appointments")}><span><CalendarDays/></span><b>Open schedule</b><ArrowUpRight/></button>{["owner","admin","receptionist","doctor"].includes(role)&&<button onClick={()=>setShowAddPatient(true)}><span><Plus/></span><b>Add a patient</b><ArrowUpRight/></button>}<button onClick={()=>setView("clinical")}><span><ClipboardList/></span><b>Clinical records</b><ArrowUpRight/></button></section></div>
        </>}
        {view==="patients"&&<><div className="page-heading"><div><span className="eyebrow">PATIENT DIRECTORY</span><h1>Patients</h1><p>Patient information available to your role.</p></div>{["owner","admin","doctor","assistant","receptionist"].includes(role)&&<button className="primary-button compact" onClick={()=>setShowAddPatient(true)}><Plus size={16}/> Add patient</button>}</div><section className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, ID or phone"/></div><span>{filteredPatients.length} records</span></div><div className="table-scroll"><table><thead><tr><th>Patient</th><th>Patient ID</th><th>Phone</th><th>Email</th><th>Added</th></tr></thead><tbody>{filteredPatients.map(p=><tr key={p.id}><td><b>{p.full_name}</b></td><td>{p.patient_number}</td><td>{p.phone??"—"}</td><td>{p.email??"—"}</td><td>{new Date(p.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div>{!filteredPatients.length&&<div className="empty-state"><Users size={25}/><b>No patient records found</b><span>Try a different search, or add the first patient record.</span></div>}</section></>}
        {view==="appointments"&&<><div className="page-heading"><div><span className="eyebrow">CLINIC SCHEDULE</span><h1>Appointments</h1><p>Upcoming appointments across your permitted clinic branches.</p></div></div><section className="panel"><div className="panel-heading"><div><span className="eyebrow">UP NEXT</span><h2>Schedule</h2></div><span className="muted-count">{appointments.length} upcoming</span></div>{appointments.length?appointments.map(a=><article className="appointment-row" key={a.id}><div className="appointment-date"><b>{new Date(a.starts_at).toLocaleDateString("en",{day:"2-digit"})}</b><small>{new Date(a.starts_at).toLocaleDateString("en",{month:"short"})}</small></div><div className="appointment-info"><b>{a.patient?.full_name??"Patient visit"}</b><small>{a.reason??"Dental appointment"}</small></div><span className={"status-pill "+a.status}>{a.status.replace("_"," ")}</span><time>{new Date(a.starts_at).toLocaleString("en",{hour:"2-digit",minute:"2-digit"})}</time></article>):<div className="empty-state"><CalendarDays size={25}/><b>No appointments scheduled</b><span>New appointments will appear here.</span></div>}</section></>}
        {view!=="overview"&&view!=="patients"&&view!=="appointments"&&<section className="coming-panel"><div className="coming-icon">{view==="clinical"?<Stethoscope/>:view==="billing"?<CreditCard/>:view==="inventory"?<Package/>:view==="team"?<ShieldCheck/>:<Settings/>}</div><span className="eyebrow">WORKSPACE MODULE</span><h1>{navItems.find(n=>n.id===view)?.label}</h1><p>This module is included in the Clinic OS foundation. Its role permissions are enforced at the database level; the operational interface is being built next.</p><span className="coming-tag">MODULE FOUNDATION READY</span></section>}
      </div>
    </main>
    {showAddPatient&&<div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setShowAddPatient(false);}}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="patient-modal-title"><header><div><span className="eyebrow">PATIENT DIRECTORY</span><h2 id="patient-modal-title">Add patient</h2></div><button className="icon-button" onClick={()=>setShowAddPatient(false)} aria-label="Close"><X/></button></header><form onSubmit={addPatient}><label>Full name<input required value={newPatient.full_name} onChange={e=>setNewPatient(v=>({...v,full_name:e.target.value}))} autoFocus/></label><label>Phone number<input value={newPatient.phone} onChange={e=>setNewPatient(v=>({...v,phone:e.target.value}))} placeholder="+20"/></label><label>Email address<input type="email" value={newPatient.email} onChange={e=>setNewPatient(v=>({...v,email:e.target.value}))}/></label><label>Branch<select value={branchId} onChange={e=>setBranchId(e.target.value)}><option value="">No branch assigned</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><div className="modal-actions"><button type="button" className="outline-button" onClick={()=>setShowAddPatient(false)}>Cancel</button><button className="primary-button compact" disabled={saving}>{saving?"Saving…":"Save patient"}</button></div></form></section></div>}
    {toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}


function ClinicPage({onSignIn,onSignUp,onHome}:{onSignIn:()=>void;onSignUp:()=>void;onHome:()=>void}) {
  return <main className="landing-page" id="top">
    <header className="landing-header">
      <button className="wordmark landing-wordmark brand-home" onClick={onHome} aria-label="Back to welcome page"><span className="wordmark-symbol">c<span>·</span></span><span>CLINIC OS<small>DENTAL PRACTICE, IN SYNC</small></span></a>
      <nav aria-label="Main navigation"><a href="#approach">Our approach</a><a href="#care">Care</a><a href="#visit">Your visit</a></nav>
      <div className="landing-actions"><button className="landing-login" onClick={onSignIn}>Sign in</button><button className="landing-signup" onClick={onSignUp}>Sign up <ArrowUpRight size={15}/></button></div>
    </header>
    <section className="landing-hero">
      <div className="landing-photo"><img src="https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=2000&q=88" alt="Calm, contemporary dental treatment room"/><span className="photo-caption">A CALMER KIND OF DENTAL CARE <i/> CAIRO, EGYPT</span></div>
      <div className="landing-copy">
        <span className="eyebrow"><i/> THOUGHTFUL DENTAL CARE</span>
        <h1>Feel good<br/>about your <em>smile.</em></h1>
        <p>Clear conversations. Considered treatment. A dental experience built around the person in the chair.</p>
        <div className="landing-hero-actions"><button className="landing-signup" onClick={onSignUp}>Create your patient account <ArrowUpRight size={16}/></button><button className="landing-text-link" onClick={onSignIn}>Already a patient? Sign in</button></div>
        <div className="landing-detail"><span><b>01</b><small>PERSONAL<br/>ATTENTION</small></span><span><b>02</b><small>CLINICAL<br/>CLARITY</small></span><span><b>03</b><small>CARE THAT<br/>FEELS HUMAN</small></span></div>
      </div>
    </section>
    <section className="landing-intro" id="approach"><span className="eyebrow">A MORE CONSIDERED APPROACH</span><h2>Good care begins<br/>with <em>being heard.</em></h2><p>Your questions deserve clear answers. Your concerns deserve time. Start with a conversation and understand your options at your own pace.</p></section>
    <section className="landing-care" id="care"><div><span className="eyebrow">AREAS OF CARE</span><h2>Care for every<br/><em>chapter.</em></h2></div><div className="landing-care-list"><p>Preventive care <span>01</span></p><p>Restorative dentistry <span>02</span></p><p>Cosmetic dentistry <span>03</span></p><p>Dental implants <span>04</span></p><p>Orthodontics <span>05</span></p><p>Children’s dentistry <span>06</span></p></div></section>
    <section className="landing-visit" id="visit"><div><span className="eyebrow">YOUR FIRST VISIT</span><h2>Start with a<br/><em>conversation.</em></h2></div><p>Tell us what has brought you in. Your dentist will help you understand the assessment, discuss the options and explain what comes next. You never need to arrive with all the answers.</p><button className="landing-signup" onClick={onSignUp}>Create your patient account <ArrowUpRight size={16}/></button></section>
    <footer className="landing-footer"><a className="wordmark" href="#top"><span className="wordmark-symbol">c<span>·</span></span><span>CLINIC OS<small>DENTAL PRACTICE, IN SYNC</small></span></a><span>DR. OMAR DENTAL PRACTICE</span><span>CAIRO · EGYPT</span></footer>
  </main>;
}


function WelcomePage({onEnter}:{onEnter:()=>void}) {
  return <main className="welcome-page">
    <div className="welcome-image" role="img" aria-label="A welcoming contemporary dental clinic interior">
      <img src="https://images.unsplash.com/photo-1606811971618-4486d14f3f99?auto=format&fit=crop&w=2200&q=90" alt=""/>
      <div className="welcome-image-shade"/>
      <span className="welcome-image-caption">DR. OMAR DENTAL PRACTICE <i/> CAIRO, EGYPT</span>
    </div>
    <section className="welcome-content">
      <div className="welcome-top"><a className="wordmark" href="#welcome"><span className="wordmark-symbol">c<span>·</span></span><span>CLINIC OS<small>DENTAL PRACTICE, IN SYNC</small></span></a><span className="welcome-edition">A NEW STANDARD OF CARE</span></div>
      <div className="welcome-message" id="welcome">
        <span className="eyebrow"><i/> WELCOME TO DR. OMAR DENTAL PRACTICE</span>
        <h1>A healthier smile<br/>starts with <em>feeling welcome.</em></h1>
        <p>Thoughtful dentistry, clear guidance and a more personal experience — from your first visit to every visit after.</p>
        <button className="welcome-enter" onClick={onEnter}>Explore the clinic <ArrowUpRight size={17}/></button>
        <span className="welcome-note">TAKE A MOMENT. YOU’RE IN THE RIGHT PLACE.</span>
      </div>
      <div className="welcome-bottom"><span>01 — PERSONAL CARE</span><span>02 — CLINICAL EXCELLENCE</span><span>03 — YOUR SMILE, YOUR PACE</span></div>
    </section>
  </main>;
}

export default function ClinicOS(){
  const [sessionUser,setSessionUser]=useState<{id:string;email:string}|null>(null);
  const [checking,setChecking]=useState(true);\n  const [authMode,setAuthMode]=useState<"signin"|"signup"|null>(null);\n  const [showClinic,setShowClinic]=useState(false);
  const refresh=useCallback(async()=>{const {data}=await supabase.auth.getSession();setSessionUser(data.session?.user?{id:data.session.user.id,email:data.session.user.email??"Account"}:null);setChecking(false);},[]);
  useEffect(()=>{void refresh();const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>setSessionUser(session?.user?{id:session.user.id,email:session.user.email??"Account"}:null));return()=>listener.subscription.unsubscribe();},[refresh]);
  const signOut=useCallback(async()=>{await supabase.auth.signOut();setSessionUser(null);},[]);
  if(checking)return <div className="loading-screen"><span className="loader-mark">c<span>·</span></span><p>Opening Clinic OS…</p></div>;
  return sessionUser?<Workspace userId={sessionUser.id} email={sessionUser.email} onSignOut={signOut}/>:authMode?<AuthGate initialMode={authMode} onBack={()=>setAuthMode(null)}/>:showClinic?<ClinicPage onSignIn={()=>setAuthMode("signin")} onSignUp={()=>setAuthMode("signup")} onHome={()=>setShowClinic(false)}/>:<WelcomePage onEnter={()=>setShowClinic(true)}/>;
}
