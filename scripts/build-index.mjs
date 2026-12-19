#!/usr/bin/env node
// Builds data/catalog.json (topic list with counts) and data/search.json (search index)
// from data/topics/*.json, and checks that paths and projects point at real topics and labs.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'data', 'topics');
const ORDER = ['devops-basics', 'linux', 'git-github', 'python', 'cloud-fundamentals', 'aws', 'gcp', 'docker', 'kubernetes', 'jenkins', 'terraform', 'ansible', 'prometheus', 'grafana', 'kafka', 'nexus', 'jfrog', 'jira'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
const topics = files.map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
topics.sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99));

const strip = s => String(s || '').replace(/[`*#>]/g, '').replace(/\s+/g, ' ').trim();
const catalog = [];
const search = [];
const labIds = new Set();
const errors = [];

for (const t of topics) {
  const count = arr => Object.fromEntries(LEVELS.map(L => [L, (t[arr] || []).filter(x => x.level === L).length]));
  const lessonIds = Object.fromEntries(LEVELS.map(L => [L, t.lessons.filter(x => x.level === L).map(x => x.id)]));
  const roleLessons = {};
  for (const l of t.lessons) for (const r of l.roles || []) for (const L of [l.level]) {
    roleLessons[r] ??= { beginner: [], intermediate: [], advanced: [] };
    roleLessons[r][L].push(l.id);
  }
  catalog.push({
    id: t.id, name: t.name, icon: t.icon, group: t.group, prereqs: t.prereqs,
    summary: t.summary, whyJobs: t.whyJobs,
    counts: { lessons: count('lessons'), labs: count('labs'), quiz: count('quiz'), interview: count('interview') },
    lessonIds, roleLessons: Object.keys(roleLessons).length ? roleLessons : undefined,
    labIds: t.labs.map(l => l.id),
    hasRoles: t.lessons.some(l => l.roles),
  });
  for (const l of t.lessons) search.push({ k: 'lesson', t: t.id, id: l.id, lv: l.level, en: l.title.en, te: l.title.te, x: strip(l.body.en).slice(0, 400) });
  for (const l of t.labs) { labIds.add(l.id); search.push({ k: 'lab', t: t.id, id: l.id, lv: l.level, en: l.title.en, te: l.title.te, x: strip(l.goal.en) }); }
  for (const q of t.interview) search.push({ k: 'interview', t: t.id, id: q.id, lv: q.level, en: q.q.en, te: q.q.te });
  for (const q of t.quiz) search.push({ k: 'quiz', t: t.id, id: q.id, lv: q.level, en: q.q.en, te: q.q.te });
  for (const c of t.cheatsheet) search.push({ k: 'cheat', t: t.id, id: c.cmd, en: c.cmd, te: c.desc.te, x: c.desc.en });
  for (const p of t.prereqs) if (!ORDER.includes(p)) errors.push(`${t.id}: unknown prereq ${p}`);
}

const vids = JSON.parse(fs.readFileSync(path.join(root, 'data', 'videos.json'), 'utf8'));
for (const [tid, list] of Object.entries(vids)) {
  if (!topics.some(t => t.id === tid)) errors.push(`videos: unknown topic ${tid}`);
  for (const v of list) {
    if (!['video', 'playlist'].includes(v.type)) errors.push(`videos ${tid}: bad type ${v.type}`);
    if (v.type === 'video' && !/^[A-Za-z0-9_-]{11}$/.test(v.id)) errors.push(`videos ${tid}: bad id ${v.id}`);
    if (!v.note || !v.note.en || !/[\u0C00-\u0C7F]/.test(v.note.te || '')) errors.push(`videos ${tid} ${v.id}: note needs en and Telugu`);
    search.push({ k: 'video', t: tid, id: v.id, lv: v.level, en: v.title, te: v.note.te, x: (v.channel || '') + ' ' + v.note.en });
  }
}
const ids = new Set(topics.map(t => t.id));
const paths = JSON.parse(fs.readFileSync(path.join(root, 'data', 'paths.json'), 'utf8'));
for (const p of paths) for (const s of p.stages) for (const st of s.steps) {
  if (!ids.has(st.topic)) errors.push(`path ${p.id}: unknown topic ${st.topic}`);
  if (!LEVELS.includes(st.level)) errors.push(`path ${p.id}: bad level ${st.level}`);
}
const projects = JSON.parse(fs.readFileSync(path.join(root, 'data', 'projects.json'), 'utf8'));
for (const p of projects) {
  for (const s of p.skills) if (!ids.has(s)) errors.push(`project ${p.id}: unknown skill ${s}`);
  for (const l of p.labs) if (!labIds.has(l)) errors.push(`project ${p.id}: unknown lab ${l}`);
}

fs.writeFileSync(path.join(root, 'data', 'catalog.json'), JSON.stringify(catalog));
fs.writeFileSync(path.join(root, 'data', 'search.json'), JSON.stringify(search));
const tot = k => topics.reduce((n, t) => n + t[k].length, 0);
console.log(`topics ${topics.length}, lessons ${tot('lessons')}, labs ${tot('labs')}, quiz ${tot('quiz')}, interview ${tot('interview')}, cheats ${tot('cheatsheet')}, resources ${tot('resources')}, search entries ${search.length}`);
if (errors.length) { console.log(errors.join('\n')); process.exit(1); }
