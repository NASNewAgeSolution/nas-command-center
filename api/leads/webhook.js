// Vercel Serverless Function: POST /api/leads/webhook
// Receives hot leads from Make.com, Zapier, Apollo.io, LinkedIn/Facebook Lead Ads, or newagesolution.co.za

const ALLOWED_ORIGINS = new Set([
  "https://www.newagesolution.co.za",
  "https://newagesolution.co.za",
  "http://localhost:8765",
  "http://127.0.0.1:8765"
]);

function getTodayZA() {
  // South Africa Standard Time (UTC+2)
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
  return {
    date: d.toISOString().slice(0, 10),
    stamp: d.toISOString().slice(0, 10) + " " + d.toISOString().slice(11, 16)
  };
}

function parseInterests(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === "string" && raw.trim()) {
    return raw.split(/[,;|]+/).map(s => s.trim()).filter(Boolean);
  }
  return ["NAS Business Secure"];
}

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-nas-webhook-secret");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed. Use POST." });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const webhookSecret = process.env.NAS_WEBHOOK_SECRET || "";
  const ownerUserId = process.env.NAS_OWNER_USER_ID || "";

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({
      ok: false,
      error: "Server missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables in Vercel."
    });
  }

  // Auth check: either valid webhook secret header/query OR trusted NAS website Origin
  const providedSecret =
    req.headers["x-nas-webhook-secret"] ||
    (req.query && req.query.secret) ||
    (req.body && req.body.secret) ||
    "";

  const isTrustedSite = ALLOWED_ORIGINS.has(origin);
  if (!isTrustedSite) {
    if (!webhookSecret || providedSecret !== webhookSecret) {
      return res.status(401).json({
        ok: false,
        error: "Unauthorized. Provide valid x-nas-webhook-secret header."
      });
    }
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  // Honeypot spam trap for public web forms
  if (body._gotcha) {
    return res.status(200).json({ ok: true, skipped: true });
  }

  const name = String(body.name || body.full_name || body.contactName || body.contact || "").trim();
  const company = String(body.company || body.company_name || body.organization || body.business || "").trim();
  const email = String(body.email || body.work_email || "").trim();
  const phone = String(body.phone || body.phone_number || body.whatsapp || body.mobile || "").trim();
  const companyType = String(body.companyType || body.industry || body.company_type || "SME").trim();
  const users = Math.max(1, parseInt(body.users || body.employees || body.seats || body.devices || "5", 10) || 5);
  const source = String(body.source || (isTrustedSite ? "NAS Website Form" : "Automated Lead Webhook")).trim();
  const intentNote = String(body.notes || body.message || body.intent || body.details || "").trim();
  const interests = parseInterests(body.interests || body.service || body.package);

  if (!name && !company && !email && !phone) {
    return res.status(400).json({
      ok: false,
      error: "Provide at least a name, company, email, or phone number."
    });
  }

  const { date: today, stamp } = getTodayZA();
  const status = String(
    body.status || (source.toLowerCase().includes("website") || source.toLowerCase().includes("ad") ? "Interested" : "To Reach Out")
  );

  // Estimate monthly value if not supplied
  const estMonthly = Number(body.estMonthly || body.value || 0) || (users * 999);

  const newLead = {
    id: "lead-" + Date.now(),
    name: name || "Decision Maker",
    company: company || (email ? email.split("@")[1] : "New Prospect"),
    companyType,
    email,
    phone,
    users,
    status,
    interests,
    nextFollowUp: body.nextFollowUp || today,
    estMonthly,
    notes: [
      {
        ts: stamp,
        text: `[${source}] ${intentNote || "Hot cybersecurity / IT inquiry received automatically."}`
      }
    ],
    createdAt: today
  };

  try {
    const restHeaders = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json"
    };

    // Fetch existing workspace row (by NAS_OWNER_USER_ID or first available row)
    const query = ownerUserId
      ? `user_id=eq.${encodeURIComponent(ownerUserId)}&select=user_id,data`
      : `select=user_id,data&limit=1`;

    const getRes = await fetch(`${supabaseUrl}/rest/v1/nas_workspaces?${query}`, {
      headers: restHeaders
    });
    if (!getRes.ok) {
      const txt = await getRes.text();
      return res.status(502).json({ ok: false, error: "Supabase read failed: " + txt });
    }

    const rows = await getRes.json();
    if (!rows || !rows.length) {
      return res.status(404).json({
        ok: false,
        error: "No NAS workspace found in Supabase yet. Log into the dashboard once first to initialize it."
      });
    }

    const row = rows[0];
    const workspaceData = row.data || {};
    workspaceData.leads = Array.isArray(workspaceData.leads) ? workspaceData.leads : [];
    workspaceData.tasks = Array.isArray(workspaceData.tasks) ? workspaceData.tasks : [];

    // Insert new hot lead at the top of the CRM
    workspaceData.leads.unshift(newLead);

    // Optionally add a high-priority follow-up task for today
    if (body.createTask !== false) {
      workspaceData.tasks.unshift({
        id: "task-" + (Date.now() + 1),
        title: `HOT LEAD (${source}): Call ${newLead.name} at ${newLead.company}${phone ? " (" + phone + ")" : ""}`,
        dueDate: today,
        priority: "High",
        done: false
      });
    }

    const patchRes = await fetch(
      `${supabaseUrl}/rest/v1/nas_workspaces?user_id=eq.${encodeURIComponent(row.user_id)}`,
      {
        method: "PATCH",
        headers: { ...restHeaders, Prefer: "return=minimal" },
        body: JSON.stringify({
          data: workspaceData,
          updated_at: new Date().toISOString()
        })
      }
    );

    if (!patchRes.ok) {
      const txt = await patchRes.text();
      return res.status(502).json({ ok: false, error: "Supabase save failed: " + txt });
    }

    return res.status(200).json({
      ok: true,
      leadId: newLead.id,
      message: `Lead "${newLead.company}" added to NAS CRM.`
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err.message || err) });
  }
}
