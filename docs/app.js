{
"use strict";
// Interview Coach: a reading app. All content comes from the JSON files. This file only draws it.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cnt = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const tx = v => esc(v).replace(/\bCONFIRM\b/g, "<mark>CONFIRM</mark>");
const main = $("#main"), LV = { B: "Beginner", I: "Intermediate", A: "Advanced" }, XP = { B: "Entry level", I: "Mid level", A: "Senior level" };
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem("dic-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("dic-" + k, JSON.stringify(v)); } catch { } } };
// Second copy in IndexedDB, in case the phone clears the first one
const idb = { open: () => new Promise((ok, no) => { const r = indexedDB.open("interview-coach", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
  async set(v, k = "docs") { try { const d = await this.open(); await new Promise((ok, no) => { const t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = ok; t.onerror = no; }); } catch { } },
  async get(k = "docs") { try { const d = await this.open(); return await new Promise(ok => { const r = d.transaction("kv").objectStore("kv").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(); }); } catch { } } };
const status = t => { $("#sync").textContent = t; };

/* ---------- Saved items, notes and progress: one small document per item ---------- */
const Store = {
  docs: ls.get("docs", {}), dirty: new Set(ls.get("dirty", [])), col: null, ready: false, busy: new Set(),
  get(id) { return this.docs[id]; },
  put(id, patch) { this.docs[id] = { ...(this.docs[id] || {}), ...patch, ts: Date.now() }; this.dirty.add(id); this.save(); this.push(id); },
  save() { ls.set("docs", this.docs); ls.set("dirty", [...this.dirty]); clearTimeout(this.t); this.t = setTimeout(() => idb.set(JSON.parse(JSON.stringify(this.docs))), 400); },
  merge(D) { let n = 0; for (const [id, r] of Object.entries(D || {})) { if (!r || typeof r !== "object" || !/^[\w-]{1,200}$/.test(id)) continue; const l = this.docs[id]; if (!l || (r.ts || 0) > (l.ts || 0)) { this.docs[id] = r; this.dirty.add(id); n++; } } if (n) { this.save(); [...this.dirty].forEach(id => this.push(id)); } return n; },
  async push(id) {
    if (!this.ready || this.busy.has(id) || !this.dirty.has(id)) return;
    this.busy.add(id); const sent = this.docs[id];
    try { await this.col.doc(id).set(JSON.parse(JSON.stringify(sent))); if (this.docs[id] === sent) { this.dirty.delete(id); this.save(); } status("Saved to your account"); }
    catch { status("Saved on this device only"); this.busy.delete(id); return; }
    this.busy.delete(id); if (this.dirty.has(id)) this.push(id);
  },
  async start() {
    status("Saved on this device"); if (!Object.keys(this.docs).length) { const old = await idb.get(); if (this.merge(old)) { look(); render(true); } } navigator.storage?.persist?.().catch(() => { });
    if (!window.claude?.use) return;
    try {
      const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]), uid = await user?.id(); if (!db || !uid) return;
      this.col = db.collection("data/users/" + uid);
      this.col.onSnapshot(s => {
        let changed = false;
        for (const d of s.docs) { const r = d.data(), l = this.docs[d.id]; if (!l || (r.ts || 0) > (l.ts || 0)) { this.docs[d.id] = structuredClone(r); this.dirty.delete(d.id); changed = true; } }
        if (!s.metadata.fromCache && !this.ready) { this.ready = true; status("Synced to your account"); [...this.dirty].forEach(id => this.push(id)); }
        if (changed) { this.save(); look(); nav(); if (route().base === "home" && !typing()) render(true); }
      }, () => { this.ready = false; status("Saved on this device only"); });
    } catch { status("Saved on this device only"); }
  }
};
const OLD = { eng: "data-engineer", ana: "data-analyst", ai: "ai-engineer" };
const fresh = () => !Store.get("prefs");
const prefs = () => { const d = Store.get("prefs") || {}; return { roles: d.role ? [OLD[d.role], ...Object.values(OLD).filter(x => x !== OLD[d.role])] : Object.values(OLD), on: d.role ? OLD[d.role] : "data-engineer", theme: "", size: 0, ...d }; }, setPrefs = p => Store.put("prefs", { ...prefs(), ...p });
const st = id => Store.get("item-" + id) || {}, isRead = id => st(id).st === "done";
const mark = (id, patch) => Store.put("item-" + id, patch.st == null && ITEMS.get(id) ? { ti: ITEMS.get(id).title, ...patch } : patch);

/* ---------- Content ---------- */
let CAT = {}, ROLES = [], ROLEMAP = new Map(), T = [], P = [], SD = [], BH = [], RM = {}, FIX = [], JD, SQLX = [], PYX = [], COURSE = [], HBK = new Map(), INC = [], TABLES = {}, ITEMS = new Map(), BY = new Map();
const TOPIC = id => T.find(t => t.id === id);
const TYPE = { IN: "Incident", LS: "Full lesson", C: "Concept", Q: "Question", K: "Question", V: "Comparison", L: "Scenario", R: "Troubleshooting", F: "Performance", X: "Example", S: "SQL example", P: "Python example", PQ: "Project question", SD: "System design", BH: "Behavioral" };
function index() {
  const add = (o, type, topic) => { const i = { ...o, type, topic }; ITEMS.set(o.id, i); (BY.get(topic) || BY.set(topic, []).get(topic)).push(i); };
  for (const g of COURSE) for (const l of g.l) { const k = l.id.slice(4); add(l, "LS", TOPIC(k) ? k : "lessons"); }
  for (const t of T) { t.C.forEach(o => add(o, "C", t.id)); t.Q.forEach(o => add(o, "Q", t.id)); t.K.forEach(o => add(o, "K", t.id)); t.V.forEach(o => add(o, "V", t.id)); t.X.forEach(o => add(o, "X", t.id)); t.S.forEach(o => add(o, "L", t.id)); t.R.forEach(o => add(o, "R", t.id)); t.F.forEach(o => add(o, "F", t.id)); }
  INC.forEach(o => add(o, "IN", o.topic));
  SQLX.forEach(o => add(o, "S", "sql")); PYX.forEach(o => add(o, "P", "python"));
glossary();
  P.forEach(p => p.q.forEach(o => add({ ...o, proj: p.title, pid: p.id }, "PQ", "projects")));
  SD.forEach(o => add(o, "SD", "sysdesign")); BH.forEach(o => add(o, "BH", "behavioral"));
}
const of = (id, ty) => (BY.get(id) || []).filter(i => !ty || ty.includes(i.type));
const nameOf = id => TOPIC(id)?.name || { lessons: "Full lessons", projects: "My projects", sysdesign: "System design", behavioral: "Behavioral answers" }[id] || id;
const SKILL = { sql: "SQL", python: "Python", etl: "Data quality", modeling: "Data modeling", snowflake: "Snowflake", databricks: "Databricks", spark: "Spark", pyspark: "Spark", kafka: "Kafka", dbt: "dbt", aws: "AWS", azure: "Azure", airflow: "Airflow", powerbi: "Power BI", fabric: "Microsoft Fabric", healthcare: "Healthcare data", ai: "RAG and vector search", genai: "Generative AI and agents", ml: "Machine learning", dl: "Deep learning and NLP", mlops: "Deployment and MLOps", stats: "Statistics", clinicalr: "R", analyst: "Reporting and dashboards" };
const ROLE = { eng: ["Data Engineer", "data engineer"], ana: ["Data Analyst", "data analyst"], ai: ["AI / ML", "AI, ML and data science"] };
const jd = (k, role) => { const r = JD.rows.find(x => x[0] === k); return r ? r[{ eng: 1, ana: 2, ai: 3 }[role]] / JD.n[role] : 0; };
const active = () => { const p = prefs(), L = (p.on === "all" ? p.roles : [p.on]).map(x => ROLEMAP.get(x)).filter(Boolean); return L.length ? L : [ROLES[0]]; };
const order = (rs = active()) => { const s = {}; rs.forEach(r => r.topics.forEach((t, i) => { s[t] = Math.max(s[t] || 0, 1 - i * .07) + (s[t] ? .05 : 0); })); return s; };
const weight = id => order()[id] || .02;
const roleName = () => prefs().on === "all" ? "all your roles" : active()[0].name, like = () => active()[0].like;
const pct = x => Math.round(x * 100), prog = L => { const n = L.filter(i => isRead(i.id)).length; return { n, of: L.length, p: L.length ? n / L.length : 0 }; };
const bar = L => { const p = prog(L); return `<span class="pb" role="img" aria-label="${p.n} of ${p.of} read"><i style="width:${p.p * 100}%"></i></span>`; };

const hay = i => i.hay ||= (i.title + " " + nameOf(i.topic) + " " + JSON.stringify([i.c, i.fx, i.s, i.b, i.t, i.e, i.v, i.g, i.eng, i.star, i.d, i.a, i.p, i.x, i.tag, i.sql, i.do, i.ask, i.tech, Array.isArray(i.p) ? i.p.flat(3).join(" ") : "", i.sym, i.cause, i.look, i.fix, i.prev, i.say])).toLowerCase();
function prepare() { const L = [...ITEMS.values()]; let k = 0; const step = () => { const end = performance.now() + 6; while (k < L.length && performance.now() < end) hay(L[k++]); if (k < L.length) setTimeout(step, 20); }; setTimeout(step, 600); }

/* ---------- Showing one item, always complete ---------- */
const flow = f => f ? `<div class="flow">${f.split(" > ").map(s => { const i = s.indexOf(":"); return `<div><b>${esc(i < 0 ? s : s.slice(0, i))}</b>${i < 0 ? "" : esc(s.slice(i + 1).trim())}</div>`; }).join("")}</div>` : "";
const code = (l, c) => `<pre data-lang="${esc(l)}" tabindex="0">${esc(c)}</pre>`, codes = o => (o.code || []).map(([l, c]) => code(l, c)).join("");
const sec = (h, t) => t ? `<h4>${h}</h4><p>${tx(t)}</p>` : "", say = (h, t) => t ? `<h4>${h}</h4><div class="say">${tx(t)}</div>` : "";
const table = (c, r) => `<div class="scroll"><table><tr>${c.map(x => `<th>${esc(x)}</th>`).join("")}</tr>${r.map(v => `<tr>${v.map(x => x == null ? `<td class="nul">NULL</td>` : `<td>${esc(typeof x === "number" ? +x.toFixed(6) : x)}</td>`).join("")}</tr>`).join("")}</table></div>`;
const LANG = { sql: "text/x-sql", dax: "text/x-sql", python: "python", r: "r" };
const paintOne = p => { const m = LANG[p.dataset.lang]; if (!m || !window.CodeMirror?.runMode || p.dataset.done) return; p.dataset.done = 1; p.classList.add("cm-s-default"); try { CodeMirror.runMode(p.textContent, m, p); } catch { } };
const seen = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); paintOne(e.target); } }), { rootMargin: "500px" }) : null;
const copyBtn = () => $$("pre[data-lang]", main).forEach(p => { if (p.parentNode.className !== "cw") { const w = document.createElement("div"); w.className = "cw"; p.replaceWith(w); w.append(p); w.insertAdjacentHTML("beforeend", `<button class="cp" data-a="copy">Copy</button>`); } });
const paint = () => { copyBtn(); if (!window.CodeMirror?.runMode) return; seen?.disconnect(); $$("pre[data-lang]:not([data-done])", main).forEach(p => seen ? seen.observe(p) : paintOne(p)); };
const lines = id => { const L = CAT.lines[id]; return L ? `<h4>What the important lines do</h4><dl class="ln">${L.map(([c, t]) => `<dt><code>${esc(c)}</code></dt><dd>${esc(t)}</dd>`).join("")}</dl>` : ""; };
const asks = g => g?.length ? `<h4>Likely follow-up questions</h4><dl class="ask">${g.map(([q, t]) => `<dt>${esc(q)}</dt><dd>${tx(t)}</dd>`).join("")}</dl>` : "";
function tech(o) {   // code of the question, and a tested example with its output
  const x = ITEMS.get(o.ex); if (!x) return o.code ? `<h4>Technical example</h4>${codes(o)}` : "";
  return `<h4>Technical example</h4>${codes(o)}<p>${esc(x.p)}</p>` + (x.type === "S" ? `${code("sql", x.sql)}<h4>Expected output</h4>${table(x.out.c, x.out.r)}` : x.type === "P" ? `${code("python", x.py)}<h4>Expected output</h4><pre>${esc(x.calls.map((c, k) => ">>> " + c + "\n" + x.out[k]).join("\n"))}</pre>` : `${codes(x)}${x.out || x.ex ? `<h4>${x.out ? "Expected output" : "Example result"}</h4><pre>${esc(x.out || x.ex)}</pre>` : ""}`) + lines(x.id);
}
function body(o) {
  switch (o.type) {
    case "LS": return `<p>${esc(o.b.find(b => b[0] === "p")[1])}</p><a class="btn" href="#lesson-${o.id.slice(4)}">Open the lesson</a>`;
    case "C": return `<p class="lead">${esc(o.s)}</p>` + sec("How it works", o.t) + flow(o.flow) + sec("Real-world example", o.e) + codes(o) + sec("When to use it", o.w) + sec("Common mistake", o.m);
    case "Q": return `<h4>Simple answer</h4><p class="lead">${esc(o.s)}</p>` + deep(o) + sec("Real-world example", o.e) + tech(o) + say("My interview answer", o.v) + asks(o.g) + `<h4>Interview tip</h4><p><b>What they want to hear:</b> ${esc(o.i)}</p><p><b>Mistake to avoid:</b> ${esc(o.m)}</p>`;
    case "K": return `<p>${esc(o.s)}</p>`;
    case "V": return `<p class="lead">${esc(o.d)}</p><div class="ab"><p>${esc(o.a)}</p><p>${esc(o.b)}</p></div>`;
    case "L": return `<h4>What happened</h4><p>${esc(o.s)}</p><h4>What to do</h4><p>${esc(o.do)}</p><div class="say"><b>Lesson:</b> ${esc(o.l)}</div>`;
    case "R": return `<h4>Usual cause</h4><p>${esc(o.c)}</p><h4>What to do</h4><p>${esc(o.fx)}</p>`;
    case "F": return `<p>${esc(o.s)}</p>`;
    case "PQ": return `<div class="say">${tx(o.v)}</div>` + (/CONFIRM/.test(o.v) ? `<p class="note">Add your own facts where it says CONFIRM. You can use Note.</p>` : "");
    case "BH": return sec("What they want to know", o.why) + (o.eng ? say(o.ana ? "For data engineer jobs" : "Your answer", o.eng) : "") + (o.ana ? say("For data analyst jobs", o.ana) : "") + (o.ai ? say("For AI and ML jobs", o.ai) : "") + (o.star ? say("Your story (S situation, T task, A action, R result)", o.star) : "") + asks(o.g) + sec("Interview tip", o.tip);
    case "SD": return `<p class="lead">${esc(o.ask)}</p><h4>Architecture</h4>${flow(o.flow)}` + [["Requirements and questions to ask", "req"], ["Data flow", "df"], ["Technology choice", "tech"], ["Storage", "store"], ["Processing", "proc"], ["Error handling", "err"], ["Monitoring", "mon"], ["Security", "sec"], ["Scale", "scale"], ["Cost", "cost"], ["Trade-offs", "trade"]].map(([h, k]) => sec(h, o[k])).join("");
    case "IN": return `<p class="note">A typical example. Tell it as your own story only if something similar happened to you.</p>` + sec("Symptoms", o.sym) + sec("Root cause", o.cause) + `<h4>How to investigate</h4><ol>${o.look.split(/\s*\d\. /).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join("")}</ol>` + sec("Solution", o.fix) + sec("Prevention", o.prev) + say("How to explain the solution", o.say);
    case "X": return `<p>${esc(o.p)}</p>${codes(o)}${o.out ? `<h4>Output</h4><pre>${esc(o.out)}</pre>` : ""}${o.ex ? `<h4>Example result</h4><pre>${esc(o.ex)}</pre>` : ""}${lines(o.id)}${sec("Why it works", o.t)}${sec("Good to know", o.o)}`;
    case "S": return `<p>${esc(o.p)}</p><details class="data"><summary>Sample data: ${o.tabs.filter(t => TABLES[t]).join(", ")}</summary>${o.tabs.filter(t => TABLES[t]).map(t => `<h4>${t}</h4>${table(TABLES[t].c, TABLES[t].r)}`).join("")}</details>${code("sql", o.sql)}<h4>Output</h4>${table(o.out.c, o.out.r)}${lines(o.id)}${sec("Why it works", o.x)}${o.alt ? `<h4>Another way</h4>${code("sql", o.alt)}` : ""}${o.sf ? `<h4>In Snowflake</h4>${code("sql", o.sf)}` : ""}${sec("Performance", o.n)}`;
    case "P": return `<p>${esc(o.p)}</p>${code("python", o.py)}<h4>Output</h4><pre>${esc(o.calls.map((c, k) => ">>> " + c + "\n" + o.out[k]).join("\n"))}</pre>${lines(o.id)}${sec("Why it works", o.x)}${sec("Better and variations", o.n)}`;
  }
}
const tools = i => { const s = st(i.id); return `<div class="tools"><button data-a="bm" class="${s.bm ? "on" : ""}">${s.bm ? "Saved" : "Save"}</button><button data-a="note">${s.note ? "Edit note" : "Note"}</button><button data-a="read" class="${s.st === "done" ? "on" : ""}">${s.st === "done" ? "Read" : "Mark as read"}</button></div><div class="nb"${s.note ? "" : " hidden"}><label for="n-${i.id}">Your note</label><textarea id="n-${i.id}" data-note="${i.id}" rows="3">${esc(s.note)}</textarea></div>`; };
const LVL = { IN: "I", L: "I", R: "I", V: "I", F: "A", SD: "A" }, lvOf = i => i.lv || LVL[i.type] || "", lvTag = i => lvOf(i) ? `<span class="lv lv${lvOf(i)}">${XP[lvOf(i)]}</span>` : "";
const card = (i, where) => `<article class="card t${i.type}" id="i-${i.id}" data-id="${i.id}">${where ? `<p class="note">${esc(i.type === "PQ" ? i.proj : nameOf(i.topic))} · ${TYPE[i.type]}</p>` : ""}<h3>${esc(i.title)}</h3>${lvTag(i)}${body(i)}${tools(i)}</article>`;
const groups = L => { const G = Object.keys(LV).map(k => [k, L.filter(i => i.lv === k)]).filter(g => g[1].length); return G.length > 1 ? G.map(([h, l]) => `<h2 class="gh" id="g-${h}">${LV[h]}</h2>${l.map(i => card(i)).join("")}`).join("") : L.map(i => card(i)).join(""); };

/* ---------- Navigation ---------- */
const GROUPS = [["Data engineering", ["sql", "python", "pyspark", "spark", "streaming", "kafka", "airflow", "etl", "modeling", "cdc", "quality", "architecture"]], ["Cloud and platforms", ["snowflake", "dbt", "databricks", "delta", "aws", "azure", "fabric", "cloudwh"]], ["Analytics and BI", ["analyst", "powerbi", "excel", "viz", "stats", "finance"]], ["AI and machine learning", ["genai", "ai", "frameworks", "lc", "ml", "dl", "mlops"]], ["Healthcare and clinical", ["healthcare", "research", "clinicalr", "sas", "sdtm", "rwe"]]];
const NAV = [["Read", [["home", "Home"], ["topics", "Learn a subject"], ["lessons", "Full lessons"], ["read", "Read questions"], ["projects", "My projects"], ["handbook", "Interview handbook"], ["saved", "Saved and notes"]]], ["Prepare", [["roadmap", "Study plans"], ["job", "Job description analyzer"], ["sysdesign", "System design"], ["behavioral", "Behavioral answers"], ["glossary", "Glossary"]]], ["App", [["roles", "My roles"], ["settings", "Text size and theme"], ["backup", "Backup and restore"], ["overview", "How to use this app"]]]];
function nav() {
  const r = route();
  $("#side").innerHTML = `<b class="logo">Interview Coach</b>` + NAV.map(([h, L]) => `<h4>${h}</h4>` + L.map(([id, n]) => `<a href="#${id}" class="${r.raw === id || r.base === id || (id === "topics" && TOPIC(r.base)) ? "on" : ""}">${esc(n)}</a>`).join("")).join("");
  $$("#bar a").forEach(x => { const h = x.hash.slice(1); x.classList.toggle("on", h === r.base || (h === "read" && r.base === "lessons") || (h === "read" && (!!TOPIC(r.base) || r.base === "topics" || r.base === "glossary")) || (h === "handbook" && (r.base === "sysdesign" || r.base === "behavioral"))); });
}
const SECT = [["", "Contents"], ["intro", "Introduction", null, "Beginner", "What it is, why it exists, who uses it"], ["concepts", "Core concepts", ["C"], "Beginner to advanced", "Every idea with an example"], ["inside", "How it works inside", null, "Intermediate", "Diagrams that you can tap"], ["examples", "Practical examples", ["X", "S", "P"], "Intermediate", "Code with output"], ["world", "Real-world use", ["L"], "Intermediate", "Banks, hospitals, shops, factories"], ["speed", "Performance and cost", ["F"], "Advanced", "Find the slow part and fix it"], ["fix", "Troubleshooting", ["IN", "R"], "Advanced", "Symptoms, cause, solution, prevention"], ["advanced", "Advanced topics", null, "Expert", "What senior people know"], ["questions", "Interview preparation", ["Q", "K", "V"], "All levels", "Questions, full answers, comparisons"], ["quick", "Quick reference", null, "All levels", "Words, commands and key points"]], CH = { compare: "questions", scenarios: "world" };
const chDone = (id, c) => isRead(`ch-${id}-${c[0]}`) || (!!c[2] && of(id, c[2]).length > 0 && of(id, c[2]).every(i => isRead(i.id)));
const sectOf = t => SECT.find(s => s[2]?.includes(t))?.[0] || "";
/* ---------- Diagrams: real buttons and lines, so they grow with the text size ---------- */
const deep = o => !o.p ? `<h4>Detailed explanation</h4><p>${esc(o.b)}</p><p><b>Go deeper:</b> ${esc(o.t)}</p>` : `<h4>Detailed explanation</h4><div class="dp"><h5>What it is</h5><p>${esc(o.p[0])}</p><h5>Why it matters</h5><p>${esc(o.p[1])}</p><h5>Step by step</h5><ol>${o.p[2].map(x => `<li>${esc(x)}</li>`).join("")}</ol><h5>Example with simple numbers</h5><p>${esc(o.p[3])}</p><h5>Which one, and when</h5><dl class="wh">${o.p[4].map(([x, y]) => `<div><dt>${esc(x)}</dt><dd>${esc(y)}</dd></div>`).join("")}</dl><details><summary>A little more detail</summary><p>${esc(o.b)}</p><p>${esc(o.t)}</p></details></div>`;
const MORE = { frameworks: ["langchain", "langgraph", "agentfw"] };
const DG = []; let dn = 0;
const box2 = s => { const i = s.indexOf(": "); return i < 0 ? `<b>${rich(s)}</b>` : `<b>${rich(s.slice(0, i))}</b><span>${rich(s.slice(i + 2))}</span>`; };
const wires = (n, m) => { const L = [], c = (k, z) => (k + .5) / z * 100; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (n !== m || i === j) L.push(`<line x1="${c(i, n)}%" y1="0" x2="${c(j, m)}%" y2="19"/>`); return `<svg class="wr" aria-hidden="true" height="26">${L.join("")}${Array.from({ length: m }, (_, j) => `<svg x="${c(j, m)}%" y="17" overflow="visible"><path d="M-6 0h12L0 8z"/></svg>`).join("")}</svg>`; };
const FACTS = ["What it is", "What it does", "Why it exists", "How it talks to the others", "If it fails", "In an interview, say"];
function nodeInfo(d, name) { const v = d.n[name] || [], F = d.r.flat(), nx = nextOf(d, name); return `<h3>${esc(name)}</h3><dl class="dl">${v.map((t, i) => t ? `<dt>${FACTS[i]}</dt><dd>${esc(t)}</dd>` : "").join("")}</dl>${nx.length ? `<div class="row">${nx.map(x => `<button data-a="dn" data-v="${esc(x)}">Next: ${esc(x)}</button>`).join("")}</div>` : `<p class="note">This is the last box. You have seen all ${F.length}.</p>`}`; }
const nextOf = (d, name) => { const r = d.r.findIndex(x => x.includes(name)), N = d.r[r + 1] || []; return N.length > 1 && N.length === d.r[r].length ? [N[d.r[r].indexOf(name)]] : N; };
function dia(d) {
  const id = dn++; DG[id] = d; let h = "";
  if (d.k === "map") h = d.r.map((R, i) => `<div class="dr">${R.map(n => `<button class="nd" data-a="dn" data-v="${esc(n)}" aria-pressed="false">${esc(n)}</button>`).join("")}</div>${d.r[i + 1] ? wires(R.length, d.r[i + 1].length) : ""}`).join("");
  if (d.k === "cmp") h = `<div class="dc">${d.c.map(([t, S]) => `<div><h4>${rich(t)}</h4>${S.map((s, i) => `${i ? wires(1, 1) : ""}<div class="nd">${box2(s)}</div>`).join("")}</div>`).join("")}</div>`;
  if (d.k === "tree") h = `<ol class="dt">${d.c.map(([q, x]) => `<li><span class="q">${rich(q)}</span><span class="y">Yes</span><span class="ans">${rich(x)}</span></li>`).join("")}</ol>`;
  if (d.k === "time") h = `<ol class="tl">${d.c.map(([w, t]) => `<li><b>${rich(w)}</b><span>${rich(t)}</span></li>`).join("")}</ol>`;
  if (d.k === "er") h = d.r.map((R, i) => `<div class="dr">${R.map(([n, c]) => `<div class="er"><b>${esc(n)}</b>${c.split(",").map(x => { const [f, k] = x.trim().split(" "); return `<span>${esc(f)}${k ? `<i>${k}</i>` : ""}</span>`; }).join("")}</div>`).join("")}</div>${d.r[i + 1] ? wires(R.length, d.r[i + 1].length).replace(/<svg x=.*?<\/svg>/g, "") : ""}`).join("");
  return `<figure class="dia" data-d="${id}"><figcaption><b>${rich(d.t)}</b>${["map", "cmp", "er"].includes(d.k) ? `<button data-a="zoom" aria-pressed="false">Larger</button>` : ""}</figcaption><div class="dv" tabindex="0" role="group" aria-label="${esc(d.t)}"><div class="dw k-${d.k}">${h}</div></div>${d.k === "map" ? `<p class="note">${rich(d.x)}</p><div class="di" aria-live="polite">${nodeInfo(d, d.r[0][0])}</div><details class="all"><summary>All boxes as text</summary>${d.r.flat().map(n => `<h4>${esc(n)}</h4><p>${esc((d.n[n] || []).slice(0, 5).filter(Boolean).join(" "))}</p>`).join("")}</details>` : `<p>${rich(d.x)}</p>`}</figure>`;
}
const pickNode = (f, name) => { const d = DG[f.dataset.d], nx = nextOf(d, name); $$("button.nd", f).forEach(b => { const v = b.dataset.v; b.classList.toggle("on", v === name); b.classList.toggle("nx", nx.includes(v)); b.setAttribute("aria-pressed", v === name); }); $(".di", f).innerHTML = nodeInfo(d, name); };
/* ---------- Words that you can tap ---------- */
const GL = new Map(); let glRe = null;
function glossary() { for (const t of T) for (const x of t.terms.split("|")) { const i = x.indexOf(" = "), w = x.slice(0, i).trim(); if (i > 2 && !GL.has(w.toLowerCase())) GL.set(w.toLowerCase(), [w, x.slice(i + 3), t.id]); } glRe = new RegExp("(^|[^\\w-])(" + [...GL.keys()].filter(w => w.length > 3).sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![\\w-])", "i"); }
function linkWords() {
  if (!glRe) return; const r = route(), used = new Set(), here = r.item ? r.item.id.slice(4) : r.base, G = k => GROUPS.findIndex(g => g[1].includes(k)), g0 = G(here); let n = 0;
  const fits = w => { const k = GL.get(w)[2], g = G(k); return k === here || (!["token", "state", "weight", "task", "stage", "measure", "job", "role", "context", "query", "domain", "event", "model", "signal", "label"].includes(w) && (g === g0 || g < 2 && g0 < 2)); };
  for (const el of $$(".lesson > p, .lesson li, .chap > p, .chap dd", main)) { if (n > 14) break; for (const t of [...el.childNodes]) { if (t.nodeType !== 3) continue; const m = t.data.match(glRe); if (!m || !fits(m[2].toLowerCase()) || used.has(m[2].toLowerCase()) || m[2].toLowerCase() === nameOf(here).toLowerCase()) continue; used.add(m[2].toLowerCase()); n++; const e2 = t.splitText(m.index + m[1].length), b = document.createElement("button"); e2.splitText(m[2].length); b.className = "gl"; b.dataset.a = "gl"; b.dataset.v = m[2].toLowerCase(); b.textContent = m[2]; e2.replaceWith(b); break; } }
}
/* ---------- Full lessons ---------- */
const LES = () => COURSE.flatMap(g => g.l), rich = s => tx(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
function lessonBody(l) {
  let h = 0;
  return l.b.map(([k, x, c, o]) => {
    const list = t => `<${t}>${x.map(y => `<li>${rich(y)}</li>`).join("")}</${t}>`;
    switch (k) {
      case "h": return `<h2 id="g-h${h++}">${rich(x)}</h2>`;
      case "p": return `<p>${rich(x)}</p>`;
      case "u": return list("ul");
      case "o": return list("ol");
      case "f": return flow(x);
      case "d": return dia(x);
      case "w": return `<div class="warn"><p>${rich(x)}</p></div>`;
      case "k": return `<h2 id="g-h${h++}">Remember</h2><div class="say">${rich(x)}</div>`;
      case "t": return `<div class="scroll" tabindex="0"><table><tr>${x[0].map(y => `<th>${rich(y)}</th>`).join("")}</tr>${x.slice(1).map(r => `<tr>${r.map(y => `<td>${rich(y)}</td>`).join("")}</tr>`).join("")}</table></div>`;
      case "c": return code(x, c) + (o ? `<p class="outl">Output</p>${o.c ? table(o.c, o.r) : `<pre tabindex="0">${esc(o.t)}</pre>`}` : "");
    } return "";
  }).join("");
}
const lesRow = l => `<li><a href="#lesson-${l.id.slice(4)}"><b>${esc(l.title)}</b><span>${l.min} minutes${isRead(l.id) ? ". Read" : ""}</span></a></li>`;
function route() {
  const raw = decodeURIComponent(location.hash.slice(1)) || "home"; let m;
  if ((m = raw.match(/^(?:lesson-|i-les-)([a-z]+)$/)) && ITEMS.has("les-" + m[1])) return { raw, base: "lessons", item: ITEMS.get("les-" + m[1]) };
  if (m = raw.match(/^hb-([a-z]+)$/)) return { raw, base: "handbook", arg: m[1] };
  if (m = raw.match(/^read-([a-z]+)(?:-([a-z]+))?$/)) return { raw, base: "read", arg: m[1], sect: CH[m[2]] || m[2] };
  if (m = raw.match(/^([a-z]+)-(intro|concepts|inside|examples|world|speed|fix|advanced|questions|quick|compare|scenarios)$/)) return { raw, base: m[1], sect: CH[m[2]] || m[2] };
  if (raw.startsWith("role-")) return { raw, base: "roles", arg: raw.slice(5) };
  if (raw.startsWith("project-")) return { raw, base: "projects", arg: raw.slice(8) };
  if (raw.startsWith("i-")) { const i = ITEMS.get(raw.slice(2)); return { raw, base: i?.topic || "home", item: i }; }
  return { raw, base: { revise: "saved", jobs: "job", progress: "home", mock: "home", bank: "home", calls: "handbook" }[raw] || (/^(read-)?call-/.test(raw) ? "handbook" : raw) };
}

/* ---------- Reading a job description ---------- */
const RX = (r, k) => new RegExp(r, k === "clinicalr" ? "g" : "gi");
function readPosting(t, lk) {   // skills in a posting -> topics, other tools and industry
  const p = CAT.patterns, h = {}, sc = {}; for (const [k, r] of Object.entries(p.topics)) { const n = (t.match(RX(r, k)) || []).length; if (n) h[k] = n; }
  for (const [k, n] of Object.entries(h)) sc[k] = Math.min(n, 5) ** .7 * (p.spec[k] || 1); (p.base[lk] || p.base.eng).forEach((k, i) => sc[k] = (sc[k] || 0) + .9 - .15 * i);
  return { found: Object.keys(h).length, k: Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => [k, h[k] || 0]), x: p.other.filter(([, r]) => new RegExp(r, "i").test(t)).map(x => x[0]).slice(0, 10), o: Object.entries(p.domains).map(([n, r]) => [n, (t.match(new RegExp(r, "gi")) || []).length]).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]), y: t.match(/(\d+)\s*\+?\s*(?:-|to|–)?\s*\d*\s*\+?\s*years?/i)?.[1] ?? null };
}
const kind = t => { const x = ROLES.map(r => [r, (t.match(new RegExp(r.match, "i")) || [""])[0].length]).sort((a, b) => b[1] - a[1])[0]; return x[1] ? x[0] : null; };
const fit = ks => P.map(p => [p, (p.fit || []).reduce((s, k) => { const i = ks.findIndex(y => y[0] === k); return s + (i < 0 ? 0 : 9 - i); }, 0)]).filter(y => y[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);

/* ---------- Swipe cards ---------- */
const Deck = {
  list(id, s) {
    if (id !== "top") return s ? of(id, SECT.find(x => x[0] === s)?.[2]) : of(id, ["Q", "K", "PQ", "SD", "BH"]);
    const s8 = Object.entries(order()).sort((a, b) => b[1] - a[1]).slice(0, 9).map(x => x[0]), pr = fit(s8.map(k => [k])).slice(0, 2);
    return [...of("behavioral").slice(0, 1), ...pr.slice(0, 1).flatMap(p => p.q.slice(0, 2)).map(q => ITEMS.get(q.id)), ...s8.flatMap((t, i) => of(t, ["Q"]).slice(0, [6, 5, 5, 4, 4, 3, 3, 2, 2][i])), ...pr.slice(1).flatMap(p => p.q.slice(0, 3)).map(q => ITEMS.get(q.id))];
  },
  key: () => route().raw + (route().arg === "top" ? prefs().on : ""),
  at() { const d = $("#deck"); return Math.round(d.scrollLeft / d.clientWidth); },
  go(k) { const d = $("#deck"), n = Math.max(0, Math.min(d.children.length - 1, this.at() + k)); d.scrollTo({ left: d.clientWidth * n, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); },
  after() {
    const d = $("#deck"); if (!d) return; const at = Math.min(ls.get("pos", {})[this.key()] || 0, d.children.length - 1); let last = at, t; if (at) d.scrollLeft = d.clientWidth * at;
    const set = n => { $("#dn").textContent = n + 1; const p = ls.get("pos", {}); p[this.key()] = n; ls.set("pos", p); ls.set("last", { h: route().raw, n }); }; set(at);
    d.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => { if (!d.isConnected) return; const n = this.at(); if (n > last) { const id = d.children[last].dataset.id; if (!isRead(id)) mark(id, { st: "done" }); } last = n; set(n); }, 90); }, { passive: true });
  }
};

let ask = null; addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; });
const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const hintInstall = () => CAT.open && location.protocol.startsWith("http") && !installed() ? `<a class="tip" href="#install"><b>Put this app on your phone</b><span>iPhone and Android. Free, and it works without internet.</span></a>` : "";
const NOPROJ = `<h1>My projects</h1><p style="margin-top:12px">This open version has no personal projects. If you have your own personal file, open <a href="#backup">Backup and restore</a> and choose it. It stays on your phone.</p><h2>How to explain any project</h2><ol><li><b>Problem:</b> who had which problem?</li><li><b>Your job:</b> what was your part? Say "I" for your work and "we" for the team.</li><li><b>Design:</b> data comes from ___, goes through ___, and ends in ___.</li><li><b>One decision:</b> why this tool and not another?</li><li><b>One difficulty:</b> what went wrong, and what did you do?</li><li><b>Result:</b> a number that you can prove. If you have none, say what got better.</li><li><b>Next time:</b> what would you change?</li></ol><p>Prepare it in 30 seconds, 2 minutes and 5 minutes.</p>`;

/* ---------- Pages ---------- */
const badge = p => { const k = /^Prof/.test(p.kind) ? "Professional work" : /^Univ/.test(p.kind) ? "Academic project" : /^Mixed/.test(p.kind) ? "Mixed, not checked" : "Personal project"; return `<span class="bdg b${k.slice(0, 2)}">${k}</span>`; };
const tRow = (k, m) => `<li><a href="#${k}"><b>${m ? `<i class="dot"></i>` : ""}${esc(nameOf(k))}</b>${bar(of(k))}</a></li>`;
const pjRow = p => `<a class="pj" href="#project-${p.id}"><b>${esc(p.title)}</b><span>${badge(p)} ${esc(p.when)}. ${p.q.length} questions.</span>${bar(p.q)}</a>`;
const day = d => !d ? "" : new Date(d + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const swipe = (id, s) => `<a class="btn pri2" href="#read-${id}${s ? "-" + s : ""}">Swipe as cards</a>`;
const roleSel = () => { const p = prefs(); return `<label for="rs">I am preparing for</label><select id="rs" data-c="role">${p.roles.map(k => ROLEMAP.get(k)).filter(Boolean).map(x => `<option value="${x.id}"${p.on === x.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}${p.roles.length > 1 ? `<option value="all"${p.on === "all" ? " selected" : ""}>All my roles together</option>` : ""}<option value="+">Add or change roles...</option></select>`; };
const ranked = () => { const W = order(); return Object.keys(W).sort((x, y) => W[y] - W[x]); };
const forRole = () => prefs().on === "all" ? "all your roles" : esc(active()[0].name);
const qRow = i => `<li><a href="#i-${i.id}"><b>${esc(i.title)}</b><span>${lvOf(i) ? XP[lvOf(i)] : i.type === "PQ" ? esc(i.proj) : "All levels"}${isRead(i.id) ? ". Read" : ""}</span></a></li>`;
const recent = { add(h, t) { const L = ls.get("recent", []).filter(x => x.h !== h); L.unshift({ h, t }); ls.set("recent", L.slice(0, 6)); }, html() { const L = ls.get("recent", []).slice(0, 4); return L.length ? `<h2>Recently viewed</h2><p class="more">${L.map(x => `<a href="#${esc(x.h)}">${esc(x.t)}</a>`).join("")}</p>` : ""; } };
const QK = ["Q", "K"], CATS = [["basic", "Fundamentals", "What it is and why it is used", i => QK.includes(i.type) && i.lv === "B"], ["inter", "Intermediate concepts", "How it works in daily work", i => QK.includes(i.type) && i.lv === "I"], ["adv", "Advanced concepts", "Difficult cases and decisions", i => QK.includes(i.type) && i.lv === "A"], ["impl", "Practical implementation", "Code and tasks with solutions", i => ["X", "S", "P"].includes(i.type)], ["trouble", "Troubleshooting", "What went wrong and how to fix it", i => i.type === "IN" || i.type === "R"], ["speed", "Performance optimization", "How to make it faster and cheaper", i => i.type === "F"], ["arch", "Architecture and design", "System designs with diagrams", i => i.type === "SD" || (i.topic === "architecture" && QK.includes(i.type))], ["real", "Real-world scenarios", "Problems from work and what to do", i => i.type === "L"], ["compare", "Comparison questions", "This or that, and when", i => i.type === "V"], ["exp", "Behavioral and experience", "About you and your projects", i => i.type === "BH" || i.type === "PQ"]];
const hbT = f => [...ITEMS.values()].some(i => f(i) && TOPIC(i.topic) && i.topic !== "architecture");
const HB = { n: 15, get: () => ({ t: "role", lv: "", ...ls.get("hb", {}) }), set(o) { ls.set("hb", { ...HB.get(), ...o }); HB.n = 15; render(true); },
  list(f, { t, lv }) { const R = ranked(), rk = k => { const n = R.indexOf(k); return n < 0 ? 99 : n; }; return [...ITEMS.values()].filter(i => f(i) && (!lv || lvOf(i) === lv) && (!TOPIC(i.topic) || t === "all" || (t === "role" ? R.includes(i.topic) : i.topic === t))).sort((x, y) => (y.type === "IN") - (x.type === "IN") || rk(x.topic) - rk(y.topic)); } };
const tiles = L => `<div class="tiles">${L.join("")}</div>`;
const V = {
  home() {
    if (fresh()) return V.welcome();
    const last = ls.get("last", null), top = ranked(), lr = last && last.h.replace(/^read-/, "").split("-")[0], ln = last && (last.h === "read-top" ? "Top questions" : TOPIC(lr) || BY.has(lr) ? nameOf(lr) : null), pr = prog(top.flatMap(k => of(k, ["Q"])));
    return `<section class="hero">${roleSel()}<p class="pg"><span class="pb"><i style="width:${pr.p * 100}%"></i></span>${pr.n} of ${pr.of} main questions read</p></section>
<nav class="big" aria-label="Main actions"><a class="hot" href="#topics"><b>Learn a subject</b><span>SQL, Snowflake, Spark and more: a handbook with diagrams for each</span></a><a href="#lessons"><b>Read a full lesson</b><span>One subject in 4 to 8 minutes</span></a><a href="#read"><b>Read interview questions</b><span>The important ones for your role, with full answers</span></a><a href="#handbook"><b>Interview handbook</b><span>Fundamentals, scenarios, behavioral, design and more</span></a><a href="#projects"><b>Explain my projects</b><span>In 30 seconds, 2 minutes or 5 minutes</span></a><a href="#job"><b>Paste a job description</b><span>See what to read for that job</span></a></nav>
${ln ? `<a class="btn cont" href="#${esc(last.h)}" data-a="cont">Continue: ${esc(ln)}</a>` : ""}
${hintInstall()}${recent.html()}<h2>Topics for ${forRole()}</h2><p class="note">Start at the top. The most important topic is first.</p><ol class="steps">${top.map(k => tRow(k)).join("")}</ol>
${GROUPS.map(([h, L]) => [h, L.filter(k => !top.includes(k))]).filter(g => g[1].length).map(([h, L]) => `<h2>More: ${h}</h2><ul class="steps">${L.map(k => tRow(k)).join("")}</ul>`).join("")}<p><a href="#library">All subjects from A to Z</a></p>`;
  },
  list() {
    const n = Deck.list("top").length;
    return `<h1>Read questions</h1><div class="part">${roleSel()}</div><p>Tap a question. You get the full answer: simple answer, explanation, example, what to say, and the follow-up questions.</p><a class="btn pri2" href="#read-top">Read the top ${n} as cards</a>${ranked().map((k, x) => `<h2>${x + 1}. ${esc(nameOf(k))}</h2><ul class="steps qs">${of(k, ["Q"]).map(qRow).join("")}</ul><p><a href="#${k}-questions">All ${of(k, QK).length} questions about ${esc(nameOf(k))}</a></p>`).join("")}<h2>About you</h2><ul class="steps qs">${of("behavioral").slice(0, 6).map(qRow).join("")}</ul><p><a href="#behavioral">All behavioral answers</a></p>`;
  },
  lessons() {
    const L = LES(), n = L.filter(l => isRead(l.id)).length;
    return `<h1>Full lessons</h1><p class="lead" style="margin-top:8px">Like a book. Each lesson starts from zero: why it exists, how it works inside, an example step by step, common mistakes, and what to do when it breaks.</p><p class="pg"><span class="pb"><i style="width:${n / L.length * 100}%"></i></span>${n} of ${L.length} lessons read</p>${COURSE.map(g => `<h2>${esc(g.g)}</h2><ul class="steps">${g.l.map(lesRow).join("")}</ul>`).join("")}`;
  },
  lesson(l) {
    const L = LES(), k = L.findIndex(x => x.id === l.id), nx = L[k + 1], pv = L[k - 1], id = l.id.slice(4), H = l.b.filter(b => b[0] === "h").map(b => b[1]).concat("Remember"), s = st(l.id);
    return `<p class="crumb"><a href="#lessons">Full lessons</a> <span class="note">${k + 1} of ${L.length}</span></p><h1>${esc(l.title)}</h1><p class="note">About ${l.min} minutes.</p><div class="part"><label for="jt">In this lesson</label><select id="jt" data-c="jump">${H.map((t, i) => `<option value="h${i}">${esc(t.replace(/[*`]/g, ""))}</option>`).join("")}</select></div><div class="lesson">${lessonBody(l)}</div><article class="card" id="i-${l.id}" data-id="${l.id}"><h3>Finished?</h3>${tools(l)}</article>${TOPIC(id) ? `<h2>Now read the interview questions</h2><p>What interviewers ask about this topic: <a href="#${id}-questions">questions with answers</a>, <a href="#${id}-scenarios">real scenarios</a> and <a href="#${id}-fix">problems and speed</a>.</p>` : ""}<div class="end">${pv ? `<a class="btn" href="#lesson-${pv.id.slice(4)}">Previous</a>` : ""}${nx ? `<a class="btn pri2" href="#lesson-${nx.id.slice(4)}">Next: ${esc(nx.title)}</a>` : `<a class="btn pri2" href="#lessons">All lessons</a>`}</div>`;
  },
  handbook(id) {
    const c = CATS.find(x => x[0] === id), s = HB.get();
    if (!c) return `<h1>Interview handbook</h1><p style="margin-top:12px">Every question and answer, sorted by the kind of question.</p><div class="part">${roleSel()}</div><ol class="steps parts">${CATS.map(([k, n, d, f]) => `<li><a href="#hb-${k}"><b>${n}</b><span>${d}. ${HB.list(f, { t: hbT(f) ? "role" : "all", lv: "" }).length} ${hbT(f) ? "for your role" : "to read"}.</span></a></li>`).join("")}</ol><h2>Which level is right for me?</h2><dl class="dl"><dt>Entry level</dt><dd>For every interview. Know these without thinking.</dd><dt>Mid level</dt><dd>For jobs that ask for about 2 to 5 years.</dd><dt>Senior level</dt><dd>For senior jobs, and for the last difficult question in any interview.</dd></dl><p>Also in the handbook: <a href="#behavioral">behavioral answers</a>, <a href="#sysdesign">system design</a> and <a href="#projects">my projects</a>.</p>`;
    const [, n, d, f] = c, k = CATS.indexOf(c), nx = CATS[k + 1], top = ranked(), hasT = hbT(f), hasL = id === "impl" || id === "arch", L = HB.list(f, { t: hasT ? s.t : "all", lv: hasL ? s.lv : "" }), opt = (v, t, on) => `<option value="${v}"${on ? " selected" : ""}>${esc(t)}</option>`;
    return `<p class="crumb"><a href="#handbook">Interview handbook</a></p><h1>${n}</h1><p class="lead" style="margin-top:8px">${d}.</p><div class="pick">${hasT ? `<div><label for="ht">Topic</label><select id="ht" data-c="hbt">${opt("role", "Topics for my role", s.t === "role")}${opt("all", "All topics", s.t === "all")}${top.map(x => opt(x, nameOf(x), s.t === x)).join("")}${T.filter(t => !top.includes(t.id)).map(t => opt(t.id, t.name, s.t === t.id)).join("")}</select></div>` : ""}${hasL ? `<div><label for="hl">Level</label><select id="hl" data-c="hbl">${opt("", "All levels", !s.lv)}${Object.entries(XP).map(([v, t]) => opt(v, t, s.lv === v)).join("")}</select></div>` : ""}</div><p class="note">${cnt(L.length, "item")}.</p>${L.length ? L.slice(0, HB.n).map(i => card(i, 1)).join("") : `<p>Nothing here for this choice. Choose another topic or all levels.</p>`}<div class="end">${L.length > HB.n ? `<button data-a="more">Show 15 more</button>` : ""}${nx ? `<a class="btn pri2" href="#hb-${nx[0]}">Next: ${nx[1]}</a>` : `<a class="btn pri2" href="#handbook">Back to the handbook</a>`}</div>`;
  },
  install() {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), I = `<h2>iPhone and iPad</h2><ol><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (a square with an arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li><li>Open the new icon once with internet. After that it works offline.</li></ol>`, D = `<h2>Android</h2><ol><li>Open this page in <b>Chrome</b>.</li><li>Tap the three dots at the top right.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>`;
    return `<h1>Put this app on your phone</h1>${installed() ? `<div class="okbox"><b>Done.</b> You are using the installed app.</div>` : ask ? `<p style="margin-top:14px"><button class="pri" data-a="install">Install now</button></p>` : ""}${ios ? I + D : D + I}<h2>Good to know</h2><ul><li>Always use the icon, not the browser. The two keep separate notes.</li><li>If you have a backup or a personal file, open the icon first. Then go to <a href="#backup">Backup and restore</a> and choose it there.</li></ul>`;
  },
  welcome() {
    const F = ["data-engineer", "data-analyst", "ai-engineer", "data-scientist", "analytics-engineer", "machine-learning-engineer", "business-intelligence-analyst", "healthcare-data-analyst"];
    return `<section class="hero"><h1>Welcome</h1><p>This app helps you prepare for data and AI interviews. You only read. All answers are open.</p></section>${hintInstall()}<h2>Which job do you want?</h2><p>Choose one. You can add more later.</p><div class="big">${F.map(k => ROLEMAP.get(k)).map(x => `<button data-a="start" data-v="${x.id}"><b>${esc(x.name)}</b><span>${esc(x.focus)}</span></button>`).join("")}</div><p style="margin-top:16px"><a class="btn" href="#roles">See all ${ROLES.length} roles</a></p>`;
  },
  topics() {
    const W = order(), n = Object.keys(W).length;
    return `<h1>Learn a subject</h1><p style="margin-top:12px">Each subject has its own handbook with ten chapters, from the first idea to the interview. For the short way, read the <a href="#lessons">full lessons</a>.</p><p class="note">${fresh() ? "" : `<b class="dot"></b>marks the ${n} topics for ${forRole()}. `}Looking for one word? Use <a href="#library">the A to Z list</a> or the search.</p>${GROUPS.map(([h, L]) => `<h2>${h}</h2><ul class="steps">${L.map(k => tRow(k, W[k] && !fresh())).join("")}</ul>`).join("")}`;
  },
  overview() {
    const n = (...t) => [...ITEMS.values()].filter(i => t.includes(i.type)).length;
    return `<h1>How to use this app</h1><p class="lead">You only read. Every answer is already open.</p>
<h2>The best way to learn a topic</h2><ol><li>Choose your role on the <a href="#home">home page</a>.</li><li>Choose the first topic.</li><li>Read the <b>Introduction</b> and the full lesson. They start from zero.</li><li>Open <b>How it works inside</b>. Tap the boxes in the diagram and follow the marked one.</li><li>Read <b>Questions</b>. Each one has a full answer.</li><li>Read the part <b>My interview answer</b> aloud, then say it in your own words.</li><li>Read the follow-up questions. Interviewers like to go one step deeper.</li></ol>
<h2>Choose your situation</h2><dl class="dl"><dt>Interview tomorrow</dt><dd>Read the <a href="#read-top">top questions</a>, <a href="#projects">your projects</a> and <a href="#behavioral">behavioral answers</a>.</dd><dt>You have the job posting</dt><dd>Paste it into the <a href="#job">job description analyzer</a>.</dd><dt>Interview in a week</dt><dd>Read the first six topics on the home page.</dd><dt>You want to learn something well</dt><dd>Open its handbook under <a href="#topics">Learn a subject</a> and read chapter by chapter.</dd><dt>No date yet</dt><dd>Follow the <a href="#roadmap">study plan</a>.</dd></dl>
<h2>The five buttons at the bottom</h2><dl class="dl"><dt>Home</dt><dd>Your role, your progress and all topics</dd><dt>Read</dt><dd>The important questions for your role</dd><dt>Projects</dt><dd>How to explain your work</dd><dt>Handbook</dt><dd>All questions by kind and level</dd><dt>Saved</dt><dd>What you saved, and your notes</dd></dl>
<h2>What each answer has</h2><ol><li><b>Simple answer:</b> one or two sentences</li><li><b>Detailed explanation</b></li><li><b>Real-world example</b></li><li><b>Technical example:</b> code, output and what the lines do, where code helps</li><li><b>My interview answer:</b> what to say</li><li><b>Likely follow-up questions</b> with answers</li><li><b>Interview tip:</b> what they want to hear, and the mistake to avoid</li></ol>
<h2>Under each question</h2><p><b>Save</b> keeps it under Saved. <b>Note</b> opens a box for your own words. <b>Mark as read</b> fills the progress line.</p>
<h2>What is inside</h2><p>${T.length} handbooks with 10 chapters each, ${LES().length} full lessons, ${[...HBK.values()].reduce((s, h) => s + h.d.length, 0) + LES().reduce((s, l) => s + l.b.filter(b => b[0] === "d").length, 0)} diagrams, ${n("IN")} production incidents, ${GL.size} glossary words, ${ROLES.length} roles, ${n("C")} concepts, ${n("Q")} main questions with ${of("sql", ["Q"]).length ? T.reduce((s, t) => s + t.Q.reduce((x, q) => x + q.g.length, 0), 0) : 0} follow-up answers, ${n("K")} short questions, ${n("S", "P", "X")} examples, ${n("V")} comparisons, ${n("L")} scenarios, ${n("R")} problems with solutions, ${SD.length} system designs${P.length ? ` and ${P.length} projects with ${n("PQ")} questions` : ""}.</p>`;
  },
  glossary() {
    const L = [...GL.values()].sort((a, b) => a[0].localeCompare(b[0]));
    return `<h1>Glossary</h1><p style="margin-top:12px">${L.length} technical words in simple English. In the lessons, tap a word with dots under it to see its meaning.</p><dl class="dl">${L.map(([w, d, k]) => `<dt>${esc(w)}</dt><dd>${esc(d)} <a href="#${k}">${esc(nameOf(k))}</a></dd>`).join("")}</dl>`;
  },
  library() {
    const L = Object.entries(CAT.library).sort((a, b) => a[0].localeCompare(b[0]));
    return `<h1>All subjects, A to Z</h1><p style="margin-top:12px">Some subjects share one page, so nothing is written twice.</p><dl class="dl">${L.map(([n, r]) => `<dt><a href="#${r}">${esc(n)}</a></dt><dd class="note">${esc(nameOf(r.split("-")[0]))}</dd>`).join("")}</dl>`;
  },
  roles(id) {
    const p = fresh() ? { roles: [], on: "" } : prefs(), r = id && ROLEMAP.get(id);
    if (!r) return `<h1>My roles</h1><p style="margin-top:12px">Choose every role that you apply for. The app shows the most important topics and questions for your choice first. Nothing is hidden: all other topics stay below them.</p>
<p><b>${p.roles.length} chosen.</b> On the home page you can switch between them or combine them.</p>${CAT.roles.map(g => `<h2 class="gh">${esc(g.name)}</h2>${g.roles.map(x => `<div class="rl"><a href="#role-${x.id}"><b>${esc(x.name)}</b><span>${esc(x.focus)}</span></a><button data-a="pick" data-v="${x.id}" class="${p.roles.includes(x.id) ? "on" : ""}" aria-pressed="${p.roles.includes(x.id)}">${p.roles.includes(x.id) ? "Chosen" : "Choose"}</button></div>`).join("")}`).join("")}`;
    const ks = r.topics.map(k => [k]), Q = r.topics.slice(0, 6).flatMap((k, i) => of(k, ["Q"]).slice(0, [3, 3, 2, 2, 1, 1][i])), me = of("behavioral")[0], mine = p.roles.includes(r.id);
    return `<p><a href="#roles">All roles</a></p><h1>${esc(r.name)}</h1><p class="lead" style="margin-top:8px">${esc(r.focus)}.</p><div class="row"><button data-a="pick" data-v="${r.id}" class="${mine ? "on" : ""}">${mine ? "Chosen" : "Choose this role"}</button>${mine && p.on !== r.id ? `<button data-a="role" data-v="${r.id}" data-go="home">Show it on the home page</button>` : ""}</div>
<h2>Read in this order</h2><ol class="ord">${r.topics.map((k, i) => `<li><a href="#${k}">${esc(nameOf(k))}</a> <span class="note">${i < 3 ? "most important" : i < 6 ? "important" : "good to know"}</span>${bar(of(k))}</li>`).join("")}</ol>
<h2>Your learning plan</h2><p>Three rounds. Round 1 is enough for a first call. Round 3 is for the technical interview.</p>${[["Round 1: understand", r.topics.slice(0, 5).map(k => [`lesson-${k}`, ITEMS.get("les-" + k)?.title])], ["Round 2: see how it works", r.topics.slice(0, 5).map(k => [`${k}-inside`, `${nameOf(k)}: diagrams`])], ["Round 3: explain it", r.topics.slice(0, 5).flatMap(k => [[`${k}-questions`, `${nameOf(k)}: interview questions`], [`${k}-fix`, `${nameOf(k)}: troubleshooting`]])]].map(([n, L]) => `<h3>${n}</h3><ul class="toc">${L.map(([h, t]) => `<li><a href="#${h}">${esc(t)}</a></li>`).join("")}</ul>`).join("")}
<h2>Your projects for this role</h2>${fit(ks).slice(0, 3).map(pjRow).join("")}
<h2>System design</h2><ul class="toc">${SD.filter(d => r.design.includes(d.id.slice(3))).map(d => `<li><a href="#i-${d.id}">${esc(d.title)}</a></li>`).join("")}</ul>
<h2>Tell me about yourself</h2><div class="say">${tx(me[r.like] || me.eng)}</div><p style="margin-top:10px"><a href="#behavioral">All behavioral answers</a></p>
<h2>Situations they may ask about</h2>${r.topics.slice(0, 4).flatMap(k => of(k, ["L"]).slice(0, 1)).map(i => card(i, 1)).join("")}
<h2>Questions to start with</h2>${Q.map(i => card(i, 1)).join("")}`;
  },
  settings() {
    const p = prefs();
    return `<h1>Text size and theme</h1><h2>Text size</h2><div class="row">${["Small", "Normal", "Large"].map((t, i) => `<button data-a="size" data-v="${i - 1}" class="${p.size === i - 1 ? "on" : ""}">${t}</button>`).join("")}</div>
<h2>Theme</h2><div class="row">${[["", "Same as phone"], ["light", "Light"], ["dark", "Dark"]].map(([v, t]) => `<button data-a="settheme" data-v="${v}" class="${p.theme === v ? "on" : ""}">${t}</button>`).join("")}</div>
<h2>Example text</h2><div class="say">This is how an answer looks with your choice.</div><h2>Version</h2><p>App ${esc(CAT.version.version)}. Lessons from ${day(CAT.version.content)}.</p>`;
  },
  backup() {
    const D = Object.entries(Store.docs), n = f => D.filter(([k, v]) => k.startsWith("item-") && f(v)).length;
    return `<h1>Backup and restore</h1><h2>Your data</h2><p>${cnt(n(v => v.bm), "saved item")}, ${cnt(n(v => v.note), "note")}, ${cnt(n(v => v.st === "done"), "item")} read.</p>
<h2>Backup</h2><p>A backup holds your saved items, notes, progress and roles. Keep the file somewhere safe, for example in your own cloud folder.</p><div class="row"><button class="pri" data-a="backup">Save a backup file</button><button data-a="copybackup">Copy backup as text</button></div>
<h2>Restore</h2><p>Restoring adds the backup to what is here. If an item is in both, the newer one stays.</p><div class="row"><label class="btn" for="rf">Choose a backup file</label><input id="rf" type="file" accept=".json,application/json,text/plain" class="vh"></div><label class="sub" for="rt">Or paste the backup text</label><textarea id="rt" rows="3"></textarea><div class="row"><button data-a="restore">Restore from text</button></div>
${CAT.open && P.length ? `<h2>Personal file</h2><p>Your projects and your own answers are on this device.</p><div class="row"><button data-a="unpack">Remove my personal file from this device</button></div>` : ""}<h2>Share your notes</h2><p>This makes a normal text file with your saved questions and notes.</p><div class="row"><button data-a="exportnotes">Save notes as text</button></div><p id="bmsg" role="status" class="okbox" hidden></p>
<h2>Where is my data?</h2>${CAT.open ? `<ul><li>Everything stays on this device. Nothing is sent anywhere, and nobody else can see your notes.</li><li>If you remove the app from the home screen, your data can be lost. Save a backup file first.</li><li>Updates come by themselves when you open the app with internet. Your notes stay.</li></ul>` : `<ul><li>In the Android app and the downloaded file, everything stays on this device. Nothing is sent anywhere.</li><li>In the private app inside Claude, notes and progress are saved to your Claude account.</li><li>If you delete the Android app, Android removes its data. Save a backup file first.</li><li>Installing a newer version over the old one keeps your data.</li></ul>`}`;
  },
  topic(id, s = "") {
    const t = TOPIC(id), H = HBK.get(id), k = SECT.findIndex(x => x[0] === s), cur = SECT[k], nx = SECT[k + 1], pv = SECT[k - 1], L = cur[2] ? of(id, cur[2]) : [], li = x => `<ul>${x.split("|").map(y => `<li>${esc(y)}</li>`).join("")}</ul>`, les = ITEMS.get("les-" + id), pair = L => L.map(([x, y]) => `<dt>${esc(x)}</dt><dd>${esc(y)}</dd>`).join(""), terms = t.terms.split("|").map(x => { const i = x.indexOf(" = "); return [x.slice(0, i), x.slice(i + 3)]; });
    if (!s) { const dn = SECT.slice(1).filter(c => chDone(id, c)).length; return `<p class="crumb"><a href="#topics">All subjects</a></p><h1>${esc(t.name)} Handbook</h1><p class="lead" style="margin-top:8px">${esc(t.what)}</p><p class="pg"><span class="pb"><i style="width:${dn / (SECT.length - 1) * 100}%"></i></span>${dn} of ${SECT.length - 1} chapters read</p>${les ? `<a class="btn pri2 gap" href="#lesson-${id}">Short on time? The whole subject in ${les.min} minutes</a>` : ""}<h2>Chapters</h2><ol class="steps parts">${SECT.slice(1).map(c => `<li><a href="#${id}-${c[0]}"><b>${c[1]}</b><span>${c[4]}${c[2] ? `. ${of(id, c[2]).length} to read` : c[0] === "inside" ? `. ${cnt(H.d.length, "diagram")}` : ""}</span><span class="lvb">${c[3]}${chDone(id, c) ? ". Read" : ""}</span></a></li>`).join("")}</ol>${MORE[id] ? `<h2>Full lessons in this subject</h2><p class="more">${[id, ...MORE[id]].map(x => `<a href="#lesson-${x}">${esc(ITEMS.get("les-" + x).title)}</a>`).join("")}</p>` : ""}${H.know?.length ? `<h2>Good to know before</h2><p class="more">${H.know.map(x => `<a href="#lesson-${x}">${esc(ITEMS.get("les-" + x).title)}</a>`).join("")}</p>` : ""}${SKILL[id] ? `<p class="note">In a sample of job postings from November and December 2026, ${pct(jd(SKILL[id], "eng"))}% of engineer, ${pct(jd(SKILL[id], "ana"))}% of analyst and ${pct(jd(SKILL[id], "ai"))}% of AI, ML and data science postings mention ${esc(/^(Data |Health|Stat|Mach|Gen|Deep|Deploy|Report)/.test(SKILL[id]) ? SKILL[id][0].toLowerCase() + SKILL[id].slice(1) : SKILL[id])}.</p>` : ""}`; }
    let h = `<p class="crumb"><a href="#${id}">${esc(t.name)} Handbook</a></p><h1>${cur[1]}</h1><div class="part"><label for="pp">Chapter ${k} of ${SECT.length - 1}</label><select id="pp" data-c="part">${SECT.map(([a, n], i) => `<option value="${id}${a ? "-" + a : ""}"${a === s ? " selected" : ""}>${i ? i + ". " : ""}${n}</option>`).join("")}</select></div><div class="chap">`;
    if (s === "intro") h += `<h2>Three explanations</h2><div class="lvs"><div class="seg">${[["1", "Beginner"], ["2", "Intermediate"], ["3", "Advanced"]].map(([v, n]) => `<button data-a="lvl" data-v="${v}" class="${v === "1" ? "on" : ""}" aria-pressed="${v === "1"}">${n}</button>`).join("")}</div><div data-p="1"><h3>Think of it like this</h3><p>${esc(H.like[0])}</p><p><b>Where the comparison ends:</b> ${esc(H.like[1])}</p></div><div data-p="2" hidden><p>${esc(t.how)}</p>${flow(t.flow)}</div><div data-p="3" hidden><p>${esc(H.l3)}</p></div></div>
<h2>What it is</h2><p>${esc(t.what)}</p><h2>Why it was created</h2><p>${esc(H.made)}</p><h2>Why companies use it</h2><p>${esc(t.why)}</p><h2>Who uses it</h2><p>${esc(H.who)} ${esc(t.uses)}</p><h2>What else could you use?</h2><dl class="dl">${pair(H.alt)}</dl><div class="facts"><div><h3>Main parts</h3>${li(t.core)}</div><div><h3>Strengths</h3>${li(t.pros)}</div><div><h3>Limits</h3>${li(t.cons)}</div></div>${les ? `<h2>Read the full story</h2><p>One lesson takes you through the whole subject with examples.</p><a class="btn pri2" href="#lesson-${id}">${esc(les.title)}, ${les.min} minutes</a>` : ""}`;
    else if (s === "inside") h += `<p>${esc(t.how)}</p>${H.d.map(dia).join("")}`;
    else if (s === "world") h += `<h2>In different industries</h2>${H.biz.map(([x, y]) => `<h3>${esc(x)}</h3><p>${esc(y)}</p>`).join("")}<h2>Situations at work</h2>${L.map(i => card(i)).join("")}`;
    else if (s === "speed") h += `<h2>Before and after</h2>${H.ba.map(([w, x, y, z]) => `<h3>${esc(w)}</h3><div class="ba"><div><b>Before</b><code>${esc(x)}</code></div><div><b>After</b><code>${esc(y)}</code></div></div><p>${esc(z)}</p>`).join("")}<h2>How to make it faster or cheaper</h2>${L.map(i => card(i)).join("")}`;
    else if (s === "fix") { const a = of(id, ["IN"]); h += `${a.length ? `<h2>Typical production incidents</h2>${a.map(i => card(i)).join("")}<h2>Other common problems</h2>` : ""}${of(id, ["R"]).map(i => card(i)).join("")}${a.length ? "" : `<p>Read also <a href="#hb-trouble">all production incidents</a>.</p>`}`; }
    else if (s === "advanced") { const c = of(id, ["C"]).filter(i => i.lv === "A"), q = of(id, ["Q"]).filter(i => i.lv === "A"); h += `<h2>How experts see it</h2><p>${esc(H.l3)}</p>${H.adv.map(([x, y]) => `<h2>${esc(x)}</h2><p>${esc(y)}</p>`).join("")}${c.length + q.length ? `<h2>More at this level</h2><ul class="steps qs">${[...c, ...q].map(qRow).join("")}</ul>` : ""}`; }
    else if (s === "quick") { const V = of(id, ["V"]), key = les?.b.at(-1)[1]; h += `${key ? `<h2>Remember</h2><div class="say">${rich(key)}</div>` : ""}<h2>Words</h2><dl class="dl">${pair(terms)}</dl><h2>Commands and patterns</h2><dl class="ln">${H.c.map(([x, y]) => `<dt><code>${esc(x)}</code></dt><dd>${esc(y)}</dd>`).join("")}</dl><h2>This or that</h2>${table(["Comparison", "The first", "The second"], V.map(v => [v.title, v.a, v.b]))}<h2>Questions to know</h2><ul class="steps qs">${of(id, ["Q"]).map(qRow).join("")}</ul><h2>Interview tips</h2><div class="say"><ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div><h2>Official documentation</h2><ul>${H.doc.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("")}</ul><p class="note">Products change. If a detail matters, check it there. These links need internet.</p>`; }
    else {
      const tags = s === "examples" ? [...new Set(L.map(i => i.tag).filter(Boolean))] : [], lv = Object.keys(LV).filter(x => L.some(i => i.lv === x));
      h += `<div class="row">${swipe(id, s)}</div>`;
      if (s === "questions") h += `<h2 class="gh">Main questions with full answers</h2>${groups(of(id, ["Q"])).replaceAll('class="gh" id="g-', 'class="gh sm" id="q-')}<h2 class="gh">More frequently asked questions</h2>${groups(of(id, ["K"])).replaceAll('class="gh"', 'class="gh sm"')}<h2 class="gh">This or that?</h2>${of(id, ["V"]).map(i => card(i)).join("")}`;
      else if (tags.length > 3) h += `<label class="sub" for="jt">Jump to</label><select id="jt" data-c="jump">${tags.map(x => `<option>${esc(x)}</option>`).join("")}</select>${tags.map(x => `<h2 class="gh" id="g-${esc(x)}">${esc(x)}</h2>${L.filter(i => i.tag === x).map(i => card(i)).join("")}`).join("")}`;
      else h += `${lv.length > 1 ? `<div class="seg">${[["", "All"], ...lv.map(x => [x, LV[x]])].map(([v, n]) => `<button data-a="show" data-v="${v}" class="${v ? "" : "on"}">${n}</button>`).join("")}</div>` : ""}${lv.length > 1 ? lv.map(x => `<section data-lv="${x}"><h2 class="gh">${LV[x]}</h2>${L.filter(i => i.lv === x).map(i => card(i)).join("")}</section>`).join("") : L.map(i => card(i)).join("")}`;
    }
    return h + `</div><div class="end"><button data-a="readall" data-t="${id}" data-s="${s}" class="${chDone(id, cur) ? "on" : ""}">${chDone(id, cur) ? "Chapter read" : "Mark this chapter as read"}</button>${k > 1 ? `<a class="btn" href="#${id}-${pv[0]}">Previous</a>` : ""}${nx ? `<a class="btn pri2" href="#${id}-${nx[0]}">Next: ${nx[1]}</a>` : `<a class="btn pri2" href="#topics">Choose another subject</a>`}</div>`;
  },
  projects(arg) {
    const p = P.find(x => x.id === arg);
    if (!P.length) return NOPROJ;
    if (!p) return `<h1>My projects</h1><p style="margin-top:12px">Written from your resume, the facts you confirmed and the code in your GitHub repositories. Interviewers spend most of their time here. Each project has a 30-second, a 2-minute and a 5-minute explanation.</p><p>The label shows if it was paid work, university work or a personal project. <mark>CONFIRM</mark> marks a fact that only you know.</p>${FIX.length ? `<div class="warn"><b>Fix these before your next interview</b><ul>${FIX.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}${P.map(pjRow).join("")}`;
    const li = (s, t = "ol") => `<${t}>${s.split("|").map(x => `<li>${tx(x)}</li>`).join("")}</${t}>`, X = [["Data sources", "src"], ["Getting the data in", "ingest"], ["Transformation", "trans"], ["Data model", "model"], ["Data quality checks", "dq"], ["Scheduling and control", "orch"], ["Monitoring", "mon"], ["Security", "sec"], ["Performance", "perf"]], n = (JSON.stringify(p).match(/CONFIRM/g) || []).length, main = p.q.filter(q => !q.fu), fu = p.q.filter(q => q.fu), J = [["say", "How to explain it"], ["biz", "Business problem and goal"], ["arch", "Architecture"], ["how", "Data, quality, security, speed"], ["chal", "Challenges and impact"], ["mine", "My part and open points"], ["qs", "Questions and answers"]];
    return `<p><a href="#projects">All projects</a></p><h1>${esc(p.title)}</h1><p style="margin-top:10px">${badge(p)} ${esc(p.when)}. ${esc(p.proof)}.${p.link ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener">View on GitHub</a>` : ""}</p>${n ? `<p class="note">${n === 1 ? "1 place says" : n + " places say"} <mark>CONFIRM</mark>. Only you know these facts. Add them with Note, or prepare them before an interview.</p>` : ""}
<div class="part"><label for="jt">Go to</label><select id="jt" data-c="jump"><option value="say">Choose a part</option>${J.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div>
<h2 id="g-say">How to explain it</h2><h3>30-second introduction</h3><div class="say">${tx(p.p30)}</div><h3>2-minute explanation</h3><div class="say">${tx(p.p120)}</div>${p.p300 ? `<h3>5-minute technical explanation</h3><p class="note">${p.p300.length} short steps. Learn the step names, not every word.</p><div class="say talk">${p.p300.map(([h, t], k) => `<p><b>${k + 1}. ${esc(h)}</b>${tx(t)}</p>`).join("")}</div>` : ""}<h3>As a story</h3><p class="note">S is the situation, T the task, A the action, R the result.</p><div class="say">${tx(p.star)}</div>
<h2 id="g-biz">Business problem</h2><p>${tx(p.biz)}</p><dl class="dl"><dt>Goal</dt><dd>${tx(p.obj)}</dd><dt>Industry</dt><dd>${esc(p.ind)}</dd><dt>Tools</dt><dd>${esc(p.stack)}</dd></dl><h3>What it had to do</h3>${li(p.x_req, "ul")}
<h2 id="g-arch">Architecture</h2>${flow(p.flow)}<h2 id="g-how">How it works, part by part</h2><dl class="dl wide">${X.map(([h, k]) => `<dt>${h}</dt><dd>${tx(p["x_" + k])}</dd>`).join("")}</dl><h2>Implementation, step by step</h2>${li(p.impl)}${sec("Technical detail", p.deep)}<h2>Why each technology</h2><dl class="dl">${p.tech.split("|").map(x => { const [q, b] = x.split(" = "); return `<dt>${esc(q)}</dt><dd>${tx(b)}</dd>`; }).join("")}</dl>
<h2 id="g-chal">Challenges and solutions</h2>${li(p.x_chal, "ul")}<h2>Business impact</h2><p>${tx(p.val)}</p><p>${tx(p.x_impact)}</p>
<h2 id="g-mine">Your responsibilities</h2>${li(p.mine, "ul")}<div class="warn"><b>Know these gaps before they ask</b>${li(p.gaps, "ul")}</div>
<h2 id="g-qs">Technical questions and answers</h2>${main.map(q => card(ITEMS.get(q.id))).join("")}${fu.length ? `<h2>Likely follow-up questions</h2>${fu.map(q => card(ITEMS.get(q.id))).join("")}` : ""}<div class="end"><a class="btn pri2" href="#projects">All projects</a></div>`;
  },
  behavioral: () => `<h1>Behavioral answers</h1><p style="margin-top:12px">${P.length ? "Written from your real experience. Where I found no real story, there is space for yours." : "Good answers with blanks for your own facts. Tap Note under an answer and write your version."}</p>${swipe("behavioral")}${of("behavioral").map(i => card(i)).join("")}`,
  sysdesign: () => `<h1>System design</h1><p style="margin-top:12px">Each design has a diagram and explains every part, from requirements to trade-offs.</p>${swipe("sysdesign")}<ul class="toc">${SD.map(d => `<li><a href="#i-${d.id}">${esc(d.title)}</a></li>`).join("")}</ul>${of("sysdesign").map(i => card(i)).join("")}`,
  saved() {
    const all = [...ITEMS.values()], b = all.filter(i => st(i.id).bm), n = all.filter(i => st(i.id).note && !st(i.id).bm);
    const lost = Object.entries(Store.docs).filter(([k, v]) => k.startsWith("item-") && (v.bm || v.note) && !ITEMS.has(k.slice(5)));
    return `<h1>Saved and notes</h1>${b.length ? `<h2 class="gh">Saved (${b.length})</h2>${b.map(i => card(i, 1)).join("")}` : `<p style="margin-top:14px">Tap <b>Save</b> under any question, concept or example, and it appears here.</p>`}${n.length ? `<h2 class="gh">Your notes (${n.length})</h2>${n.map(i => card(i, 1)).join("")}` : ""}${lost.length ? `<h2 class="gh">From an older version (${lost.length})</h2><p>These lessons were renamed or replaced. Your notes are kept.</p>${lost.map(([k, v]) => `<div class="wk"><b>${esc(v.ti || k.slice(5).replace(/-/g, " "))}</b>${v.note ? `<p style="white-space:pre-wrap">${esc(v.note)}</p>` : ""}</div>`).join("")}` : ""}`;
  },
  roadmap: () => `<h1>Study plan</h1><p style="margin-top:12px">Seven weeks for each kind of role. If your interview is close, read the top questions, My projects, SQL and Behavioral answers first. For one exact role, open <a href="#roles">My roles</a>.</p>` + Object.keys(RM).sort((a, b) => active().some(r => r.like === b) - active().some(r => r.like === a)).map(k => `<h2 class="gh">${esc(RM[k].name)}</h2>${RM[k].w.map(([n, h, d, ts]) => { const L = ts.split(",").filter(x => BY.has(x)); return `<div class="wk"><b>Week ${n}: ${esc(h)}</b><p>${esc(d)}</p><p>${L.map(x => `<a href="#${x}">${esc(nameOf(x))}</a>`).join(" · ")}</p>${bar(L.flatMap(x => of(x)))}</div>`; }).join("")}`).join(""),
  job() {
    const c = { eng: 1, ana: 2, ai: 3 }[like()], rows = [...JD.rows].sort((a, b) => b[c] - a[c]);
    return `<h1>Job description analyzer</h1><p style="margin-top:12px">Paste a job posting. You see the skills it asks for, the level, what to read first, which projects fit and what you should still learn.</p><label class="sub" for="jd">Job posting</label><textarea id="jd" rows="7">${esc(ls.get("jd", ""))}</textarea><div class="row"><button class="pri" data-a="jd">Show what to read</button><button data-a="jdclear">Clear</button></div><p class="note">The text stays on this device.</p><div id="jdout"></div>
<h2 class="gh">What employers ask for most</h2><p>Counted from ${JD.n.eng + JD.n.ana + JD.n.ai} job postings in November and December 2026. The numbers are the share of postings that mention each skill. Some long postings were cut off, so the real share may be a little higher.</p><div class="scroll"><table><tr><th>Skill</th>${Object.entries(ROLE).map(([k, v]) => `<th>${v[0]} (${JD.n[k]})</th>`).join("")}</tr>${rows.map(r => `<tr><td>${esc(r[0])}</td>${["eng", "ana", "ai"].map((k, i) => `<td>${pct(r[i + 1] / JD.n[k])}%</td>`).join("")}</tr>`).join("")}</table></div>`;
  },
  read(id, s) {
    const L = Deck.list(id, s); if (!L.length) return V.home();
    return `<div id="dh"><a href="#${id === "top" ? "read" : id + (s ? "-" + s : TOPIC(id) ? "-questions" : "")}">Close</a><b>${id === "top" ? "Top questions" : esc(nameOf(id))}</b><span><span id="dn">1</span> / ${L.length}</span></div><div id="deck" tabindex="0" aria-label="Cards. Swipe left or right.">${L.map(i => `<article data-id="${i.id}"><p class="note">${esc(i.type === "PQ" ? i.proj : nameOf(i.topic))}</p><h2>${esc(i.title)}</h2>${body(i)}${tools(i).replaceAll('n-' + i.id, 'd-' + i.id)}</article>`).join("")}</div><div id="df"><button data-a="prev">Previous</button><button class="pri" data-a="next">Next</button></div>`;
  },
  search() {
    const q = $("#q").value.trim().toLowerCase(), w = q.split(/\s+/).filter(Boolean); if (!w.length) return `<h1>Search</h1><p style="margin-top:12px">Type a word in the box above, such as "watermark" or "SCD".</p>`;
    const hit = [...ITEMS.values()].map(i => { const a = i.title.toLowerCase(), b = hay(i); return w.every(x => b.includes(x)) ? [i, w.filter(x => a.includes(x)).length * 2 + (["Q", "C"].includes(i.type) ? 1 : 0)] : null; }).filter(Boolean).sort((a, b) => b[1] - a[1]);
    return `<h1>Search: ${esc(q)}</h1><p style="margin-top:10px">${hit.length} result${hit.length === 1 ? "" : "s"}${hit.length > 30 ? ", best 30 shown" : ""}.</p>${T.filter(t => w.every(x => t.name.toLowerCase().includes(x))).map(t => `<a class="pj" href="#${t.id}"><b>${esc(t.name)}</b><span>Open the whole topic</span></a>`).join("")}${hit.slice(0, 30).map(([i]) => card(i, 1)).join("")}`;
  }
};

/* ---------- Job description ---------- */
function level(t) {   // experience level from the title words and the years
  const y = [...t.matchAll(/(\d+)\s*\+?\s*(?:(?:-|to|–)\s*\d+\s*\+?\s*)?(?:years?|yrs?)/gi)].map(m => +m[1]).filter(n => n < 20), n = y.length ? Math.max(...y) : null, h = t.slice(0, 250);
  const w = /\b(intern(ship)?|entry.level|junior|new grad(uate)?|early career)\b/i.test(h) ? "B" : /\b(senior|sr\.?|lead|principal|staff|architect|manager)\b/i.test(h) ? "A" : null;
  return { y: n, by: w ? "title" : n != null ? "years" : "", lv: w || (n == null ? "I" : n < 2 ? "B" : n < 5 ? "I" : "A") };
}
function wanted(t) {   // lines under "preferred", "nice to have" or with "is a plus" are not required
  let on = false; const req = [], pref = [];
  for (const l of t.replace(/([.;])\s+/g, "$1\n").split("\n")) { const head = l.trim().length < 70, P = /\b(preferred|nice.to.have|bonus|desired|good to have|a plus|pluses)\b/i.test(l); if (P && head && !/[.;]$/.test(l.trim())) { on = true; continue; } if (head && /\b(required|requirements|must have|responsibilit|what you.ll do|benefits|about (us|you)|minimum|basic qualifications)\b/i.test(l)) on = false; (on || P ? pref : req).push(l); }
  return [req.join("\n"), pref.join("\n")];
}
function analyze() {
  const t = $("#jd").value, out = $("#jdout"); if (t.trim().length < 80) { out.innerHTML = "<p>Paste the full posting first.</p>"; return; } ls.set("jd", t);
  const rl = kind(t.slice(0, 250)) || kind(t), z = readPosting(t, rl?.like || like()), ks = z.k.filter(([k]) => TOPIC(k)); if (!z.found) { out.innerHTML = "<p>I found no data skills in this text. Check that you pasted the requirements.</p>"; return; }
  const L = level(t), asked = ks.filter(k => k[1]), [rq, pf] = wanted(t), hasIn = (x, k) => RX(CAT.patterns.topics[k], k).test(x), nice = asked.filter(([k]) => !hasIn(rq, k) && hasIn(pf, k)), must = asked.filter(k => !nice.includes(k)), near = { B: "BIA", I: "IBA", A: "AIB" }[L.lv], Q = ks.slice(0, 6).flatMap(([k], i) => of(k, ["Q"]).sort((x, y) => near.indexOf(x.lv) - near.indexOf(y.lv)).slice(0, i < 3 ? 3 : 2)), pj = fit(ks).slice(0, 3), proof = new Set(P.flatMap(p => p.fit || [])), dm = z.o.map(n => CAT.domains.find(d => d.name === n)).filter(Boolean), ds = (rl?.design || []).slice(0, 3).map(d => SD.find(y => y.id === "sd-" + d)).filter(Boolean), gap = P.length ? asked.filter(([k]) => !proof.has(k)) : asked.filter(([k]) => prog(of(k, ["Q"])).p < .5);
  out.innerHTML = `<h2 class="gh">What the job asks for</h2><dl class="dl"><dt>Kind of job</dt><dd>${rl ? `<a href="#role-${rl.id}">${esc(rl.name)}</a>` : "Not clear from the text"}</dd><dt>Level</dt><dd>${L.by ? XP[L.lv] : "Not written. I use mid level"}${L.y != null ? `. The posting mentions ${L.y} years` : ""}</dd><dt>Required skills</dt><dd>${must.map(([k]) => esc(nameOf(k))).join(", ") || "Not clear from the text"}</dd>${nice.length ? `<dt>Preferred skills</dt><dd>${nice.map(([k]) => esc(nameOf(k))).join(", ")}</dd>` : ""}${z.x.length ? `<dt>Other tools</dt><dd>${esc(z.x.join(", "))}</dd>` : ""}</dl><p class="note">The app looks for known words. Read the posting too, because it can miss something.</p>
<h2>Read in this order</h2>${ks.map(([k, n], i) => `<a class="pj" href="#${k}"><b>${i + 1}. ${esc(nameOf(k))}</b><span>${n ? `Mentioned ${n} time${n > 1 ? "s" : ""}` : "Usual for this kind of job"}</span>${bar(of(k))}</a><p class="more sm"><a href="#lesson-${k}">Lesson</a><a href="#${k}-inside">Diagrams</a><a href="#${k}-questions">Questions</a><a href="#${k}-fix">Troubleshooting</a></p>`).join("")}
<h2>What you should still learn</h2><div class="warn">${gap.length ? `<p>${P.length ? "The posting asks for these, but none of your projects shows them:" : "The posting asks for these, and you have read less than half of their main questions:"}</p><ul>${gap.map(([k]) => `<li><a href="#${k}-concepts">${esc(nameOf(k))}</a></li>`).join("")}</ul>` : `<p>${P.length ? "Your projects show every main skill that I found." : "You have read most of the main questions for these skills."}</p>`}${z.x.length ? `<p>There is no topic for these here: ${esc(z.x.join(", "))}. Prepare one honest sentence for each: what you know, and which similar tool you have used.</p>` : ""}</div>
${pj.length ? `<h2>Projects to talk about</h2>${pj.map(p => pjRow(p) + `<p class="note">Fits because of ${ks.filter(([k]) => p.fit.includes(k)).map(([k]) => esc(nameOf(k))).join(", ")}.</p>`).join("")}` : ""}
${ds.length ? `<h2>System design to read</h2><ul class="toc">${ds.map(d => `<li><a href="#i-${d.id}">${esc(d.title)}</a></li>`).join("")}</ul>` : ""}${dm.length ? `<h2>Know the business</h2>${dm.map(d => `<h3>${esc(d.name)}</h3><ul>${d.k.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}` : ""}
<h2 class="gh">Questions they are likely to ask</h2>${Q.map(i => card(i, 1)).join("")}`; paint();
}

/* ---------- Actions ---------- */
let jumpY = null;
const idOf = b => b.closest("[data-id]").dataset.id;
const say2 = t => { const e = $("#bmsg"); if (e) { e.textContent = t; e.hidden = false; e.scrollIntoView({ block: "center" }); } };
const dumpAll = () => JSON.stringify({ app: "interview-coach", format: 1, version: CAT.version, made: new Date().toISOString(), docs: Store.docs });
function give(name, text, type) {   // Android app: the phone asks where to save. Browser: a normal download.
  if (window.AndroidFiles) { window.AndroidFiles.save(name, type, text); say2("Choose where to save the file."); return; }
  if (window.Capacitor?.isNativePlatform?.()) { const c = window.Capacitor; c.nativePromise("Filesystem", "writeFile", { path: name, data: text, directory: "CACHE", encoding: "utf8" }).then(r => c.nativePromise("Share", "share", { title: name, files: [r.uri] })).then(() => say2("The file is ready."), () => say2('Not saved. Use "Copy backup as text".')); return; }   // iPhone app
  const u = URL.createObjectURL(new Blob([text], { type })), l = document.createElement("a"); l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); say2(`Saved as ${name}. If you see no file, use "Copy backup as text".`);
}
window.fileSaved = ok => say2(ok ? "The file is saved." : "The file was not saved.");
function load(t) {
  let d; try { d = JSON.parse(t); } catch { return say2("This is not a backup of this app. Nothing was changed."); }
  if (d?.app === "interview-coach" && d.pack === 1) { if (!CAT.open) return say2("This version already has your personal content."); idb.set(d, "pack").then(() => { say2("Your personal file is added. The app opens again."); setTimeout(() => { location.hash = "home"; location.reload(); }, 900); }); return; }
  if (d?.app !== "interview-coach" || typeof d.docs !== "object") return say2("This is not a backup of this app. Nothing was changed.");
  const n = Store.merge(d.docs); look(); render(true); say2(n ? `Restored ${n} item${n > 1 ? "s" : ""}.` : "Everything in this backup is already here.");
}
const A = {
  menu() { $("#side").classList.toggle("open"); $("#shade").classList.toggle("open"); },
  theme() { const o = ["", "light", "dark"]; setPrefs({ theme: o[(o.indexOf(prefs().theme) + 1) % 3] }); look(); },
  size(b) { setPrefs({ size: +b.dataset.v }); look(); nav(); if (route().base === "settings") render(true); },
  role(b) { setPrefs({ on: b.dataset.v, roles: prefs().roles, role: "" }); if (b.dataset.go) location.hash = b.dataset.go; else render(true); },
  async install() { if (ask) { ask.prompt(); await ask.userChoice; ask = null; render(); } },
  start(b) { setPrefs({ roles: [b.dataset.v], on: b.dataset.v, role: "" }); render(); },
  pick(b) { const p = fresh() ? { roles: [], on: "" } : prefs(), v = b.dataset.v; let L = p.roles.includes(v) ? p.roles.filter(x => x !== v) : [...p.roles, v]; if (!L.length) return say2("Keep at least one role."); setPrefs({ roles: L, on: p.on === "all" || L.includes(p.on) ? p.on : L[0], role: "" }); render(true); },
  settheme(b) { setPrefs({ theme: b.dataset.v }); look(); render(true); },
  backup() { give(`interview-coach-backup-${new Date().toLocaleDateString("en-CA")}.json`, dumpAll(), "application/json"); },
  async copybackup() { try { await navigator.clipboard.writeText(dumpAll()); say2("Copied. Paste it into a note or a message to yourself."); } catch { const t = $("#rt"); t.value = dumpAll(); t.focus(); t.select(); say2("The text is in the box below. Copy it from there."); } },
  async unpack(b) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "Tap again to remove"; return; } await idb.set(null, "pack"); location.reload(); },
  restore() { load($("#rt").value); },
  exportnotes() { const L = [...ITEMS.values()].filter(i => st(i.id).bm || st(i.id).note); give("interview-coach-notes.txt", "Interview Coach: saved items and notes\n\n" + L.map(i => `${nameOf(i.topic)}: ${i.title}\n${i.s || i.v || ""}\n${st(i.id).note ? "My note: " + st(i.id).note + "\n" : ""}`).join("\n"), "text/plain"); },
  more() { HB.n += 15; render(true); },
  cont() { jumpY = ls.get("last", {}).y || 0; },
  bm(b) { const id = idOf(b), v = !st(id).bm; mark(id, { bm: v }); b.classList.toggle("on", v); b.textContent = v ? "Saved" : "Save"; },
  read(b) { const id = idOf(b), v = isRead(id) ? "" : "done"; mark(id, { st: v }); b.classList.toggle("on", !!v); b.textContent = v ? "Read" : "Mark as read"; nav(); },
  readall(b) { const c = SECT.find(s => s[0] === b.dataset.s); mark(`ch-${b.dataset.t}-${b.dataset.s}`, { st: "done" }); (c[2] ? of(b.dataset.t, c[2]) : []).forEach(i => { if (!isRead(i.id)) mark(i.id, { st: "done" }); }); $$("[data-a=read]", main).forEach(x => { x.classList.add("on"); x.textContent = "Read"; }); b.textContent = "Chapter read"; b.classList.add("on"); nav(); },
  note(b) { const n = b.parentElement.nextElementSibling; n.hidden = !n.hidden; if (!n.hidden) $("textarea", n).focus(); },
  dn(b) { const f = b.closest(".dia"); pickNode(f, b.dataset.v); if (!b.classList.contains("nd")) $(".di", f).querySelector("button")?.focus({ preventScroll: true }); },
  zoom(b) { const on = b.closest(".dia").classList.toggle("big"); b.textContent = on ? "Smaller" : "Larger"; b.setAttribute("aria-pressed", on); },
  lvl(b) { const w = b.closest(".lvs"); $$("[data-a=lvl]", w).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); $$("[data-p]", w).forEach(x => x.hidden = x.dataset.p !== b.dataset.v); },
  show(b) { $$("[data-a=show]", main).forEach(x => x.classList.toggle("on", x === b)); $$("[data-lv]", main).forEach(x => x.hidden = b.dataset.v !== "" && x.dataset.lv !== b.dataset.v); },
  copy(b) { const t = b.previousElementSibling.textContent, ok = () => { b.textContent = "Copied"; setTimeout(() => b.textContent = "Copy", 1500); }, old = () => { const x = document.createElement("textarea"); x.value = t; x.style.cssText = "position:fixed;opacity:0"; document.body.append(x); x.select(); try { document.execCommand("copy") ? ok() : b.textContent = "Not allowed"; } catch { b.textContent = "Not allowed"; } x.remove(); }; navigator.clipboard?.writeText ? navigator.clipboard.writeText(t).then(ok, old) : old(); },
  gl(b) { const g = GL.get(b.dataset.v), e = $("#gl"); if (!g) return; e.innerHTML = `<b>${esc(g[0])}</b><p>${esc(g[1])}</p><div class="row"><a class="btn" href="#${g[2]}-concepts">More in ${esc(nameOf(g[2]))}</a><button data-a="glx">Close</button></div>`; e.hidden = false; $("button", e).focus({ preventScroll: true }); }, glx() { $("#gl").hidden = true; },
  jump(b) { document.getElementById(b.dataset.v)?.scrollIntoView(); }, prev() { Deck.go(-1); }, next() { Deck.go(1); },
  jd: analyze, jdclear() { $("#jd").value = ""; ls.set("jd", ""); $("#jdout").innerHTML = ""; }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) A[b.dataset.a]?.(b); if (e.target.closest("#side a")) { $("#side").classList.remove("open"); $("#shade").classList.remove("open"); } });
document.addEventListener("change", e => { const c = e.target.dataset?.c, v = e.target.value; if (c === "part") location.hash = v; if (c === "hbt") HB.set({ t: v }); if (c === "hbl") HB.set({ lv: v }); if (c === "role") { if (v === "+") { location.hash = "roles"; return; } setPrefs({ on: v, roles: prefs().roles, role: "" }); render(true); } if (e.target.id === "rf" && e.target.files[0]) { e.target.files[0].text().then(load); e.target.value = ""; } if (e.target.dataset?.c === "jump") document.getElementById("g-" + e.target.value)?.scrollIntoView(); });
let nt, sq, sy; document.addEventListener("input", e => {
  const t = e.target; if (t.dataset.note) { clearTimeout(nt); const id = t.dataset.note, v = t.value; nt = setTimeout(() => mark(id, { note: v }), 600); }
  if (t.id === "jd") ls.set("jd", t.value);
  if (t.id === "q") { clearTimeout(sq); sq = setTimeout(() => { if (route().raw !== "search") location.hash = "search"; else render(true); }, 220); }
});
document.addEventListener("keydown", e => { if (route().base === "read" && route().arg && !typing()) { if (e.key === "ArrowRight") Deck.go(1); if (e.key === "ArrowLeft") Deck.go(-1); } if (e.key === "Escape" && $("#side").classList.contains("open")) A.menu(); });
addEventListener("scroll", () => { clearTimeout(sy); sy = setTimeout(() => { const r = route(); if (r.base !== "read" && BY.has(r.base) && !r.item && scrollY > 200) ls.set("last", { h: r.raw, y: scrollY }); }, 250); }, { passive: true });

/* ---------- Draw ---------- */
const look = () => { const p = prefs(), r = document.documentElement; p.theme ? r.dataset.t = p.theme : delete r.dataset.t; r.style.setProperty("--fs", { "-1": "15px", 0: "16px", 1: "19px" }[p.size]); $("#theme").textContent = { "": "Auto", light: "Light", dark: "Dark" }[p.theme]; };
const typing = () => /TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName);
const seenPage = r => { const pj = r.base === "projects" && P.find(p => p.id === r.arg), t = r.item ? r.item.title : pj ? pj.title : r.base === "handbook" && r.arg ? CATS.find(c => c[0] === r.arg)?.[1] : TOPIC(r.base) ? nameOf(r.base) + (r.sect ? ": " + SECT.find(s => s[0] === r.sect)[1] : "") : ""; if (t) recent.add(r.raw, t); };
function render(stay) {
  const r = route(), y = scrollY; let h; DG.length = dn = 0;
  if (r.item?.type === "LS") h = V.lesson(r.item);
  else if (r.item && !["SD", "BH"].includes(r.item.type)) { const i = r.item; L = i.pid ? of("projects").filter(x => x.pid === i.pid) : of(i.topic, i.type === "K" ? ["K"] : [i.type]), k = L.findIndex(x => x.id === i.id), nx = L[k + 1], pv = L[k - 1]; h = `<p class="crumb"><a href="#${i.pid ? "project-" + i.pid : i.topic + "-" + sectOf(i.type)}">${esc(i.pid ? i.proj : nameOf(i.topic))}</a> <span class="note">${k + 1} of ${L.length}</span></p><div class="one">${card(i)}</div><div class="end">${pv ? `<a class="btn" href="#i-${pv.id}">Previous</a>` : ""}${nx ? `<a class="btn pri2" href="#i-${nx.id}">Next question</a>` : `<a class="btn pri2" href="#${i.pid ? "projects" : "read"}">${i.pid ? "All projects" : "Back to all questions"}</a>`}</div>`; }
  else if (r.base === "read") h = r.arg ? V.read(r.arg, r.sect) : V.list(); else if (r.base === "projects") h = V.projects(r.arg); else if (r.base === "handbook") h = V.handbook(r.arg); else if (r.base === "roles") h = V.roles(r.arg);
  else if (TOPIC(r.base)) h = V.topic(r.base, r.sect); else h = (V[r.base] && !["topic", "projects", "list", "lesson"].includes(r.base) ? V[r.base] : V.home)();
  main.innerHTML = h; $("#gl").hidden = true; $$(".dia", main).forEach(f => { const d = DG[f.dataset.d]; if (d.k === "map") pickNode(f, d.r[0][0]); }); linkWords(); document.body.classList.toggle("reading", !!r.arg && r.base === "read"); nav(); paint(); if (r.arg && r.base === "read") Deck.after(); if (!stay) seenPage(r);
  $(".tabs a.on")?.scrollIntoView({ inline: "center", block: "nearest" });
  if (r.item && ["SD", "BH"].includes(r.item.type)) document.getElementById("i-" + r.item.id)?.scrollIntoView(); else scrollTo(0, stay ? y : jumpY || 0); jumpY = null;
}
addEventListener("hashchange", () => { HB.n = 15; render(route().raw === "search"); });
(async () => {
  try {
    const j = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
    let ex, tb, hb; [hb, COURSE, T, P, ex, SQLX, PYX, tb, CAT] = await Promise.all([j("handbook.json"), j("lessons.json"), j("topics.json"), j("projects.json"), j("extra.json"), j("sql.json"), j("python.json"), j("tables.json"), j("catalog.json")]); INC = hb.pop().inc; hb.forEach(h => HBK.set(h.id, h)); ROLES = CAT.roles.flatMap(g => g.roles); ROLEMAP = new Map(ROLES.map(r => [r.id, r]));
    TABLES = Object.fromEntries(tb.map(t => [t.name, t])); for (const { k, v } of ex) ({ sd: () => SD = v, bh: () => BH = v, rm: () => RM = v, jd: () => JD = v, fix: () => FIX = v })[k]();
    const pack = CAT.open ? await idb.get("pack") : null;
    if (pack) {   // personal file of the open version: projects and own answers
      P = pack.projects || []; if (pack.bh) BH = pack.bh; FIX = pack.fix || []; Object.assign(CAT.lines, pack.lines);
      for (const [t, F] of Object.entries(pack.topics || {})) { const o = TOPIC(t); if (o) for (const [k, v] of Object.entries(F)) o[k] = v; }
    }
    if (CAT.open && "serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => { });
    index(); look(); render(); Store.start(); prepare();
    const s = document.createElement("script"); s.src = "highlight.js"; s.onload = paint; document.head.append(s);
  } catch (e) { main.innerHTML = `<h1>The lessons did not load</h1><p style="margin-top:12px">Check your connection and open the app again. Your notes are safe.</p><p class="note">${esc(e.message)}</p>`; }
})();
}
