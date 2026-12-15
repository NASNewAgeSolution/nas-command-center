let DB = null;
let APP_MODE = "local"; // "supabase" when deployed on Vercel with env vars
let SB = null;
let SB_USER = null;
let currentJobFilter = "All";
let currentLeadFilter = "All";
let currentDocFilter = "All";
let pendingDropFile = null;
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth();
let calSelectedDate = new Date().toISOString().slice(0, 10);
let tempJobNotes = [];
let tempLeadNotes = [];
let lastQuoteText = "";

const PRICING = {
  it: {
    none: { name: "None", price: 0, hours: 0, sla: "-" },
    essential: {
      name: "NAS IT Essential",
      price: 349,
      hours: 0,
      sla: "Next Business Day (8 hrs)",
      inc: [
        "24/7 RMM device health monitoring & alerts",
        "Automated Windows/macOS & 3rd-party patching",
        "Domain registration coordination & DNS (MX/SPF/DKIM/DMARC)",
        "M365 / Google Workspace licence seat management",
        "Centralized IT asset & software inventory register",
        "Discounted contracted hourly rate (R595/hr remote)"
      ],
      exc: [
        "No included monthly remote helpdesk hours",
        "Backup & Cybersecurity (separate Cyber Resilience plan)",
        "On-site visits & call-out fees (R495 + R795/hr)",
        "Laptop setups, OS upgrades & M365 licence fees"
      ]
    },
    business: {
      name: "NAS IT Business",
      price: 549,
      hours: 0.5,
      sla: "4 Business Hours",
      inc: [
        "Everything in NAS IT Essential",
        "0.5 hr/user/mo pooled remote IT helpdesk (e.g. 10 users = 5 hrs)",
        "Full M365 / Google day-to-day user administration",
        "Standard user onboarding & offboarding (via pooled hours)",
        "Remote printer, Wi-Fi & office network troubleshooting",
        "3rd-party ISP, VoIP & software vendor liaison"
      ],
      exc: [
        "Backup & Cybersecurity (separate Cyber Resilience plan)",
        "On-site visits & call-out fees (R495 + R795/hr)",
        "Hours exceeding monthly pool (R595/hr)",
        "Major IT projects, hardware & M365 licences"
      ]
    },
    complete: {
      name: "NAS IT Complete",
      price: 849,
      hours: 1.5,
      sla: "1–2 Business Hours (Priority)",
      inc: [
        "Everything in NAS IT Business",
        "1.5 hrs/user/mo pooled (or Fair-Use Unlimited routine remote)",
        "Included standard employee laptop setups & offboarding",
        "Routine OS lifecycle upgrades (Win 10 -> 11 on compatible PCs)",
        "1x scheduled preventative on-site visit/mo (10+ users; quarterly <10)",
        "Domain, SSL, hosting & warranty expiry tracking + Quarterly IT Review"
      ],
      exc: [
        "Backup & Cybersecurity (separate Cyber Resilience plan)",
        "Unscheduled emergency on-site dispatches",
        "Bulk IT projects (10+ devices at once, office moves, server builds)",
        "Paid OS licences (Win Home -> Pro) & hardware"
      ]
    }
  },
  cyber: {
    none: { name: "None", price: 0 },
    essential: {
      name: "NAS Essential (Cyber)",
      price: 699,
      inc: [
        "Workstation backup (configured Acronis protection plan)",
        "300 GB workstation backup storage allocation",
        "Microsoft 365 cloud backup (Exchange, OneDrive, SharePoint, Teams)",
        "Managed backup health monitoring & status reporting",
        "Assisted recovery support"
      ],
      exc: [
        "Endpoint security / anti-malware / EDR",
        "Employee security awareness training",
        "Server/VM backups & Disaster Recovery (add-ons)",
        "Day-to-day IT helpdesk support (separate IT Management plan)"
      ]
    },
    secure: {
      name: "NAS Business Secure",
      price: 999,
      inc: [
        "Everything in NAS Essential Cyber (Workstation + M365 backup, 300 GB)",
        "Endpoint security & anti-malware",
        "Anti-ransomware protection capabilities",
        "Agreed endpoint monitoring & management",
        "Employee security awareness training",
        "Managed backup monitoring, recovery & reporting"
      ],
      exc: [
        "Advanced MDR / 24/7 SOC (available as add-on)",
        "Server / VM backups & Cloud DR (add-ons)",
        "Day-to-day IT helpdesk hours (separate IT Management plan)"
      ]
    },
    complete: {
      name: "NAS Complete (Cyber)",
      price: 1499,
      inc: [
        "Ultimate Workstation protection (Advanced Endpoint / EDR)",
        "Ultimate Microsoft 365 protection (backup + security posture)",
        "Employee security awareness training",
        "Managed security oversight per service scope",
        "Defined backup & recovery capabilities"
      ],
      exc: [
        "Ultimate Server / VM & full Cloud DR (add-ons)",
        "Day-to-day IT helpdesk & on-site visits (separate IT Management plan)"
      ]
    }
  },
  web: {
    none: { name: "None", price: 0 },
    essential: { name: "Web Essential", price: 795, hrs: "Up to 1 hr/mo" },
    growth: { name: "Web Business Growth", price: 1750, hrs: "2 hrs/mo" },
    ecom: { name: "Web E-Commerce / Custom", price: 3450, hrs: "4–5 hrs/mo" }
  },
  addons: [
    { id: "a_setup_std", name: "New Employee Laptop Setup (Standard)", price: 1150 },
    { id: "a_setup_mig", name: "New Laptop Setup + Full Data Migration", price: 1650 },
    { id: "a_win11_in", name: "Windows 10 -> 11 In-Place Upgrade", price: 950 },
    { id: "a_win11_cln", name: "Windows 11 Clean Install + Migration", price: 1550 },
    { id: "a_compat", name: "Hardware / Win 11 Compatibility Check", price: 395 },
    { id: "a_offboard", name: "Employee Offboarding & Data Handover", price: 750 },
    { id: "a_domain", name: "Domain, DNS & Email Auth (SPF/DKIM/DMARC)", price: 850 },
    { id: "a_m365", name: "M365 / Google Mailbox Setup (per user)", price: 450 },
    { id: "a_printer", name: "Office Printer / Wi-Fi / Router Setup", price: 750 },
    { id: "a_malware", name: "Malware Cleanup & Emergency Recovery", price: 1500 },
    { id: "a_cctv_wl", name: "CCTV Installation — Wireless / Solar (Labour per Camera)", price: 495 },
    { id: "a_cctv_wd", name: "CCTV Installation — Wired IP / PoE (Labour per Camera)", price: 850 },
    { id: "a_wifi_ext", name: "Wi-Fi Extension / Hardwired AP Install (Labour per AP)", price: 1250 },
    { id: "a_bio_ta", name: "Biometrics — Time & Attendance Only (Labour per Unit)", price: 1450 },
    { id: "a_bio_ac", name: "Biometrics — Full Door Access + Maglock (Labour per Door)", price: 2450 },
    { id: "a_callout", name: "Local On-Site Call-Out Fee (within 25 km)", price: 495 },
    { id: "a_rem_hr", name: "Ad-Hoc Remote Support Hours (R750/hr)", price: 750 },
    { id: "a_ons_hr", name: "Ad-Hoc On-Site Support Hours (R950/hr)", price: 950 }
  ]
};

function todayStr() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}
function nowStamp() {
  const d = new Date();
  return d.toISOString().slice(0, 10) + " " + d.toTimeString().slice(0, 5);
}
function fmtZAR(n) {
  return "R" + Math.round(Number(n) || 0).toLocaleString("en-ZA");
}
function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}

function getStarterDB(ownerEmail) {
  const today = todayStr();
  return {
    settings: {
      pin: "NAS2026",
      ownerName: ownerEmail ? ownerEmail.split("@")[0] : "Stephan Engelbrecht",
      companyName: "New Age Solutions (NAS)"
    },
    jobs: [
      {
        id: "job-101",
        title: "New Employee Laptop Setup + Win 10 to 11 Upgrade",
        client: "Apex Legal Inc.",
        category: "Ad-Hoc / Once-Off",
        status: "In Progress",
        priority: "High",
        dueDate: today,
        value: 2550,
        progress: 60,
        notes: [{ ts: nowStamp(), text: "Sample job — edit or delete anytime." }],
        createdAt: today
      }
    ],
    leads: [
      {
        id: "lead-201",
        name: "Johan van der Merwe",
        company: "Vdm & Associates Attorneys",
        companyType: "Legal / Law Firm",
        email: "johan@vdmattorneys.co.za",
        phone: "082 555 1234",
        users: 12,
        status: "Interested",
        interests: ["NAS IT Business", "NAS Business Secure", "Website Care"],
        nextFollowUp: today,
        estMonthly: 16720,
        notes: [{ ts: nowStamp(), text: "Sample lead — edit or delete anytime." }],
        createdAt: today
      }
    ],
    tasks: [
      { id: "task-301", title: "Upload your NAS PDF packages & sales decks into Document Center", dueDate: today, priority: "High", done: false }
    ],
    renewals: [],
    documents: []
  };
}

async function loadDB() {
  try {
    const cfgRes = await fetch("/api/config");
    const cfg = await cfgRes.json();
    if (cfg.mode === "supabase" && cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase) {
      APP_MODE = "supabase";
      SB = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
      document.getElementById("login-cloud-fields").style.display = "block";
      document.getElementById("login-local-fields").style.display = "none";
      document.getElementById("login-hint").innerHTML = "Secured by <strong>Supabase Cloud Auth</strong>";
      const { data } = await SB.auth.getSession();
      if (data && data.session && data.session.user) {
        SB_USER = data.session.user;
        await loadSupabaseWorkspace();
        unlockApp();
      }
      return;
    }
  } catch (e) {
    // fallback to local mode
  }

  APP_MODE = "local";
  const res = await fetch("/api/db");
  DB = await res.json();
  initAuth();
}

async function loadSupabaseWorkspace() {
  const { data, error } = await SB
    .from("nas_workspaces")
    .select("data")
    .eq("user_id", SB_USER.id)
    .maybeSingle();

  if (error) {
    showToast("Supabase read error: " + error.message);
    DB = getStarterDB(SB_USER.email);
    return;
  }
  if (!data || !data.data || !data.data.jobs) {
    DB = getStarterDB(SB_USER.email);
    await SB.from("nas_workspaces").upsert({ user_id: SB_USER.id, data: DB, updated_at: new Date().toISOString() });
  } else {
    DB = data.data;
    DB.documents = DB.documents || [];
    DB.renewals = DB.renewals || [];
  }
}

async function persistDB(toastMsg) {
  if (APP_MODE === "supabase" && SB && SB_USER) {
    const { error } = await SB
      .from("nas_workspaces")
      .upsert({ user_id: SB_USER.id, data: DB, updated_at: new Date().toISOString() });
    if (error) showToast("Save error: " + error.message);
  } else {
    await fetch("/api/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(DB)
    });
  }
  renderAll();
  if (toastMsg) showToast(toastMsg);
}

/* AUTH */
function initAuth() {
  const saved = localStorage.getItem("nas_auth_ok");
  if (saved === "1") {
    unlockApp();
  }
}
async function handleLogin() {
  const errEl = document.getElementById("login-error");
  errEl.textContent = "";

  if (APP_MODE === "supabase" && SB) {
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    if (!email || !password) {
      errEl.textContent = "Please enter your email and password.";
      return;
    }
    const btn = document.getElementById("login-submit-btn");
    btn.disabled = true;
    btn.textContent = "Signing in...";
    const { data, error } = await SB.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    btn.textContent = "Sign In to Dashboard";
    if (error) {
      errEl.textContent = error.message;
      return;
    }
    SB_USER = data.user;
    await loadSupabaseWorkspace();
    unlockApp();
    return;
  }

  const pin = document.getElementById("login-pin").value.trim();
  const expected = (DB && DB.settings && DB.settings.pin) || "NAS2026";
  if (pin === expected) {
    if (document.getElementById("login-remember").checked) {
      localStorage.setItem("nas_auth_ok", "1");
    }
    unlockApp();
  } else {
    errEl.textContent = "Incorrect PIN. Try again.";
  }
}
async function handleLogout() {
  if (APP_MODE === "supabase" && SB) {
    await SB.auth.signOut();
    SB_USER = null;
  } else {
    localStorage.removeItem("nas_auth_ok");
    document.getElementById("login-pin").value = "";
  }
  document.getElementById("app-shell").style.display = "none";
  const mbn = document.getElementById("mobile-bottom-nav");
  if (mbn) mbn.classList.remove("ready");
  document.getElementById("login-screen").style.display = "flex";
}
function unlockApp() {
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("app-shell").style.display = "flex";
  const mbn = document.getElementById("mobile-bottom-nav");
  if (mbn) mbn.classList.add("ready");
  const d = new Date();
  document.getElementById("topbar-date").textContent =
    d.toLocaleDateString("en-ZA", { weekday: "long", year: "numeric", month: "long", day: "numeric" }) +
    " • Welcome back, " + ((DB.settings && DB.settings.ownerName) || "NAS Admin");
  initQuoteAddons();
  renderAll();
  calcQuote();
  switchPricingTab("it", document.querySelector("#pricing-tabs .pill"));
}

/* NAVIGATION */
const VIEW_TITLES = {
  overview: "Daily Overview",
  jobs: "Jobs & Projects Tracker",
  leads: "Leads & Client Pipeline (CRM)",
  tasks: "Daily Tasks & Client Renewals",
  quote: "Live Phone Quote Estimator",
  pricing: "NAS Pricing & Scope Reference",
  documents: "NAS Document Center"
};
function toggleMobileMenu() {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebar-backdrop").classList.toggle("open");
}
function closeMobileMenu() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebar-backdrop").classList.remove("open");
}

function switchView(id) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + id).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === id));
  document.querySelectorAll(".mbn-btn").forEach(b => b.classList.toggle("active", b.dataset.view === id));
  document.getElementById("topbar-heading").textContent = VIEW_TITLES[id] || "NAS Dashboard";
  closeMobileMenu();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderAll() {
  updateSidebarBadges();
  renderOverview();
  renderJobs();
  renderLeads();
  renderTasksAndRenewals();
  renderDocuments();
}

function updateSidebarBadges() {
  const openJobs = DB.jobs.filter(j => j.status !== "Completed").length;
  const activeLeads = DB.leads.filter(l => ["To Reach Out", "Reached Out", "Interested"].includes(l.status)).length;
  const openTasks = DB.tasks.filter(t => !t.done).length;
  const docCount = (DB.documents || []).length;
  document.getElementById("badge-jobs").textContent = openJobs;
  document.getElementById("badge-leads").textContent = activeLeads;
  document.getElementById("badge-tasks").textContent = openTasks;
  const bd = document.getElementById("badge-docs");
  if (bd) bd.textContent = docCount;
}

/* OVERVIEW */
function renderOverview() {
  const today = todayStr();
  const totalJobs = DB.jobs.length;
  const completedJobs = DB.jobs.filter(j => j.status === "Completed").length;
  const pendingJobs = DB.jobs.filter(j => j.status === "Pending").length;
  const inProgJobs = DB.jobs.filter(j => j.status === "In Progress" || j.status === "Waiting on Client").length;
  const toReach = DB.leads.filter(l => l.status === "To Reach Out").length;
  const reached = DB.leads.filter(l => l.status === "Reached Out").length;
  const interested = DB.leads.filter(l => l.status === "Interested").length;
  const won = DB.leads.filter(l => l.status === "Won / Active Client").length;
  const dueTasks = DB.tasks.filter(t => !t.done && t.dueDate && t.dueDate <= today).length;
  const mrrPipeline = DB.leads
    .filter(l => ["To Reach Out", "Reached Out", "Interested"].includes(l.status))
    .reduce((s, l) => s + (Number(l.estMonthly) || 0), 0);

  // Average job completion ring
  const avgPct = totalJobs
    ? Math.round(DB.jobs.reduce((s, j) => s + (Number(j.progress) || 0), 0) / totalJobs)
    : 0;
  const circ = 2 * Math.PI * 50;
  const offset = circ - (avgPct / 100) * circ;

  const ownerFirst = ((DB.settings && DB.settings.ownerName) || "Stephan").split(" ")[0];
  document.getElementById("overview-hero").innerHTML = `
    <div style="position:relative; z-index:2;">
      <div class="hero-pill-tag">● NAS Operations Pulse &bull; Live</div>
      <h2>Your NAS desk is on track today, ${esc(ownerFirst)}.</h2>
      <p>You have <strong>${pendingJobs + inProgJobs} active job(s)</strong>, <strong>${toReach + interested} priority lead(s)</strong>, and <strong>${dueTasks} task(s)</strong> due today.</p>
      <div class="hero-mini-stats">
        <div class="hero-mini-stat"><div class="hms-val">${pendingJobs + inProgJobs}</div><div class="hms-lbl">Active Jobs</div></div>
        <div class="hero-mini-stat"><div class="hms-val">${completedJobs}</div><div class="hms-lbl">Completed</div></div>
        <div class="hero-mini-stat"><div class="hms-val">${interested}</div><div class="hms-lbl">Hot Leads</div></div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" onclick="openJobModal()">+ Log New Job</button>
        <button class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.12); color:#fff; border-color:rgba(255,255,255,0.25);" onclick="switchView('quote')">⚡ Open Phone Quote</button>
      </div>
    </div>
    <div class="ring-wrap" style="z-index:2;">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="10"></circle>
        <circle cx="60" cy="60" r="50" fill="none" stroke="#38bdf8" stroke-width="10" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"></circle>
      </svg>
      <div class="ring-center">
        <div class="ring-pct">${avgPct}%</div>
        <div class="ring-lbl">Job Progress</div>
      </div>
    </div>
  `;

  // Interactive Mini Calendar Card
  renderInteractiveCalendar();

  // 4 Glassy Bento KPI Cards (1 Accent Gradient Card for Pipeline)
  document.getElementById("overview-kpis").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-head-row"><span class="kpi-icon-pill">🛠️</span><span class="kpi-trend">${pendingJobs} pending</span></div>
      <div class="kpi-value">${pendingJobs + inProgJobs}</div>
      <div class="kpi-label">Active Jobs &amp; Projects</div>
      <div class="kpi-sub">${inProgJobs} in progress &bull; ${completedJobs} completed</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-head-row"><span class="kpi-icon-pill">📞</span><span class="kpi-trend">${toReach} to call</span></div>
      <div class="kpi-value">${toReach + reached + interested}</div>
      <div class="kpi-label">Open Sales Pipeline</div>
      <div class="kpi-sub">${interested} interested &bull; ${won} won clients</div>
    </div>
    <div class="kpi-card accent">
      <div class="kpi-head-row"><span class="kpi-icon-pill">💰</span><span class="kpi-trend">MRR</span></div>
      <div class="kpi-value">${fmtZAR(mrrPipeline)}</div>
      <div class="kpi-label">Est. Monthly Pipeline</div>
      <div class="kpi-sub">Potential recurring revenue (Excl. VAT)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-head-row"><span class="kpi-icon-pill">✅</span><span class="kpi-trend">${dueTasks} today</span></div>
      <div class="kpi-value">${DB.tasks.filter(t => !t.done).length}</div>
      <div class="kpi-label">Outstanding Tasks</div>
      <div class="kpi-sub">${(DB.renewals || []).length} client renewals tracked</div>
    </div>
  `;

  // Pipeline & Breakdown Visual Bars
  const maxStage = Math.max(1, toReach, reached, interested, won, pendingJobs, inProgJobs, completedJobs);
  document.getElementById("overview-charts").innerHTML = `
    <div class="chart-bar-list">
      <div class="chart-bar-row">
        <div class="chart-bar-meta"><span>Leads: To Reach Out</span><span>${toReach}</span></div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(toReach / maxStage) * 100}%; background:linear-gradient(90deg,#6366f1,#818cf8);"></div></div>
      </div>
      <div class="chart-bar-row">
        <div class="chart-bar-meta"><span>Leads: Reached Out</span><span>${reached}</span></div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(reached / maxStage) * 100}%; background:linear-gradient(90deg,#0284c7,#38bdf8);"></div></div>
      </div>
      <div class="chart-bar-row">
        <div class="chart-bar-meta"><span>Leads: Interested (Hot)</span><span>${interested}</span></div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(interested / maxStage) * 100}%; background:linear-gradient(90deg,#059669,#34d399);"></div></div>
      </div>
      <div class="chart-bar-row">
        <div class="chart-bar-meta"><span>Jobs: Pending &amp; In Progress</span><span>${pendingJobs + inProgJobs}</span></div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${((pendingJobs + inProgJobs) / Math.max(1, totalJobs)) * 100}%; background:linear-gradient(90deg,#d97706,#fbbf24);"></div></div>
      </div>
      <div class="chart-bar-row">
        <div class="chart-bar-meta"><span>Jobs: Completed</span><span>${completedJobs}</span></div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(completedJobs / Math.max(1, totalJobs)) * 100}%; background:linear-gradient(90deg,#059669,#10b981);"></div></div>
      </div>
    </div>
  `;

  // Active Jobs
  const activeJobs = DB.jobs.filter(j => j.status !== "Completed").slice(0, 5);
  document.getElementById("overview-jobs").innerHTML = activeJobs.length
    ? activeJobs.map(j => `
      <div class="queue-item">
        <div>
          <div class="queue-title">${esc(j.title)}</div>
          <div class="queue-sub">${esc(j.client)} &bull; Due: ${esc(j.dueDate || "TBD")} &bull; ${fmtZAR(j.value)}</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="badge ${statusBadgeClass(j.status)}">${esc(j.status)} (${j.progress || 0}%)</span>
          <button class="btn btn-outline btn-xs" onclick="openJobModal('${j.id}')">Open</button>
        </div>
      </div>`).join("")
    : `<p style="color:#64748b; font-size:13px;">All caught up! No outstanding jobs right now.</p>`;

  // Leads needing outreach / follow-up
  const hotLeads = DB.leads.filter(l => ["To Reach Out", "Reached Out", "Interested"].includes(l.status)).slice(0, 5);
  document.getElementById("overview-leads").innerHTML = hotLeads.length
    ? hotLeads.map(l => `
      <div class="queue-item">
        <div>
          <div class="queue-title">${esc(l.company)} <span style="font-weight:500; color:#64748b;">(${esc(l.name)})</span></div>
          <div class="queue-sub">${esc(l.companyType || "SME")} &bull; ${l.users || 0} users &bull; Follow-up: ${esc(l.nextFollowUp || "ASAP")}</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <span class="badge ${leadBadgeClass(l.status)}">${esc(l.status)}</span>
          <button class="btn btn-outline btn-xs" onclick="openLeadModal('${l.id}')">Open</button>
        </div>
      </div>`).join("")
    : `<p style="color:#64748b; font-size:13px;">No active leads in pipeline. Add a prospect to start tracking!</p>`;

  // Tasks
  const openTasks = DB.tasks.filter(t => !t.done).slice(0, 4);
  document.getElementById("overview-tasks").innerHTML = openTasks.length
    ? openTasks.map(t => `
      <div class="queue-item">
        <label style="display:flex; align-items:center; gap:9px; cursor:pointer; flex:1;">
          <input type="checkbox" onchange="toggleTask('${t.id}')" />
          <div>
            <div class="queue-title">${esc(t.title)}</div>
            <div class="queue-sub">Due: ${esc(t.dueDate || "Anytime")}</div>
          </div>
        </label>
        <span class="badge b-${(t.priority || "medium").toLowerCase()}">${esc(t.priority)}</span>
      </div>`).join("")
    : `<p style="color:#64748b; font-size:13px;">No pending tasks today!</p>`;

  // Renewals
  renderRenewalsInto("overview-renewals", 3);
}

/* JOBS */
function statusBadgeClass(s) {
  if (s === "Pending") return "b-pending";
  if (s === "In Progress") return "b-progress";
  if (s === "Waiting on Client") return "b-waiting";
  return "b-done";
}

function renderJobs() {
  const statuses = ["All", "Pending", "In Progress", "Waiting on Client", "Completed"];
  document.getElementById("job-status-pills").innerHTML = statuses.map(s => {
    const cnt = s === "All" ? DB.jobs.length : DB.jobs.filter(j => j.status === s).length;
    return `<button class="pill ${currentJobFilter === s ? "active" : ""}" onclick="currentJobFilter='${s}'; renderJobs()">${s} (${cnt})</button>`;
  }).join("");

  const q = (document.getElementById("job-search").value || "").toLowerCase();
  const rows = DB.jobs.filter(j => {
    if (currentJobFilter !== "All" && j.status !== currentJobFilter) return false;
    if (!q) return true;
    return (j.title + " " + j.client + " " + j.category + " " + (j.notes || []).map(n => n.text).join(" ")).toLowerCase().includes(q);
  });

  document.getElementById("jobs-tbody").innerHTML = rows.length
    ? rows.map(j => `
      <tr>
        <td>
          <strong>${esc(j.title)}</strong>
          <div style="font-size:11.5px; color:#64748b;">${(j.notes || []).length} note(s)${j.notes && j.notes.length ? " • Latest: " + esc(j.notes[j.notes.length - 1].text.slice(0, 55)) : ""}</div>
        </td>
        <td><strong>${esc(j.client)}</strong></td>
        <td><span class="tag-chip">${esc(j.category)}</span></td>
        <td>
          <select onchange="quickJobStatus('${j.id}', this.value)" style="padding:4px 6px; border-radius:6px; border:1px solid #cbd5e1; font-size:12px; font-weight:600;">
            ${["Pending", "In Progress", "Waiting on Client", "Completed"].map(st => `<option ${j.status === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </td>
        <td><span class="badge b-${(j.priority || "medium").toLowerCase()}">${esc(j.priority)}</span></td>
        <td>
          <div class="prog-wrap">
            <div class="prog-bar"><div class="prog-fill ${j.status === "Completed" ? "done" : ""}" style="width:${j.progress || 0}%"></div></div>
            <span style="font-size:11.5px; font-weight:700;">${j.progress || 0}%</span>
          </div>
        </td>
        <td style="white-space:nowrap;">${esc(j.dueDate || "-")}</td>
        <td style="font-weight:700; color:#0369a1; white-space:nowrap;">${fmtZAR(j.value)}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline btn-xs" onclick="openJobModal('${j.id}')">Edit / Notes</button>
        </td>
      </tr>`).join("")
    : `<tr><td colspan="9" style="text-align:center; padding:24px; color:#64748b;">No jobs match this filter.</td></tr>`;
}

async function quickJobStatus(id, newStatus) {
  const job = DB.jobs.find(j => j.id === id);
  if (!job) return;
  job.status = newStatus;
  if (newStatus === "Completed") job.progress = 100;
  await persistDB(`Job marked as ${newStatus}`);
}

function openJobModal(id = null) {
  const job = id ? DB.jobs.find(j => j.id === id) : null;
  document.getElementById("modal-job-title").textContent = job ? "Edit Job & Progress Notes" : "Log New Job / Project";
  document.getElementById("j-id").value = job ? job.id : "";
  document.getElementById("j-title").value = job ? job.title : "";
  document.getElementById("j-client").value = job ? job.client : "";
  document.getElementById("j-category").value = job ? job.category : "IT Management";
  document.getElementById("j-status").value = job ? job.status : "Pending";
  document.getElementById("j-priority").value = job ? job.priority : "Medium";
  document.getElementById("j-due").value = job ? (job.dueDate || "") : todayStr();
  document.getElementById("j-value").value = job ? (job.value || 0) : "";
  const prog = job ? (job.progress || 0) : 0;
  document.getElementById("j-progress").value = prog;
  document.getElementById("j-prog-label").textContent = prog + "%";
  document.getElementById("j-delete-btn").style.display = job ? "inline-flex" : "none";
  tempJobNotes = job ? JSON.parse(JSON.stringify(job.notes || [])) : [];
  renderTempNotes("job");
  document.getElementById("modal-job").classList.add("open");
}

function renderTempNotes(kind) {
  const arr = kind === "job" ? tempJobNotes : tempLeadNotes;
  const el = document.getElementById(kind === "job" ? "j-notes-log" : "l-notes-log");
  el.innerHTML = arr.length
    ? arr.map(n => `<div class="note-entry"><span class="note-ts">[${esc(n.ts)}]</span>${esc(n.text)}</div>`).join("")
    : `<div style="font-size:12px; color:#94a3b8;">No notes logged yet.</div>`;
}

function addTempNote(kind) {
  const inp = document.getElementById(kind === "job" ? "j-new-note" : "l-new-note");
  const txt = inp.value.trim();
  if (!txt) return;
  const arr = kind === "job" ? tempJobNotes : tempLeadNotes;
  arr.push({ ts: nowStamp(), text: txt });
  inp.value = "";
  renderTempNotes(kind);
}

async function saveJob() {
  const title = document.getElementById("j-title").value.trim();
  const client = document.getElementById("j-client").value.trim();
  if (!title || !client) return showToast("Please enter a Job Title and Client.");
  addTempNote("job");
  const id = document.getElementById("j-id").value;
  const status = document.getElementById("j-status").value;
  let progress = Number(document.getElementById("j-progress").value) || 0;
  if (status === "Completed") progress = 100;

  const payload = {
    id: id || "job-" + Date.now(),
    title,
    client,
    category: document.getElementById("j-category").value,
    status,
    priority: document.getElementById("j-priority").value,
    dueDate: document.getElementById("j-due").value,
    value: Number(document.getElementById("j-value").value) || 0,
    progress,
    notes: tempJobNotes,
    createdAt: todayStr()
  };

  if (id) {
    const idx = DB.jobs.findIndex(j => j.id === id);
    if (idx >= 0) DB.jobs[idx] = payload;
  } else {
    DB.jobs.unshift(payload);
  }
  closeModal("modal-job");
  await persistDB("Job saved");
}

async function deleteCurrentJob() {
  const id = document.getElementById("j-id").value;
  if (!id || !confirm("Delete this job permanently?")) return;
  DB.jobs = DB.jobs.filter(j => j.id !== id);
  closeModal("modal-job");
  await persistDB("Job deleted");
}

/* LEADS & CRM */
function leadBadgeClass(s) {
  if (s === "To Reach Out") return "b-toreach";
  if (s === "Reached Out") return "b-reached";
  if (s === "Interested") return "b-interested";
  if (s === "Won / Active Client") return "b-won";
  return "b-notint";
}

function waLink(phone, name, company) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "27" + digits.slice(1);
  const msg = encodeURIComponent(`Hi ${name || ""}, this is Stephan from New Age Solutions (NAS) following up regarding IT Management & Cyber Resilience for ${company || "your business"}.`);
  return `https://wa.me/${digits}?text=${msg}`;
}

function renderLeads() {
  const stages = ["All", "To Reach Out", "Reached Out", "Interested", "Won / Active Client", "Not Interested"];
  document.getElementById("lead-status-pills").innerHTML = stages.map(s => {
    const cnt = s === "All" ? DB.leads.length : DB.leads.filter(l => l.status === s).length;
    return `<button class="pill ${currentLeadFilter === s ? "active" : ""}" onclick="currentLeadFilter='${s}'; renderLeads()">${s} (${cnt})</button>`;
  }).join("");

  const q = (document.getElementById("lead-search").value || "").toLowerCase();
  const list = DB.leads.filter(l => {
    if (currentLeadFilter !== "All" && l.status !== currentLeadFilter) return false;
    if (!q) return true;
    return (l.name + " " + l.company + " " + l.companyType + " " + l.email + " " + (l.interests || []).join(" ")).toLowerCase().includes(q);
  });

  document.getElementById("leads-grid").innerHTML = list.length
    ? list.map(l => {
      const latestNote = (l.notes && l.notes.length) ? l.notes[l.notes.length - 1] : null;
      return `
      <div class="lead-card">
        <div class="lead-top">
          <div>
            <div class="lead-company">${esc(l.company)}</div>
            <div class="lead-person">${esc(l.name)} &bull; ${esc(l.companyType || "SME")}</div>
          </div>
          <select onchange="quickLeadStatus('${l.id}', this.value)" class="badge ${leadBadgeClass(l.status)}" style="border:none; cursor:pointer; padding:4px 8px;">
            ${stages.slice(1).map(st => `<option style="background:#fff; color:#0f172a;" ${l.status === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </div>

        <div class="lead-meta">
          <div>📧 <a href="mailto:${esc(l.email)}">${esc(l.email || "-")}</a></div>
          <div>📱 <a href="tel:${esc(l.phone)}">${esc(l.phone || "-")}</a></div>
          <div>👥 <strong>${l.users || 0}</strong> users/devices</div>
          <div>💰 Est. <strong>${fmtZAR(l.estMonthly)}</strong>/mo</div>
          <div>📅 Follow-up: <strong>${esc(l.nextFollowUp || "Not set")}</strong></div>
          <div>💬 ${l.phone ? `<a href="${waLink(l.phone, l.name, l.company)}" target="_blank">Open WhatsApp &rarr;</a>` : "-"}</div>
        </div>

        <div>
          ${(l.interests || []).map(tag => `<span class="tag-chip">${esc(tag)}</span>`).join("")}
        </div>

        ${latestNote ? `<div class="lead-note-preview"><strong>${esc(latestNote.ts)}:</strong> ${esc(latestNote.text)}</div>` : ""}

        <div class="lead-actions">
          <button class="btn btn-outline btn-xs" onclick="openLeadModal('${l.id}')">Edit / Notes (${(l.notes || []).length})</button>
          <button class="btn btn-primary btn-xs" onclick="quoteFromLead('${l.id}')">⚡ Quick Quote</button>
          <button class="btn btn-green btn-xs" onclick="convertLeadToJob('${l.id}')">+ Create Job</button>
        </div>
      </div>`;
    }).join("")
    : `<div class="panel" style="grid-column:1/-1; padding:28px; text-align:center; color:#64748b;">No leads in this stage yet.</div>`;
}

async function quickLeadStatus(id, newStatus) {
  const lead = DB.leads.find(l => l.id === id);
  if (!lead) return;
  lead.status = newStatus;
  await persistDB(`Lead moved to ${newStatus}`);
}

function openLeadModal(id = null) {
  const lead = id ? DB.leads.find(l => l.id === id) : null;
  document.getElementById("modal-lead-title").textContent = lead ? "Edit Lead / Client Details" : "Add New Lead / Potential Client";
  document.getElementById("l-id").value = lead ? lead.id : "";
  document.getElementById("l-name").value = lead ? lead.name : "";
  document.getElementById("l-company").value = lead ? lead.company : "";
  document.getElementById("l-type").value = lead ? (lead.companyType || "") : "";
  document.getElementById("l-status").value = lead ? lead.status : "To Reach Out";
  document.getElementById("l-email").value = lead ? (lead.email || "") : "";
  document.getElementById("l-phone").value = lead ? (lead.phone || "") : "";
  document.getElementById("l-users").value = lead ? (lead.users || 5) : 5;
  document.getElementById("l-followup").value = lead ? (lead.nextFollowUp || "") : todayStr();
  document.getElementById("l-value").value = lead ? (lead.estMonthly || 0) : "";
  document.getElementById("l-delete-btn").style.display = lead ? "inline-flex" : "none";

  const selected = new Set(lead ? (lead.interests || []) : []);
  document.querySelectorAll("#l-interests-grid input[type='checkbox']").forEach(cb => {
    cb.checked = selected.has(cb.value);
  });

  tempLeadNotes = lead ? JSON.parse(JSON.stringify(lead.notes || [])) : [];
  renderTempNotes("lead");
  document.getElementById("modal-lead").classList.add("open");
}

async function saveLead() {
  const name = document.getElementById("l-name").value.trim();
  const company = document.getElementById("l-company").value.trim();
  if (!name || !company) return showToast("Please enter Contact Name and Company.");
  addTempNote("lead");
  const id = document.getElementById("l-id").value;
  const interests = Array.from(document.querySelectorAll("#l-interests-grid input:checked")).map(cb => cb.value);

  const payload = {
    id: id || "lead-" + Date.now(),
    name,
    company,
    companyType: document.getElementById("l-type").value.trim(),
    status: document.getElementById("l-status").value,
    email: document.getElementById("l-email").value.trim(),
    phone: document.getElementById("l-phone").value.trim(),
    users: Number(document.getElementById("l-users").value) || 1,
    nextFollowUp: document.getElementById("l-followup").value,
    estMonthly: Number(document.getElementById("l-value").value) || 0,
    interests,
    notes: tempLeadNotes,
    createdAt: todayStr()
  };

  if (id) {
    const idx = DB.leads.findIndex(l => l.id === id);
    if (idx >= 0) DB.leads[idx] = payload;
  } else {
    DB.leads.unshift(payload);
  }
  closeModal("modal-lead");
  await persistDB("Lead saved");
}

async function deleteCurrentLead() {
  const id = document.getElementById("l-id").value;
  if (!id || !confirm("Delete this lead permanently?")) return;
  DB.leads = DB.leads.filter(l => l.id !== id);
  closeModal("modal-lead");
  await persistDB("Lead deleted");
}

function quoteFromLead(id) {
  const l = DB.leads.find(x => x.id === id);
  if (!l) return;
  document.getElementById("q-client").value = l.company;
  document.getElementById("q-users").value = l.users || 5;
  const ints = l.interests || [];
  document.getElementById("q-it").value = ints.includes("NAS IT Complete") ? "complete" : ints.includes("NAS IT Business") ? "business" : ints.includes("NAS IT Essential") ? "essential" : "none";
  document.getElementById("q-cyber").value = ints.includes("NAS Complete (Cyber)") ? "complete" : ints.includes("NAS Business Secure") ? "secure" : ints.includes("NAS Essential (Cyber)") ? "essential" : "none";
  document.getElementById("q-web").value = ints.includes("Website Care") ? "essential" : "none";
  calcQuote();
  switchView("quote");
  showToast(`Loaded ${l.company} into Quick Quote`);
}

function convertLeadToJob(id) {
  const l = DB.leads.find(x => x.id === id);
  if (!l) return;
  openJobModal();
  document.getElementById("j-client").value = l.company;
  document.getElementById("j-title").value = `Onboarding / Proposal Delivery — ${l.company} (${l.users || 5} users)`;
  document.getElementById("j-value").value = l.estMonthly || 0;
}

/* TASKS & RENEWALS */
function renderTasksAndRenewals() {
  const tEl = document.getElementById("tasks-full-list");
  tEl.innerHTML = DB.tasks.length
    ? DB.tasks.map(t => `
      <div class="queue-item">
        <label style="display:flex; align-items:center; gap:9px; cursor:pointer; flex:1; ${t.done ? "opacity:0.55; text-decoration:line-through;" : ""}">
          <input type="checkbox" ${t.done ? "checked" : ""} onchange="toggleTask('${t.id}')" />
          <div>
            <div class="queue-title">${esc(t.title)}</div>
            <div class="queue-sub">Due: ${esc(t.dueDate || "Anytime")}</div>
          </div>
        </label>
        <div style="display:flex; align-items:center; gap:6px;">
          <span class="badge b-${(t.priority || "medium").toLowerCase()}">${esc(t.priority)}</span>
          <button class="btn btn-outline btn-xs" onclick="deleteTask('${t.id}')">✕</button>
        </div>
      </div>`).join("")
    : `<p style="color:#64748b;">No tasks yet. Add your daily priorities above.</p>`;

  renderRenewalsInto("renewals-full-list", 50);
}

function renderRenewalsInto(elId, limit) {
  const el = document.getElementById(elId);
  const sorted = [...(DB.renewals || [])].sort((a, b) => (a.renewalDate || "").localeCompare(b.renewalDate || "")).slice(0, limit);
  const now = new Date(todayStr());
  el.innerHTML = sorted.length
    ? sorted.map(r => {
      const diff = Math.round((new Date(r.renewalDate) - now) / 86400000);
      const badgeCls = diff < 0 ? "b-urgent" : diff <= 30 ? "b-pending" : "b-done";
      const badgeTxt = diff < 0 ? `Overdue (${Math.abs(diff)}d)` : diff === 0 ? "Due Today" : `In ${diff} days`;
      return `
      <div class="queue-item">
        <div>
          <div class="queue-title">${esc(r.client)} — ${esc(r.item)}</div>
          <div class="queue-sub">${esc(r.type)} &bull; Date: ${esc(r.renewalDate)}${r.notes ? " • " + esc(r.notes) : ""}</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <span class="badge ${badgeCls}">${badgeTxt}</span>
          ${elId === "renewals-full-list" ? `<button class="btn btn-outline btn-xs" onclick="deleteRenewal('${r.id}')">✕</button>` : ""}
        </div>
      </div>`;
    }).join("")
    : `<p style="color:#64748b; font-size:13px;">No client renewals tracked yet.</p>`;
}

function openTaskModal(preDate = null) {
  document.getElementById("t-title").value = "";
  document.getElementById("t-due").value = preDate || todayStr();
  document.getElementById("t-priority").value = "Medium";
  document.getElementById("modal-task").classList.add("open");
}

/* INTERACTIVE CALENDAR */
function calMoveMonth(delta) {
  calViewMonth += delta;
  if (calViewMonth < 0) { calViewMonth = 11; calViewYear--; }
  if (calViewMonth > 11) { calViewMonth = 0; calViewYear++; }
  renderInteractiveCalendar();
}
function calGoToday() {
  const n = new Date();
  calViewYear = n.getFullYear();
  calViewMonth = n.getMonth();
  calSelectedDate = todayStr();
  renderInteractiveCalendar();
}
function calSelectDate(ds) {
  calSelectedDate = ds;
  renderInteractiveCalendar();
}

function renderInteractiveCalendar() {
  const el = document.getElementById("overview-calendar");
  if (!el || !DB) return;
  const today = todayStr();
  const yr = calViewYear;
  const mo = calViewMonth;
  const firstDow = new Date(yr, mo, 1).getDay();
  const daysInMonth = new Date(yr, mo + 1, 0).getDate();
  const monthLabel = new Date(yr, mo, 1).toLocaleDateString("en-ZA", { month: "long", year: "numeric" });

  // Collect all dates that have jobs, leads follow-ups, tasks, or renewals
  const eventDays = new Set();
  [
    ...(DB.jobs || []).map(j => j.dueDate),
    ...(DB.leads || []).map(l => l.nextFollowUp),
    ...(DB.tasks || []).map(t => t.dueDate),
    ...(DB.renewals || []).map(r => r.renewalDate)
  ].filter(Boolean).forEach(ds => {
    const parts = ds.split("-");
    if (Number(parts[0]) === yr && Number(parts[1]) === mo + 1) eventDays.add(Number(parts[2]));
  });

  let calCells = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => `<div class="cal-dow">${d}</div>`).join("");
  for (let i = 0; i < firstDow; i++) calCells += `<div class="cal-cell empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${yr}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cls = [
      "cal-cell",
      ds === today ? "today" : "",
      ds === calSelectedDate ? "selected" : "",
      eventDays.has(d) ? "has-dot" : ""
    ].filter(Boolean).join(" ");
    calCells += `<div class="${cls}" onclick="calSelectDate('${ds}')">${d}</div>`;
  }

  // Items planned for selected date
  const selJobs = (DB.jobs || []).filter(j => j.dueDate === calSelectedDate);
  const selLeads = (DB.leads || []).filter(l => l.nextFollowUp === calSelectedDate);
  const selTasks = (DB.tasks || []).filter(t => t.dueDate === calSelectedDate);
  const selRenewals = (DB.renewals || []).filter(r => r.renewalDate === calSelectedDate);

  const selDateObj = new Date(calSelectedDate + "T00:00:00");
  const selLabel = selDateObj.toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });

  const agendaRows = [
    ...selJobs.map(j => `
      <div class="cal-agenda-item">
        <div class="cal-agenda-text">
          <div class="cal-agenda-title">🛠️ ${esc(j.title)}</div>
          <div class="cal-agenda-sub">${esc(j.client)} &bull; ${esc(j.status)} (${j.progress || 0}%)</div>
        </div>
        <button class="btn btn-outline btn-xs" onclick="openJobModal('${j.id}')">Open</button>
      </div>`),
    ...selLeads.map(l => `
      <div class="cal-agenda-item is-lead">
        <div class="cal-agenda-text">
          <div class="cal-agenda-title">📞 ${esc(l.company)}</div>
          <div class="cal-agenda-sub">Follow-up with ${esc(l.name)} &bull; ${esc(l.status)}</div>
        </div>
        <button class="btn btn-outline btn-xs" onclick="openLeadModal('${l.id}')">Open</button>
      </div>`),
    ...selTasks.map(t => `
      <div class="cal-agenda-item is-task">
        <label style="display:flex; align-items:center; gap:7px; cursor:pointer; flex:1; min-width:0; ${t.done ? "opacity:0.55; text-decoration:line-through;" : ""}">
          <input type="checkbox" ${t.done ? "checked" : ""} onchange="toggleTask('${t.id}')" />
          <div class="cal-agenda-text">
            <div class="cal-agenda-title">${esc(t.title)}</div>
          </div>
        </label>
        <span class="badge b-${(t.priority || "medium").toLowerCase()}">${esc(t.priority)}</span>
      </div>`),
    ...selRenewals.map(r => `
      <div class="cal-agenda-item is-renewal">
        <div class="cal-agenda-text">
          <div class="cal-agenda-title">⏰ ${esc(r.client)}</div>
          <div class="cal-agenda-sub">${esc(r.item)}</div>
        </div>
      </div>`)
  ];

  el.innerHTML = `
    <div class="cal-top">
      <div>
        <div class="cal-day-big" style="font-size:18px;">${monthLabel}</div>
        <div class="cal-month-sub">Tap a date to inspect schedule</div>
      </div>
      <div class="cal-nav-row">
        <button class="cal-nav-btn" title="Previous Month" onclick="calMoveMonth(-1)">&lsaquo;</button>
        <button class="cal-nav-btn cal-today-btn" onclick="calGoToday()">Today</button>
        <button class="cal-nav-btn" title="Next Month" onclick="calMoveMonth(1)">&rsaquo;</button>
      </div>
    </div>
    <div class="cal-grid">${calCells}</div>
    <div class="cal-day-agenda">
      <div class="cal-agenda-head">
        <span class="cal-agenda-date-pill">📅 ${selLabel} &bull; ${agendaRows.length} item${agendaRows.length === 1 ? "" : "s"}</span>
        <button class="btn btn-primary btn-xs" onclick="openTaskModal('${calSelectedDate}')">+ Task</button>
      </div>
      <div class="cal-agenda-list">
        ${agendaRows.length ? agendaRows.join("") : `<div style="font-size:11.5px; color:#64748b; padding:4px 2px;">Nothing planned for ${selLabel}. Tap <strong>+ Task</strong> to schedule one.</div>`}
      </div>
    </div>
  `;
}
async function saveTask() {
  const title = document.getElementById("t-title").value.trim();
  if (!title) return showToast("Enter a task description.");
  DB.tasks.unshift({
    id: "task-" + Date.now(),
    title,
    dueDate: document.getElementById("t-due").value,
    priority: document.getElementById("t-priority").value,
    done: false
  });
  closeModal("modal-task");
  await persistDB("Task added");
}
async function toggleTask(id) {
  const t = DB.tasks.find(x => x.id === id);
  if (t) t.done = !t.done;
  await persistDB();
}
async function deleteTask(id) {
  DB.tasks = DB.tasks.filter(x => x.id !== id);
  await persistDB("Task removed");
}
async function clearCompletedTasks() {
  DB.tasks = DB.tasks.filter(x => !x.done);
  await persistDB("Cleared completed tasks");
}

function openRenewalModal() {
  document.getElementById("r-client").value = "";
  document.getElementById("r-item").value = "";
  document.getElementById("r-date").value = todayStr();
  document.getElementById("r-notes").value = "";
  document.getElementById("modal-renewal").classList.add("open");
}
async function saveRenewal() {
  const client = document.getElementById("r-client").value.trim();
  const item = document.getElementById("r-item").value.trim();
  const renewalDate = document.getElementById("r-date").value;
  if (!client || !item || !renewalDate) return showToast("Please fill in Client, Item, and Date.");
  DB.renewals.push({
    id: "ren-" + Date.now(),
    client,
    type: document.getElementById("r-type").value,
    item,
    renewalDate,
    notes: document.getElementById("r-notes").value.trim()
  });
  closeModal("modal-renewal");
  await persistDB("Renewal added");
}
async function deleteRenewal(id) {
  DB.renewals = DB.renewals.filter(x => x.id !== id);
  await persistDB("Renewal removed");
}

/* PHONE QUOTE CALCULATOR */
function initQuoteAddons() {
  const el = document.getElementById("quote-addons-list");
  el.innerHTML = PRICING.addons.map(a => `
    <div class="addon-row">
      <div><strong>${esc(a.name)}</strong> <span style="color:#0369a1; font-weight:700;">(${fmtZAR(a.price)})</span></div>
      <input type="number" id="${a.id}" value="0" min="0" max="99" oninput="calcQuote()" />
    </div>`).join("");
}

function resetQuote() {
  document.getElementById("q-client").value = "";
  document.getElementById("q-users").value = 10;
  document.getElementById("q-it").value = "business";
  document.getElementById("q-cyber").value = "none";
  document.getElementById("q-web").value = "none";
  document.getElementById("q-vol").checked = false;
  document.getElementById("q-onboard").checked = false;
  PRICING.addons.forEach(a => { const inp = document.getElementById(a.id); if (inp) inp.value = 0; });
  calcQuote();
}

function calcQuote() {
  const client = document.getElementById("q-client").value.trim();
  const rawUsers = Math.max(1, Number(document.getElementById("q-users").value) || 1);
  const itKey = document.getElementById("q-it").value;
  const cyberKey = document.getElementById("q-cyber").value;
  const webKey = document.getElementById("q-web").value;
  const volDisc = document.getElementById("q-vol").checked;
  const inclOnboard = document.getElementById("q-onboard").checked;

  const itPlan = PRICING.it[itKey];
  const cyberPlan = PRICING.cyber[cyberKey];
  const webPlan = PRICING.web[webKey];

  const billableItUsers = itKey !== "none" ? Math.max(5, rawUsers) : 0;
  const itSub = billableItUsers * itPlan.price;
  const cyberSub = cyberKey !== "none" ? rawUsers * cyberPlan.price : 0;
  const webSub = webPlan.price;

  let lines = [];
  let textLines = [];
  textLines.push(`*New Age Solutions (NAS) — Quick Estimate*`);
  if (client) textLines.push(`Client: ${client}`);
  textLines.push(`Users / Devices: ${rawUsers}`);
  textLines.push(``);

  if (itSub > 0) {
    const floorNote = rawUsers < 5 ? " (min. 5-user floor)" : "";
    lines.push(`<div class="quote-line"><span>${itPlan.name} (${billableItUsers} &times; R${itPlan.price})${floorNote}</span><span>${fmtZAR(itSub)}</span></div>`);
    textLines.push(`• ${itPlan.name}: ${fmtZAR(itSub)} / mo (${billableItUsers} seats${floorNote})`);
  }
  if (cyberSub > 0) {
    lines.push(`<div class="quote-line"><span>${cyberPlan.name} (${rawUsers} &times; R${cyberPlan.price})</span><span>${fmtZAR(cyberSub)}</span></div>`);
    textLines.push(`• ${cyberPlan.name}: ${fmtZAR(cyberSub)} / mo (${rawUsers} seats)`);
  }

  let bundleDiscAmt = 0;
  if (itSub > 0 && cyberSub > 0) {
    bundleDiscAmt = Math.round((itSub + cyberSub) * 0.10);
    lines.push(`<div class="quote-line discount"><span>IT + Cyber 10% Bundle Discount</span><span>-${fmtZAR(bundleDiscAmt)}</span></div>`);
    textLines.push(`• 10% IT + Cyber Bundle Discount: -${fmtZAR(bundleDiscAmt)} / mo`);
  }

  let volDiscAmt = 0;
  if (volDisc && (itSub + cyberSub) > 0) {
    volDiscAmt = Math.round((itSub + cyberSub - bundleDiscAmt) * 0.10);
    lines.push(`<div class="quote-line discount"><span>10% Volume Discount (25+ Users)</span><span>-${fmtZAR(volDiscAmt)}</span></div>`);
    textLines.push(`• 10% Volume Discount: -${fmtZAR(volDiscAmt)} / mo`);
  }

  if (webSub > 0) {
    lines.push(`<div class="quote-line"><span>${webPlan.name} (${webPlan.hrs})</span><span>${fmtZAR(webSub)}</span></div>`);
    textLines.push(`• ${webPlan.name}: ${fmtZAR(webSub)} / mo`);
  }

  const monthlyExcl = Math.max(0, itSub + cyberSub - bundleDiscAmt - volDiscAmt + webSub);
  const monthlyVat = Math.round(monthlyExcl * 0.15);
  const monthlyIncl = monthlyExcl + monthlyVat;

  let onceOff = 0;
  if (inclOnboard && monthlyExcl > 0) {
    const ob = Math.round(monthlyExcl * 0.5);
    onceOff += ob;
    lines.push(`<div class="quote-line"><span>Once-Off Onboarding (50% of 1st mo)</span><span>${fmtZAR(ob)}</span></div>`);
    textLines.push(`• Once-Off Onboarding: ${fmtZAR(ob)}`);
  }

  PRICING.addons.forEach(a => {
    const qty = Number((document.getElementById(a.id) || {}).value) || 0;
    if (qty > 0) {
      const sub = qty * a.price;
      onceOff += sub;
      lines.push(`<div class="quote-line"><span>${a.name} (&times;${qty})</span><span>${fmtZAR(sub)}</span></div>`);
      textLines.push(`• ${a.name} (x${qty}): ${fmtZAR(sub)}`);
    }
  });

  const onceOffIncl = Math.round(onceOff * 1.15);

  document.getElementById("quote-breakdown").innerHTML = lines.length
    ? lines.join("")
    : `<div style="color:#94a3b8; font-size:12.5px; padding:8px 0;">Select a monthly plan or once-off task on the left.</div>`;

  document.getElementById("quote-totals").innerHTML = `
    <div class="quote-total-row">
      <span>Monthly Recurring (Excl. VAT)</span>
      <span class="quote-big">${fmtZAR(monthlyExcl)}</span>
    </div>
    <div class="quote-total-row" style="font-size:12px; color:#cbd5e1; margin-top:2px;">
      <span>Incl. 15% VAT (${fmtZAR(monthlyVat)})</span>
      <strong>${fmtZAR(monthlyIncl)} / mo</strong>
    </div>
    ${onceOff > 0 ? `
    <div class="quote-total-row" style="margin-top:10px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.15);">
      <span>Once-Off / Ad-Hoc Total (Excl. VAT)</span>
      <strong style="font-size:16px; color:#34d399;">${fmtZAR(onceOff)}</strong>
    </div>
    <div class="quote-total-row" style="font-size:12px; color:#cbd5e1;">
      <span>Once-Off Incl. 15% VAT</span>
      <span>${fmtZAR(onceOffIncl)}</span>
    </div>` : ""}
  `;

  // Scope summary
  let scopeHtml = [];
  if (itKey !== "none") {
    const pooled = itPlan.hours > 0 ? `${(billableItUsers * itPlan.hours).toFixed(1)} pooled remote hrs/mo` : "0 included hrs (R595/hr contracted)";
    scopeHtml.push(`<strong>${itPlan.name}:</strong> ${pooled} &bull; SLA: ${itPlan.sla}`);
  }
  if (cyberKey !== "none") {
    scopeHtml.push(`<strong>${cyberPlan.name}:</strong> Includes Workstation &amp; M365 Backup${cyberKey !== "essential" ? ", Endpoint Security &amp; Awareness" : ""}.`);
  }
  if (itKey !== "none" && cyberKey === "none") {
    scopeHtml.push(`<span style="color:#fbbf24;">Note: Backup &amp; Endpoint Security are NOT included unless a Cyber Resilience plan is added.</span>`);
  }
  if (itKey === "none" && cyberKey !== "none") {
    scopeHtml.push(`<span style="color:#fbbf24;">Note: Day-to-day IT helpdesk hours are NOT included unless an IT Management plan is added.</span>`);
  }
  document.getElementById("quote-scope-summary").innerHTML = scopeHtml.join("<br>") || "Select a plan to see key inclusions & exclusions.";

  textLines.push(``);
  if (monthlyExcl > 0) textLines.push(`*Monthly Total:* ${fmtZAR(monthlyExcl)} Excl. VAT (${fmtZAR(monthlyIncl)} Incl. VAT)`);
  if (onceOff > 0) textLines.push(`*Once-Off / Ad-Hoc Total:* ${fmtZAR(onceOff)} Excl. VAT (${fmtZAR(onceOffIncl)} Incl. VAT)`);
  textLines.push(``);
  textLines.push(`Final scope confirmed upon assessment. Contact NAS: 076 363 1820 | info@newagesolution.co.za`);
  lastQuoteText = textLines.join("\n");
}

function copyQuoteText() {
  navigator.clipboard.writeText(lastQuoteText).then(() => showToast("Quote copied — ready to paste into WhatsApp or Email!"));
}

function saveQuoteAsJob() {
  const client = document.getElementById("q-client").value.trim() || "New Prospect";
  const users = document.getElementById("q-users").value;
  openJobModal();
  document.getElementById("j-client").value = client;
  document.getElementById("j-title").value = `Proposal / Onboarding — ${client} (${users} users)`;
  tempJobNotes = [{ ts: nowStamp(), text: lastQuoteText.replace(/\n/g, " | ") }];
  renderTempNotes("job");
}

/* PRICING REFERENCE TABS */
function switchPricingTab(tab, btn) {
  document.querySelectorAll("#pricing-tabs .pill").forEach(p => p.classList.remove("active"));
  if (btn) btn.classList.add("active");
  const el = document.getElementById("pricing-content");

  if (tab === "it") {
    const keys = ["essential", "business", "complete"];
    el.innerHTML = `<div class="grid-3">${keys.map(k => {
      const p = PRICING.it[k];
      return `
      <div class="pkg-ref-card ${k === "business" ? "featured" : ""}">
        <div style="font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase;">${k === "business" ? "★ Recommended • Tier 02" : k === "essential" ? "Tier 01 • Foundation" : "Tier 03 • Priority"}</div>
        <h3 style="font-size:18px; color:#0f172a;">${p.name}</h3>
        <div class="pkg-ref-price">R${p.price} <span style="font-size:12px; color:#64748b; font-weight:600;">/ user / mo (Excl. VAT)</span></div>
        <div style="font-size:12px; color:#475569;"><strong>SLA:</strong> ${p.sla} &bull; Min. 5 users</div>
        <div style="font-size:11.5px; font-weight:800; color:#065f46; text-transform:uppercase; margin-top:4px;">Included</div>
        <ul class="inc-list">${p.inc.map(i => `<li>${i}</li>`).join("")}</ul>
        <div style="font-size:11.5px; font-weight:800; color:#92400e; text-transform:uppercase; margin-top:6px;">Not Included</div>
        <ul class="exc-list">${p.exc.map(e => `<li>${e}</li>`).join("")}</ul>
      </div>`;
    }).join("")}</div>`;
  } else if (tab === "cyber") {
    const keys = ["essential", "secure", "complete"];
    el.innerHTML = `<div class="grid-3">${keys.map(k => {
      const p = PRICING.cyber[k];
      return `
      <div class="pkg-ref-card ${k === "secure" ? "featured" : ""}">
        <div style="font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase;">${k === "secure" ? "★ Most Popular • Tier 02" : k === "essential" ? "Tier 01 • Backup Foundation" : "Tier 03 • Advanced"}</div>
        <h3 style="font-size:18px; color:#0f172a;">${p.name}</h3>
        <div class="pkg-ref-price">R${p.price.toLocaleString("en-ZA")} <span style="font-size:12px; color:#64748b; font-weight:600;">/ user / mo (Excl. VAT)</span></div>
        <div style="font-size:11.5px; font-weight:800; color:#065f46; text-transform:uppercase; margin-top:4px;">Included</div>
        <ul class="inc-list">${p.inc.map(i => `<li>${i}</li>`).join("")}</ul>
        <div style="font-size:11.5px; font-weight:800; color:#92400e; text-transform:uppercase; margin-top:6px;">Not Included</div>
        <ul class="exc-list">${p.exc.map(e => `<li>${e}</li>`).join("")}</ul>
      </div>`;
    }).join("")}</div>`;
  } else if (tab === "adhoc") {
    el.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Hourly Labour &amp; Call-Out Rates (Excl. VAT)</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Service</th><th>Ad-Hoc</th><th>Contracted</th></tr></thead>
              <tbody>
                <tr><td>Remote Support (Mon–Fri 08:00–17:00)</td><td><strong>R750/hr</strong></td><td>R595/hr</td></tr>
                <tr><td>On-Site Support (Mon–Fri 08:00–17:00)</td><td><strong>R950/hr</strong></td><td>R795/hr</td></tr>
                <tr><td>Senior Engineer / Project Consulting</td><td><strong>R1,450/hr</strong></td><td>R1,250/hr</td></tr>
                <tr><td>After-Hours &amp; Saturdays</td><td><strong>1.5&times; rate</strong></td><td>1.5&times; rate</td></tr>
                <tr><td>Sundays, Public Holidays &amp; Late Night</td><td><strong>2.0&times; rate</strong></td><td>2.0&times; rate</td></tr>
                <tr><td>Local Call-Out Fee (within 25 km)</td><td><strong>R495</strong></td><td>R495</td></tr>
                <tr><td>Extended Travel (&gt;25 km) / After-Hours Call-Out</td><td><strong>+R7.50/km</strong></td><td>R850 AH</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Fixed-Price Once-Off Tasks (Excl. Call-Out &amp; VAT)</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Task</th><th>Flat Fee</th></tr></thead>
              <tbody>
                ${PRICING.addons.slice(0, 15).map(a => `<tr><td>${a.name}</td><td style="font-weight:800; color:#0369a1;">${fmtZAR(a.price)}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;
  } else if (tab === "web") {
    el.innerHTML = `
      <div class="grid-3">
        <div class="pkg-ref-card">
          <h3>Web Essential</h3>
          <div class="pkg-ref-price">R795 <span style="font-size:12px; color:#64748b;">/ mo</span></div>
          <ul class="inc-list">
            <li>Up to 1 hr/mo minor content updates</li>
            <li>Core, theme &amp; plugin updates</li>
            <li>Weekly off-site backups</li>
            <li>24/7 uptime &amp; SSL monitoring</li>
          </ul>
        </div>
        <div class="pkg-ref-card featured">
          <h3>Web Business Growth</h3>
          <div class="pkg-ref-price">R1,750 <span style="font-size:12px; color:#64748b;">/ mo</span></div>
          <ul class="inc-list">
            <li>2 hrs/mo content, blog &amp; layout updates</li>
            <li>Daily off-site backups &amp; staging updates</li>
            <li>Speed / Core Web Vitals checks</li>
            <li>Form testing &amp; monthly health report</li>
          </ul>
        </div>
        <div class="pkg-ref-card">
          <h3>Web E-Commerce / Custom</h3>
          <div class="pkg-ref-price">R3,450 <span style="font-size:12px; color:#64748b;">/ mo</span></div>
          <ul class="inc-list">
            <li>4–5 hrs/mo updates &amp; dev support</li>
            <li>Checkout &amp; PayFast/Ozow/Yoco testing</li>
            <li>Database optimization &amp; WAF hardening</li>
            <li>Priority 2–4 hr emergency SLA</li>
          </ul>
        </div>
      </div>
      <div class="panel"><div class="panel-body"><strong>Ad-Hoc Website Rates:</strong> R795/hour for extra changes &bull; R3,500 once-off emergency hacked site recovery &bull; Hosting (R150–R350/mo) and domain renewals billed separately.</div></div>`;
  }
}

/* SETTINGS, BACKUP & CSV EXPORT */
function openSettingsModal() {
  document.getElementById("s-owner").value = (DB.settings && DB.settings.ownerName) || "";
  document.getElementById("s-pin").value = (DB.settings && DB.settings.pin) || "NAS2026";
  const wh = document.getElementById("s-webhook-url");
  if (wh) wh.value = window.location.origin + "/api/leads/webhook";
  document.getElementById("modal-settings").classList.add("open");
}
function copyWebhookUrl() {
  const wh = document.getElementById("s-webhook-url");
  if (!wh) return;
  navigator.clipboard.writeText(wh.value).then(() => showToast("Webhook URL copied!"));
}
async function saveSettings() {
  DB.settings.ownerName = document.getElementById("s-owner").value.trim() || "NAS Admin";
  DB.settings.pin = document.getElementById("s-pin").value.trim() || "NAS2026";
  closeModal("modal-settings");
  await persistDB("Settings updated");
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}
function exportBackup() {
  downloadFile(`NAS_Dashboard_Backup_${todayStr()}.json`, JSON.stringify(DB, null, 2), "application/json");
  showToast("JSON backup downloaded");
}
function importBackup(evt) {
  const file = evt.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.jobs || !parsed.leads) throw new Error("Invalid format");
      DB = parsed;
      closeModal("modal-settings");
      await persistDB("Backup restored successfully!");
    } catch {
      showToast("Invalid backup JSON file.");
    }
  };
  reader.readAsText(file);
}
function exportLeadsCSV() {
  const hdr = ["Company", "Contact", "Industry", "Status", "Email", "Phone", "Users", "Est Monthly", "Follow Up", "Interests"];
  const rows = DB.leads.map(l => [l.company, l.name, l.companyType, l.status, l.email, l.phone, l.users, l.estMonthly, l.nextFollowUp, (l.interests || []).join("; ")]);
  const csv = [hdr, ...rows].map(r => r.map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(",")).join("\n");
  downloadFile(`NAS_Leads_${todayStr()}.csv`, csv, "text/csv");
}
function exportJobsCSV() {
  const hdr = ["Title", "Client", "Category", "Status", "Priority", "Progress%", "Due Date", "Value ZAR"];
  const rows = DB.jobs.map(j => [j.title, j.client, j.category, j.status, j.priority, j.progress, j.dueDate, j.value]);
  const csv = [hdr, ...rows].map(r => r.map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(",")).join("\n");
  downloadFile(`NAS_Jobs_${todayStr()}.csv`, csv, "text/csv");
}

/* DOCUMENT CENTER */
function fmtSize(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return b + " B";
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
  return (b / (1024 * 1024)).toFixed(2) + " MB";
}

function docExtInfo(filename) {
  const ext = (filename || "").split(".").pop().toLowerCase();
  if (ext === "pdf") return { label: "PDF", cls: "ext-pdf" };
  if (["ppt", "pptx"].includes(ext)) return { label: "PPTX", cls: "ext-ppt" };
  if (["doc", "docx"].includes(ext)) return { label: "DOCX", cls: "ext-doc" };
  if (["xls", "xlsx", "csv"].includes(ext)) return { label: "XLSX", cls: "ext-xls" };
  return { label: (ext || "FILE").toUpperCase().slice(0, 4), cls: "" };
}

function renderDocuments() {
  const docs = DB.documents || [];
  const cats = [
    "All",
    "Rate Cards & Packages",
    "Sales Decks & Presentations",
    "Proposals & Quotes",
    "Contracts & SLAs",
    "Technical & SOPs",
    "Other"
  ];
  const pillsEl = document.getElementById("doc-cat-pills");
  if (!pillsEl) return;
  pillsEl.innerHTML = cats.map(c => {
    const cnt = c === "All" ? docs.length : docs.filter(d => d.category === c).length;
    return `<button class="pill ${currentDocFilter === c ? "active" : ""}" onclick="currentDocFilter='${c}'; renderDocuments()">${c} (${cnt})</button>`;
  }).join("");

  const q = (document.getElementById("doc-search").value || "").toLowerCase();
  const filtered = docs.filter(d => {
    if (currentDocFilter !== "All" && d.category !== currentDocFilter) return false;
    if (!q) return true;
    return (d.title + " " + d.filename + " " + d.category + " " + (d.notes || "")).toLowerCase().includes(q);
  });

  const grid = document.getElementById("doc-grid");
  grid.innerHTML = filtered.length
    ? filtered.map(d => {
      const ext = docExtInfo(d.filename);
      const url = `/api/documents/file/${encodeURIComponent(d.storedName)}`;
      return `
      <div class="doc-card">
        <div class="doc-card-head">
          <div class="doc-ext-badge ${ext.cls}">${ext.label}</div>
          <div style="min-width:0; flex:1;">
            <div class="doc-title">${esc(d.title)}</div>
            <div class="doc-meta">${esc(d.filename)} &bull; ${fmtSize(d.size)} &bull; ${esc(d.uploadedAt || "")}</div>
          </div>
        </div>
        <div><span class="tag-chip">${esc(d.category)}</span></div>
        ${d.notes ? `<div class="doc-notes">${esc(d.notes)}</div>` : `<div class="doc-notes" style="color:#94a3b8;">No description added.</div>`}
        <div class="doc-actions">
          <button class="btn btn-primary btn-xs" onclick="openDocFile('${d.id}', false)">👁️ Open / Preview</button>
          <button class="btn btn-outline btn-xs" onclick="openDocFile('${d.id}', true)">⬇ Download</button>
          <button class="btn btn-danger btn-xs" style="margin-left:auto;" onclick="deleteDocument('${d.id}')">Delete</button>
        </div>
      </div>`;
    }).join("")
    : `<div class="panel" style="grid-column:1/-1; padding:28px; text-align:center; color:#64748b;">No documents found in this category. Click <strong>+ Upload Document</strong> or drag a file above.</div>`;
}

function openDocModal(preFile = null) {
  pendingDropFile = preFile;
  document.getElementById("d-file").value = "";
  document.getElementById("d-title").value = preFile ? preFile.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") : "";
  document.getElementById("d-category").value = "Sales Decks & Presentations";
  document.getElementById("d-notes").value = "";
  document.getElementById("modal-doc").classList.add("open");
}

function handleDocDrop(e) {
  e.preventDefault();
  document.getElementById("doc-dropzone").classList.remove("dragover");
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) {
    openDocModal(file);
    showToast(`File ready: ${file.name} — choose a category & click Upload`);
  }
}

function autoFillDocTitle() {
  const f = document.getElementById("d-file").files[0];
  if (f) {
    pendingDropFile = null;
    if (!document.getElementById("d-title").value.trim()) {
      document.getElementById("d-title").value = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    }
  }
}

async function openDocFile(id, asDownload) {
  const d = (DB.documents || []).find(x => x.id === id);
  if (!d) return;
  if (APP_MODE === "supabase" && SB && d.storagePath) {
    const opts = asDownload ? { download: d.filename } : {};
    const { data, error } = await SB.storage.from("nas-documents").createSignedUrl(d.storagePath, 3600, opts);
    if (error || !data || !data.signedUrl) {
      return showToast("Could not open file: " + (error ? error.message : "Unknown error"));
    }
    window.open(data.signedUrl, "_blank");
    return;
  }
  const url = `/api/documents/file/${encodeURIComponent(d.storedName)}${asDownload ? "?download=1" : ""}`;
  window.open(url, "_blank");
}

async function uploadDocument() {
  const file = document.getElementById("d-file").files[0] || pendingDropFile;
  if (!file) return showToast("Please select a file to upload.");
  const title = document.getElementById("d-title").value.trim() || file.name;
  const category = document.getElementById("d-category").value;
  const notes = document.getElementById("d-notes").value.trim();

  const btn = document.getElementById("d-upload-btn");
  btn.disabled = true;
  btn.textContent = "Uploading...";

  if (APP_MODE === "supabase" && SB && SB_USER) {
    try {
      const cleanName = file.name.replace(/[^A-Za-z0-9._\- ]+/g, "_");
      const storagePath = `${SB_USER.id}/${Date.now()}_${cleanName}`;
      const { error: upErr } = await SB.storage.from("nas-documents").upload(storagePath, file, { upsert: false });
      if (upErr) throw upErr;

      const docRec = {
        id: "doc-" + Date.now(),
        title,
        filename: file.name,
        storedName: cleanName,
        storagePath,
        category,
        notes,
        size: file.size,
        uploadedAt: todayStr()
      };
      DB.documents = DB.documents || [];
      DB.documents.unshift(docRec);
      pendingDropFile = null;
      closeModal("modal-doc");
      await persistDB(`Uploaded to cloud: ${title}`);
    } catch (err) {
      showToast("Upload failed: " + (err.message || err));
    } finally {
      btn.disabled = false;
      btn.textContent = "⬆ Upload & Save";
    }
    return;
  }

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          title,
          category,
          notes,
          dataBase64: reader.result
        })
      });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error || "Upload failed");
      DB.documents = DB.documents || [];
      DB.documents.unshift(out.document);
      pendingDropFile = null;
      closeModal("modal-doc");
      renderAll();
      showToast(`Uploaded: ${title}`);
    } catch (err) {
      showToast("Upload failed: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "⬆ Upload & Save";
    }
  };
  reader.readAsDataURL(file);
}

async function deleteDocument(id) {
  if (!confirm("Delete this document from your NAS Document Center?")) return;
  const target = (DB.documents || []).find(d => d.id === id);
  if (APP_MODE === "supabase" && SB) {
    if (target && target.storagePath) {
      await SB.storage.from("nas-documents").remove([target.storagePath]);
    }
    DB.documents = (DB.documents || []).filter(d => d.id !== id);
    await persistDB("Document deleted");
    return;
  }
  await fetch("/api/documents/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  DB.documents = (DB.documents || []).filter(d => d.id !== id);
  renderAll();
  showToast("Document deleted");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

loadDB();
