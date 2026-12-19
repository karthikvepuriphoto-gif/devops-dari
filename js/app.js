import { md, esc, inline, codeBlock } from './md.js?v=9';
import { UI, NAV } from './i18n.js?v=9';

/* ---------------- state ---------------- */
const KEY = 'devops-dari.v1';
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const ROLES = ['user', 'manager', 'admin'];
const GROUPS = {
  foundations: { en: 'Foundations', te: 'పునాది (Foundations)' },
  code: { en: 'Code', te: 'Code' },
  cloud: { en: 'Cloud', te: 'Cloud' },
  containers: { en: 'Containers', te: 'Containers' },
  cicd: { en: 'CI/CD', te: 'CI/CD' },
  iac: { en: 'Infrastructure as Code', te: 'Infrastructure as Code' },
  monitoring: { en: 'Monitoring', te: 'Monitoring' },
  streaming: { en: 'Streaming', te: 'Streaming' },
  artifacts: { en: 'Artifact repositories', te: 'Artifact repositories' },
  agile: { en: 'Agile & Jira', te: 'Agile & Jira' },
};
const GROUP_ORDER = Object.keys(GROUPS);

const defaults = () => ({ lang: 'te', level: 'beginner', path: null, onboarded: false, done: {}, labSteps: {}, labsDone: {}, quizStats: {}, wrong: {}, iv: {}, filters: { level: 'all', role: 'all' }, lastVisit: null, vlang: 'all', cap: null });
let S = defaults();
try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* fresh */ }
S.filters = Object.assign({ level: 'all', role: 'all' }, S.filters);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full or private mode */ } };

/* ---------------- data ---------------- */
const cache = new Map();
async function getJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  cache.set(url, p);
  try { return await p; } catch (e) { cache.delete(url); throw e; }
}
const catalog = () => getJSON('data/catalog.json');
const paths = () => getJSON('data/paths.json');
const projects = () => getJSON('data/projects.json');
const videos = () => getJSON('data/videos.json');
const videoNotes = () => getJSON('data/video-notes.json');
const diagrams = () => getJSON('data/diagrams.json');
const topic = id => getJSON(`data/topics/${id}.json`);

/* ---------------- language helpers ---------------- */
const L = () => S.lang;
function T(bi) { // short text, HTML
  if (bi == null) return '';
  if (typeof bi === 'string') return esc(bi);
  if (L() === 'both') return (bi.en === bi.te || bi.te.includes(bi.en)) ? inline(bi.te) : `<span class="bi"><span lang="en">${inline(bi.en)}</span><span lang="te" class="bi-te">${inline(bi.te)}</span></span>`;
  return inline(bi[L()] || bi.en);
}
function P(bi) { // plain text for attributes
  if (bi == null) return '';
  if (typeof bi === 'string') return bi;
  return L() === 'both' ? (bi.en === bi.te || bi.te.includes(bi.en) ? bi.te : `${bi.en} / ${bi.te}`) : (bi[L()] || bi.en);
}
function M(bi) { // long markdown text
  if (!bi) return '';
  if (L() === 'both') return `<div class="both"><div lang="en">${md(bi.en)}</div><div lang="te">${md(bi.te)}</div></div>`;
  return `<div lang="${L()}">${md(bi[L()] || bi.en)}</div>`;
}
const u = k => T(UI[k]);
const nv = k => (L() === 'both' ? `${esc(NAV[k].en)} <span class="bi-te" lang="te">· ${esc(NAV[k].te)}</span>` : esc(NAV[k][L()]));
const up = k => P(UI[k]);
const lvl = l => `<span class="lvl lvl-${l}">${u(l)}</span>`;
const FEEDBACK_URL = 'https://form.jotform.com/263523857955067';
const giveFeedback = () => `<p class="give-feedback"><a href="${FEEDBACK_URL}" target="_blank" rel="noopener noreferrer">${u('giveFeedback')}</a></p>`;

/* ---------------- router ---------------- */
const app = document.getElementById('app');
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [p, q] = h.split('?');
  return { parts: p.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q || '') };
}
const go = h => { location.hash = h; };

async function render() {
  const { parts, query } = parseHash();
  const [a, b, c, d] = parts;
  document.documentElement.lang = L() === 'en' ? 'en' : 'te';
  updateChrome(a || 'home');
  document.body.classList.toggle('wizard', a === 'welcome');
  try {
    if (!S.onboarded && a !== 'welcome' && a !== 'about') return go('/welcome');
    let html;
    switch (a) {
      case undefined: case 'home': html = await viewHome(); break;
      case 'welcome': html = await viewWelcome(query); break;
      case 'paths': html = await viewPaths(); break;
      case 'path': html = await viewPath(b); break;
      case 'topics': html = await viewTopics(); break;
      case 'topic':
        if (c === 'lesson') html = await viewLesson(b, d);
        else if (c === 'lab') html = await viewLab(b, d);
        else html = await viewTopic(b, c || 'learn', query);
        break;
      case 'quiz': html = b === 'run' ? await viewQuizRun() : await viewQuizSetup(query); break;
      case 'interview': html = b === 'run' ? await viewIvRun() : await viewIvSetup(query); break;
      case 'videos': html = await viewVideos(query); break;
      case 'projects': html = await viewProjects(); break;
      case 'project': html = await viewProject(b); break;
      case 'progress': html = await viewProgress(); break;
      case 'search': html = await viewSearch(query); break;
      case 'about': html = await viewAbout(); break;
      default: html = `<p>Not found.</p>`;
    }
    app.innerHTML = html;
    afterRender();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="card err"><p>⚠️ ${esc(e.message)}</p><p><a href="#/">${u('home')}</a></p></div>`;
  }
}

function updateChrome(route) {
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === L())));
  const map = { home: 'home', paths: 'paths', path: 'paths', topics: 'topics', topic: 'topics', quiz: 'quiz', interview: 'interview', progress: 'progress', projects: 'projects', project: 'projects', videos: 'videos' };
  document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === map[route]));
  document.querySelectorAll('[data-ui]').forEach(el => { el.innerHTML = u(el.dataset.ui); });
  document.querySelectorAll('[data-navlabel]').forEach(el => {
    const w = NAV[el.dataset.navlabel];
    el.innerHTML = L() === 'both' ? `<span class="nav-en">${esc(w.en)}</span><span class="nav-te" lang="te">${esc(w.te)}</span>` : esc(w[L()]);
  });
  const s = document.getElementById('q');
  if (s) s.placeholder = up('searchHint');
  document.querySelectorAll('a[href="' + FEEDBACK_URL + '"]').forEach(a => a.setAttribute('aria-label', P(NAV.feedback)));
}

let pendingScroll = null;
function afterRender() {
  if (pendingScroll) {
    const el = document.getElementById(pendingScroll);
    pendingScroll = null;
    if (el) { el.scrollIntoView({ block: 'start' }); if (el.tagName === 'DETAILS') el.open = true; return; }
  }
  window.scrollTo(0, 0);
}

/* ---------------- progress helpers ---------------- */
function lessonProgress(cat, level, role) {
  let ids;
  if (role && cat.roleLessons && cat.roleLessons[role]) ids = level === 'all' ? LEVELS.flatMap(l => cat.roleLessons[role][l]) : cat.roleLessons[role][level];
  else ids = level === 'all' ? LEVELS.flatMap(l => cat.lessonIds[l]) : cat.lessonIds[level];
  const done = ids.filter(id => S.done[id]).length;
  return { done, total: ids.length, ids };
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const bar = (a, b) => `<div class="bar" role="progressbar" aria-valuenow="${pct(a, b)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct(a, b)}%"></span></div>`;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- views ---------------- */
// Setup wizard: pick one option (radio), then press Next.
const WSTEPS = ['lang', 'level', 'path'];
function radioCard(name, value, checked, title, sub) {
  return `<label class="rcard${checked ? ' on' : ''}"><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}>
    <span class="rc-body"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="rc-tick" aria-hidden="true">✓</span></label>`;
}
async function viewWelcome(query) {
  const ps = await paths();
  const step = WSTEPS.includes(query.get('s')) ? query.get('s') : 'lang';
  const n = WSTEPS.indexOf(step);
  const dots = `<div class="wdots" aria-label="${n + 1} / 3">${WSTEPS.map((_, i) => `<span class="${i <= n ? 'on' : ''}"></span>`).join('')}</div>`;
  const nextLabel = step === 'lang' ? 'Next · తర్వాత' : step === 'path' ? u('start') : u('next');
  const footer = `<div class="wfoot">
      ${n > 0 ? `<a class="btn ghost" href="#/welcome?s=${WSTEPS[n - 1]}">← ${u('back')}</a>` : '<span></span>'}
      <button class="btn wnext" type="submit" ${step === 'path' && !S.path ? 'disabled' : ''}>${nextLabel} →</button>
    </div>`;
  let body = '';
  if (step === 'lang') {
    body = `<div class="logo-big">🛤️</div>
      <h1>DevOps దారి · DevOps Dari</h1>
      <p class="lead">Learn DevOps and cloud for your next job.<br><span lang="te">మీ next job కోసం DevOps, cloud నేర్చుకోండి.</span></p>
      <h2>Which language? · ఏ భాష?</h2>
      <p class="small muted">Choose one, then tap Next. · ఒకటి ఎంచుకుని, Next నొక్కండి.</p>
      <div class="rcards">
        ${radioCard('v', 'te', S.lang === 'te', 'తెలుగు', 'Telugu, with English tech words')}
        ${radioCard('v', 'en', S.lang === 'en', 'English', 'Simple English')}
        ${radioCard('v', 'both', S.lang === 'both', 'రెండూ · Both', 'English and Telugu together')}
      </div>
      <p class="muted small">You can change this any time at the top. · పైన ఎప్పుడైనా మార్చుకోవచ్చు.</p>`;
  } else if (step === 'level') {
    body = `<h2>${u('q_level')}</h2><div class="rcards">
      ${LEVELS.map(l => radioCard('v', l, S.level === l, u(l), u('lvl_' + l + '_d'))).join('')}</div>`;
  } else {
    body = `<h2>${u('q_path')}</h2><div class="rcards">
      ${ps.map(p => radioCard('v', p.id, S.path === p.id, `${p.icon} ${T(p.title)}`, T(p.summary))).join('')}</div>
      <p class="center"><button class="btn ghost sm" type="button" data-act="finishwelcome">${u('skip')}</button></p>`;
  }
  return `<form class="welcome card" id="welcomeform" data-step="${step}">${dots}${body}${footer}</form>`;
}

async function nextStep(ps, cat) {
  const p = ps.find(x => x.id === S.path);
  if (!p) return null;
  for (const st of p.stages) for (const s of st.steps) {
    const c = cat.find(x => x.id === s.topic);
    if (!c) continue;
    const pr = lessonProgress(c, s.level, s.role);
    if (pr.done < pr.total) return { p, s, c, pr };
  }
  return { p, finished: true };
}

async function viewHome() {
  const [cat, ps] = await Promise.all([catalog(), paths()]);
  const ns = await nextStep(ps, cat);
  const totalLessons = cat.reduce((n, c) => n + LEVELS.reduce((m, l) => m + c.lessonIds[l].length, 0), 0);
  const doneLessons = Object.keys(S.done).length;
  const wrongCount = Object.keys(S.wrong).length;
  let cont = '';
  if (ns && !ns.finished) {
    const nextLesson = ns.pr.ids.find(id => !S.done[id]);
    cont = `<section class="card hero-continue">
      <div class="muted small">${u('yourPath')}: ${ns.p.icon} ${T(ns.p.title)}</div>
      <h2>${ns.c.icon} ${esc(ns.c.name)} ${lvl(ns.s.level)}</h2>
      ${bar(ns.pr.done, ns.pr.total)}
      <p class="small muted">${ns.pr.done}/${ns.pr.total} ${u('lessonsDone')}</p>
      <div class="row">
        <a class="btn" href="#/topic/${ns.c.id}/lesson/${nextLesson}">${u('continue')} →</a>
        <a class="btn ghost" href="#/path/${ns.p.id}">${u('myPath')}</a>
      </div></section>`;
  } else if (ns && ns.finished) {
    cont = `<section class="card hero-continue"><h2>🎉 ${T(ns.p.title)}</h2><p>${T({ en: 'You finished every lesson in this path. Do the projects and mock interviews next!', te: 'ఈ దారిలో అన్ని lessons పూర్తి చేశారు. ఇప్పుడు projects, mock interviews చేయండి!' })}</p><a class="btn" href="#/projects">${u('projects')}</a></section>`;
  } else {
    cont = `<section class="card hero-continue"><h2>${u('pickPath')}</h2><a class="btn" href="#/paths">${u('paths')} →</a></section>`;
  }
  return `
  <section class="hero"><h1>${u('appName')}</h1><p class="lead">${u('tagline')}</p></section>
  ${cont}
  <section class="quick">
    <a class="tile" href="#/paths"><span>🛤️</span><b>${nv('paths')}</b><small>${T({ en: 'Step-by-step by job role', te: 'Job role వారీగా step-by-step' })}</small></a>
    <a class="tile" href="#/topics"><span>📚</span><b>${nv('topics')}</b><small>${cat.length} ${T({ en: 'tools and skills', te: 'tools, skills' })}</small></a>
    <a class="tile" href="#/quiz"><span>✅</span><b>${nv('quiz')}</b><small>${T({ en: 'Test yourself', te: 'మిమ్మల్ని మీరు test చేసుకోండి' })}</small></a>
    <a class="tile" href="#/interview"><span>🎤</span><b>${nv('interview')}</b><small>${T({ en: 'Mock interview Q&A', te: 'Mock interview Q&A' })}</small></a>
    <a class="tile" href="#/videos"><span>🎬</span><b>${nv('videos')}</b><small>${T({ en: 'Free courses in Telugu and English', te: 'తెలుగు, English లో free courses' })}</small></a>
    <a class="tile" href="#/projects"><span>🛠️</span><b>${nv('projects')}</b><small>${T({ en: 'Build real things for your resume', te: 'Resume కోసం real projects' })}</small></a>
    <a class="tile" href="#/progress"><span>📈</span><b>${nv('progress')}</b><small>${doneLessons}/${totalLessons} ${u('lessonsDone')}${wrongCount ? ` · ${wrongCount} ${u('toReview')}` : ''}</small></a>
  </section>
  <section class="card note"><p class="small">ℹ️ ${u('accuracy')}</p><p class="small">📱 ${u('install')}</p></section>
  ${topicGrid(cat)}`;
}

function topicGrid(cat) {
  return GROUP_ORDER.filter(g => cat.some(c => c.group === g)).map(g => `
    <section><h3 class="group">${T(GROUPS[g])}</h3><div class="grid">
    ${cat.filter(c => c.group === g).map(c => {
      const pr = lessonProgress(c, 'all');
      return `<a class="topic-card" href="#/topic/${c.id}">
        <span class="ticon">${c.icon}</span><b>${esc(c.name)}</b>
        <small>${T(c.summary)}</small>
        ${bar(pr.done, pr.total)}</a>`;
    }).join('')}</div></section>`).join('');
}

async function viewTopics() {
  const cat = await catalog();
  return `<h1>${u('allTopics')}</h1>${topicGrid(cat)}`;
}

async function viewPaths() {
  const ps = await paths();
  return `<h1>${u('pickPath')}</h1><div class="list">
  ${ps.map(p => `<a class="card path-card${S.path === p.id ? ' current' : ''}" href="#/path/${p.id}">
    <h2>${p.icon} ${T(p.title)} ${S.path === p.id ? `<span class="pill">${u('yourPath')}</span>` : ''}</h2>
    <p>${T(p.summary)}</p><p class="small muted">${p.jobs.map(esc).join(' · ')}</p></a>`).join('')}</div>`;
}

async function viewPath(id) {
  const [ps, cat] = await Promise.all([paths(), catalog()]);
  const p = ps.find(x => x.id === id);
  if (!p) return '<p>Not found</p>';
  let n = 0;
  return `<a class="back" href="#/paths">← ${u('paths')}</a>
  <h1>${p.icon} ${T(p.title)}</h1><p class="lead">${T(p.summary)}</p>
  <p class="small muted">${p.jobs.map(esc).join(' · ')}</p>
  ${S.path === p.id ? `<p><span class="pill">✓ ${u('yourPath')}</span></p>` : `<p><button class="btn" data-act="setpath" data-v="${p.id}" data-next="#/path/${p.id}">${u('choosePath')}</button></p>`}
  <p class="small">${u('pathTopicsNote')}</p>
  ${p.stages.map((st, si) => `<section class="stage"><h2><span class="stage-n">${u('stage')} ${si + 1}</span> ${T(st.title)}</h2>
    <ol class="steps">${st.steps.map(s => {
      const c = cat.find(x => x.id === s.topic);
      const pr = lessonProgress(c, s.level, s.role);
      const complete = pr.total && pr.done === pr.total;
      n++;
      const q = `level=${s.level}${s.role ? `&role=${s.role}` : ''}`;
      return `<li class="step${complete ? ' complete' : ''}">
        <div class="step-head"><span class="step-n">${complete ? '✓' : n}</span><b>${c.icon} ${esc(c.name)}</b> ${lvl(s.level)} ${s.role ? `<span class="pill">${u('role_' + s.role)}</span>` : ''}</div>
        ${bar(pr.done, pr.total)}<div class="small muted">${pr.done}/${pr.total} ${u('lessonsDone')}</div>
        <div class="row">
          <a class="btn sm" href="#/topic/${c.id}/learn?${q}">${u('learn')}</a>
          <a class="btn sm ghost" href="#/topic/${c.id}/practice?${q}">${u('practice')}</a>
          <a class="btn sm ghost" href="#/quiz?topics=${c.id}&${q}&auto=1">${u('quiz')}</a>
          <a class="btn sm ghost" href="#/interview?topics=${c.id}&${q}&auto=1">${u('interview')}</a>
        </div></li>`;
    }).join('')}</ol></section>`).join('')}`;
}

/* ---- topic page ---- */
function applyQueryFilters(query) {
  let changed = false;
  if (query.get('level') && query.get('level') !== S.filters.level) { S.filters.level = query.get('level'); changed = true; }
  if (query.get('role') && query.get('role') !== S.filters.role) { S.filters.role = query.get('role'); changed = true; }
  if (changed) save();
}
const passLevel = x => S.filters.level === 'all' || x.level === S.filters.level;
const passRole = x => S.filters.role === 'all' || !x.roles || x.roles.includes(S.filters.role);

function filterBar(t) {
  const hasRoles = t.lessons.some(l => l.roles);
  return `<div class="filters">
    <div class="chips" role="group" aria-label="${up('levelFilter')}">
      ${['all', ...LEVELS].map(l => `<button class="chip${S.filters.level === l ? ' on' : ''}" data-act="flevel" data-v="${l}">${l === 'all' ? u('allLevels') : u(l)}</button>`).join('')}
    </div>
    ${hasRoles ? `<div class="chips" role="group" aria-label="${up('role')}">
      ${['all', ...ROLES].map(r => `<button class="chip${S.filters.role === r ? ' on' : ''}" data-act="frole" data-v="${r}">${r === 'all' ? u('allRoles') : u('role_' + r)}</button>`).join('')}
    </div>` : ''}
  </div>`;
}

async function viewTopic(id, tab, query) {
  applyQueryFilters(query);
  if (query.get('open')) pendingScroll = query.get('open');
  const [t, cat] = await Promise.all([topic(id), catalog()]);
  const tabs = ['learn', 'videos', 'practice', 'quiz', 'interview', 'cheats', 'resources'];
  const tabLabel = { learn: 'learn', videos: 'videos', practice: 'practice', quiz: 'quiz', interview: 'interview', cheats: 'cheatsheet', resources: 'resources' };
  const prereqs = t.prereqs.map(p => cat.find(c => c.id === p)).filter(Boolean);
  const head = `<a class="back" href="#/topics">← ${u('topics')}</a>
    <header class="topic-head"><span class="ticon big">${t.icon}</span><div><h1>${esc(t.name)}</h1><p>${T(t.summary)}</p></div></header>
    ${tab === 'learn' ? `<details class="card why"><summary>💼 ${u('whyJobs')}</summary>${M(t.whyJobs)}
      ${prereqs.length ? `<p class="small"><b>${u('learnFirst')}:</b> ${prereqs.map(c => `<a href="#/topic/${c.id}">${c.icon} ${esc(c.name)}</a>`).join(', ')}</p>` : ''}</details>` : ''}
    <nav class="tabs" role="tablist">${tabs.map(k => `<a role="tab" class="tab${tab === k ? ' on' : ''}" aria-selected="${tab === k}" href="#/topic/${id}/${k}">${u(tabLabel[k])}</a>`).join('')}</nav>`;
  let body = '';
  if (tab === 'learn') {
    const items = t.lessons.filter(passLevel).filter(passRole);
    const dg = await diagrams();
    body = diagramsHtml(dg[id]) + filterBar(t) + LEVELS.filter(l => items.some(x => x.level === l)).map(l => `
      <h3 class="lvl-head">${lvl(l)}</h3><ol class="lesson-list">
      ${items.filter(x => x.level === l).map(x => `<li><a class="lesson-row${S.done[x.id] ? ' done' : ''}" href="#/topic/${id}/lesson/${x.id}">
        <span class="check">${S.done[x.id] ? '✓' : ''}</span><span class="lt">${T(x.title)}${x.roles ? `<small class="roles">${x.roles.map(r => P(UI['role_' + r])).join(' · ')}</small>` : ''}</span><span class="small muted">${x.minutes || ''} ${x.minutes ? u('minutes') : ''}</span></a></li>`).join('')}
      </ol>`).join('') || `<p>${u('noItems')}</p>`;
  } else if (tab === 'videos') {
    const [vs, notes, dg] = await Promise.all([videos(), videoNotes(), diagrams()]);
    const items = (vs[id] || []).filter(v => S.vlang === 'all' || v.lang === S.vlang).filter(passRole).map(v => ({ ...v, topic: id }));
    body = `<p class="small">${u('videosIntro')}</p>${diagramsHtml(dg[id])}${videoControls(true)}${videoList(items, null, vs, notes) || `<p>${u('noVideos')}</p>`}`;
  } else if (tab === 'practice') {
    const items = t.labs.filter(passLevel).filter(passRole);
    body = filterBar(t) + (items.map(x => `<a class="card lab-row${S.labsDone[x.id] ? ' done' : ''}" href="#/topic/${id}/lab/${x.id}">
      <div>${lvl(x.level)} ${S.labsDone[x.id] ? '<span class="pill ok">✓ ' + u('done') + '</span>' : ''} <span class="small muted">${x.minutes ? x.minutes + ' ' + u('minutes') : ''}</span></div>
      <h3>🧪 ${T(x.title)}</h3><p class="small">${T(x.goal)}</p></a>`).join('') || `<p>${u('noItems')}</p>`);
  } else if (tab === 'quiz') {
    const counts = LEVELS.map(l => t.quiz.filter(q => q.level === l).length);
    const st = S.quizStats[id];
    body = `<section class="card"><p>${u('quizIntro')}</p>
      ${st ? `<p class="small">${u('bestScore')}: <b>${st.best}%</b> · ${st.attempts}×</p>` : ''}
      <div class="choices">
      ${LEVELS.map((l, i) => `<a class="choice" href="#/quiz?topics=${id}&level=${l}&auto=1"><b>${u(l)}</b><small>${counts[i]} ${u('questions')}</small></a>`).join('')}
      <a class="choice" href="#/quiz?topics=${id}&level=all&n=15&auto=1"><b>${u('mixed')}</b><small>15 ${u('questions')}</small></a>
      </div></section>`;
  } else if (tab === 'interview') {
    const items = t.interview.filter(passLevel).filter(passRole);
    body = filterBar(t) + `<p><a class="btn" href="#/interview?topics=${id}&level=${S.filters.level}&role=${S.filters.role}&auto=1">🎤 ${T({ en: 'Start a mock interview', te: 'Mock interview మొదలుపెట్టండి' })}</a></p>
      <p class="small muted">${u('thinkFirst')}</p>` +
      (LEVELS.filter(l => items.some(x => x.level === l)).map(l => `<h3 class="lvl-head">${lvl(l)}</h3>
      ${items.filter(x => x.level === l).map(x => `<details class="qa" id="${x.id}"><summary><span class="ivmark">${S.iv[x.id] === 'known' ? '✓' : S.iv[x.id] === 'again' ? '↻' : '?'}</span> ${T(x.q)}</summary>
        <div class="answer">${M(x.a)}<div class="row">
        <button class="btn sm${S.iv[x.id] === 'known' ? '' : ' ghost'}" data-act="ivrate" data-id="${x.id}" data-v="known">✓ ${u('knewIt')}</button>
        <button class="btn sm${S.iv[x.id] === 'again' ? '' : ' ghost'}" data-act="ivrate" data-id="${x.id}" data-v="again">↻ ${u('again')}</button></div></div></details>`).join('')}`).join('') || `<p>${u('noItems')}</p>`);
  } else if (tab === 'cheats') {
    body = `<div class="cheats">${t.cheatsheet.map(c => `<div class="cheat">${codeBlock(c.cmd)}<div class="cdesc">${T(c.desc)}</div></div>`).join('')}</div>`;
  } else if (tab === 'resources') {
    const items = t.resources.slice().sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
    body = `<div class="list">${items.map(r => `<a class="card res" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
      <div><span class="pill">${u('kind_' + r.kind)}</span> ${lvl(r.level)} ${r.lang === 'te' ? `<span class="pill te-pill">🗣️ ${u('teluguSource')}</span>` : ''}</div>
      <h3>${esc(r.title)} ↗</h3><p class="small">${T(r.note)}</p><p class="tiny muted">${esc(new URL(r.url).hostname)}</p></a>`).join('')}</div>
      ${t.credits && t.credits.length ? `<h3>${u('credits')}</h3><ul class="small">${t.credits.map(c => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.name)}</a> (${esc(c.license)}) — ${esc(c.how)}</li>`).join('')}</ul>` : ''}`;
  }
  return head + `<div class="tabbody">${body}</div>`;
}

async function viewLesson(tid, lid) {
  const t = await topic(tid);
  const list = t.lessons.filter(passRole);
  const idx = list.findIndex(x => x.id === lid);
  const x = list[idx] || t.lessons.find(y => y.id === lid);
  if (!x) return '<p>Not found</p>';
  const prev = list[idx - 1], next = list[idx + 1];
  return `<a class="back" href="#/topic/${tid}/learn">← ${t.icon} ${esc(t.name)}</a>
  <article class="lesson card">
    <div class="small">${lvl(x.level)} ${x.minutes ? `<span class="muted">· ${x.minutes} ${u('minutes')}</span>` : ''}</div>
    <h1>${T(x.title)}</h1>
    <div class="prose">${M(x.body)}</div>
    <div class="row center"><button class="btn${S.done[x.id] ? ' ok' : ''}" data-act="done" data-id="${x.id}">${S.done[x.id] ? '✓ ' + u('done') : u('markDone')}</button></div>
  </article>
  <nav class="pager">
    ${prev ? `<a class="btn ghost" href="#/topic/${tid}/lesson/${prev.id}">← ${u('prev')}</a>` : '<span></span>'}
    ${next ? `<a class="btn" data-act="donenext" data-id="${x.id}" href="#/topic/${tid}/lesson/${next.id}">${u('next')} →</a>` : `<a class="btn" href="#/topic/${tid}/practice">${u('practice')} →</a>`}
  </nav>
  ${giveFeedback()}`;
}

async function viewLab(tid, lid) {
  const t = await topic(tid);
  const x = t.labs.find(y => y.id === lid);
  if (!x) return '<p>Not found</p>';
  const st = S.labSteps[lid] || [];
  return `<a class="back" href="#/topic/${tid}/practice">← ${t.icon} ${esc(t.name)} · ${u('practice')}</a>
  <article class="lab card">
    <div class="small">${lvl(x.level)} ${x.minutes ? `<span class="muted">· ${x.minutes} ${u('minutes')}</span>` : ''}</div>
    <h1>🧪 ${T(x.title)}</h1>
    <h3>🎯 ${u('goal')}</h3>${M(x.goal)}
    <h3>💻 ${u('where')}</h3>${M(x.where)}
    <h3>👣 ${u('steps')}</h3>
    <ol class="labsteps">${x.steps.map((s, i) => `<li class="${st[i] ? 'ticked' : ''}">
      <label class="tick"><input type="checkbox" data-act="labstep" data-id="${lid}" data-i="${i}" ${st[i] ? 'checked' : ''}><span class="stepnum">${i + 1}</span></label>
      <div class="stepbody">${M(s.text)}${s.cmd ? codeBlock(s.cmd) : ''}</div></li>`).join('')}</ol>
    <h3>✅ ${u('check')}</h3>${M(x.check)}
    <div class="row center"><button class="btn${S.labsDone[lid] ? ' ok' : ''}" data-act="labdone" data-id="${lid}">${S.labsDone[lid] ? '✓ ' + u('done') : u('markDone')}</button></div>
  </article>
  ${giveFeedback()}`;
}

/* ---- quiz ---- */
let QZ = null; // running quiz
async function defaultTopics() {
  const ps = await paths();
  const p = ps.find(x => x.id === S.path);
  return p ? [...new Set(p.stages[0].steps.map(s => s.topic))] : ['devops-basics', 'linux'];
}
function topicPicker(cat, selected) {
  return `<div class="picker">${cat.map(c => `<label class="pick"><input type="checkbox" name="topic" value="${c.id}" ${selected.includes(c.id) ? 'checked' : ''}><span>${c.icon} ${esc(c.name)}</span></label>`).join('')}</div>
  <div class="row"><button class="btn sm ghost" type="button" data-act="pickall">${u('selectAll')}</button><button class="btn sm ghost" type="button" data-act="picknone">${u('clear')}</button></div>`;
}
async function viewQuizSetup(query) {
  const cat = await catalog();
  const sel = (query.get('topics') || '').split(',').filter(Boolean);
  const level = query.get('level') || 'all';
  const role = query.get('role') || 'all';
  if (query.get('auto') && sel.length) { await startQuiz(sel, level, +(query.get('n') || 10), role); history.replaceState(null, '', '#/quiz/run'); return viewQuizRun(); }
  return `<h1>✅ ${u('quiz')}</h1><p>${u('quizIntro')}</p>
  <form class="card" id="quizform">
    <h3>${u('chooseTopics')}</h3>${topicPicker(cat, sel.length ? sel : await defaultTopics())}
    <h3>${u('chooseLevel')}</h3><div class="chips">${['all', ...LEVELS].map(l => `<label class="chip radio"><input type="radio" name="level" value="${l}" ${l === level ? 'checked' : ''}><span>${l === 'all' ? u('allLevels') : u(l)}</span></label>`).join('')}</div>
    <h3>${u('howMany')}</h3><div class="chips">${[5, 10, 20, 30].map(n => `<label class="chip radio"><input type="radio" name="n" value="${n}" ${n === 10 ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
    <p><button class="btn" type="submit">${u('start')} →</button></p>
  </form>
  ${Object.keys(S.wrong).length ? `<p><button class="btn ghost" data-act="quizwrong">↻ ${u('reviewWrong')} (${Object.keys(S.wrong).length})</button></p>` : ''}`;
}
async function startQuiz(topicIds, level, n, role = 'all', onlyIds = null) {
  const ts = await Promise.all(topicIds.map(topic));
  let pool = [];
  ts.forEach(t => t.quiz.forEach(q => {
    if (onlyIds && !onlyIds.includes(q.id)) return;
    if (!onlyIds && level !== 'all' && q.level !== level) return;
    if (!onlyIds && role !== 'all' && q.roles && !q.roles.includes(role)) return;
    pool.push({ t: t.id, tname: t.name, icon: t.icon, q, order: q.options ? shuffle(q.options.map((_, i) => i)) : null });
  }));
  pool = shuffle(pool);
  // spread across topics: round-robin
  if (topicIds.length > 1 && !onlyIds) {
    const by = {}; pool.forEach(p => (by[p.t] ??= []).push(p));
    const out = []; let added = true;
    while (added) { added = false; for (const k of Object.keys(by)) if (by[k].length) { out.push(by[k].shift()); added = true; } }
    pool = out;
  }
  QZ = { items: pool.slice(0, n), i: 0, res: [], answered: false, topics: topicIds, level, n, role };
}
function normCmd(s) {
  return String(s || '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2014/g, '--').replace(/\u2013/g, '-')
    .replace(/\s+/g, ' ').replace(/\s*;\s*$/, '').trim();
}
function cmdMatches(input, item) {
  const a = normCmd(input);
  if (!a) return false;
  if (item.q.accept.some(x => normCmd(x) === a)) return true;
  // JQL keywords are not case-sensitive
  if (item.t === 'jira') {
    const simp = s => normCmd(s).toLowerCase().replace(/\s*(=|!=|<=|>=|<|>|~|,|\(|\))\s*/g, '$1').replace(/["']/g, '');
    return item.q.accept.some(x => simp(x) === simp(a));
  }
  return false;
}
async function viewQuizRun() {
  if (!QZ) return go('/quiz') || '';
  if (!QZ.items.length) return `<p>${u('noItems')}</p><a class="btn" href="#/quiz">${u('back')}</a>`;
  if (QZ.i >= QZ.items.length) return quizSummary();
  const it = QZ.items[QZ.i];
  const q = it.q;
  const r = QZ.res[QZ.i];
  let inner = '';
  if (q.type === 'mcq') {
    inner = `<div class="options" role="radiogroup">${it.order.map(oi => {
      let cls = '';
      if (r) { if (oi === q.answer) cls = ' right'; else if (oi === r.pick) cls = ' wrongpick'; }
      return `<button type="button" class="opt${cls}" role="radio" aria-checked="false" data-act="sel" data-v="${oi}" ${r ? 'disabled' : ''}><span class="optdot" aria-hidden="true"></span><span>${T(q.options[oi])}</span></button>`;
    }).join('')}</div>
    ${r ? '' : `<div class="row actionbar"><button class="btn wide" data-act="qcheck" disabled>${u('checkAnswer')}</button></div>`}`;
  } else {
    inner = `<form id="cmdform" class="cmdform"><label class="small muted" for="cmdin">${u('typeCommand')}</label>
      <input id="cmdin" class="cmdin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${r ? `value="${esc(r.input)}" disabled` : ''}>
      ${r ? '' : `<div class="row"><button class="btn" type="submit">${u('checkAnswer')}</button><button class="btn ghost" type="button" data-act="giveup">${u('showAnswer')}</button></div>`}</form>`;
  }
  const fb = r ? `<div class="feedback ${r.ok ? 'ok' : 'bad'}"><b>${r.ok ? '🎉 ' + u('correct') : '❌ ' + u('wrong')}</b>
      ${q.type === 'cmd' ? `<div class="small">${u('rightAnswer')}:</div>${codeBlock(q.accept[0])}` : ''}
      ${M(q.explain)}</div>
      <p class="row"><button class="btn" data-act="qnext">${QZ.i + 1 < QZ.items.length ? u('next') + ' →' : u('finish')}</button></p>` : '';
  return `<a class="back" href="#/quiz">✕ ${u('finish')}</a><div class="quizhead"><span>${u('question')} ${QZ.i + 1} ${u('of')} ${QZ.items.length}</span><span>${it.icon} ${esc(it.tname)} ${lvl(q.level)}</span></div>
    ${bar(QZ.i, QZ.items.length)}
    <section class="card quizcard"><h2 class="qtext">${T(q.q)}</h2>${inner}${fb}</section>
    ${giveFeedback()}`;
}
function recordAnswer(ok, extra) {
  const it = QZ.items[QZ.i];
  QZ.res[QZ.i] = Object.assign({ ok }, extra);
  if (ok) delete S.wrong[it.q.id]; else S.wrong[it.q.id] = it.t;
  save();
}
function quizSummary() {
  const right = QZ.res.filter(r => r && r.ok).length;
  const total = QZ.items.length;
  const score = pct(right, total);
  if (!QZ.saved) {
    QZ.saved = true;
    for (const t of new Set(QZ.items.map(x => x.t))) {
      const mine = QZ.items.map((x, i) => [x, QZ.res[i]]).filter(([x]) => x.t === t);
      const sc = pct(mine.filter(([, r]) => r && r.ok).length, mine.length);
      const st = S.quizStats[t] || { best: 0, attempts: 0, last: 0 };
      st.attempts++; st.last = sc; st.best = Math.max(st.best, sc);
      S.quizStats[t] = st;
    }
    save();
  }
  const wrongItems = QZ.items.filter((_, i) => !(QZ.res[i] && QZ.res[i].ok));
  const msg = score >= 80 ? { en: 'Excellent! You are ready for the next level.', te: 'అద్భుతం! మీరు next level కి ready.' }
    : score >= 50 ? { en: 'Good progress. Read the explanations for the ones you missed and try again.', te: 'మంచి progress. తప్పినవాటి explanations చదివి మళ్ళీ ప్రయత్నించండి.' }
      : { en: 'Keep going! Go back to the lessons for these, then try again.', te: 'ఆపకండి! వీటి lessons మళ్ళీ చదివి, తర్వాత మళ్ళీ ప్రయత్నించండి.' };
  return `<section class="card summary"><h1>${u('score')}: ${right}/${total} (${score}%)</h1><p>${T(msg)}</p>
    <div class="row">
      <button class="btn" data-act="quizagain">${u('tryAgain')}</button>
      ${wrongItems.length ? `<button class="btn ghost" data-act="quizwrongnow">↻ ${u('reviewWrong')}</button>` : ''}
      <a class="btn ghost" href="#/quiz">${u('newQuiz')}</a>
    </div></section>
    ${wrongItems.length ? `<h3>${u('weakSpots')}</h3>${wrongItems.map(it => `<details class="qa"><summary>${it.icon} ${T(it.q.q)}</summary><div class="answer">
      ${it.q.type === 'mcq' ? `<p><b>✓ ${T(it.q.options[it.q.answer])}</b></p>` : codeBlock(it.q.accept[0])}${M(it.q.explain)}</div></details>`).join('')}` : ''}
    ${giveFeedback()}`;
}

/* ---- interview ---- */
let IV = null;
async function viewIvSetup(query) {
  const cat = await catalog();
  const sel = (query.get('topics') || '').split(',').filter(Boolean);
  const level = query.get('level') || 'all';
  const role = query.get('role') || 'all';
  if (query.get('auto') && sel.length) { await startIv(sel, level, +(query.get('n') || 10), role, false); history.replaceState(null, '', '#/interview/run'); return viewIvRun(); }
  const againCount = Object.values(S.iv).filter(v => v === 'again').length;
  return `<h1>🎤 ${u('interview')}</h1><p>${u('interviewIntro')}</p>
  <form class="card" id="ivform">
    <h3>${u('chooseTopics')}</h3>${topicPicker(cat, sel.length ? sel : await defaultTopics())}
    <h3>${u('chooseLevel')}</h3><div class="chips">${['all', ...LEVELS].map(l => `<label class="chip radio"><input type="radio" name="level" value="${l}" ${l === level ? 'checked' : ''}><span>${l === 'all' ? u('allLevels') : u(l)}</span></label>`).join('')}</div>
    <h3>${u('howMany')}</h3><div class="chips">${[5, 10, 20].map(n => `<label class="chip radio"><input type="radio" name="n" value="${n}" ${n === 10 ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
    <p><button class="btn" type="submit">${u('start')} →</button></p>
  </form>
  ${againCount ? `<p><button class="btn ghost" data-act="ivagain">↻ ${u('again')} (${againCount})</button></p>` : ''}
  ${await tipsCard()}`;
}
async function tipsCard() {
  const t = await topic('devops-basics');
  const hr = t.lessons.filter(l => /resume|interview|star|portfolio|job/i.test(l.title.en));
  if (!hr.length) return '';
  return `<section class="card"><h3>💡 ${u('interviewTips')}</h3><ul>${hr.map(l => `<li><a href="#/topic/devops-basics/lesson/${l.id}">${T(l.title)}</a></li>`).join('')}</ul></section>`;
}
async function startIv(topicIds, level, n, role, onlyAgain) {
  const ts = await Promise.all(topicIds.map(topic));
  let pool = [];
  ts.forEach(t => t.interview.forEach(q => {
    if (onlyAgain) { if (S.iv[q.id] !== 'again') return; }
    else {
      if (level !== 'all' && q.level !== level) return;
      if (role !== 'all' && q.roles && !q.roles.includes(role)) return;
    }
    pool.push({ t: t.id, tname: t.name, icon: t.icon, q });
  }));
  pool = shuffle(pool);
  if (topicIds.length > 1) {
    const by = {}; pool.forEach(p => (by[p.t] ??= []).push(p));
    const out = []; let added = true;
    while (added) { added = false; for (const k of Object.keys(by)) if (by[k].length) { out.push(by[k].shift()); added = true; } }
    pool = out;
  }
  IV = { items: pool.slice(0, n), i: 0, shown: false };
}
async function viewIvRun() {
  if (!IV) return go('/interview') || '';
  if (!IV.items.length) return `<p>${u('noItems')}</p><a class="btn" href="#/interview">${u('back')}</a>`;
  if (IV.i >= IV.items.length) {
    const known = IV.items.filter(x => S.iv[x.q.id] === 'known').length;
    return `<section class="card summary"><h1>🎤 ${known}/${IV.items.length} ${u('knewIt')}</h1>
      <p>${T({ en: 'Practise the "again" ones tomorrow. Saying answers out loud every day is the fastest way to get confident.', te: '"మళ్ళీ" అని mark చేసినవి రేపు practice చేయండి. రోజూ answers బయటకు చెప్పడమే confidence రావడానికి fastest మార్గం.' })}</p>
      <div class="row"><a class="btn" href="#/interview">${u('newQuiz')}</a><a class="btn ghost" href="#/progress">${u('progress')}</a></div></section>
      ${giveFeedback()}`;
  }
  const it = IV.items[IV.i];
  return `<a class="back" href="#/interview">✕ ${u('finish')}</a><div class="quizhead"><span>${u('question')} ${IV.i + 1} ${u('of')} ${IV.items.length}</span><span>${it.icon} ${esc(it.tname)} ${lvl(it.q.level)}</span></div>
    ${bar(IV.i, IV.items.length)}
    <section class="card quizcard"><h2 class="qtext">🎤 ${T(it.q.q)}</h2>
    ${IV.shown ? `<div class="answer">${M(it.q.a)}</div>
      <div class="row"><button class="btn" data-act="ivnext" data-v="known">✓ ${u('knewIt')}</button><button class="btn ghost" data-act="ivnext" data-v="again">↻ ${u('again')}</button></div>`
      : `<p class="small muted">${u('thinkFirst')}</p><button class="btn" data-act="ivshow">${u('showAnswer')}</button>`}
    </section>
    ${giveFeedback()}`;
}

/* ---- videos ---- */
const capDefault = () => (L() === 'en' ? 'en' : 'te');
function embedUrl(v, start) {
  const p = new URLSearchParams({ rel: '0', playsinline: '1' });
  if (start != null) { if (start > 0) p.set('start', String(start)); p.set('autoplay', '1'); }
  const cap = S.cap || capDefault();
  if (cap !== 'off') { p.set('cc_load_policy', '1'); p.set('cc_lang_pref', cap); p.set('hl', cap); }
  const base = 'https://www.youtube-nocookie.com/embed/';
  return v.type === 'playlist' ? `${base}videoseries?list=${encodeURIComponent(v.id)}&${p}` : `${base}${encodeURIComponent(v.id)}?${p}`;
}
const watchUrl = v => (v.type === 'playlist' ? `https://www.youtube.com/playlist?list=${encodeURIComponent(v.id)}` : `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`);
function videoControls(withLang) {
  const cap = S.cap || capDefault();
  return `<div class="filters">
    ${withLang ? `<div class="chips" role="group">${[['all', 'allLangs'], ['te', 'inTelugu'], ['en', 'inEnglish']].map(([v, k]) => `<button class="chip${S.vlang === v ? ' on' : ''}" data-act="vlang" data-v="${v}">${u(k)}</button>`).join('')}</div>` : ''}
    <div class="chips" role="group"><span class="chip-label">💬 ${u('subtitles')}:</span>${[['te', 'capTe'], ['en', 'capEn'], ['off', 'capOff']].map(([v, k]) => `<button class="chip${cap === v ? ' on' : ''}" data-act="vcap" data-v="${v}">${u(k)}</button>`).join('')}</div>
    <div class="tip howto"><b>💬 ${T({ en: 'How to get Telugu subtitles', te: 'తెలుగు subtitles ఎలా పెట్టుకోవాలి' })}</b>
      <ol>
        <li>${T({ en: 'Tap ▶ on a video to start it.', te: 'Video మీద ▶ నొక్కి start చేయండి.' })}</li>
        <li>${T({ en: 'Tap ⚙ (Settings) at the bottom of the player.', te: 'Player కింద ఉన్న ⚙ (Settings) నొక్కండి.' })}</li>
        <li>${T({ en: 'Tap Subtitles/CC, then Auto-translate, then choose Telugu.', te: 'Subtitles/CC → Auto-translate → Telugu ఎంచుకోండి.' })}</li>
      </ol>
      <p class="small">${T({ en: 'This works when the video already has subtitles, which most English videos do. Videos marked "Telugu video" are spoken in Telugu, so you don\'t need it there. The Telugu / English buttons above only pick subtitles the video already has.', te: 'Video కి ముందే subtitles ఉంటేనే ఇది పని చేస్తుంది — చాలా English videos కి ఉంటాయి. "Telugu video" అని ఉన్నవి తెలుగు లోనే మాట్లాడతాయి, వాటికి ఇది అవసరం లేదు. పైన ఉన్న Telugu / English buttons video లో ఇప్పటికే ఉన్న subtitles ని మాత్రమే ఎంచుకుంటాయి.' })}</p>
    </div>
  </div>`;
}
function videoList(items, cat, all, notes) {
  if (!items.length) return '';
  return `<div class="vgrid">${items.map(v => {
    const c = cat && cat.find(x => x.id === v.topic);
    const key = esc(v.type + ':' + v.id);
    const thumb = v.type === 'playlist' ? `<span class="vthumb vplaylist"><span>📺</span><small>${u('playlist')}</small></span>`
      : `<img class="vthumb" loading="lazy" src="https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg" alt="">`;
    let langLine;
    if (v.lang === 'te') langLine = `<p class="vlang te">🗣️ ${T({ en: 'Telugu video: spoken in Telugu', te: 'Telugu video: తెలుగు లో మాట్లాడతారు' })}</p>`;
    else {
      const teAlt = (all && all[v.topic] || []).find(x => x.lang === 'te');
      langLine = `<p class="vlang en">🔤 ${T({ en: 'English video. For Telugu subtitles: ⚙ → Subtitles/CC → Auto-translate → Telugu.', te: 'English video. తెలుగు subtitles కోసం: ⚙ → Subtitles/CC → Auto-translate → Telugu.' })}</p>`
        + (teAlt ? `<p class="small">🗣️ ${T({ en: 'Telugu video on this topic:', te: 'ఈ topic మీద Telugu video:' })} <a href="#/topic/${v.topic}/videos?open=v-${esc(teAlt.id)}">${esc(teAlt.title)}</a></p>`
          : `<p class="small muted">${T({ en: 'No Telugu video found for this topic yet.', te: 'ఈ topic కి ఇంకా Telugu video దొరకలేదు.' })}</p>`);
    }
    return `<article class="vcard" id="v-${esc(v.id)}">
      <div class="vframe" data-key="${key}"><button class="vplay" data-act="vplay" data-key="${key}" data-type="${v.type}" data-id="${esc(v.id)}" aria-label="▶ ${esc(v.title)}">${thumb}<span class="vbtn">▶</span></button></div>
      <div class="vmeta"><div class="small">${v.lang === 'te' ? `<span class="pill te-pill">🗣️ ${u('teluguSource')}</span>` : '<span class="pill">English</span>'} ${lvl(v.level)}${c ? ` <a class="pill link" href="#/topic/${c.id}/videos">${c.icon} ${esc(c.name)}</a>` : ''}</div>
        <h3>${esc(v.title)}</h3><p class="small muted">${esc(v.channel || '')}${v.length ? ` · ${esc(v.length)}` : ''}</p>
        ${langLine}
        <p class="small">${T(v.note)}</p>
        ${notesHtml(v, notes)}
        <a class="small" href="${watchUrl(v)}" target="_blank" rel="noopener noreferrer">↗ ${u('openYoutube')}</a></div>
    </article>`;
  }).join('')}</div>`;
}
const fmtTime = t => { const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
function notesHtml(v, notes) {
  const n = notes && notes[v.id];
  const key = esc(v.type + ':' + v.id);
  if (!n || !n.points || !n.points.length) {
    return `<p class="small muted vnone">📝 ${T({ en: "We couldn't read what this video covers yet, so it has no notes. The topic's lessons and pictures cover the same ideas.", te: 'ఈ video లో ఏమేమి ఉన్నాయో ఇంకా చదవలేకపోయాం, అందుకే notes లేవు. ఈ topic lessons, pictures లో అవే ideas ఉన్నాయి.' })}</p>`;
  }
  const outline = n.outline && n.outline.length && v.type === 'video' ? `<h4>⏱️ ${T({ en: 'Outline: tap a time to jump there', te: 'Outline: time మీద tap చేస్తే అక్కడికి వెళ్తుంది' })}</h4>
    <ol class="voutline">${n.outline.map(o => `<li><button class="vseek" data-act="vseek" data-key="${key}" data-type="${v.type}" data-id="${esc(v.id)}" data-t="${o.t}">${fmtTime(o.t)}</button> <span>${T(o)}</span></li>`).join('')}</ol>` : '';
  return `<details class="vnotes"><summary>📝 ${T({ en: 'Key points and outline', te: 'ముఖ్యమైన points, outline' })}</summary>
    <h4>${T({ en: 'Key points', te: 'ముఖ్యమైన points' })}</h4>
    <ul class="vpoints">${n.points.map(q => `<li>${T(q)}</li>`).join('')}</ul>
    ${outline}
    <p class="tiny muted">${T({ en: "Our own notes, written from the video's chapters and description, not the maker's words. The Telugu is machine-written and not yet reviewed.", te: 'ఇవి మా సొంత notes — video chapters, description చూసి రాశాం, video తయారు చేసినవాళ్ళ మాటలు కాదు. తెలుగు machine తో రాసింది, ఇంకా review చేయలేదు.' })}</p>
  </details>`;
}
function diagramsHtml(list) {
  if (!list || !list.length) return '';
  return `<section class="diagrams"><h3>🖼️ ${T({ en: 'Picture it', te: 'Picture లో చూడండి' })}</h3><div class="dgrid">${list.map(d => `<figure class="diagram">
    <a href="${esc(d.file)}" target="_blank" rel="noopener"><img src="${esc(d.file)}" alt="${esc(P(d.title))}" loading="lazy"></a>
    <figcaption><b>${T(d.title)}</b><br><span class="small">${T(d.caption)}</span></figcaption></figure>`).join('')}</div>
    <p class="tiny muted">${T({ en: 'Tap a picture to open it full size.', te: 'Picture మీద tap చేస్తే పెద్దగా open అవుతుంది.' })}</p></section>`;
}
function playInto(frame, type, id, start) {
  frame.innerHTML = `<iframe src="${embedUrl({ type, id }, start)}" title="YouTube video" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
  frame.dataset.type = type; frame.dataset.id = id; frame.classList.add('playing');
}
async function viewVideos(query) {
  const [vs, cat, notes] = await Promise.all([videos(), catalog(), videoNotes()]);
  const t = query.get('t') || 'all';
  const items = [];
  for (const c of cat) if (t === 'all' || t === c.id) for (const v of vs[c.id] || []) if (S.vlang === 'all' || v.lang === S.vlang) items.push({ ...v, topic: c.id });
  const total = Object.values(vs).reduce((n, a) => n + a.length, 0);
  return `<h1>🎬 ${nv('videos')}</h1><p>${u('videosIntro')} <span class="muted small">(${total})</span></p>
    <div class="chips topicchips"><a class="chip${t === 'all' ? ' on' : ''}" href="#/videos">${u('allTopicsChip')}</a>${cat.map(c => `<a class="chip${t === c.id ? ' on' : ''}" href="#/videos?t=${c.id}">${c.icon} ${esc(c.name)}</a>`).join('')}</div>
    ${videoControls(true)}${videoList(items, cat, vs, notes) || `<p>${u('noVideos')}</p>`}`;
}

/* ---- projects ---- */
async function viewProjects() {
  const ps = await projects();
  return `<h1>🛠️ ${u('projects')}</h1>
  <p>${T({ en: 'Projects prove you can do the job. Build at least two, put them on GitHub, and talk about them in interviews.', te: 'Projects మీరు పని చేయగలరని prove చేస్తాయి. కనీసం రెండు build చేసి, GitHub లో పెట్టి, interviews లో వాటి గురించి చెప్పండి.' })}</p>
  <div class="list">${ps.map(p => `<a class="card" href="#/project/${p.id}"><div>${lvl(p.level)}</div><h2>${p.icon} ${T(p.title)}</h2><p class="small">${T(p.goal)}</p></a>`).join('')}</div>`;
}
async function viewProject(id) {
  const [ps, cat] = await Promise.all([projects(), catalog()]);
  const p = ps.find(x => x.id === id);
  if (!p) return '<p>Not found</p>';
  const labTopic = lid => cat.find(c => c.labIds.includes(lid));
  const labTitles = await Promise.all(p.labs.map(async lid => { const c = labTopic(lid); const t = await topic(c.id); return { c, l: t.labs.find(x => x.id === lid) }; }));
  return `<a class="back" href="#/projects">← ${u('projects')}</a>
  <article class="card"><div>${lvl(p.level)}</div><h1>${p.icon} ${T(p.title)}</h1>${M(p.goal)}
  <h3>${u('skills')}</h3><p>${p.skills.map(s => { const c = cat.find(x => x.id === s); return `<a class="pill link" href="#/topic/${s}">${c.icon} ${esc(c.name)}</a>`; }).join(' ')}</p>
  <h3>👣 ${u('steps')}</h3><ol class="psteps">${p.steps.map(s => `<li>${T(s)}</li>`).join('')}</ol>
  <h3>🧪 ${u('relatedLabs')}</h3><ul>${labTitles.map(({ c, l }) => `<li><a href="#/topic/${c.id}/lab/${l.id}">${c.icon} ${T(l.title)}</a></li>`).join('')}</ul>
  <h3>🎤 ${u('showInInterview')}</h3><blockquote>${T(p.interview)}</blockquote>
  <h3>🚀 ${u('stretch')}</h3>${M(p.stretch)}</article>`;
}

/* ---- progress ---- */
async function viewProgress() {
  const cat = await catalog();
  const rows = cat.map(c => {
    const pr = lessonProgress(c, 'all');
    const labs = c.labIds.filter(id => S.labsDone[id]).length;
    const qs = S.quizStats[c.id];
    return `<a class="prow" href="#/topic/${c.id}"><span>${c.icon} ${esc(c.name)}</span>${bar(pr.done, pr.total)}
      <span class="small muted">${pr.done}/${pr.total} ${u('lessons')} · ${labs}/${c.labIds.length} ${u('labs')}${qs ? ` · ${u('quiz')} ${qs.best}%` : ''}</span></a>`;
  }).join('');
  const wrong = Object.keys(S.wrong).length;
  const again = Object.values(S.iv).filter(v => v === 'again').length;
  return `<h1>📈 ${u('progress')}</h1>
  <div class="row">${wrong ? `<button class="btn" data-act="quizwrong">↻ ${u('reviewWrong')} (${wrong})</button>` : ''}
  ${again ? `<button class="btn ghost" data-act="ivagain">🎤 ${u('again')} (${again})</button>` : ''}</div>
  <section class="card progress-list">${rows}</section>
  <section class="card"><p class="small">${u('savedLocal')}</p><div class="row">
    <button class="btn ghost" data-act="backup">⬇️ ${u('backup')}</button>
    <label class="btn ghost">⬆️ ${u('restore')}<input type="file" accept="application/json,.json" data-act="restore" hidden></label>
    <button class="btn danger" data-act="reset">${u('reset')}</button></div></section>`;
}

/* ---- search ---- */
async function viewSearch(query) {
  const q = (query.get('q') || '').trim();
  const box = `<form id="searchform" class="searchform"><input id="q2" type="search" value="${esc(q)}" placeholder="${up('searchHint')}" autocapitalize="off" autocorrect="off"><button class="btn" type="submit">${u('search')}</button></form>`;
  if (q.length < 2) return `<h1>🔎 ${u('search')}</h1>${box}`;
  const [idx, cat] = await Promise.all([getJSON('data/search.json'), catalog()]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const scored = [];
  for (const e of idx) {
    const hay = (e.en + ' ' + e.te + ' ' + (e.x || '')).toLowerCase();
    if (!words.every(w => hay.includes(w))) continue;
    const title = (e.en + ' ' + e.te).toLowerCase();
    const s = words.reduce((n, w) => n + (title.includes(w) ? 3 : 1), 0) + (e.k === 'lesson' ? 1 : 0);
    scored.push([s, e]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  const kindIcon = { lesson: '📘', lab: '🧪', interview: '🎤', quiz: '✅', cheat: '⌨️', video: '🎬' };
  const link = e => e.k === 'lesson' ? `#/topic/${e.t}/lesson/${e.id}` : e.k === 'lab' ? `#/topic/${e.t}/lab/${e.id}` : e.k === 'interview' ? `#/topic/${e.t}/interview?level=all&role=all&open=${e.id}` : e.k === 'quiz' ? `#/topic/${e.t}/quiz` : e.k === 'video' ? `#/topic/${e.t}/videos` : `#/topic/${e.t}/cheats`;
  const res = scored.slice(0, 80).map(([, e]) => {
    const c = cat.find(x => x.id === e.t);
    const title = e.k === 'video' ? esc(e.en) : e.k === 'cheat' ? `<code>${esc(e.en)}</code> — ${T({ en: e.x, te: e.te })}` : T({ en: e.en, te: e.te });
    return `<a class="sres" href="${link(e)}"><span>${kindIcon[e.k]}</span><span>${title}<small class="muted"> · ${c.icon} ${esc(c.name)}${e.lv ? ' · ' + P(UI[e.lv]) : ''}</small></span></a>`;
  }).join('');
  return `<h1>🔎 ${u('search')}</h1>${box}<p class="small muted">${scored.length} ${u('results')}</p><div class="card">${res || u('noItems')}</div>`;
}

async function viewAbout() {
  const cat = await catalog();
  return `<h1>${u('about')}</h1>
  <section class="card prose">${M({
    en: `DevOps Dari ("dari" means "path" in Telugu) is a free learning app for people preparing for DevOps, cloud and Jira jobs. Everything is in English and Telugu.\n\n### How to use it\n1. Pick a **path** for the job you want.\n2. In each step, read the lessons for that level, then do a **lab** on your own laptop or a free playground. Doing is how you learn.\n3. Take the **quiz** for the topic. Wrong answers are saved so you can practise them again.\n4. Practise **interview** answers out loud.\n5. Build at least two **projects** and put them on GitHub.\n\n### Where the content comes from\nAll lessons, questions and answers are written fresh in simple words for this app, based on the official documentation of each tool. Each topic's "Best free sources" tab lists the official docs, free courses, playgrounds and Telugu videos we found, with links. Ideas from open-licence repositories are credited on each topic's sources tab. The popular devops-exercises repository is linked as a resource but nothing is copied from it, because its licence does not allow changes.\n\n### Accuracy\nThis is iteration 1. The content was researched and checked against current docs (December 2026), but no native Telugu speaker has reviewed the Telugu yet, and tools change fast. Always confirm commands with the official docs before using them at work. Cloud labs can cost money: set a budget alert first and delete what you create.\n\n### Your data\nProgress is saved only in your browser on this device. Nothing is sent anywhere.`,
    te: `DevOps దారి — DevOps, cloud, Jira jobs కోసం prepare అవుతున్నవాళ్ళ కోసం free learning app. అంతా English లో, తెలుగు లో ఉంటుంది.\n\n### ఎలా వాడాలి\n1. మీకు కావలసిన job కి ఒక **దారి (path)** ఎంచుకోండి.\n2. ప్రతి step లో ఆ level lessons చదివి, తర్వాత మీ laptop లో లేదా free playground లో ఒక **lab** చేయండి. చేసి చూస్తేనే నేర్చుకుంటాం.\n3. ఆ topic **quiz** రాయండి. తప్పు answers save అవుతాయి, మళ్ళీ practice చేయవచ్చు.\n4. **Interview** answers బయటకు చెప్పి practice చేయండి.\n5. కనీసం రెండు **projects** build చేసి GitHub లో పెట్టండి.\n\n### Content ఎక్కడి నుండి\nLessons, ప్రశ్నలు, answers అన్నీ ఈ app కోసం ప్రతి tool official documentation ఆధారంగా simple మాటల్లో కొత్తగా రాశాం. ప్రతి topic లో "మంచి free sources" tab లో official docs, free courses, playgrounds, తెలుగు videos links ఉన్నాయి. Open licence repositories నుండి తీసుకున్న ideas కి ఆ tab లో credit ఇచ్చాం. Popular devops-exercises repository ని resource గా link చేశాం కానీ దాని licence మార్పులు allow చేయదు కాబట్టి దాని నుండి ఏమీ copy చేయలేదు.\n\n### Accuracy\nఇది మొదటి version (iteration 1). Content ని current docs (December 2026) తో check చేశాం, కానీ తెలుగు ను ఇంకా native speaker review చేయలేదు, tools త్వరగా మారుతాయి. Work లో వాడే ముందు commands ని official docs తో confirm చేసుకోండి. Cloud labs కి డబ్బు ఖర్చు కావచ్చు: ముందు budget alert set చేసి, create చేసినవి delete చేయండి.\n\n### మీ data\nProgress మీ device లో, మీ browser లోనే save అవుతుంది. ఎక్కడికీ పంపబడదు.`
  })}</section>
  <section class="card"><h3>${u('topics')}</h3><p class="small">${cat.map(c => `${c.icon} ${esc(c.name)}`).join(' · ')}</p></section>
  <p class="small"><button class="btn ghost sm" data-act="rewelcome">${u('welcome')}</button></p>`;
}

/* ---------------- events ---------------- */
document.addEventListener('click', async e => {
  const cp = e.target.closest('[data-copy]');
  if (cp) {
    const code = cp.parentElement.querySelector('code').textContent;
    try { await navigator.clipboard.writeText(code); } catch {
      const ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    cp.textContent = '✓'; cp.classList.add('ok'); setTimeout(() => { cp.textContent = '⧉'; cp.classList.remove('ok'); }, 1200);
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, v = el.dataset.v, id = el.dataset.id;
  const next = el.dataset.next;
  switch (act) {
    case 'lang': S.lang = v; save(); render(); break;
    case 'setpath': S.path = v; S.onboarded = true; save(); if (location.hash === next) render(); else go(next.slice(1)); break;
    case 'finishwelcome': S.onboarded = true; save(); go('/'); break;
    case 'rewelcome': S.onboarded = false; save(); go('/welcome'); break;
    case 'flevel': S.filters.level = v; save(); keepScroll(render); break;
    case 'frole': S.filters.role = v; save(); keepScroll(render); break;
    case 'done': S.done[id] ? delete S.done[id] : (S.done[id] = Date.now()); save(); keepScroll(render); break;
    case 'donenext': S.done[id] = S.done[id] || Date.now(); save(); break;
    case 'labdone': S.labsDone[id] ? delete S.labsDone[id] : (S.labsDone[id] = Date.now()); save(); keepScroll(render); break;
    case 'ivrate': S.iv[id] = v; save(); { const d = el.closest('details'); keepScroll(render); setTimeout(() => { const nd = document.getElementById(d.id); if (nd) nd.open = true; }); } break;
    case 'sel': {
      if (!QZ || QZ.res[QZ.i]) return;
      QZ.sel = +v;
      el.parentElement.querySelectorAll('.opt').forEach(b => { const on = b === el; b.classList.toggle('chosen', on); b.setAttribute('aria-checked', String(on)); });
      const cb = app.querySelector('[data-act=qcheck]'); if (cb) cb.disabled = false;
      break;
    }
    case 'qcheck': {
      if (!QZ || QZ.res[QZ.i] || QZ.sel == null) return;
      const it = QZ.items[QZ.i];
      recordAnswer(QZ.sel === it.q.answer, { pick: QZ.sel });
      QZ.sel = null;
      keepScroll(render); break;
    }
    case 'giveup': recordAnswer(false, { input: '' }); keepScroll(render); break;
    case 'qnext': QZ.i++; QZ.sel = null; render(); break;
    case 'quizagain': await startQuiz(QZ.topics, QZ.level, QZ.n, QZ.role); render(); break;
    case 'quizwrongnow': {
      const ids = QZ.items.filter((_, i) => !(QZ.res[i] && QZ.res[i].ok)).map(x => x.q.id);
      await startQuiz([...new Set(QZ.items.map(x => x.t))], 'all', ids.length, 'all', ids); render(); break;
    }
    case 'quizwrong': {
      const ids = Object.keys(S.wrong);
      await startQuiz([...new Set(Object.values(S.wrong))], 'all', 30, 'all', ids);
      if (location.hash === '#/quiz/run') render(); else go('/quiz/run'); break;
    }
    case 'ivshow': IV.shown = true; render(); break;
    case 'ivnext': S.iv[IV.items[IV.i].q.id] = v; save(); IV.i++; IV.shown = false; render(); break;
    case 'ivagain': {
      const cat = await catalog();
      await startIv(cat.map(c => c.id), 'all', 50, 'all', true);
      if (location.hash === '#/interview/run') render(); else go('/interview/run'); break;
    }
    case 'vplay': playInto(el.closest('.vframe'), el.dataset.type, el.dataset.id); break;
    case 'vseek': {
      const card = el.closest('.vcard'); const frame = card && card.querySelector('.vframe');
      if (frame) { playInto(frame, el.dataset.type, el.dataset.id, +el.dataset.t); frame.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      break;
    }
    case 'vlang': S.vlang = v; save(); keepScroll(render); break;
    case 'vcap': {
      S.cap = v; save();
      document.querySelectorAll('[data-act=vcap]').forEach(b => b.classList.toggle('on', b.dataset.v === v));
      document.querySelectorAll('.vframe.playing').forEach(f => playInto(f, f.dataset.type, f.dataset.id));
      break;
    }
    case 'pickall': document.querySelectorAll('input[name=topic]').forEach(i => { i.checked = true; }); break;
    case 'picknone': document.querySelectorAll('input[name=topic]').forEach(i => { i.checked = false; }); break;
    case 'backup': {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `devops-dari-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove(); break;
    }
    case 'reset': if (confirm(up('resetConfirm'))) { const lang = S.lang; S = defaults(); S.lang = lang; save(); go('/welcome'); } break;
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.type === 'radio' && el.closest('.rcards')) {
    el.closest('.rcards').querySelectorAll('.rcard').forEach(c => c.classList.toggle('on', c.contains(el)));
    const nb = el.form && el.form.querySelector('.wnext');
    if (nb) nb.disabled = false;
  }
  if (el.dataset.act === 'labstep') {
    const arr = S.labSteps[el.dataset.id] || [];
    arr[+el.dataset.i] = el.checked;
    S.labSteps[el.dataset.id] = arr; save();
    el.closest('li').classList.toggle('ticked', el.checked);
  }
  if (el.dataset.act === 'restore' && el.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try { const data = JSON.parse(r.result); if (typeof data !== 'object' || !data.done) throw new Error('bad'); S = Object.assign(defaults(), data); save(); render(); }
      catch { alert('This file is not a DevOps Dari backup.'); }
    };
    r.readAsText(el.files[0]);
  }
});
document.addEventListener('submit', async e => {
  const f = e.target;
  if (f.id === 'welcomeform') {
    e.preventDefault();
    const v = (f.querySelector('input[name=v]:checked') || {}).value;
    if (!v) return;
    const step = f.dataset.step;
    if (step === 'lang') { S.lang = v; save(); go('/welcome?s=level'); }
    else if (step === 'level') { S.level = v; S.filters.level = 'all'; save(); go('/welcome?s=path'); }
    else { S.path = v; S.onboarded = true; save(); go('/path/' + v); }
    return;
  }
  if (f.id === 'cmdform') {
    e.preventDefault();
    const val = f.querySelector('input').value;
    if (!val.trim()) return;
    recordAnswer(cmdMatches(val, QZ.items[QZ.i]), { input: val });
    keepScroll(render);
  } else if (f.id === 'quizform' || f.id === 'ivform') {
    e.preventDefault();
    const fd = new FormData(f);
    const topics = fd.getAll('topic');
    if (!topics.length) { alert(up('chooseTopics')); return; }
    if (f.id === 'quizform') { await startQuiz(topics, fd.get('level'), +fd.get('n')); go('/quiz/run'); }
    else { await startIv(topics, fd.get('level'), +fd.get('n'), 'all', false); go('/interview/run'); }
  } else if (f.id === 'searchform' || f.id === 'topsearch') {
    e.preventDefault();
    const q = f.querySelector('input').value.trim();
    go('/search?q=' + encodeURIComponent(q));
  }
});
function keepScroll(fn) { const y = window.scrollY; const r = fn(); Promise.resolve(r).then(() => window.scrollTo(0, y)); }
// keepScroll needs render to not reset scroll; render resets in afterRender, then we restore.

window.addEventListener('hashchange', render);
document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { S.lang = b.dataset.lang; save(); keepScroll(render); }));
render();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
