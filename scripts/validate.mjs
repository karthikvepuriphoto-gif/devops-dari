#!/usr/bin/env node
// Checks topic JSON files against CONTENT_SCHEMA.md.
// Usage: node scripts/validate.mjs [path/to/topic.json ...]   (no args = all in data/topics)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'data', 'topics');
const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => path.join(dir, f));

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const GROUPS = ['foundations', 'cloud', 'code', 'cicd', 'containers', 'iac', 'monitoring', 'streaming', 'artifacts', 'agile'];
const KINDS = ['docs', 'course', 'video', 'playground', 'book', 'repo', 'cert'];
const TELUGU = /[\u0C00-\u0C7F]/;
let totalErrors = 0;

for (const file of files) {
  const errs = [];
  const warn = [];
  let t;
  try { t = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { console.log(`✗ ${file}: invalid JSON: ${e.message}`); totalErrors++; continue; }
  const ids = new Set();
  const bi = (v, where, needTelugu = true) => {
    if (!v || typeof v !== 'object') return errs.push(`${where}: missing bilingual object`);
    if (typeof v.en !== 'string' || !v.en.trim()) errs.push(`${where}.en empty`);
    if (typeof v.te !== 'string' || !v.te.trim()) errs.push(`${where}.te empty`);
    else if (needTelugu && !TELUGU.test(v.te)) errs.push(`${where}.te has no Telugu script`);
  };
  const item = (x, where, kind) => {
    if (!x.id) errs.push(`${where}: no id`);
    else if (ids.has(x.id)) errs.push(`${where}: duplicate id ${x.id}`);
    else ids.add(x.id);
    if (!LEVELS.includes(x.level)) errs.push(`${where} (${x.id}): bad level ${x.level}`);
  };
  const base = path.basename(file, '.json');
  if (t.id !== base) errs.push(`id "${t.id}" != file name "${base}"`);
  if (!t.name) errs.push('name missing');
  if (!t.icon) errs.push('icon missing');
  if (!GROUPS.includes(t.group)) errs.push(`bad group ${t.group}`);
  bi(t.summary, 'summary'); bi(t.whyJobs, 'whyJobs');
  if (!Array.isArray(t.prereqs)) errs.push('prereqs not array');

  const perLevel = (arr, name, min) => {
    if (!Array.isArray(arr)) { errs.push(`${name} not array`); return; }
    for (const L of LEVELS) {
      const n = arr.filter(x => x.level === L).length;
      if (n < min) errs.push(`${name}: only ${n} ${L} (need ${min})`);
    }
  };
  perLevel(t.lessons, 'lessons', 3);
  (t.lessons || []).forEach((x, i) => {
    const w = `lessons[${i}]`; item(x, w); bi(x.title, w + '.title'); bi(x.body, w + '.body');
    if (x.body && x.body.en && x.body.en.split(/\s+/).length < 80) warn.push(`${w} (${x.id}) body.en is short`);
  });
  if (!Array.isArray(t.labs) || t.labs.length < 4) errs.push('labs: need at least 4');
  perLevel(t.labs, 'labs', 1);
  (t.labs || []).forEach((x, i) => {
    const w = `labs[${i}]`; item(x, w); bi(x.title, w + '.title'); bi(x.goal, w + '.goal'); bi(x.where, w + '.where'); bi(x.check, w + '.check');
    if (!Array.isArray(x.steps) || x.steps.length < 2) errs.push(`${w}: need steps`);
    (x.steps || []).forEach((s, j) => { bi(s.text, `${w}.steps[${j}].text`); if (s.cmd != null && typeof s.cmd !== 'string') errs.push(`${w}.steps[${j}].cmd not string`); });
  });
  perLevel(t.quiz, 'quiz', 6);
  let cmdCount = 0;
  (t.quiz || []).forEach((x, i) => {
    const w = `quiz[${i}]`; item(x, w); bi(x.q, w + '.q'); bi(x.explain, w + '.explain');
    if (x.type === 'mcq') {
      if (!Array.isArray(x.options) || x.options.length < 3 || x.options.length > 4) errs.push(`${w}: need 3-4 options`);
      (x.options || []).forEach((o, j) => bi(o, `${w}.options[${j}]`, false));
      if (!Number.isInteger(x.answer) || x.answer < 0 || x.answer >= (x.options || []).length) errs.push(`${w}: bad answer index`);
    } else if (x.type === 'cmd') {
      cmdCount++;
      if (!Array.isArray(x.accept) || !x.accept.length || x.accept.some(a => typeof a !== 'string' || !a.trim())) errs.push(`${w}: bad accept`);
    } else errs.push(`${w}: bad type ${x.type}`);
  });
  if (cmdCount < 4) warn.push(`only ${cmdCount} cmd quiz questions`);
  // answer position spread
  const mcqs = (t.quiz || []).filter(x => x.type === 'mcq');
  if (mcqs.length >= 8) {
    const counts = [0, 0, 0, 0]; mcqs.forEach(x => counts[x.answer]++);
    if (Math.max(...counts) > mcqs.length * 0.5) warn.push(`answers bunched on one position: ${counts}`);
  }
  perLevel(t.interview, 'interview', 6);
  (t.interview || []).forEach((x, i) => { const w = `interview[${i}]`; item(x, w); bi(x.q, w + '.q'); bi(x.a, w + '.a'); });
  if (!Array.isArray(t.cheatsheet) || t.cheatsheet.length < 10) errs.push('cheatsheet: need at least 10');
  (t.cheatsheet || []).forEach((x, i) => { if (!x.cmd) errs.push(`cheatsheet[${i}] no cmd`); bi(x.desc, `cheatsheet[${i}].desc`); });
  if (!Array.isArray(t.resources) || t.resources.length < 6) errs.push('resources: need at least 6');
  (t.resources || []).forEach((x, i) => {
    const w = `resources[${i}]`;
    if (!x.title) errs.push(`${w} no title`);
    if (!/^https:\/\/[^\s]+$/.test(x.url || '')) errs.push(`${w} bad url ${x.url}`);
    if (!KINDS.includes(x.kind)) errs.push(`${w} bad kind ${x.kind}`);
    if (!LEVELS.includes(x.level)) errs.push(`${w} bad level`);
    if (!['en', 'te'].includes(x.lang)) errs.push(`${w} bad lang`);
    bi(x.note, w + '.note');
  });
  if (!Array.isArray(t.credits)) errs.push('credits not array');
  // no raw HTML in prose
  const raw = JSON.stringify(t);
  if (/<\s*(script|div|span|a |br|p>|img)/i.test(raw)) warn.push('contains HTML-looking text');

  const c = k => (t[k] || []).length;
  const status = errs.length ? '✗' : '✓';
  console.log(`${status} ${t.id}: lessons ${c('lessons')}, labs ${c('labs')}, quiz ${c('quiz')} (${cmdCount} cmd), interview ${c('interview')}, cheats ${c('cheatsheet')}, resources ${c('resources')}`);
  errs.slice(0, 40).forEach(e => console.log('   error: ' + e));
  if (errs.length > 40) console.log(`   ... ${errs.length - 40} more errors`);
  warn.forEach(e => console.log('   warn: ' + e));
  totalErrors += errs.length;
}
process.exit(totalErrors ? 1 : 0);
