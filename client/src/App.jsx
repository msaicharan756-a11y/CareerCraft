import { useEffect, useRef, useState } from "react";
import {
  Sparkles, FileText, LayoutDashboard, UserRound, LogOut, Plus,
  Download, Trash2, WandSparkles, BriefcaseBusiness, GraduationCap,
  ChevronRight, Menu, X, Search, CheckCircle2, AlertCircle
} from "lucide-react";
import { normalizeUser, request, signIn, signOut, signUp, supabase } from "./api";

const emptyResume = {
  title: "My Resume", full_name: "", email: "", phone: "", location: "",
  summary: "", education: "", experience: "", skills: "", projects: ""
};

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("careercraft_user")); } catch { return null; }
  });
  const [authMode, setAuthMode] = useState("login");
  const [auth, setAuth] = useState({ name: "", email: "", password: "" });
  const [page, setPage] = useState("dashboard");
  const [resumes, setResumes] = useState([]);
  const [stats, setStats] = useState({ resumes: 0, coverLetters: 0 });
  const [resume, setResume] = useState(emptyResume);
  const [editingId, setEditingId] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [letterForm, setLetterForm] = useState({ jobTitle: "", company: "", skills: "", experience: "" });
  const [letter, setLetter] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const noticeTimer = useRef(null);

  const flash = (message) => {
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  };

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  useEffect(() => {
    if (!supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = normalizeUser(session?.user);
      setUser(nextUser);
      if (nextUser) localStorage.setItem("careercraft_user", JSON.stringify(nextUser));
      else localStorage.removeItem("careercraft_user");
    });
    return () => subscription.unsubscribe();
  }, []);

  async function loadData() {
    try {
      const [r, s] = await Promise.all([request("/resumes"), request("/tools/stats")]);
      setResumes(r); setStats(s);
    } catch (e) { flash(e.message); }
  }

  useEffect(() => { if (user) loadData(); }, [user]);

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true);
    try {
      const data = authMode === "login" ? await signIn(auth) : await signUp(auth);
      if (data.requiresEmailConfirmation) {
        setAuthMode("login");
        flash("Check your email to confirm your account, then sign in.");
        return;
      }
      localStorage.setItem("careercraft_user", JSON.stringify(data.user));
      setUser(data.user); flash(`Welcome${data.user.name ? `, ${data.user.name}` : ""}!`);
    } catch (e) { flash(e.message); }
    finally { setBusy(false); }
  }

  async function logout() {
    try {
      if (supabase) await signOut();
    } catch (e) {
      flash(e.message);
    }
    localStorage.removeItem("careercraft_user");
    setUser(null); setPage("dashboard"); setResumes([]);
  }

  function newResume() {
    setResume({ ...emptyResume, full_name: user?.name || "", email: user?.email || "" });
    setEditingId(null); setAnalysis(null); setPage("builder");
  }

  function editResume(item) {
    setResume({ ...emptyResume, ...item }); setEditingId(item.id); setAnalysis(null); setPage("builder");
  }

  async function saveResume(e) {
    e.preventDefault(); setBusy(true);
    try {
      const saved = await request(editingId ? `/resumes/${editingId}` : "/resumes", {
        method: editingId ? "PUT" : "POST", body: JSON.stringify(resume)
      });
      await loadData(); setResume({ ...emptyResume, ...saved }); setEditingId(saved.id);
      flash("Resume saved successfully.");
    } catch (e) { flash(e.message); }
    finally { setBusy(false); }
  }

  async function deleteResume(id) {
    if (!window.confirm("Delete this resume?")) return;
    try { await request(`/resumes/${id}`, { method: "DELETE" }); await loadData(); flash("Resume deleted."); }
    catch (e) { flash(e.message); }
  }

  async function analyzeResume() {
    setBusy(true);
    try { setAnalysis(await request("/tools/analyze", { method: "POST", body: JSON.stringify(resume) })); }
    catch (e) { flash(e.message); }
    finally { setBusy(false); }
  }

  async function generateLetter(e) {
    e.preventDefault(); setBusy(true);
    try {
      const data = await request("/tools/cover-letter", {
        method: "POST",
        body: JSON.stringify({ ...letterForm, name: user?.name })
      });
      setLetter(data.content); await loadData();
    } catch (e) { flash(e.message); }
    finally { setBusy(false); }
  }

  async function copyLetter() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(letter);
      flash("Cover letter copied.");
    } catch (e) {
      flash(e.message || "Could not copy the cover letter.");
    }
  }

  function printResume() { window.print(); }

  const nav = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "resumes", label: "My resumes", icon: FileText },
    { id: "builder", label: "Resume builder", icon: WandSparkles },
    { id: "cover", label: "Cover letter", icon: BriefcaseBusiness },
    { id: "career", label: "Career guide", icon: GraduationCap }
  ];

  if (!user) return (
    <div className="auth-shell">
      <a className="skip-link" href="#auth-main">Skip to sign in</a>
      <div className="auth-visual">
        <div className="brand light"><span className="brand-mark"><Sparkles size={19}/></span> CareerCraft</div>
        <div className="auth-copy">
          <span className="eyebrow">YOUR CAREER, REIMAGINED</span>
          <h1>Make your next move your <em>best move.</em></h1>
          <p>Create a resume that tells your story, discover your strengths and take the next step with confidence.</p>
          <div className="auth-points"><span><CheckCircle2/> Build polished resumes</span><span><CheckCircle2/> Get practical feedback</span><span><CheckCircle2/> Prepare for opportunities</span></div>
        </div>
        <div className="auth-foot">A smarter way to shape your future.</div>
      </div>
      <main className="auth-panel" id="auth-main">
        <div className="auth-card">
          <span className="eyebrow">WELCOME TO CAREERCRAFT</span>
          <h2>{authMode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="muted">{authMode === "login" ? "Sign in to continue building your future." : "Start creating your professional story today."}</p>
          <form onSubmit={submitAuth} className="stack">
            {authMode === "register" && <label>Full name<input required value={auth.name} onChange={e => setAuth({...auth, name:e.target.value})} placeholder="Your name"/></label>}
            <label>Email address<input required type="email" value={auth.email} onChange={e => setAuth({...auth, email:e.target.value})} placeholder="you@example.com"/></label>
            <label>Password<input required minLength="6" type="password" value={auth.password} onChange={e => setAuth({...auth, password:e.target.value})} placeholder="At least 6 characters"/></label>
            <button className="btn primary full" disabled={busy}>{busy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"} <ChevronRight size={17}/></button>
          </form>
          <p className="switch-auth">{authMode === "login" ? "New to CareerCraft?" : "Already have an account?"} <button type="button" onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}>{authMode === "login" ? "Create account" : "Sign in"}</button></p>
          <p className="tiny muted">By continuing, you agree to use CareerCraft responsibly and keep your account credentials private.</p>
        </div>
        </main>
      {notice && <div className="toast" role="status" aria-live="polite">{notice}</div>}
    </div>
  );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {mobileOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="brand"><span className="brand-mark"><Sparkles size={19}/></span> CareerCraft</div>
        <div className="side-caption">WORKSPACE</div>
        <nav aria-label="Main navigation">{nav.map(item => {
          const Icon = item.icon;
          return <button key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} aria-current={page === item.id ? "page" : undefined} onClick={() => { setPage(item.id); setMobileOpen(false); }}>
            <Icon size={18}/><span>{item.label}</span>{page === item.id && <span className="nav-dot"/>}
          </button>;
        })}</nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><Sparkles size={17}/></div><strong>Your next chapter starts here.</strong><p>Small improvements today can open big doors tomorrow.</p></div>
          <button className="nav-item logout" onClick={logout}><LogOut size={18}/> Sign out</button>
        </div>
      </aside>

      <main className="main-area" id="main-content">
        <header className="topbar">
          <button className="mobile-menu icon-btn" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X/> : <Menu/>}</button>
          <div className="crumb">Workspace <span>/</span> <b>{nav.find(n => n.id === page)?.label || "Overview"}</b></div>
          <div className="top-actions"><div className="top-date">YOUR CAREER WORKSPACE</div><div className="avatar">{user.name?.charAt(0)?.toUpperCase() || "U"}</div></div>
        </header>

        <div className="content">
          {page === "dashboard" && <>
            <section className="welcome-row"><div><span className="eyebrow">LET'S BUILD SOMETHING GREAT</span><h1>Good to see you, {user.name?.split(" ")[0]} <span className="wave">✦</span></h1><p className="muted">Your next opportunity begins with a strong story. Let's make yours stand out.</p></div><button className="btn primary" onClick={newResume}><Plus size={17}/> Create a resume</button></section>
            <section className="hero-card"><div className="hero-text"><span className="hero-pill"><Sparkles size={13}/> CAREERCRAFT STUDIO</span><h2>Your experience.<br/><em>Your ambition.</em> One powerful resume.</h2><p>Turn your skills, projects and goals into a clear professional story that moves you forward.</p><button className="btn white" onClick={newResume}>Build my resume <ChevronRight size={17}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="resume-float"><div className="mini-top"><div className="mini-avatar"/><div><b>{user.name}</b><small>Professional profile</small></div></div><div className="mini-line wide"/><div className="mini-line"/><div className="mini-section">EXPERIENCE</div><div className="mini-line wide"/><div className="mini-line mid"/><div className="mini-section">SKILLS</div><div className="skill-pills"><i/><i/><i/></div></div><div className="sparkle s1">✦</div><div className="sparkle s2">✧</div></div></section>
            <div className="section-heading"><div><h3>Your workspace</h3><p className="muted">A quick look at your career-building progress.</p></div></div>
            <section className="stats-grid"><Stat icon={<FileText/>} label="Resumes created" value={stats.resumes} tone="violet"/><Stat icon={<BriefcaseBusiness/>} label="Cover letters" value={stats.coverLetters} tone="orange"/><Stat icon={<Sparkles/>} label="Career tools" value="3" tone="green"/></section>
            <div className="section-heading"><div><h3>Pick up where you left off</h3><p className="muted">Your latest resume drafts.</p></div><button className="text-btn" onClick={() => setPage("resumes")}>View all <ChevronRight size={15}/></button></div>
            <ResumeList resumes={resumes.slice(0,3)} onEdit={editResume} onDelete={deleteResume} onCreate={newResume}/>
            <section className="quick-grid"><QuickCard icon={<WandSparkles/>} title="Resume analyzer" desc="Get practical suggestions to strengthen your resume." onClick={() => { if(resumes[0]) editResume(resumes[0]); else newResume(); }}/><QuickCard icon={<BriefcaseBusiness/>} title="Cover letter studio" desc="Create a tailored first draft for your next application." onClick={() => setPage("cover")}/><QuickCard icon={<GraduationCap/>} title="Career guide" desc="Explore skills and ways to prepare for your target role." onClick={() => setPage("career")}/></section>
          </>}

          {page === "resumes" && <><PageTitle eyebrow="YOUR DOCUMENTS" title="My resumes" subtitle="Manage your professional stories in one place." action={<button className="btn primary" onClick={newResume}><Plus size={17}/> New resume</button>}/><ResumeList resumes={resumes} onEdit={editResume} onDelete={deleteResume} onCreate={newResume}/></>}

          {page === "builder" && <><PageTitle eyebrow="RESUME STUDIO" title={editingId ? "Edit your resume" : "Build your resume"} subtitle="Add your details and shape them into a clear, professional profile." action={<button className="btn soft" onClick={() => setPage("resumes")}>Back to resumes</button>}/><div className="builder-layout"><form className="panel form-panel" onSubmit={saveResume}><div className="panel-heading"><div><h3>Personal information</h3><p className="muted">Start with the details employers need.</p></div><FileText/></div><div className="form-grid"><Field label="Resume title" value={resume.title} onChange={v=>setResume({...resume,title:v})}/><Field label="Full name *" value={resume.full_name} onChange={v=>setResume({...resume,full_name:v})} required/><Field label="Email *" type="email" value={resume.email} onChange={v=>setResume({...resume,email:v})} required/><Field label="Phone" value={resume.phone} onChange={v=>setResume({...resume,phone:v})}/><Field label="Location" value={resume.location} onChange={v=>setResume({...resume,location:v})}/></div><div className="form-divider"/><TextField label="Professional summary" hint="A short introduction about your strengths and goals." value={resume.summary} onChange={v=>setResume({...resume,summary:v})} placeholder="Motivated computer science student with an interest in..."/><TextField label="Education" hint="Degree, institution, graduation year and achievements." value={resume.education} onChange={v=>setResume({...resume,education:v})} placeholder="B.Tech in Computer Science — University, 2026"/><TextField label="Experience" hint="Internships, volunteering, freelance or relevant experience." value={resume.experience} onChange={v=>setResume({...resume,experience:v})} placeholder="Role / organization / dates&#10;• Describe what you did and the result..."/><TextField label="Skills" hint="Separate skills with commas." value={resume.skills} onChange={v=>setResume({...resume,skills:v})} placeholder="Python, React, SQL, Communication..."/><TextField label="Projects" hint="Project name, technologies and your contribution." value={resume.projects} onChange={v=>setResume({...resume,projects:v})} placeholder="CareerCraft — Built a full-stack career builder using..."/><div className="form-actions"><button type="submit" className="btn primary" disabled={busy}>{busy ? "Saving..." : "Save resume"} <CheckCircle2 size={17}/></button><button type="button" className="btn soft" onClick={printResume}><Download size={16}/> Print / Save PDF</button><button type="button" className="btn outline" onClick={analyzeResume}><Sparkles size={16}/> Analyze resume</button></div>{analysis && <div className="analysis-box"><div className="analysis-score"><strong>{analysis.score}</strong><span>/ 100</span><b>{analysis.label}</b></div><div><h4>Suggestions to improve</h4><ul>{analysis.suggestions.map((s,i)=><li key={i}>{s}</li>)}</ul><small>{analysis.note}</small></div></div>}</form><ResumePreview resume={resume}/></div></>}

          {page === "cover" && <><PageTitle eyebrow="APPLICATION STUDIO" title="Cover letter generator" subtitle="Create a tailored first draft, then personalize it for the role."/><div className="two-col"><form className="panel stack" onSubmit={generateLetter}><div className="panel-heading"><div><h3>Role details</h3><p className="muted">Tell us about the opportunity.</p></div><BriefcaseBusiness/></div><Field label="Job title *" value={letterForm.jobTitle} onChange={v=>setLetterForm({...letterForm,jobTitle:v})} placeholder="e.g. Frontend Developer" required/><Field label="Company *" value={letterForm.company} onChange={v=>setLetterForm({...letterForm,company:v})} placeholder="e.g. Acme Technologies" required/><TextField label="Relevant skills" value={letterForm.skills} onChange={v=>setLetterForm({...letterForm,skills:v})} placeholder="React, JavaScript, teamwork..."/><TextField label="Relevant experience" value={letterForm.experience} onChange={v=>setLetterForm({...letterForm,experience:v})} placeholder="Mention a project, internship or achievement..."/><button className="btn primary" disabled={busy}>{busy ? "Creating..." : "Generate cover letter"} <Sparkles size={16}/></button></form><div className="panel letter-panel"><div className="panel-heading"><div><h3>Your draft</h3><p className="muted">Review and personalize before sending.</p></div><FileText/></div>{letter ? <><pre className="letter-output">{letter}</pre><button className="btn soft" onClick={copyLetter}>Copy letter</button></> : <div className="empty-letter"><div className="empty-icon"><WandSparkles/></div><b>Your cover letter will appear here</b><p className="muted">Complete the role details to create your first draft.</p></div>}</div></div></>}

          {page === "career" && <><PageTitle eyebrow="GROW WITH PURPOSE" title="Career guide" subtitle="A few practical ways to turn your learning into career momentum."/><div className="career-grid"><CareerCard number="01" title="Choose a direction" desc="Pick 1–2 target roles that interest you. Read job descriptions and note the skills employers repeatedly request." tags={["Research roles","Set a goal"]}/><CareerCard number="02" title="Build proof of skills" desc="Create small projects, contribute to open source, complete relevant coursework and document what you learned." tags={["Portfolio","Projects"]}/><CareerCard number="03" title="Strengthen your profile" desc="Keep your resume concise, quantify real outcomes and tailor your summary and skills to each application." tags={["Resume","LinkedIn"]}/><CareerCard number="04" title="Prepare and reflect" desc="Practice explaining your projects, prepare examples of teamwork and problem-solving, and learn from each interview." tags={["Interview prep","Practice"]}/></div><div className="panel career-note"><Sparkles/><div><b>Remember: progress beats perfection.</b><p className="muted">Choose one small action this week: improve a project README, ask for feedback on your resume or practice a technical explanation.</p></div></div></>}
        </div>
        <footer className="footer">© 2026 CareerCraft <span>Craft your story. Shape your future.</span></footer>
      </main>
      {notice && <div className="toast" role="status" aria-live="polite"><CheckCircle2 size={17}/>{notice}</div>}
    </div>
  );
}

function Stat({icon,label,value,tone}) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>; }
function PageTitle({eyebrow,title,subtitle,action}) { return <div className="page-title"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p className="muted">{subtitle}</p></div>{action}</div>; }
function Field({label,value,onChange,type="text",placeholder="",required=false}) { return <label className="field">{label}<input type={type} value={value || ""} onChange={e=>onChange(e.target.value)} placeholder={placeholder} required={required}/></label>; }
function TextField({label,hint,value,onChange,placeholder=""}) { return <label className="field">{label}{hint && <small>{hint}</small>}<textarea rows="4" value={value || ""} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></label>; }
function ResumeList({resumes,onEdit,onDelete,onCreate}) {
  if (!resumes.length) return <div className="empty-state"><div className="empty-icon"><FileText/></div><h3>Your first resume is waiting</h3><p className="muted">Create a resume to organize your experience, education and skills.</p><button className="btn primary" onClick={onCreate}><Plus size={16}/> Create resume</button></div>;
  return <div className="resume-list">{resumes.map(r=><div className="resume-row" key={r.id}><div className="doc-icon"><FileText/></div><div className="resume-info"><b>{r.title || "My Resume"}</b><span>{r.full_name} · Updated {new Date(r.updated_at || r.created_at).toLocaleDateString()}</span></div><span className="status-chip">Draft</span><button className="icon-btn" title="Edit" onClick={()=>onEdit(r)}><WandSparkles size={17}/></button><button className="icon-btn danger" title="Delete" onClick={()=>onDelete(r.id)}><Trash2 size={17}/></button></div>)}</div>;
}
function QuickCard({icon,title,desc,onClick}) { return <button className="quick-card" onClick={onClick}><div className="quick-icon">{icon}</div><b>{title}</b><p>{desc}</p><span>Explore tool <ChevronRight size={14}/></span></button>; }
function CareerCard({number,title,desc,tags}) { return <div className="career-card"><span className="career-number">{number}</span><h3>{title}</h3><p>{desc}</p><div className="tag-row">{tags.map(t=><span key={t}>{t}</span>)}</div></div>; }
function ResumePreview({resume}) {
  return <div className="preview-wrap"><div className="preview-label"><span>LIVE PREVIEW</span><span>US LETTER / A4</span></div><article className="resume-paper"><h2>{resume.full_name || "Your Name"}</h2><div className="paper-contact">{[resume.email,resume.phone,resume.location].filter(Boolean).join("  |  ") || "Email  |  Phone  |  Location"}</div>{[["PROFILE",resume.summary],["EDUCATION",resume.education],["EXPERIENCE",resume.experience],["SKILLS",resume.skills],["PROJECTS",resume.projects]].map(([heading,content])=><section className="paper-section" key={heading}><h4>{heading}</h4><p>{content || "Your content will appear here as you fill in the form."}</p></section>)}</article><p className="preview-hint"><AlertCircle size={14}/> Preview updates as you type. Use Print / Save PDF to export.</p></div>;
}

export default App;
