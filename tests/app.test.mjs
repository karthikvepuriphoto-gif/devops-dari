// Headless test of DevOps Dari using jsdom. Usage: npm install && npm test
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2]);
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<script type="module"[^>]*><\/script>/, '');
const dom = new JSDOM(html, { url: 'https://example.test/devops-dari/', pretendToBeVisual: true });
const w = dom.window;
const errors = [];
w.console.error = (...a) => errors.push(a.join(' '));
for (const k of ['window', 'document', 'location', 'history', 'localStorage', 'navigator', 'HTMLElement', 'Node', 'FormData', 'URLSearchParams', 'Blob', 'FileReader', 'CustomEvent', 'Event']) {
  try { globalThis[k] = w[k]; } catch { Object.defineProperty(globalThis, k, { value: w[k], configurable: true }); }
}
globalThis.alert = m => errors.push('alert: ' + m);
w.alert = globalThis.alert;
globalThis.confirm = () => true; w.confirm = () => true;
globalThis.scrollTo = () => {}; w.scrollTo = () => {};
w.HTMLElement.prototype.scrollIntoView = function () {};
let fetchCount = 0;
globalThis.fetch = async url => {
  fetchCount++;
  const p = path.join(ROOT, String(url).replace(/^https?:\/\/[^/]+\/devops-dari\//, ''));
  if (!fs.existsSync(p)) return { ok: false, status: 404, json: async () => { throw new Error('404'); } };
  const txt = fs.readFileSync(p, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(txt) };
};
Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async () => {} } });

const tick = (ms = 15) => new Promise(r => setTimeout(r, ms));
const app = () => w.document.getElementById('app');
async function nav(h) { w.location.hash = h; w.dispatchEvent(new w.HashChangeEvent('hashchange')); await tick(25); }
async function settle() { await tick(25); }
const fail = [];
function check(cond, msg) { if (!cond) fail.push(msg); }
function badRender(where) {
  const h = app().innerHTML;
  if (h.includes('⚠️') && h.includes('class="card err"')) fail.push(`${where}: error card: ${app().textContent.slice(0, 200)}`);
  if (/undefined|\[object Object\]|NaN/.test(app().textContent)) fail.push(`${where}: suspicious text: ${(app().textContent.match(/.{0,60}(undefined|\[object Object\]|NaN).{0,40}/) || [''])[0]}`);
  if (/```|\*\*[^*\s][^*]*\*\*/.test(app().textContent)) fail.push(`${where}: raw markdown left: ${(app().textContent.match(/.{0,40}(```|\*\*).{0,40}/) || [''])[0]}`);
}

await import(path.join(ROOT, 'js/app.js'));
await settle();
check(w.location.hash === '#/welcome', 'first visit should go to welcome, got ' + w.location.hash);
badRender('welcome');
// onboarding: pick an option, then Next
async function wizardPick(v) {
  const input = app().querySelector(`input[name=v][value="${v}"]`);
  check(input, 'wizard option ' + v);
  input.checked = true; input.dispatchEvent(new w.Event('change', { bubbles: true }));
  check(input.closest('.rcard').classList.contains('on'), 'picked card highlighted ' + v);
  const nb = app().querySelector('.wnext');
  check(!nb.disabled, 'Next enabled after pick ' + v);
  app().querySelector('#welcomeform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await settle();
}
check(w.document.body.classList.contains('wizard'), 'wizard hides chrome');
check(app().querySelectorAll('.rcard').length === 3, 'three language cards');
await wizardPick('te');
check(w.location.hash.startsWith('#/welcome?s=level'), 'after lang -> level step');
await wizardPick('beginner');
check(app().querySelectorAll('.rcard').length === 9, 'nine paths offered');
check(app().querySelector('.wnext').disabled, 'Next disabled before picking a path');
await wizardPick('devops');
check(w.location.hash === '#/path/devops', 'path chosen -> path page');
badRender('path devops');
await nav('#/'); badRender('home');
check(app().textContent.includes('కొనసాగించండి'), 'home shows Continue in Telugu');

const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/catalog.json')));
const paths = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/paths.json')));
for (const p of paths) { await nav('#/path/' + p.id); badRender('path ' + p.id); }

let pages = 0;
for (const lang of ['te', 'en', 'both']) {
  w.document.querySelector(`[data-lang=${lang}]`).click(); await settle();
  for (const c of cat) {
    const t = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics', c.id + '.json')));
    for (const tab of ['learn', 'practice', 'quiz', 'interview', 'cheats', 'resources']) {
      await nav(`#/topic/${c.id}/${tab}?level=all&role=all`); badRender(`${lang} ${c.id} ${tab}`); pages++;
    }
    check(app().querySelectorAll('a.res').length === t.resources.length, `${c.id} resources count`);
    if (lang !== 'te') continue; // full content pass in Telugu + spot check others below
    for (const l of t.lessons) { await nav(`#/topic/${c.id}/lesson/${l.id}`); badRender(`${lang} lesson ${l.id}`); pages++; check(app().querySelector('.prose').textContent.length > 200, `lesson ${l.id} body short`); }
    for (const l of t.labs) { await nav(`#/topic/${c.id}/lab/${l.id}`); badRender(`${lang} lab ${l.id}`); pages++; check(app().querySelectorAll('.labsteps li').length === l.steps.length, `lab ${l.id} steps`); }
  }
}
// both-language lesson spot check
await nav(`#/topic/docker/lesson/${JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics/docker.json'))).lessons[0].id}`);
check(app().querySelector('.both'), 'both mode shows two columns');
w.document.querySelector('[data-lang=te]').click(); await settle();

// learn filters
await nav('#/topic/jira/learn?level=beginner&role=admin');
const jira = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics/jira.json')));
check(app().querySelectorAll('.lesson-row').length === jira.lessons.filter(l => l.level === 'beginner' && l.roles.includes('admin')).length, 'jira beginner admin filter');
await nav('#/topic/jira/learn?level=all&role=all');

// lesson done + next
const dl = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics/linux.json'))).lessons;
await nav(`#/topic/linux/lesson/${dl[0].id}`);
app().querySelector('[data-act=done]').click(); await settle();
check(JSON.parse(w.localStorage.getItem('devops-dari.v1')).done[dl[0].id], 'mark done saved');

// lab step tick
await nav('#/topic/docker/lab/docker-lab1');
const cb = app().querySelector('input[data-act=labstep]'); cb.checked = true; cb.dispatchEvent(new w.Event('change', { bubbles: true }));
check(JSON.parse(w.localStorage.getItem('devops-dari.v1')).labSteps['docker-lab1'][0] === true, 'lab step saved');

// full quiz on every topic, answering correctly
let answered = 0;
for (const c of cat) {
  const t = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics', c.id + '.json')));
  await nav(`#/quiz?topics=${c.id}&level=all&n=999&auto=1`);
  check(w.location.hash === '#/quiz/run', 'auto quiz replaced hash');
  for (let i = 0; i < t.quiz.length; i++) {
    const head = app().querySelector('.qtext');
    if (!head) { fail.push(`${c.id} quiz stopped at ${i}`); break; }
    const qtxt = head.textContent;
    const norm = z => z.replace(/`|\*\*/g, '').replace(/\s+/g, ' ').trim();
    const q = t.quiz.find(x => norm(qtxt) === norm(x.q.te)) || t.quiz.find(x => norm(qtxt).includes(norm(x.q.te)));
    if (!q) { fail.push(`${c.id}: could not match question ${qtxt.slice(0, 60)}`); break; }
    if (q.type === 'mcq') {
      const btns = [...app().querySelectorAll('[data-act=sel]')];
      check(app().querySelector('[data-act=qcheck]').disabled, 'Check disabled before choosing');
      btns.find(b => +b.dataset.v === q.answer).click();
      check(!app().querySelector('[data-act=qcheck]').disabled, 'Check enabled after choosing');
      app().querySelector('[data-act=qcheck]').click();
    } else {
      app().querySelector('#cmdin').value = '  ' + q.accept[q.accept.length - 1] + '  ';
      app().querySelector('#cmdform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    }
    await settle();
    const fb = app().querySelector('.feedback');
    if (!fb || !fb.classList.contains('ok')) fail.push(`${c.id} ${q.id}: correct answer not accepted`);
    answered++;
    app().querySelector('[data-act=qnext]').click(); await settle();
  }
  check(app().textContent.includes('100%'), `${c.id} quiz summary 100%`);
  badRender(`${c.id} quiz summary`);
}
// wrong answers flow
await nav('#/quiz?topics=linux&level=beginner&n=3&auto=1');
for (let i = 0; i < 3; i++) {
  const pick = app().querySelector('[data-act=sel]');
  if (pick) { // click a wrong option
    const all = [...app().querySelectorAll('[data-act=sel]')];
    const t = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics/linux.json')));
    const q = t.quiz.find(x => app().querySelector('.qtext').textContent.includes(x.q.te.replace(/`|\*\*/g, '').slice(0, 25)));
    all.find(b => +b.dataset.v !== q.answer).click();
    app().querySelector('[data-act=qcheck]').click();
  } else {
    app().querySelector('#cmdin').value = 'wrong command';
    app().querySelector('#cmdform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  }
  await settle();
  check(app().querySelector('.feedback.bad'), 'wrong answer marked wrong');
  app().querySelector('[data-act=qnext]').click(); await settle();
}
check(app().textContent.includes('0/3'), 'wrong quiz summary 0/3');
check(Object.keys(JSON.parse(w.localStorage.getItem('devops-dari.v1')).wrong).length === 3, 'three wrong saved');
app().querySelector('[data-act=quizwrongnow]').click(); await settle();
check(app().querySelector('.qtext'), 'review-wrong quiz starts');

// quiz setup form
await nav('#/quiz'); badRender('quiz setup');
app().querySelector('#quizform').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await tick(60);
check(w.location.hash === '#/quiz/run' && app().querySelector('.qtext'), 'quiz form starts quiz');

// interview
await nav('#/interview'); badRender('interview setup');
await nav('#/interview?topics=kubernetes,docker&level=all&n=5&auto=1');
for (let i = 0; i < 5; i++) {
  app().querySelector('[data-act=ivshow]').click(); await settle();
  check(app().querySelector('.answer').textContent.length > 50, 'interview answer shown');
  app().querySelector(`[data-act=ivnext][data-v=${i % 2 ? 'known' : 'again'}]`).click(); await settle();
}
badRender('interview summary');
await nav('#/interview'); check(app().querySelector('[data-act=ivagain]'), 'again button on interview page');

// projects
const projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/projects.json')));
await nav('#/projects'); badRender('projects');
for (const p of projects) { await nav('#/project/' + p.id); badRender('project ' + p.id); check(app().querySelectorAll('ol.psteps li').length === p.steps.length, 'project steps ' + p.id); }

// search
for (const q of ['docker', 'CrashLoopBackOff', 'కమాండ్', 'JQL', 'chmod', 'terraform state']) { await nav('#/search?q=' + encodeURIComponent(q)); badRender('search ' + q); }
await nav('#/search?q=chmod'); check(app().querySelectorAll('.sres').length > 2, 'search finds chmod');
await nav('#/search?q=CrashLoopBackOff'); check(app().querySelectorAll('.sres').length > 0, 'search finds CrashLoopBackOff');
const ivlink = [...app().querySelectorAll('.sres')].find(a => a.getAttribute('href').includes('open='));
if (ivlink) { await nav(ivlink.getAttribute('href')); badRender('search -> interview'); }

// progress, about, topics
for (const h of ['#/progress', '#/about', '#/topics', '#/paths']) { await nav(h); badRender(h); }

// video library
const vids = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/videos.json')));
const vtotal = Object.values(vids).reduce((n, a) => n + a.length, 0);
w.document.querySelector('[data-lang=te]').click(); await settle();
await nav('#/videos'); badRender('videos');
app().querySelector('[data-act=vlang][data-v=all]').click(); await settle();
check(app().querySelectorAll('.vcard').length === vtotal, `video library shows all ${vtotal}: ${app().querySelectorAll('.vcard').length}`);
app().querySelector('[data-act=vlang][data-v=te]').click(); await settle();
check(app().querySelectorAll('.vcard').length === Object.values(vids).flat().filter(v => v.lang === 'te').length, 'telugu filter');
app().querySelector('[data-act=vlang][data-v=all]').click(); await settle();
for (const c of cat) { await nav(`#/topic/${c.id}/videos`); badRender('videos tab ' + c.id); check(app().querySelectorAll('.vcard').length === (vids[c.id] || []).filter(v => !v.roles || true).length, 'videos tab count ' + c.id); }
await nav('#/topic/docker/videos');
check(app().querySelector('.howto') && app().querySelector('.howto').textContent.includes('Auto-translate'), 'how-to for Telugu subtitles shown');
check(app().querySelectorAll('.vlang.te').length === vids.docker.filter(v => v.lang === 'te').length, 'telugu videos labelled');
check([...app().querySelectorAll('.vcard')].filter(c => c.querySelector('.vlang.en')).every(c => c.querySelector('a[href*="open=v-"]')), 'english videos point to a telugu video on docker');
const notes = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/video-notes.json')));
const dgs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/diagrams.json')));
check(app().querySelectorAll('.diagram img').length === dgs.docker.length, 'docker diagrams shown');
check(dgs.docker.every(d => fs.existsSync(path.join(ROOT, d.file))), 'diagram files exist');
check(app().querySelectorAll('.vnotes').length === vids.docker.filter(v => notes[v.id] && notes[v.id].points.length).length, 'notes per docker video');
const seek = app().querySelector('[data-act=vseek]');
check(seek, 'outline seek buttons present');
if (seek) { const tt = seek.dataset.t; seek.click(); await settle(); const f = seek.closest('.vcard').querySelector('iframe'); check(f && (tt === '0' || f.src.includes('start=' + tt)) && f.src.includes('autoplay=1'), 'seek loads player at time'); }
await nav('#/topic/docker/learn'); check(app().querySelectorAll('.diagram').length === dgs.docker.length, 'diagrams on learn tab');
await nav('#/topic/gcp/videos'); check(app().textContent.includes('ఇంకా Telugu video దొరకలేదు'), 'gcp says no telugu video yet');
await nav('#/topic/docker/videos');
app().querySelector('[data-act=vplay]').click(); await settle();
let fr = app().querySelector('.vframe iframe');
check(fr && fr.src.includes('youtube-nocookie.com/embed/') && fr.src.includes('cc_lang_pref=te') && fr.src.includes('cc_load_policy=1'), 'play embeds with Telugu subtitles: ' + (fr && fr.src));
check(fr && fr.getAttribute('referrerpolicy') === 'strict-origin-when-cross-origin', 'iframe sends referrer');
app().querySelector('[data-act=vcap][data-v=en]').click(); await settle();
fr = app().querySelector('.vframe iframe');
check(fr && fr.src.includes('cc_lang_pref=en'), 'switch subtitles to English reloads player');
app().querySelector('[data-act=vcap][data-v=off]').click(); await settle();
fr = app().querySelector('.vframe iframe');
check(fr && !fr.src.includes('cc_load_policy'), 'subtitles off');
await nav('#/search?q=freeCodeCamp'); check([...app().querySelectorAll('.sres')].some(a => a.getAttribute('href').endsWith('/videos')), 'search finds videos');
// menu labels follow one language
const navText = () => [...w.document.querySelectorAll('.nav.bottom small')].map(x => x.textContent).join('|');
w.document.querySelector('[data-lang=te]').click(); await settle();
check(navText() === 'హోమ్|దారులు|అంశాలు|క్విజ్|ఇంటర్వ్యూ|ప్రగతి', 'telugu menu: ' + navText());
w.document.querySelector('[data-lang=both]').click(); await settle();
check(w.document.querySelectorAll('.nav.bottom .nav-te').length === 6 && w.document.querySelectorAll('.nav.bottom .nav-en').length === 6, 'both menu shows en + te for all items');
// english UI spot check
w.document.querySelector('[data-lang=en]').click(); await settle();
await nav('#/'); check(app().textContent.includes('Continue'), 'english home');

// Jotform feedback links: header, footer, and lesson/lab/quiz views
const FEEDBACK = 'https://form.jotform.com/263523857955067';
const chromeFeedback = () => [...w.document.querySelectorAll(`header a[href="${FEEDBACK}"], footer a[href="${FEEDBACK}"]`)];
check(chromeFeedback().length === 2, 'header and footer each have a feedback link');
for (const a of chromeFeedback()) {
  check(a.getAttribute('target') === '_blank', 'feedback opens in a new tab');
  const rel = a.getAttribute('rel') || '';
  check(rel.includes('noopener') && rel.includes('noreferrer'), 'feedback rel is noopener noreferrer');
}
w.document.querySelector('[data-lang=te]').click(); await settle();
check(w.document.querySelector('.foot [data-navlabel=feedback]').textContent.includes('అభిప్రాయం'), 'telugu footer feedback');
check(w.document.querySelector('.top-feedback').textContent.includes('అభిప్రాయం'), 'telugu header feedback');
w.document.querySelector('[data-lang=en]').click(); await settle();
check(w.document.querySelector('.foot [data-navlabel=feedback]').textContent.trim() === 'Feedback', 'english footer feedback');
check(w.document.querySelector('.top-feedback').getAttribute('aria-label') === 'Feedback', 'english feedback aria-label');
w.document.querySelector('[data-lang=both]').click(); await settle();
check(w.document.querySelector('.foot [data-navlabel=feedback] .nav-en') && w.document.querySelector('.foot [data-navlabel=feedback] .nav-te'), 'both-mode footer feedback shows en + te');
check(w.document.querySelector('.top-feedback .nav-en') && w.document.querySelector('.top-feedback .nav-te'), 'both-mode header feedback shows en + te');
await nav(`#/topic/linux/lesson/${dl[0].id}`);
check(app().querySelector(`.give-feedback a[href="${FEEDBACK}"][target="_blank"]`), 'lesson has give-feedback link');
await nav('#/topic/docker/lab/docker-lab1');
check(app().querySelector(`.give-feedback a[href="${FEEDBACK}"]`), 'lab has give-feedback link');
await nav('#/quiz?topics=linux&level=beginner&n=1&auto=1');
check(app().querySelector(`.give-feedback a[href="${FEEDBACK}"]`), 'quiz has give-feedback link');
w.document.querySelector('[data-lang=te]').click(); await settle();

console.log(`pages rendered: ${pages}, quiz answers: ${answered}, fetches: ${fetchCount}`);
console.log(errors.length ? 'console errors:\n' + errors.slice(0, 20).join('\n') : 'no console errors');
console.log(fail.length ? `FAILURES (${fail.length}):\n` + fail.slice(0, 60).join('\n') : 'ALL CHECKS PASSED');
process.exit(fail.length || errors.length ? 1 : 0);
