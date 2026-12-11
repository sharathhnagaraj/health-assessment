// Interactive health assessment (Digi MER), 16 questions for a whole policy. The presenter asks each question aloud in
// the chosen language; the customer taps YES or NO for everyone in the policy; a YES asks who it is for and opens that
// question's follow-up (reflexive) questions for each member picked. Then: review by member, the declaration, a
// transcript per member (print / PDF, download), and a "what happens next" guide. Nothing leaves this device unless
// it is exported.
(function () {
  const D = window.QDATA, S = window.Stage, BM = window.BodyMap;
  const STORE = 'abhi.health.v3', TIPS_PREF = 'abhi.health.tips';
  const { clamp, ease } = S;
  const now = () => performance.now() / 1000;
  const later = (sec, fn) => setTimeout(fn, sec * 1000);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TOTAL_Q = D.items.filter((it) => it.num).length;

  // ---------- language ----------
  let lang = 'en';
  function T(en, vars) {
    let s = (D.tr[en] && D.tr[en][lang]) || en;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }
  const L = (x) => (x && typeof x === 'object' ? (x[lang] ?? x.en) : x);
  const EN = (x) => (x && typeof x === 'object' ? x.en : x);
  const loc = (it) => ({ ...it, chip: L(it.chip), title: L(it.title),
    segs: it.segs.map((s) => ({ ...s, tags: s.tags.map(L), icons: s.icons.map(([id, l]) => [id, L(l)]) })) });

  // Phones (and narrow windows) get the phone layout; ?mobile / ?desktop force one or the other.
  const q = location.search;
  const MOBILE = /[?&]mobile\b/.test(q) || (!/[?&]desktop\b/.test(q)
    && (innerWidth < 900 || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700)));
  const root = document.getElementById('stage');
  const $ = S.mount(root, { layout: MOBILE ? 'mobile' : 'app', extra: document.getElementById('appExtra').innerHTML, title: D.title });
  const voice = document.getElementById('voice');
  const content = $('content');
  S.bounce = false;   // pictures grow to their size without overshooting past the card's edge (the videos keep the bounce)
  const viewport = document.getElementById('viewport');
  document.documentElement.classList.toggle('mobile', MOBILE);

  if (MOBILE) {
    // Same elements as the desktop screen, moved to where they belong on a phone.
    $('tbTools').append($('bTips'), $('pLang'));   // no help button on phones
    S.rise = 5;   // words in the card rise only a little as they appear, so they never touch the line below
    BM.tight = true;   // the body figure fills its tile
    $('mBar').append($('progress'));
    $('mBar').append($('whoCard'));   // the names: under the question number, at the top
    $('mBar').append($('tip'));
    $('mScene').append($('react'));
    root.querySelector('#setup .sOpts').after(root.querySelector('#side .badge'));
    $('mMain').append($('det'), $('setup'), $('review'), $('declare'), $('final'));
    $('bReplay').textContent = '⟲'; delete $('bReplay').dataset.t;
    $('presenter').setAttribute('preserveAspectRatio', 'xMidYMax meet');
    addEventListener('focusin', (e) => { if (typingIn(e.target)) setTimeout(() => { fit(); e.target.scrollIntoView({ block: 'nearest' }); }, 350); });
    addEventListener('focusout', () => setTimeout(fit, 100));
    // Only the middle area scrolls; if the browser shifts the screen itself (older phones), put it back.
    [root, viewport].forEach((el) => el.addEventListener('scroll', () => {
      if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; }
    }));
    new ResizeObserver(() => { if (run && content.style.height && content.style.height !== 'auto') content.style.height = 'auto'; }).observe($('panel'));
  }

  // Desktop: scale the 1920 x 1080 screen to the window. Phone: fill the visible area, which shrinks while the
  // keyboard is open (visualViewport), so the answer panel stays just above the keyboard.
  let appH = innerHeight, fullH = 0, fullW = 0, sceneSmall = false, lastAppH = 0;
  const typingIn = (el) => el && ((el.tagName === 'INPUT' && !['checkbox', 'file', 'button', 'radio'].includes(el.type)) || el.tagName === 'TEXTAREA');
  // Sideways = how the phone is held, not the shape of the visible area: an open keyboard makes a phone held upright
  // look wide and short, and it must keep the upright layout.
  const held = () => (screen.orientation && screen.orientation.type) ? screen.orientation.type.startsWith('landscape')
    : typeof window.orientation === 'number' ? Math.abs(window.orientation) === 90 : innerWidth > innerHeight;
  const landscape = () => root.classList.contains('land');
  function sceneH() {
    if (root.classList.contains('det')) return root.classList.contains('kb') ? 72 : Math.round(clamp(appH - 640, 80, 130));   // details open: a slim strip, the boxes get the room
    if (sceneSmall) return 96;
    const [off, max] = landscape() ? [240, 200] : root.classList.contains('ov') ? [560, 170] : [520, 240];
    return Math.round(clamp(appH - off, 96, max));
  }
  function setScene(h) {
    $('mScene').style.height = h + 'px';
    root.style.setProperty('--sceneH', h + 'px');
    const vb = h < 150 ? '30 20 620 560' : '-20 -30 720 700';
    if ($('presenter').getAttribute('viewBox') !== vb) $('presenter').setAttribute('viewBox', vb);
  }
  function fit() {
    if (MOBILE) {
      const vv = window.visualViewport;
      appH = vv ? vv.height : innerHeight;
      viewport.style.height = appH + 'px';
      viewport.style.top = (vv ? vv.offsetTop : 0) + 'px';
      document.documentElement.style.setProperty('--appH', appH + 'px');
      if (innerWidth !== fullW) { fullW = innerWidth; fullH = 0; }   // turned the phone: start again
      fullH = Math.max(fullH, appH);
      const kb = appH < fullH - 120 && typingIn(document.activeElement);
      root.classList.toggle('kb', kb);
      root.classList.toggle('land', held() && innerWidth > innerHeight && innerHeight <= 520 && !kb);
      setScene(sceneH());
      if (run && content.style.height && content.style.height !== 'auto') content.style.height = 'auto';
      // the keyboard opened or closed while typing a detail: keep that box in view once the screen has settled
      const el = document.activeElement;
      if (appH !== lastAppH && typingIn(el) && $('det').contains(el)) requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
      lastAppH = appH;
      return;
    }
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.transform = `scale(${s})`;
    root.style.left = (innerWidth - 1920 * s) / 2 + 'px';
    root.style.top = (innerHeight - 1080 * s) / 2 + 'px';
  }
  addEventListener('resize', fit);
  if (MOBILE && window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }

  // ---------- storage (best effort: the app works without it) ----------
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };
  let session = load(STORE) || { done: [], current: null };
  const save = () => store(STORE, session);
  let tipsOn = load(TIPS_PREF) !== 'off';
  // cur: { policy, members: [...], lang, pos, answers: { [qid]: { answer, who: [m], details: { [m]: { field: value } } } },
  //        measures: { [m]: { unit, cm, ft, in, kg } }, declared, tips, startedAt }
  let cur = null;

  const isQuestion = (it) => it.answer && it.answer.type !== 'none';
  const memberLabel = (m, i) => `${T('Member {n}', { n: m.no || i + 1 })} · ${m.name || '—'} (${T(m.relation)})`;
  const firstName = (m) => String(cur.members[m].name || '').trim().split(/\s+/)[0] || T('Member {n}', { n: cur.members[m].no || m + 1 });
  const ageOf = (dob) => { if (!dob) return ''; const d = new Date(dob), n = new Date(); let a = n.getFullYear() - d.getFullYear();
    if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
  // the person the question on screen is being answered for (an index into cur.members), and the one to open on Edit
  // curM: the person whose details are open (Q1: whose height and weight); picks: the people YES / NO applies to
  let curM = null, picks = [], editPerson = null;
  function eligible(it, m) {
    const only = it.answer && it.answer.only;
    if (only === 'female') return m.gender === 'Female';
    if (only === 'marriedWoman') return m.gender === 'Female' && m.marital === 'Married' && ['Self', 'Spouse'].includes(m.relation);
    return true;
  }
  const eligibleIdx = (it) => cur.members.map((m, i) => (eligible(it, m) ? i : -1)).filter((i) => i >= 0);
  let flow = [];
  function startPolicy(c) {
    cur = c;
    cur.tips = cur.tips || { shown: [], tried: 0, lastQ: null };
    cur.answers = cur.answers || {}; cur.measures = cur.measures || {};
    setLang(cur.lang || lang);
    flow = D.items.map((_, i) => i).filter((i) => !isQuestion(D.items[i]) || D.items[i].answer.type !== 'gate' || eligibleIdx(D.items[i]).length);
    session.current = cur; save();
    saveClips();
    mode = 'q';
    showOverlay(null);
    if (cur.pos >= flow.length) return showReview();
    play(D.items, flow[cur.pos]);
  }

  // Web app: ask the offline helper (sw.js) to save every voice clip of this language in the background.
  function saveClips() {
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!sw) return;
    const segs = [...D.items, ...D.explainer].flatMap((it) => it.segs).concat(Object.values(D.reactions));
    const clips = [...new Set(segs.map((s) => s.audio && (s.audio[lang] || s.audio.en)).filter(Boolean))];
    sw.postMessage({ clips: clips.map((u) => new URL(u, location.href).href) });
  }

  // ---------- playback ----------
  const poses = S.poseTrack();
  let run = null, token = 0, voiceOn = true, editing = false, mode = 'q';   // mode: 'q' questionnaire | 'why' explainer
  fit();

  function stopVoice() { voice.onended = null; voice.onerror = null; try { voice.pause(); } catch (e) { /* not playing */ } }

  function play(list, i) {
    const tok = ++token;
    stopVoice();
    const it = list[i];
    run = { list, i, it, t0: now(), segStarts: it.segs.map(() => Infinity), seg: -1, tok, speaking: false, done: false };
    if (cur && mode === 'q' && isQuestion(it)) {
      const el = people(it), ed = editing && el.includes(editPerson);
      if (it.answer.type === 'measures') {
        curM = ed ? editPerson : (el.find((m) => !measureOk(m)) ?? el[0] ?? null);
        picks = curM == null ? [] : [curM];
      } else {
        const open = el.filter((m) => !byOf(it, m));
        picks = ed ? [editPerson] : open.length ? open : el.slice();
        curM = ed ? (byOf(it, editPerson) === 'Yes' ? editPerson : null) : (el.find((m) => byOf(it, m) === 'Yes' && !formOk(it, m)) ?? null);
      }
    } else { curM = null; picks = []; }
    const fem = cur && cur.members.some((m) => m.gender === 'Female') && !cur.members.some((m) => m.gender === 'Male');
    const gender = it.gender === 'female' || fem ? 'female' : 'male';
    // the last question's follow-up details close first, so the question card is measured with the screen as it will be
    $('det').classList.remove('show'); root.classList.remove('det'); content.style.visibility = '';
    buildPanel(it);
    drawProgress();
    const build = () => { fitBubble(); run.ctx = S.buildContent({ ...loc(it), ask: askHTML() }, gender, MOBILE ? $('bodyTile') : null); };
    const over = () => { const col = content.querySelector('.textcol'); return col.scrollHeight > col.clientHeight + 1; };
    if (MOBILE) sceneSmall = false;
    build();
    if (MOBILE) {
      if (over()) { sceneSmall = true; build(); }
      if (over()) content.style.height = 'auto';
      $('mMain').scrollTop = 0;
    }
    run.body = S.bodyTrack();
    run.specs = S.bodySpecs(it);
    showDetails(it);
    later(it.pre, () => playSeg(0, tok));
  }

  function fitBubble() {
    if (!MOBILE) return;
    const h = sceneH();
    setScene(h);
    content.style.height = '0px';
    const main = $('mMain'), cs = getComputedStyle(main);
    const bub = $('mBubble'), bs = getComputedStyle(bub);
    const avail = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - h
      - bub.offsetHeight - parseFloat(bs.marginTop) - 2;
    content.style.height = Math.max(150, Math.floor(avail)) + 'px';
  }

  function playSeg(k, tok) {
    if (tok !== token) return;
    const s = run.it.segs[k];
    if (!s) return speechDone(tok);
    const t = now();
    run.seg = k; run.segStarts[k] = t - run.t0; run.speaking = true; run.segT = t;
    if (s.pose) poses.set(t, S.P[s.pose]);
    run.body.set(t - run.t0, BM.state(run.specs[k]));
    $('pCapText').textContent = L(s.say);
    $('pCap').classList.remove('react');
    let fired = false;
    const next = () => { if (fired || tok !== token) return; fired = true; run.speaking = false; later(s.gap, () => playSeg(k + 1, tok)); };
    if (voiceOn) {
      voice.src = L(s.audio);
      voice.onended = next;
      voice.onerror = () => later(L(s.dur), next);
      voice.play().catch(() => later(L(s.dur), next));
    } else {
      later(L(s.dur), next);
    }
  }

  function speechDone(tok) {
    if (tok !== token) return;
    run.done = true; run.speaking = false;
    if (isQuestion(run.it)) {
      poses.set(now(), S.P.clasp);
      chime();
    } else {
      poses.set(now(), S.P.rest);
      later(run.it.tail, () => { if (tok === token) advance(); });
    }
  }

  // Stop talking (the customer answered early) and show everything the question would have shown.
  function cutSpeech() {
    if (!run || run.done) return;
    token++; stopVoice();
    const tl = now() - run.t0;
    run.it.segs.forEach((s, k) => { if (run.segStarts[k] === Infinity) { run.segStarts[k] = tl; run.body.set(tl, BM.state(run.specs[k])); } });
    run.seg = run.it.segs.length - 1; run.speaking = false; run.done = true;
    poses.set(now(), S.P.clasp);
  }

  let actx = null;
  function chime() {
    if (!voiceOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      [[784, 0], [1175, 0.11]].forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.1, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5);
        o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + 0.55);
      });
    } catch (e) { /* no audio output */ }
  }

  function mouthNow() {
    if (reactVoice && !reactVoice.paused && reactKey) return L(D.reactions[reactKey].mouth)[Math.floor(reactVoice.currentTime * D.fps)] || 0;
    if (!run || !run.speaking || run.seg < 0) return 0;
    const s = run.it.segs[run.seg];
    const pos = voiceOn ? (voice.paused ? -1 : voice.currentTime) : now() - run.segT;
    return pos < 0 ? 0 : (L(s.mouth)[Math.floor(pos * D.fps)] || 0);
  }

  // ---------- navigation ----------
  function advance() {
    if (mode === 'why') {
      if (run.i + 1 < D.explainer.length) return play(D.explainer, run.i + 1);
      return endWhy();
    }
    if (!cur) return;
    const answered = run && isQuestion(run.it) ? run.it.num : null;
    if (editing && answered) { editing = false; return showReview(); }
    cur.pos++;
    save();
    if (cur.pos >= flow.length) return showReview();
    play(D.items, flow[cur.pos]);
    if (answered) maybeTip(answered);
  }
  function back() {
    if (mode === 'why' || !cur) return;
    let p = cur.pos - 1;
    while (p > 0 && !isQuestion(D.items[flow[p]])) p--;
    if (p < 0 || !isQuestion(D.items[flow[p]])) return;
    editing = false; cur.pos = p; save(); play(D.items, flow[p]);
  }
  function replay() { if (run) play(run.list, run.i); }
  function next() {
    if (!run) return;
    const it = run.it;
    if (isQuestion(it) && it.answer.type === 'measures' && !editing) {
      // height and weight are optional: Next goes to the next member still blank (forward only), then on
      const nx = nextMeasure();
      cutSpeech();
      return nx == null ? advance() : focusPerson(nx, true);
    }
    if (isQuestion(it)) {
      if (curM != null && !personDone(it, curM) && it.answer.type !== 'measures' && byOf(it, curM) === 'Yes') {
        markMissing(true);
        $('bNext').classList.remove('shake'); void $('bNext').offsetWidth; $('bNext').classList.add('shake');
        return;
      }
      if (!valid(it)) { cutSpeech(); return goOn(true); }
    }
    cutSpeech();
    advance();
  }

  // ---------- answers ----------
  const ans = (it) => cur.answers[it.id] || (cur.answers[it.id] = { answer: null, who: [], by: {}, details: {} });
  const filled = (v) => v != null && String(v).trim() !== '';
  const monthNow = () => new Date().toISOString().slice(0, 7);
  const today = () => new Date().toISOString().slice(0, 10);
  const opt = (x) => EN(x);   // answers are stored in English, whatever the language on screen

  // Is one follow-up field answered well enough? (only required fields and fields started need to be complete)
  function fieldOk(f, v, form) {
    if (f.showIf) {
      const [k, want] = Object.entries(f.showIf)[0];
      const dep = form[k];
      if (!(dep && dep.sel && dep.sel.includes(want))) return true;   // hidden: not asked
    }
    switch (f.type) {
      case 'pick': return !f.req || !!(v && ((v.sel && v.sel.length) || filled(v.other)));
      case 'choice': return !f.req || filled(v);
      case 'number': return f.req ? filled(v) && +v >= f.min && +v <= f.max : !filled(v) || (+v >= f.min && +v <= f.max);
      case 'duration': return !f.req || !!(v && +v.n > 0 && v.unit);
      case 'month': return f.req ? /^\d{4}-\d{2}$/.test(v || '') && v <= monthNow() : !filled(v) || /^\d{4}-\d{2}$/.test(v);
      case 'date': return f.req ? /^\d{4}-\d{2}-\d{2}$/.test(v || '') && (!f.future || v >= today()) : true;
      case 'text': return !f.req || filled(v);
      case 'multi': return !f.req || !!(v && v.sel && v.sel.length);
      case 'labs': return true;
      case 'yesno':
        if (!v || !v.v) return !f.req;
        if (v.v === 'No') return true;
        return f.pickFrom ? !!((v.sel && v.sel.length) || filled(v.details)) : filled(v.details);
      case 'habit': {
        if (!v) return true;
        const any = filled(v.qty) || filled(v.years) || filled(v.name);
        return !any || (+v.qty > 0 && +v.years > 0 && (!f.named || filled(v.name)));
      }
      default: return true;
    }
  }
  // More than one disease picked (Q2–Q13): the details that differ per disease get a section each; the rest are asked once.
  // Stored as details[m].per[disease][field]; with one disease they stay at details[m][field] as before.
  const PER_DISEASE = ['attacks', 'age', 'duration', 'lastConsult', 'meds', 'treatment', 'labs', 'complications'];
  const diseasesOf = (form) => { const v = form && form.name;
    return v && typeof v === 'object' ? [...(v.sel || []), ...(filled(v.other) ? ['__other'] : [])] : []; };
  const multiDisease = (it, form) => it.answer.form === 'std' && diseasesOf(form).length > 1;
  // keep the stored shape in step with the number of diseases picked; true when it changed
  function normPer(it, form) {
    if (it.answer.form !== 'std') return false;
    const ds = diseasesOf(form), was = !!form.per;
    if (ds.length > 1) {
      form.per = form.per || {};
      if (!was) {   // the details already given go with the first disease
        const first = {};
        PER_DISEASE.forEach((id) => { if (form[id] != null) { first[id] = form[id]; delete form[id]; } });
        form.per[ds[0]] = { ...first, ...(form.per[ds[0]] || {}) };
      }
      Object.keys(form.per).forEach((k) => { if (!ds.includes(k)) delete form.per[k]; });
      ds.forEach((d) => { form.per[d] = form.per[d] || {}; });
    } else if (was) {
      const keep = (ds[0] && form.per[ds[0]]) || {};
      PER_DISEASE.forEach((id) => { if (keep[id] != null) form[id] = keep[id]; });
      delete form.per;
    }
    return was !== !!form.per;
  }
  // every field to show and check for one person: [{ f, obj (where the value is kept), d (disease, or null) }]
  function fieldList(it, form) {
    const fields = D.forms[it.answer.form];
    if (!multiDisease(it, form)) return fields.map((f) => ({ f, obj: form, d: null }));
    form.per = form.per || {};
    const out = [], ds = diseasesOf(form), per = fields.filter((f) => PER_DISEASE.includes(f.id));
    let placed = false;
    fields.forEach((f) => {
      if (!PER_DISEASE.includes(f.id)) { out.push({ f, obj: form, d: null }); return; }
      if (placed) return;
      placed = true;
      ds.forEach((d) => per.forEach((pf) => {
        if (pf.showIf && Object.values(pf.showIf)[0] !== d) return;   // e.g. "how often do attacks happen?" only for Epilepsy
        out.push({ f: pf.showIf ? { ...pf, showIf: null } : pf, obj: (form.per[d] = form.per[d] || {}), d });
      }));
    });
    return out;
  }
  const diseaseName = (it, form, d, l = L) => (d === '__other' ? String(form.name.other || '').trim() : l((it.answer.list || []).find((x) => opt(x) === d) || d));
  function formOk(it, m) {
    const form = ans(it).details[m] || {};
    const fields = D.forms[it.answer.form];
    if (!fieldList(it, form).every(({ f, obj }) => fieldOk(f, obj[f.id], obj))) return false;
    if (it.answer.form === 'habits') return fields.some((f) => f.type === 'habit' && form[f.id] && +form[f.id].qty > 0);
    return true;
  }
  const missingCount = (it, m) => {
    const form = ans(it).details[m] || {};
    const fields = D.forms[it.answer.form];
    let n = fieldList(it, form).filter(({ f, obj }) => !fieldOk(f, obj[f.id], obj)).length;
    if (it.answer.form === 'habits' && !fields.some((f) => f.type === 'habit' && form[f.id] && +form[f.id].qty > 0)) n++;
    return n;
  };
  const measureOk = (m) => { const r = cur.measures[m] || {}; return !!(r.cm && r.kg); };
  // Q1: the next member after the one on screen whose height or weight is still blank (blank is allowed)
  const nextMeasure = () => { const el = cur.members.map((_, i) => i); return el.slice(el.indexOf(curM) + 1).find((m) => !measureOk(m)) ?? null; };
  // Every person taking the Digi MER answers every question for themselves: by[m] = 'Yes' | 'No'.
  // `answer` (Yes if anyone said yes) and `who` (the people who said yes) follow from it, for the review and exports.
  const people = (it) => (it.answer.type === 'measures' ? cur.members.map((_, i) => i) : eligibleIdx(it));
  const byOf = (it, m) => (m == null ? null : (ans(it).by || {})[m] || null);
  function syncAns(it) {
    const a = ans(it), el = eligibleIdx(it), by = (a.by = a.by || {});
    a.who = el.filter((m) => by[m] === 'Yes');
    Object.keys(a.details).forEach((k) => { if (!a.who.includes(+k)) delete a.details[k]; });
    a.answer = a.who.length ? 'Yes' : el.length && el.every((m) => by[m] === 'No') ? 'No' : null;
  }
  function personDone(it, m) {
    if (it.answer.type === 'measures') return true;   // height and weight are optional
    const b = byOf(it, m);
    return b === 'No' || (b === 'Yes' && formOk(it, m));
  }
  function valid(it) { return people(it).every((m) => personDone(it, m)); }
  // BMI goes into the exported record only; it is never shown on screen.
  function bmiOf(cm, kg) {
    if (!cm || !kg) return null;
    const v = kg / Math.pow(cm / 100, 2);
    return { value: Math.round(v * 10) / 10, cat: v < 18.5 ? 'Underweight' : v < 25 ? 'Normal' : v < 30 ? 'Overweight' : 'Obese' };
  }
  function refreshNav() {
    $('bTips').textContent = MOBILE ? '💡' : '💡 ' + T(tipsOn ? 'Tips: On' : 'Tips: Off');
    $('bTips').title = T(tipsOn ? 'Tips: On' : 'Tips: Off');
    $('bTips').setAttribute('aria-label', $('bTips').title);
    $('bTips').classList.toggle('off', !tipsOn);
    if (!run) return;
    const it = run.it;
    // Next stays tappable once YES / NO is chosen: tapping it with boxes still empty marks them in amber
    const g = it.answer.type === 'gate', curTodo = curM != null && !personDone(it, curM) && (!g || byOf(it, curM) === 'Yes');
    const open = g ? unanswered(it) : [], todo = g ? detailsTodo(it).filter((m) => m !== curM) : [];
    // nothing to move on to until the people chosen have answered
    $('bNext').disabled = g && !curTodo && !todo.length && open.length > 0 && (open.length === people(it).length || open.every((m) => picks.includes(m)));
    let label = !isQuestion(it) ? T('Skip ▶') : editing ? T('Save ▶') : T('Next ▶');
    if (isQuestion(it) && it.answer.type === 'measures' && !editing && nextMeasure() != null) label = T('Next: {name} ▶', { name: firstName(nextMeasure()) });
    if (isQuestion(it) && !curTodo && !valid(it) && !$('bNext').disabled) {
      const nx = g ? (todo.length ? [todo[0]] : open) : [];
      if (nx.length === 1) label = T('Next: {name} ▶', { name: firstName(nx[0]) });
      else if (nx.length > 1) label = T('Next: {n} people ▶', { n: nx.length });
    }
    $('bNext').textContent = label;
    $('bBack').disabled = mode === 'why' || !cur || !flow.slice(0, cur.pos).some((i) => isQuestion(D.items[i]));
    drawLeft();
  }

  function buildPanel(it) {
    const a = it.answer, main = $('pMain');
    $('pFollow').className = ''; $('pFollow').innerHTML = '';
    $('pCapText').textContent = ''; $('pCap').classList.remove('react');
    if (a.type === 'gate') {
      main.innerHTML = `<button class="ans yes" data-v="Yes">${T('YES')}</button><button class="ans no" data-v="No">${T('NO')}</button>
        <div class="listen"><i></i><i></i><i></i><i></i><i></i></div><div class="pHint" id="pHint"></div>`;
      main.querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => answerYesNo(b.dataset.v)));
      markYesNo(commonAns(it, picks));
    } else if (a.type === 'measures') {
      main.innerHTML = `<div class="pInfo">${T('Enter the height and weight of each member.')}</div>`;
    } else {
      const text = mode === 'why' ? 'Watching: why this matters — it returns to the start when done.'
        : run.i === D.items.length - 1 ? 'All questions done — the review opens next.' : 'Listening to the presenter — the questions start automatically.';
      main.innerHTML = `<div class="pInfo">${T(text)}</div>`;
    }
    drawPeople();
    refreshNav();
  }

  function markYesNo(v) { $('pMain').querySelectorAll('.ans').forEach((b) => b.classList.toggle('sel', b.dataset.v === v)); }
  function answerYesNo(v) {
    if (!run || mode === 'why') return;
    const it = run.it;
    if (!it.answer || it.answer.type !== 'gate') return;
    if (!picks.length) { react(`☝ ${T('First choose who this is for')}`); nudgeWho(); return; }
    const a = ans(it), chosen = picks.slice();
    a.by = a.by || {};
    chosen.forEach((m) => { a.by[m] = v; });
    a.answeredAt = new Date().toISOString();
    syncAns(it);
    cutSpeech(); save();
    if (v === 'Yes') curM = chosen.find((m) => !formOk(it, m)) ?? chosen[0];
    else if (curM != null && byOf(it, curM) !== 'Yes') curM = null;
    markYesNo(v); drawPeople(); showDetails(it); refreshNav(); drawProgress();
    if (v === 'Yes') { react(L(D.reactions.yes.say), 'yes'); return; }
    react(`${T('Got it')} 👍`);
    const i = run.i;
    later(0.45, () => { if (run && run.i === i && mode === 'q' && chosen.every((m) => byOf(it, m) === 'No')) goOn(); });
  }
  // After an answer, or Next: whoever still has details to fill in, then whoever has not answered, then the next question.
  function goOn(mark) {
    const it = run.it;
    if (it.answer.type === 'measures') {
      const m = nextMeasure();
      return m == null ? advance() : focusPerson(m, true);
    }
    const todo = detailsTodo(it).filter((m) => m !== curM);
    if (todo.length) { focusPerson(todo[0], true); if (mark) markMissing(true); return; }
    const open = unanswered(it);
    if (open.length) return setPicks(open, true);
    advance();
  }

  // ---------- who the answer is for: the names at the top left; more than one can be chosen ----------
  const namesOf = (list) => { const n = list.map(firstName); return n.length < 2 ? (n[0] || '') : `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}`; };
  const commonAns = (it, list) => { const v = list.map((m) => byOf(it, m)); return v.length && v.every((x) => x === v[0]) ? v[0] : null; };
  const unanswered = (it) => people(it).filter((m) => !byOf(it, m));
  const detailsTodo = (it) => people(it).filter((m) => byOf(it, m) === 'Yes' && !formOk(it, m));
  // choose the people YES / NO applies to (announce: moving on to them by itself, so the details close)
  function setPicks(list, announce) {
    if (!run) return;
    const it = run.it;
    picks = people(it).filter((m) => list.includes(m));
    if (announce || (curM != null && !picks.includes(curM))) curM = null;   // details of someone not chosen close (they stay saved)
    markYesNo(commonAns(it, picks));
    drawPeople(); showDetails(it); refreshNav();
    if (announce) react(`👤 ${T('Now for {name}', { name: namesOf(picks) })}`);
  }
  // open one person's details (after their YES), or on Q1 their height and weight
  function focusPerson(m, announce) {
    if (!run) return;
    const it = run.it;
    curM = m;
    if (it.answer.type === 'measures' || !picks.includes(m)) picks = [m];
    markYesNo(it.answer.type === 'gate' ? commonAns(it, picks) : null);
    drawPeople(); showDetails(it); refreshNav();
    if (announce) react(`👤 ${T(it.answer.type === 'gate' ? 'Details for {name}' : 'Now for {name}', { name: firstName(m) })}`);
  }
  function nudgeWho() { const c = $('whoCard'); c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); }
  function personMark(it, m) {
    if (it.answer.type === 'measures') return measureOk(m) ? ['done', '✓'] : ['', ''];
    const b = byOf(it, m);
    if (!b) return ['', ''];
    if (b === 'No') return ['done no', '✓ ' + T('NO')];
    return personDone(it, m) ? ['done yes', '✓ ' + T('YES')] : ['todo yes', '• ' + T('YES')];
  }
  // "✓ YES" → the tick, and the word (left out on a phone when four people share the row)
  const markHTML = (mark) => { const [ic, ...w] = String(mark).split(' '); return mark ? `${esc(ic)}<span class="ppW"> ${esc(w.join(' '))}</span>` : ''; };
  function drawPeople() {
    const box = $('pPeople'), it = run && run.it;
    const on = !!(it && cur && mode === 'q' && isQuestion(it));
    root.classList.toggle('who', on);
    $('whoCard').classList.toggle('off', !on);
    if (!on) { box.innerHTML = ''; drawAskFor(); return; }
    const one = it.answer.type === 'measures', el = people(it);
    box.dataset.n = el.length;
    $('whoAll').hidden = one || el.length < 2 || el.every((m) => picks.includes(m));
    $('whoTip').textContent = T(one ? 'Tap a name to fill in theirs' : el.length > 1 ? 'Tick everyone this answer is for' : 'This question is for');
    box.innerHTML = el.map((m) => {
      const [cls, mark] = personMark(it, m), mm = cur.members[m], picked = picks.includes(m), age = ageOf(mm.dob);
      const go = !one && byOf(it, m) === 'Yes';
      return `<div class="ppRow ${cls}${picked ? ' on' : ''}${m === curM ? ' det' : ''}" data-m="${m}">`
        + `<label class="pp"><input type="${one ? 'radio' : 'checkbox'}" name="pp" value="${m}"${picked ? ' checked' : ''}><span class="ppDot" aria-hidden="true"></span>`
        + `<span class="ppT"><span class="ppN">${esc(nameParts(mm.name)[0])}<span class="ppL">${esc(nameParts(mm.name)[1])}</span></span><span class="ppR">${esc([T(mm.relation), age !== '' ? `${age} ${T('years')}` : ''].filter(Boolean).join(' · '))}</span></span></label>`
        + (go ? `<button class="ppS ppGo" data-go="${m}" title="${esc(T('Details'))}">${markHTML(mark)} <span class="ppE">✎</span></button>` : `<i class="ppS">${markHTML(mark)}</i>`)
        + '</div>';
    }).join('');
    drawAskFor();
  }
  const markPeople = () => drawPeople();
  const nameParts = (n) => { const s = String(n || '').trim(), k = s.search(/\s/); return k < 0 ? [s, ''] : [s.slice(0, k), s.slice(k)]; };   // phones show the first name
  $('pPeople').addEventListener('change', (e) => {
    const r = e.target.closest('input[name="pp"]');
    if (!r || !run) return;
    const m = +r.value;
    cutSpeech();
    if (run.it.answer.type === 'measures') return focusPerson(m, false);
    setPicks(r.checked ? [...picks, m] : picks.filter((x) => x !== m), false);
  });
  $('pPeople').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && run) { cutSpeech(); focusPerson(+b.dataset.go, false); } });
  $('whoAll').addEventListener('click', () => { if (run) { cutSpeech(); setPicks(people(run.it), false); } });
  // on the question card: who it is being asked for
  const askHTML = () => {
    if (!cur || !run || !isQuestion(run.it)) return '';
    const list = run.it.answer.type === 'measures' ? [curM].filter((x) => x != null) : picks;
    if (!list.length) return `<span class="afK">☝ ${esc(T('First choose who this is for'))}</span>`;
    if (list.length === 1) { const mm = cur.members[list[0]]; return `<span class="afK">👤 ${esc(T('Asking for'))}</span><b>${esc(firstName(list[0]))}</b><span class="afR">${esc(T(mm.relation))}</span>`; }
    return `<span class="afK">👥 ${esc(T('Asking for'))}</span><b>${esc(namesOf(list))}</b>`;
  };
  function drawAskFor() {
    const tag = content.querySelector('.askFor');
    if (tag) { tag.innerHTML = askHTML(); tag.classList.toggle('none', !!run && run.it.answer.type === 'gate' && !picks.length); }
    const hint = $('pHint');
    if (hint && run) hint.textContent = picks.length ? T('YES if it applies to {name}', { name: namesOf(picks) }) : T('First choose who this is for');
  }

  // ---------- the body figure points at what was picked ----------
  // Conditions (English, as stored) to the organs the figure lights up. First match wins, so specific names come first.
  const ORGAN_RULES = [
    [/lung cancer|asthma|copd|bronch|pneumon|lung|tubercul|wheez|covid|breath|embol/i, ['lungs']],
    [/sleep apn/i, ['lungs', 'throat']],
    [/thyroid/i, ['throat']], [/breast/i, ['breasts']], [/prostat/i, ['prostate']], [/intestin/i, ['intestines']],
    [/blood pressure|hypertension/i, ['heart', 'vessels']], [/diabet/i, ['pancreas']], [/cholesterol|hyperlipid/i, ['vessels', 'heart']],
    [/varicose|deep vein/i, ['legVeins']], [/clot in brain/i, ['brain']], [/clot|an[a]?emia|hemophil|thalass|aneurysm|hiv|aids/i, ['vessels']],
    [/heart|coronary|stent|valve|arrhythm|tachy|chest pain|marfan/i, ['heart']],
    [/gall/i, ['gallbladder']], [/liver|hepat|cirrhos/i, ['liver']], [/fistula|fissure|piles/i, ['rectum']],
    [/hernia|hydrocele|varicocele|sexually/i, ['groin']], [/stomach|ulcer|reflux|gastr|polyp|growth/i, ['stomach']],
    [/kidney|renal|dialysis/i, ['kidneys']], [/urin|urethr/i, ['bladder']],
    [/paralysis|palsy|myasthenia|numb|tingl|radicul|polio|multiple scler/i, ['nerves']],
    [/brain|stroke|parkinson|alzheimer|dementia|epilep|migraine|headache|conscious|memory|tremor|down syndrome/i, ['brain']],
    [/spondyl|disc|spine|back pain/i, ['spine']], [/arthrit|fracture|knee|hip|joint|muscle|bone|limb|dystrophy/i, ['joints']],
    [/depress|schizo|anxiety|autism|development|mental|sleep/i, ['mind']],
    [/blind|cataract|eye|vision|retina|kerato/i, ['eyes']], [/ear|hearing|otitis|tympano/i, ['ears']],
    [/nose|nasal|sinus|septum/i, ['nose']], [/teeth|cleft|mouth/i, ['mouth']], [/throat|speech/i, ['throat']],
    [/pcod|ovar|uter|endometri|fibroid|gyna/i, ['uterus']],
    [/x-ray|mri|blood test|check-up/i, ['scan']],
  ];
  const organsFor = (name) => { const r = ORGAN_RULES.find(([re]) => re.test(name)); return r ? r[1] : []; };
  // What the chosen member has picked, in English, e.g. ['Diabetes'].
  function pickedFor(it, m) {
    const f = (ans(it).details || {})[m] || {}, out = [];
    const take = (v) => { if (!v) return; if (typeof v === 'string') { if (v.trim()) out.push(v.trim()); return; }
      (v.sel || []).forEach((x) => out.push(x)); if (v.other && String(v.other).trim()) out.push(String(v.other).trim()); };
    take(f.which); take(f.name);
    if (it.answer.form === 'habits') {
      if (f.alcohol && +f.alcohol.qty > 0) out.push('Alcohol'); if (f.smoke && +f.smoke.qty > 0) out.push('Smoking');
      if (f.panMasala && +f.panMasala.qty > 0) out.push('Pan masala'); if (f.other && +f.other.qty > 0) out.push(f.other.name || 'Other');
    }
    return out;
  }
  const HABIT_ORGANS = { Alcohol: ['liver'], Smoking: ['lungs'], 'Pan masala': ['mouth'] };
  function focusBody() {
    if (!run || !run.ctx || !run.body) return;
    const it = run.it, host = MOBILE ? $('bodyTile') : content.querySelector('.bodyframe');
    if (!host || !it.answer || it.answer.type !== 'gate') return;
    const open = $('det').classList.contains('show'), m = curM != null ? curM : (picks[0] ?? null);
    const female = it.gender === 'female' || it.answer.only === 'female' || it.answer.only === 'marriedWoman';
    const g = m != null ? (cur.members[m].gender === 'Female' ? 'female' : 'male') : female ? 'female' : 'male';
    if (run.ctx.body.gender !== g) run.ctx.body = BM.create(host, g);   // the figure matches the member
    host.dataset.g = g;
    const names = curM != null && open ? pickedFor(it, curM) : [];
    let organs = [...new Set(names.flatMap((n) => HABIT_ORGANS[n] || organsFor(n)))];
    if (it.answer.form === 'pregnancy' && m != null) organs = ['baby'];
    const spec = organs.length ? organs : run.specs[run.specs.length - 1];
    run.body.set(now() - run.t0, BM.state(spec));
    // a small label on the figure: whose answer it is and what was picked
    let cap = host.querySelector('.bodyCap');
    if (!cap) { cap = document.createElement('div'); cap.className = 'bodyCap'; host.append(cap); }
    const shown = names.slice(0, 2).map((n) => { const o = (it.answer.list || []).find((x) => opt(x) === n); return o ? L(o) : T(n); });
    cap.textContent = m == null ? '' : (curM == null && picks.length > 1 ? namesOf(picks) : firstName(m)) + (shown.length ? ': ' + shown.join(', ') + (names.length > 2 ? ` +${names.length - 2}` : '') : '');
    cap.hidden = !cap.textContent;
  }

  // ---------- follow-up details: who it is for, then each member's answers ----------
  let showMissing = false;
  function showDetails(it) {
    const box = $('det');
    showMissing = false;
    const open = it.answer && curM != null && (it.answer.type === 'measures' || (it.answer.type === 'gate' && byOf(it, curM) === 'Yes'));
    box.classList.toggle('show', !!open);
    root.classList.toggle('det', !!open);
    content.style.visibility = '';
    const col = content.querySelector('.textcol');
    if (col) col.style.visibility = open && !MOBILE ? 'hidden' : '';   // desktop: the details take the card's text side only
    if (MOBILE) setScene(sceneH());
    if (!open) { $('dHead').innerHTML = $('dWho').innerHTML = $('dForms').innerHTML = $('dLeft').innerHTML = ''; focusBody(); return; }
    const mm = cur.members[curM];
    $('dHead').innerHTML = `<span class="dQn">Q${it.num}</span><span class="dQt">${esc(L(it.title))}</span>`;
    $('dWho').innerHTML = `<div class="forBanner">✎ <span>${esc(T(it.answer.type === 'measures' ? 'Asking for' : 'Filling in details for'))}:</span> <b>${esc(mm.name)}</b> <i>${esc(T(mm.relation))}</i></div>`;
    if (it.answer.type === 'measures') drawMeasures(); else drawForms(it);
    drawLeft();
    focusBody();
    if (MOBILE) $('mMain').scrollTop = 0; else box.scrollTop = 0;
  }
  // The person's follow-up answers. Values are stored per person and field; options are kept in English.
  function drawForms(it) {
    $('dForms').innerHTML = curM == null || byOf(it, curM) !== 'Yes' ? ''
      : `<div class="mForm one" data-m="${curM}"><div class="mfGrid">${formFields(it, curM)}</div></div>`;
    if (showMissing) markMissing(true);
  }
  function redrawForm(it, m) {
    const card = $('dForms').querySelector(`.mForm[data-m="${m}"] .mfGrid`);
    if (card) card.innerHTML = formFields(it, m);
    if (showMissing) markMissing(true);
  }
  const chipList = (list, sel, attrs) => `<div class="chips">${list.map((o) => {
    const on = (sel || []).includes(opt(o));
    return `<button class="chip2${on ? ' on' : ''}" ${attrs} data-o="${esc(opt(o))}">${on ? '✓ ' : ''}${esc(L(o))}</button>`; }).join('')}</div>`;
  function formFields(it, m) {
    const form = (ans(it).details[m] = ans(it).details[m] || {});
    normPer(it, form);
    const list = fieldList(it, form), ds = diseasesOf(form);
    let html = '', k = 0;
    while (k < list.length) {
      const { d } = list[k];
      if (d == null) { html += fieldHTML(it, m, form, list[k].f, list[k].obj, null); k++; continue; }
      let inner = '';
      for (; k < list.length && list[k].d === d; k++) inner += fieldHTML(it, m, form, list[k].f, list[k].obj, d);
      html += `<div class="dz" data-dz="${esc(d)}"><div class="dzH"><span class="dzN">${ds.indexOf(d) + 1}/${ds.length}</span>🩺 <b>${esc(diseaseName(it, form, d))}</b></div><div class="dzG">${inner}</div></div>`;
    }
    if (ds.length > 1) html = html.replace('<div class="dz"', `<div class="dzNote">${esc(T('You picked {n} diseases. Please fill in the details for each one.', { n: ds.length }))}</div><div class="dz"`);
    return html;
  }
  function fieldHTML(it, m, form, f, holder, d) {
    {
      if (f.showIf) {
        const [k, want] = Object.entries(f.showIf)[0];
        if (!(form[k] && form[k].sel && form[k].sel.includes(want))) return '';
      }
      const v = holder[f.id], at = `data-m="${m}" data-f="${f.id}"${d != null ? ` data-d="${esc(d)}"` : ''}`;
      const label = `<div class="fxL">${esc(L(f.label))}${f.req ? ' <i class="req">*</i>' : ''}</div>`;
      const hint = f.hint ? `<div class="fxH">${esc(L(f.hint))}</div>` : '';
      let body = '';
      switch (f.type) {
        case 'pick': {
          const list = it.answer.list || [];
          body = chipList(list, v && v.sel, `${at} data-k="sel"`)
            + (f.other ? `<input class="in" ${at} data-k="other" value="${esc(v && v.other)}" placeholder="${esc(L(f.other))}">` : '');
          if (!list.length) body = `<input class="in" ${at} data-k="v" value="${esc(v)}">`;
          break;
        }
        case 'choice': body = chipList(f.options, v ? [v] : [], `${at} data-k="one"`); break;
        case 'number': body = `<div class="inRow"><input class="in num" type="number" inputmode="numeric" min="${f.min}" max="${f.max}" ${at} data-k="v" value="${esc(v)}"><span class="unit">${esc(T(f.unit))}</span></div>`; break;
        case 'duration': body = `<div class="inRow"><input class="in num" type="number" inputmode="numeric" min="0" ${at} data-k="n" value="${esc(v && v.n)}">
            <div class="seg">${['months', 'years'].map((u) => `<button ${at} data-k="unit" data-o="${u}" class="${v && v.unit === u ? 'on' : ''}">${esc(T(u))}</button>`).join('')}</div></div>`; break;
        case 'month': body = `<input class="in" type="month" max="${monthNow()}" ${at} data-k="v" value="${esc(v)}" placeholder="YYYY-MM">`; break;
        case 'date': body = `<input class="in" type="date" ${f.future ? `min="${today()}"` : ''} ${at} data-k="v" value="${esc(v)}">`; break;
        case 'text': body = `<input class="in" ${at} data-k="v" value="${esc(v)}" placeholder="${esc(f.hint ? L(f.hint) : '')}">`; return `<div class="fx" data-fx="${f.id}">${label}${body}</div>`;
        case 'multi': body = chipList(f.options, v && v.sel, `${at} data-k="sel"`)
            + `<input class="in" ${at} data-k="details" value="${esc(v && v.details)}" placeholder="${esc(L(f.details))}">`; break;
        case 'labs': body = `<input class="in" ${at} data-k="text" value="${esc(v && v.text)}" placeholder="${esc(T('Test, date and result'))}">
            <label class="fileBtn">📎 ${esc(T('Attach report'))}<input type="file" multiple accept=".pdf,image/*" ${at} data-k="files"></label>
            ${v && v.files && v.files.length ? `<div class="files">${v.files.map((x) => '📄 ' + esc(x.name)).join(' · ')}</div>` : ''}`;
          return `<div class="fx wide" data-fx="${f.id}">${label}${hint}${body}</div>`;
        case 'yesno': {
          const yn = v && v.v;
          body = `<div class="seg yn">${['Yes', 'No'].map((o) => `<button ${at} data-k="yn" data-o="${o}" class="${yn === o ? 'on' : ''}">${esc(T(o))}</button>`).join('')}</div>`;
          if (yn === 'Yes') {
            if (f.pickFrom) body += chipList(it.answer[f.pickFrom] || [], v.sel, `${at} data-k="sel"`);
            body += `<input class="in" ${at} data-k="details" value="${esc(v.details)}" placeholder="${esc(L(f.details))}">`;
          }
          return `<div class="fx wide" data-fx="${f.id}">${label}${body}</div>`;
        }
        case 'habit': {
          const hv = v || {};
          body = `<div class="fxH">${esc(L(f.qty))} · ${esc(T('and for how many years'))}</div>
            ${f.named ? `<input class="in" ${at} data-k="name" value="${esc(hv.name)}" placeholder="${esc(L(f.named))}">` : ''}
            <div class="inRow"><input class="in num" type="number" inputmode="decimal" min="0" ${at} data-k="qty" value="${esc(hv.qty)}" placeholder="${esc(T('Quantity'))}">
            ${f.units && f.units.length > 1 ? `<select class="in" ${at} data-k="hunit">${f.units.map((u) => `<option value="${esc(opt(u))}"${hv.unit === opt(u) ? ' selected' : ''}>${esc(L(u))}</option>`).join('')}</select>`
              : f.units ? `<span class="unit">${esc(L(f.units[0]))}</span>` : ''}
            <input class="in num" type="number" inputmode="numeric" min="0" ${at} data-k="years" value="${esc(hv.years)}" placeholder="${esc(T('Years'))}"></div>`;
          return `<div class="fx wide habit" data-fx="${f.id}">${label}${body}</div>`;
        }
        default: body = '';
      }
      return `<div class="fx${f.type === 'pick' || f.type === 'multi' || f.type === 'choice' ? ' wide' : ''}" data-fx="${f.id}">${label}${hint}${body}</div>`;
    }
  }

  // Q1: one row per member, height (cm or feet / inches) and weight.
  function drawMeasures() {
    $('dForms').innerHTML = [curM].filter((x) => x != null).map((m) => {
      const r = cur.measures[m] || {}, ft = r.unit === 'ft';
      return `<div class="mForm meas one" data-m="${m}">
        <div class="mfGrid">
          <div class="fx" data-fx="height"><div class="fxL">${esc(T('Height'))} <span class="optTag">${esc(T('Optional'))}</span></div>
            <div class="inRow">${ft ? `<input class="in num" type="number" inputmode="numeric" data-m="${m}" data-f="h" data-k="ft" value="${esc(r.ft)}" placeholder="5"><span class="unit">ft</span>
              <input class="in num" type="number" inputmode="numeric" data-m="${m}" data-f="h" data-k="in" value="${esc(r.in)}" placeholder="3"><span class="unit">in</span>`
              : `<input class="in num" type="number" inputmode="decimal" data-m="${m}" data-f="h" data-k="cm" value="${esc(r.cm)}" placeholder="160"><span class="unit">cm</span>`}
              <div class="seg">${[['cm', 'cm'], ['ft', T('feet / inches')]].map(([u, l]) => `<button data-m="${m}" data-f="h" data-k="unit" data-o="${u}" class="${(r.unit || 'cm') === u ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div></div>
          <div class="fx" data-fx="weight"><div class="fxL">${esc(T('Weight'))} <span class="optTag">${esc(T('Optional'))}</span></div>
            <div class="inRow"><input class="in num" type="number" inputmode="decimal" data-m="${m}" data-f="w" data-k="kg" value="${esc(r.kg)}" placeholder="62"><span class="unit">kg</span></div></div>
        </div></div>`;
    }).join('');
    if (showMissing) markMissing(true);
  }
  function setMeasure(m, k, val) {
    const r = (cur.measures[m] = cur.measures[m] || { unit: 'cm' });
    if (k === 'unit') { r.unit = val; return true; }
    r[k] = val === '' ? null : +val;
    if (r.unit === 'ft') {
      const f = +r.ft, i = +(r.in || 0);
      r.cm = f >= 1 && f <= 8 && i >= 0 && i < 12 ? Math.round(f * 30.48 + i * 2.54) : null;
    } else if (k === 'cm') r.cm = r.cm >= 50 && r.cm <= 250 ? Math.round(r.cm) : null;
    if (k === 'kg') r.kg = r.kg >= 2 && r.kg <= 300 ? Math.round(r.kg * 10) / 10 : null;
    return false;
  }

  // What is still missing: a small count under the details, and amber boxes once Next was pressed.
  function drawLeft() {
    if (!run || !cur || !$('det').classList.contains('show')) { $('dLeft').textContent = ''; return; }
    const it = run.it;
    let n = 0;
    if (it.answer.type === 'measures') {   // optional: a tick once both are in, otherwise nothing
      const r = cur.measures[curM] || {};
      $('dLeft').textContent = r.cm && r.kg ? '✓ ' + T('All filled in') : ''; $('dLeft').classList.add('ok'); markPeople(); return;
    }
    n = byOf(it, curM) === 'Yes' ? missingCount(it, curM) : 0;
    $('dLeft').textContent = n ? T('{n} still to fill in', { n }) : '✓ ' + T('All filled in');
    $('dLeft').classList.toggle('ok', !n);
    markPeople();
  }
  function markMissing(on) {
    showMissing = on;
    if (!run || !cur) return;
    const it = run.it;
    $('det').querySelectorAll('.fx').forEach((el) => el.classList.remove('bad'));
    if (!on) return;
    if (it.answer.type === 'measures') {
      if (on !== 'force') return;   // optional: never marked
      cur.members.forEach((_, m) => { const r = cur.measures[m] || {};
        const card = $('det').querySelector(`.mForm[data-m="${m}"]`); if (!card) return;
        if (!r.cm) card.querySelector('[data-fx="height"]').classList.add('bad');
        if (!r.kg) card.querySelector('[data-fx="weight"]').classList.add('bad'); });
    } else {
      const a = ans(it);
      a.who.forEach((m) => {
        const form = a.details[m] || {}, card = $('det').querySelector(`.mForm[data-m="${m}"]`);
        if (!card) return;
        fieldList(it, form).forEach(({ f, obj, d }) => { if (fieldOk(f, obj[f.id], obj)) return;
          const el = card.querySelector(d != null ? `[data-dz="${CSS.escape(d)}"] [data-fx="${f.id}"]` : `.mfGrid > [data-fx="${f.id}"]`); if (el) el.classList.add('bad'); });
        if (it.answer.form === 'habits' && !D.forms.habits.some((f) => f.type === 'habit' && form[f.id] && +form[f.id].qty > 0)) {
          const el = card.querySelector('[data-fx="alcohol"]'); if (el) el.classList.add('bad');
        }
      });
    }
    const first = $('det').querySelector('.bad');
    if (first && on === true) first.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // Every tap and keystroke in the details lands here.
  function onDetail(e) {
    if (!run || !cur) return;
    const t = e.target.closest('[data-k]');
    if (!t || !$('det').contains(t)) return;
    const it = run.it, k = t.dataset.k, m = +t.dataset.m, fid = t.dataset.f;
    if (e.type === 'click' && t.tagName === 'INPUT') return;
    if (it.answer.type === 'measures') {
      if (e.type === 'click' && k === 'unit') { setMeasure(m, 'unit', t.dataset.o); drawMeasures(); }
      else if (e.type === 'input') setMeasure(m, k, t.value);
      else return;
      cutSpeech(); save(); refreshNav(); drawProgress(); if (showMissing) markMissing('soft');
      return;
    }
    const a = ans(it);
    const top = (a.details[m] = a.details[m] || {}), d = t.dataset.d;
    const form = d != null ? ((top.per = top.per || {})[d] = top.per[d] || {}) : top;   // where this value is kept
    const f = D.forms[it.answer.form].find((x) => x.id === fid);
    if (!f) return;
    let redraw = false;
    if (e.type === 'click' && t.tagName === 'BUTTON') {
      const o = t.dataset.o;
      if (k === 'sel') {
        const v = (form[fid] = form[fid] || {});
        if (f.type === 'yesno') { v.sel = v.sel || []; } else v.sel = v.sel || [];
        v.sel = v.sel.includes(o) ? v.sel.filter((x) => x !== o) : [...v.sel, o];
      } else if (k === 'one') form[fid] = form[fid] === o ? null : o;
      else if (k === 'unit') form[fid] = { ...(form[fid] || {}), unit: o };
      else if (k === 'yn') { form[fid] = { ...(form[fid] || {}), v: o }; if (o === 'No') { delete form[fid].details; delete form[fid].sel; } }
      redraw = true;
    } else if (e.type === 'input' || e.type === 'change') {
      if (t.type === 'file') {
        const v = (form[fid] = form[fid] || {});
        v.files = [...t.files].map((x) => ({ name: x.name, size: x.size, type: x.type }));
        redraw = true;
      } else if (k === 'v') form[fid] = t.value;
      else if (k === 'hunit') form[fid] = { ...(form[fid] || {}), unit: t.value };
      else form[fid] = { ...(form[fid] || {}), [k]: t.value };
      if (f.type === 'habit' && !form[fid].unit && f.units) form[fid].unit = opt(f.units[0]);
    } else return;
    if (fid === 'name' && normPer(it, top)) {   // one disease ↔ more than one: the sections change
      redraw = true;
      if (t.tagName === 'INPUT') { cutSpeech(); save(); redrawForm(it, m); const o = $('dForms').querySelector('input[data-f="name"][data-k="other"]');
        if (o) { o.focus(); o.setSelectionRange(o.value.length, o.value.length); } refreshNav(); drawProgress(); focusBody(); return; }
    }
    if (fid === 'name' && t.dataset.k === 'other') { const h = $('dForms').querySelector('[data-dz="__other"] .dzH b'); if (h) h.textContent = t.value.trim(); }
    cutSpeech(); save();
    if (['name', 'which', 'alcohol', 'smoke', 'panMasala', 'other'].includes(fid)) focusBody();
    if (redraw) redrawForm(it, m);
    refreshNav(); drawProgress();
    if (showMissing) markMissing('soft');
  }
  ['click', 'input', 'change'].forEach((ev) => $('dForms').addEventListener(ev, onDetail));

  // ---------- health tips ----------
  // At most one tip every 4 questions, each tip once per policy, and none once the customer stops them.
  let tip = null;   // { n, t0, hideAt, trying, tryT0 }
  function maybeTip(num) {
    if (!tipsOn || editing || mode !== 'q') return;
    const t = cur.tips;
    if (t.lastQ == null ? num < 3 : num - t.lastQ < 4) return;
    const n = D.nudges.find((x) => x.after.includes(num) && !t.shown.includes(x.id));
    if (!n) return;
    t.shown.push(n.id); t.lastQ = num; save();
    later(1.4, () => { if (run && mode === 'q' && tipsOn && !tip) showTip(n); });
  }
  function showTip(n) {
    tip = { n, t0: now(), hideAt: now() + 16, trying: false };
    $('tipIc').innerHTML = window.ICONS[n.icon] || '';
    $('tipTitle').textContent = T(n.title);
    $('tipText').textContent = T(n.text);
    $('tipTry').hidden = !n.try;
    $('tipTry').textContent = T('Try it now ▶');
    $('tipOk').textContent = T('Got it');
    $('tipStop').hidden = false;
    $('tip').className = 'card show';
  }
  function hideTip() { tip = null; $('tip').className = 'card'; }
  function startTry() {
    if (!tip || !tip.n.try) return;
    token++; stopVoice();                      // pause the question while they try it
    tip.trying = true; tip.tryT0 = now(); tip.hideAt = Infinity;
    cur.tips.tried++; save();
    $('tip').className = 'card show trying';
    $('tipTry').hidden = true; $('tipStop').hidden = true;
    $('tipOk').textContent = T('Done');
  }
  function endTip() {
    const wasTrying = tip && tip.trying;
    hideTip();
    if (wasTrying && run && mode === 'q') replay();   // pick the question up again
  }
  function stopTips() {
    tipsOn = false; store(TIPS_PREF, 'off');
    $('tipText').textContent = T('Tips are off. Turn them back on anytime from the 💡 button.');
    $('tipTry').hidden = true; $('tipStop').hidden = true;
    $('tipOk').textContent = T('Got it');
    if (tip) tip.hideAt = now() + 4;
    refreshNav();
  }
  function toggleTips() {
    tipsOn = !tipsOn; store(TIPS_PREF, tipsOn ? 'on' : 'off');
    if (!tipsOn && tip && !tip.trying) hideTip();
    $('fTips').checked = tipsOn;
    refreshNav();
  }
  function drawTip(t) {
    if (!tip) return;
    if (t > tip.hideAt) return hideTip();
    if (!tip.trying) return;
    const k = tip.n.try, el = t - tip.tryT0, left = Math.max(0, k.secs - el);
    $('tipArc').setAttribute('stroke-dashoffset', (326.7 * el / k.secs).toFixed(1));
    $('tipCount').textContent = Math.ceil(left) + ' s';
    if (k.kind === 'breathe') {
      const c = el % 10, inhale = c < 4;
      const r = inhale ? 20 + 26 * ease(c / 4) : 46 - 26 * ease((c - 4) / 6);
      $('tipBall').setAttribute('r', r.toFixed(1));
      $('tipGuideText').textContent = T(inhale ? 'Breathe in' : 'Breathe out');
    } else {
      $('tipBall').setAttribute('r', (30 + 3 * Math.sin(t * 4)).toFixed(1));
      $('tipGuideText').textContent = T(k.guide);
    }
    if (left <= 0 && !tip.finished) {
      tip.finished = true;
      $('tipGuideText').textContent = T('Well done!'); $('tipCount').textContent = '';
      later(1.6, () => { if (tip && tip.finished) endTip(); });
    }
  }
  if (MOBILE) {
    $('tip').addEventListener('click', () => {
      if (!tip || $('tip').classList.contains('open')) return;
      $('tip').classList.add('open'); tip.hideAt = Infinity;   // reading it: don't hide it from under them
    });
    $('tip').after(Object.assign(document.createElement('div'), { id: 'tipBack' }));
    $('tipBack').addEventListener('click', endTip);
  }
  $('tipTry').addEventListener('click', startTry);
  $('tipOk').addEventListener('click', endTip);
  $('tipStop').addEventListener('click', stopTips);
  $('bTips').addEventListener('click', toggleTips);

  // ---------- keyboard (desktop) ----------
  const overlayOpen = () => ['setup', 'review', 'declare', 'final'].some((o) => $(o).classList.contains('show'));
  addEventListener('keydown', (e) => {
    if (overlayOpen() || !run || (tip && tip.trying)) return;
    const tag = document.activeElement && document.activeElement.tagName;
    const typing = (tag === 'INPUT' && !['checkbox', 'file'].includes(document.activeElement.type)) || tag === 'SELECT' || tag === 'TEXTAREA';
    if (e.key === 'Enter' && tag !== 'BUTTON') { e.preventDefault(); next(); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const act = { y: () => answerYesNo('Yes'), n: () => answerYesNo('No'), b: back, arrowleft: back, r: replay, arrowright: next }[k];
    if (act) { e.preventDefault(); act(); }
  });
  $('bNext').addEventListener('click', next);
  $('bBack').addEventListener('click', back);
  $('bReplay').addEventListener('click', replay);

  // ---------- language switching ----------
  function applyLang() {
    document.documentElement.lang = lang;
    S.lead = L(D.lead);
    root.querySelectorAll('[data-t]').forEach((el) => { el.textContent = T(el.dataset.t); });
    root.querySelectorAll('[data-tp]').forEach((el) => { el.placeholder = T(el.dataset.tp); });
    root.querySelectorAll('#sLang button').forEach((b) => b.classList.toggle('on', b.dataset.l === lang));
    $('pLang').value = lang;
    $('bReplay').title = T('⟲ Replay').replace('⟲ ', ''); $('bReplay').setAttribute('aria-label', $('bReplay').title);
    $('bHelp').title = T('Need help?');
    drawInstall();
    if (pendingResume) $('bResume').textContent = `${T('Resume')}: ${pendingResume} ▶`;
    if ($('setup').classList.contains('show')) { S.setTop(T('Your details'), 0); drawMembers(); }
    if ($('review').classList.contains('show')) showReview(reviewTab);
    if ($('declare').classList.contains('show')) drawDeclaration();
    if ($('final').classList.contains('show')) drawFinal();
    refreshNav();
  }
  function setLang(code) {
    lang = D.langs[code] ? code : 'en';
    $('react').className = '';   // a reaction still showing would be in the old language
    if (cur) { cur.lang = lang; save(); saveClips(); }
    applyLang();
  }
  $('sLang').innerHTML = Object.entries(D.langs).map(([c, name]) => `<button data-l="${c}">${name}</button>`).join('');
  $('sLang').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.l)));
  $('pLang').innerHTML = Object.entries(D.langs).map(([c, name]) => `<option value="${c}">${name}</option>`).join('');
  $('pLang').addEventListener('change', (e) => { setLang(e.target.value); e.target.blur(); if (run) replay(); });

  // ---------- home screen: the policy and each member, typed in by the customer ----------
  // One member is filled in at a time (the tab that is on); the tabs show who is done.
  const GENDER_OF = { Son: 'Male', Father: 'Male', 'Father-in-law': 'Male', Brother: 'Male', Daughter: 'Female', Mother: 'Female', 'Mother-in-law': 'Female', Sister: 'Female' };
  const blankMember = (relation) => ({ name: '', relation, gender: GENDER_OF[relation] || '', marital: relation === 'Spouse' ? 'Married' : '', dob: '', memberId: '' });
  let members = [blankMember('Self')], editM = 0;
  let pendingResume = null;
  const memberOk = (m) => !!(m.name.trim() && m.relation && m.gender && m.marital);
  function drawMembers() {
    editM = Math.max(0, Math.min(editM, members.length - 1));
    const tabName = (m) => (m.name.trim() ? m.name.trim().split(/\s+/)[0] : T(m.relation));
    $('sTabs').innerHTML = members.map((m, i) => `<button role="tab" class="sTab${i === editM ? ' on' : ''}${memberOk(m) ? ' ok' : ''}" data-tab="${i}" aria-selected="${i === editM}">`
      + `<i>${memberOk(m) ? '✓' : i + 1}</i><span><b>${esc(T('Member {n}', { n: i + 1 }))}</b><small>${esc(tabName(m))}</small></span></button>`).join('')
      + (members.length < D.maxMembers ? `<button class="sTab add" id="bAddMember">${esc(T('+ Add member'))}</button>` : '');
    const i = editM, m = members[i];
    $('sMembers').innerHTML = `<div class="mCard on" data-i="${i}">
      <div class="mHead"><span class="mNow">✎ ${esc(T('Filling in details for'))}</span><b>${esc(T('Member {n}', { n: i + 1 }))}${m.name.trim() ? ' · ' + esc(m.name.trim()) : ''}</b>
        <span class="grow"></span>${i ? `<button class="mDel" data-i="${i}">✕ ${esc(T('Remove'))}</button>` : ''}</div>
      <div class="mGrid">
        <label class="sField"><span>${esc(T('Name'))} <i class="req">*</i></span><input data-i="${i}" data-k="name" value="${esc(m.name)}" placeholder="${esc(T('Full name'))}" autocomplete="off"></label>
        <label class="sField"><span>${esc(T('Relationship to proposer'))} <i class="req">*</i></span><select data-i="${i}" data-k="relation">
          ${D.relations.map((r) => `<option value="${esc(r.en)}"${m.relation === r.en ? ' selected' : ''}>${esc(L(r))}</option>`).join('')}</select></label>
        <label class="sField"><span>${esc(T('Date of birth'))}</span><input type="date" max="${today()}" data-i="${i}" data-k="dob" value="${esc(m.dob)}"></label>
        <div class="sField"><span>${esc(T('Gender'))} <i class="req">*</i></span><div class="seg" data-f="g">${['Male', 'Female'].map((g) => `<button data-i="${i}" data-k="gender" data-v="${g}" class="${m.gender === g ? 'on' : ''}">${esc(T(g))}</button>`).join('')}</div></div>
        <div class="sField"><span>${esc(T('Marital status'))} <i class="req">*</i></span><div class="seg" data-f="m">${['Married', 'Unmarried'].map((g) => `<button data-i="${i}" data-k="marital" data-v="${g}" class="${m.marital === g ? 'on' : ''}">${esc(T(g))}</button>`).join('')}</div></div>
        <label class="sField"><span>${esc(T('Member ID'))}</span><input data-i="${i}" data-k="memberId" value="${esc(m.memberId)}" placeholder="${esc(T('Optional'))}" autocomplete="off"></label>
      </div></div>`;
    checkSetup();
  }
  // the tabs and the summary of who the Digi MER is for, without redrawing the card being typed in
  function checkSetup() {
    members.forEach((m, i) => {
      const t = $('sTabs').querySelector(`[data-tab="${i}"]`); if (!t) return;
      t.classList.toggle('ok', memberOk(m)); t.querySelector('i').textContent = memberOk(m) ? '✓' : i + 1;
      t.querySelector('small').textContent = m.name.trim() ? m.name.trim().split(/\s+/)[0] : T(m.relation);
    });
    const head = $('sMembers').querySelector('.mHead b');
    if (head) head.textContent = T('Member {n}', { n: editM + 1 }) + (members[editM].name.trim() ? ' · ' + members[editM].name.trim() : '');
    const all = members.length && members.every(memberOk), n = members.length;
    $('sFor').innerHTML = `<span class="sForL">${esc(T('Digi MER will be taken for'))}:</span>`
      + members.map((x, k) => `<span class="sForM${memberOk(x) ? ' ok' : ''}">${memberOk(x) ? '✓' : '•'} ${esc(x.name.trim().split(/\s+/)[0] || T('Member {n}', { n: k + 1 }))} <small>(${esc(T(x.relation))})</small></span>`).join('');
    $('bStart').disabled = !all;
    $('bStart').textContent = !all ? T('Fill in every member to start') : n === 1 ? T('Start Digi MER for {name} ▶', { name: members[0].name.trim().split(/\s+/)[0] })
      : T('Start Digi MER for {n} people ▶', { n });
  }
  function onMembers(e) {
    const t = e.target.closest('[data-k], .mDel');
    if (!t) return;
    const i = +t.dataset.i;
    if (t.classList.contains('mDel')) { if (e.type !== 'click') return; members.splice(i, 1); editM = Math.max(0, i - 1); drawMembers(); return; }
    const k = t.dataset.k, m = members[i];
    if (t.tagName === 'BUTTON') { if (e.type !== 'click') return; m[k] = t.dataset.v; drawMembers(); return; }
    if (e.type === 'click') return;
    m[k] = t.value;
    if (k === 'name') m.autoName = false;
    if (k === 'relation') {
      if (GENDER_OF[m.relation]) m.gender = GENDER_OF[m.relation];
      if (m.relation === 'Spouse') m.marital = 'Married';
      if (m.relation === 'Self' && !m.name) m.name = $('fProposer').value.trim();
      drawMembers();
    }
    checkSetup();
  }
  ['click', 'input', 'change'].forEach((ev) => $('sMembers').addEventListener(ev, onMembers));
  $('sTabs').addEventListener('click', (e) => {
    if (e.target.closest('#bAddMember')) {
      if (members.length >= D.maxMembers) return;
      const used = members.map((m) => m.relation);
      members.push(blankMember(used.includes('Spouse') ? 'Son' : 'Spouse'));
      editM = members.length - 1;
      drawMembers();
      const first = $('sMembers').querySelector('input[data-k="name"]');
      if (first && !MOBILE) first.focus();
      return;
    }
    const b = e.target.closest('[data-tab]');
    if (b) { editM = +b.dataset.tab; drawMembers(); }
  });
  $('fProposer').addEventListener('input', () => {
    const self = members.find((m) => m.relation === 'Self');
    if (self && (!self.name || self.autoName)) { self.name = $('fProposer').value.trim(); self.autoName = true; if (members[editM] === self) drawMembers(); else checkSetup(); }
  });

  function showOverlay(id) {
    ['setup', 'review', 'declare', 'final'].forEach((o) => $(o).classList.toggle('show', o === id));
    $('panel').style.display = id ? 'none' : '';
    content.style.visibility = id ? 'hidden' : '';
    $('side').style.visibility = id ? 'hidden' : '';
    if (id) { $('det').classList.remove('show'); root.classList.remove('det'); }
    if (MOBILE) { $('mBubble').style.display = id ? 'none' : ''; root.classList.toggle('ov', !!id); sceneSmall = false; fit(); $('mMain').scrollTop = 0; }
    else root.querySelectorAll('.overlay .oScroll, #rList').forEach((el) => { el.scrollTop = 0; });
    if (id) { hideTip(); $('help').className = 'card'; $('react').className = ''; }
    drawProgress();
  }
  function showSetup() {
    token++; stopVoice(); run = null; cur = null; editing = false; mode = 'q';
    content.innerHTML = '';
    ['fProposal', 'fProposer', 'fProposerDob', 'fContact'].forEach((id) => { $(id).value = ''; });
    members = [blankMember('Self')]; editM = 0;
    const pending = session.current;
    pendingResume = pending ? (pending.policy.proposer || (pending.members[0] && pending.members[0].name) || '—') : null;
    $('bResume').hidden = !pending;
    const n = session.done.length;
    $('sSession').innerHTML = n ? `<span>✓ ${n}</span>
      <button class="nav" id="bAllCsv">⬇ CSV (${n})</button><button class="nav" id="bAllJson">⬇ JSON (${n})</button><button class="nav" id="bClear">✕</button>` : '';
    if (n) {
      $('bAllCsv').addEventListener('click', () => exportCsv(session.done));
      $('bAllJson').addEventListener('click', () => exportJson(session.done));
      $('bClear').addEventListener('click', () => { if (confirm('Delete all saved answers from this device?')) { session = { done: [], current: null }; save(); showSetup(); } });
    }
    $('fTips').checked = tipsOn;
    S.setTop(T('Your details'), 0);
    showOverlay('setup');
    applyLang();
    poses.set(now(), S.P.wave);
    later(2.4, () => { if (!run) poses.set(now(), S.P.rest); });
  }
  function readOptions() {
    voiceOn = $('fVoice').checked;
    if (tipsOn !== $('fTips').checked) { tipsOn = $('fTips').checked; store(TIPS_PREF, tipsOn ? 'on' : 'off'); }
  }
  $('bStart').addEventListener('click', () => {
    const bad = members.findIndex((m) => !memberOk(m));
    if (bad >= 0) { editM = bad; drawMembers(); return; }
    readOptions();
    const policy = { proposal: $('fProposal').value.trim(), proposer: $('fProposer').value.trim() || members[0].name.trim(),
      proposerDob: $('fProposerDob').value, contact: $('fContact').value.trim(), date: new Date().toISOString() };
    startPolicy(newCase(policy, members));
  });
  $('bResume').addEventListener('click', () => { readOptions(); startPolicy(session.current); });
  // one session for every member entered
  function newCase(policy, list) {
    return { policy, members: list.map(({ autoName, ...m }, i) => ({ ...m, name: m.name.trim(), no: i + 1 })), lang, answers: {}, measures: {}, pos: 0,
      startedAt: new Date().toISOString() };
  }

  // "Why this matters": the 30-second explainer, then back to the setup screen as it was.
  $('bWhy').addEventListener('click', () => {
    readOptions();
    mode = 'why';
    showOverlay(null);
    S.setTop(T('Why it matters'), 0);
    play(D.explainer, 0);
  });
  function endWhy() {
    token++; stopVoice(); run = null; mode = 'q';
    content.innerHTML = '';
    poses.set(now(), S.P.rest);
    S.setTop(T('Your details'), 0);
    showOverlay('setup');
  }

  // ---------- answers in words (review, transcript, exports) ----------
  const QUESTIONS = D.items.filter((it) => it.num);
  // One member's answer to one question: { a: 'Yes' | 'No' | 'Not applicable' | value, lines: [[label, value]] }.
  // tr = translate (on screen) or keep English (transcript, exports).
  function answerFor(c, it, m, tr) {
    const t = tr ? T : (s) => s, l = tr ? L : EN;
    if (it.answer.type === 'measures') {
      const r = c.measures[m] || {};
      const h = r.cm ? (r.unit === 'ft' ? `${r.ft} ft ${r.in || 0} in (${r.cm} cm)` : `${r.cm} cm`) : '';
      return { a: h && r.kg ? 'Given' : '', lines: [[t('Height'), h], [t('Weight'), r.kg ? `${r.kg} kg` : '']] };
    }
    if (!eligible(it, c.members[m])) return { a: 'Not applicable', lines: [] };
    const A = c.answers[it.id];
    if (!A || (A.by && !A.by[m]) || (!A.by && !A.answer)) return { a: '', lines: [] };
    if (A.answer === 'No' || !A.who.includes(m)) return { a: 'No', lines: [] };
    const form = A.details[m] || {}, lines = [];
    const txt = (o) => (tr ? T(o) : o);
    const findOpt = (list, en) => { const o = (list || []).find((x) => EN(x) === en); return o ? l(o) : txt(en); };
    const many = multiDisease(it, form), ds = diseasesOf(form);
    for (const f of D.forms[it.answer.form]) {
      if (many && PER_DISEASE.includes(f.id)) {   // "Diabetes: 6 years; Hypertension: 2 years"
        const parts = ds.filter((d) => !f.showIf || Object.values(f.showIf)[0] === d)
          .map((d) => [diseaseName(it, form, d, l), valueOf(f, ((form.per || {})[d] || {})[f.id])]).filter(([, x]) => x);
        if (parts.length || f.req) lines.push([l(f.label), parts.map(([n, x]) => `${n}: ${x}`).join('; ')]);
        continue;
      }
      const v = form[f.id];
      if (f.showIf) { const [k, want] = Object.entries(f.showIf)[0]; if (!(form[k] && form[k].sel && form[k].sel.includes(want))) continue; }
      const s = valueOf(f, v);
      if (s || f.req) lines.push([l(f.label), s]);
    }
    return { a: 'Yes', lines };
    function valueOf(f, v) {
      let s = '';
      switch (f.type) {
        case 'pick': s = v && typeof v === 'object' ? [...(v.sel || []).map((x) => findOpt(it.answer.list, x)), v.other].filter(Boolean).join(', ') : (v || ''); break;
        case 'choice': s = v ? findOpt(f.options, v) : ''; break;
        case 'number': s = filled(v) ? `${v} ${t(f.unit)}` : ''; break;
        case 'duration': s = v && v.n ? `${v.n} ${t(v.unit || '')}` : ''; break;
        case 'month': case 'date': case 'text': s = v || ''; break;
        case 'multi': s = v ? [...(v.sel || []).map((x) => findOpt(f.options, x)), v.details].filter(Boolean).join(', ') : ''; break;
        case 'labs': s = v ? [v.text, v.files && v.files.length ? v.files.map((x) => x.name).join(', ') : ''].filter(Boolean).join(' · ') : ''; break;
        case 'yesno': s = v && v.v ? [txt(v.v), ...(v.sel || []).map((x) => findOpt(it.answer[f.pickFrom], x)), v.details].filter(Boolean).join(', ') : ''; break;
        case 'habit': s = v && +v.qty > 0 ? [f.named && v.name, `${v.qty} ${v.unit ? findOpt(f.units, v.unit) : ''}`.trim(), v.years ? `${v.years} ${t('years')}` : ''].filter(Boolean).join(', ') : ''; break;
        default: s = '';
      }
      return s;
    }
  }

  // ---------- review, grouped by member ----------
  let reviewTab = 0;
  function showReview(tab) {
    token++; stopVoice(); run = null;
    hideTip();
    if (tab == null) { poses.set(now(), S.P.namaste); later(2, () => poses.set(now(), S.P.rest)); }
    reviewTab = Math.min(tab || 0, cur.members.length - 1);
    const p = cur.policy;
    $('rWho').textContent = [p.proposer, p.proposal && `#${p.proposal}`, T('{n} members', { n: cur.members.length })].filter(Boolean).join(' · ');
    const yesQs = QUESTIONS.filter((it) => it.answer.type === 'gate' && cur.answers[it.id] && cur.answers[it.id].answer === 'Yes').length;
    $('rStats').innerHTML = `<span class="stat yes">${T('{n} YES', { n: yesQs })}</span>`
      + (cur.tips.tried ? `<span class="stat tip">💡 ${T('{n} health tips tried', { n: cur.tips.tried })}</span>` : '');
    $('rTabs').innerHTML = cur.members.map((m, i) => `<button data-tab="${i}" class="${i === reviewTab ? 'on' : ''}">${esc(T('Member {n}', { n: m.no || i + 1 }))} · ${esc(m.name)}</button>`).join('');
    $('rTabs').hidden = cur.members.length < 2;
    const m = reviewTab;
    $('rList').innerHTML = `<div class="rMember">${esc(memberLabel(cur.members[m], m))}${cur.members[m].dob ? ` · ${esc(T('Date of birth'))} ${esc(cur.members[m].dob)}` : ''}</div>`
      + QUESTIONS.map((it) => {
        const x = answerFor(cur, it, m, true);
        const shown = it.answer.type === 'measures' ? (x.a ? '✓' : T('Not answered')) : x.a ? T(x.a) : T('Not answered');
        const cls = x.a === 'Yes' ? 'yes' : x.a === 'No' ? 'no' : x.a === 'Not applicable' ? 'na' : it.answer.type === 'measures' ? '' : 'miss';
        const lines = x.lines.filter(([, v]) => v).map(([k, v]) => `<span class="rd"><b>${esc(k)}:</b> ${esc(v)}</span>`).join('');
        return `<div class="row ${cls}"><span class="rn">Q${it.num}</span><span class="rq">${esc(L(it.title))}${lines}</span>
          <span class="ra">${esc(shown)}</span>${x.a === 'Not applicable' ? '<span></span>' : `<button class="edit" data-num="${it.num}">${T('Edit')}</button>`}</div>`;
      }).join('');
    S.setTop(T('Review'), 1);
    showOverlay('review');
    session.current = cur; save();
  }
  $('rTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) showReview(+b.dataset.tab); });
  $('rList').addEventListener('click', (e) => {
    const b = e.target.closest('.edit'); if (!b) return;
    const idx = D.items.findIndex((x) => x.num === +b.dataset.num);
    cur.pos = flow.indexOf(idx); editing = true; editPerson = reviewTab; showOverlay(null); play(D.items, idx);
  });

  // ---------- declaration ----------
  function drawDeclaration() {
    const name = cur.policy.proposer || cur.members[0].name;
    $('decText').textContent = L(D.declaration).split('{name}').join(name);
    $('decAgree').checked = !!cur.declared;
    $('bAgree').disabled = !$('decAgree').checked;
  }
  $('bToDeclare').addEventListener('click', () => { drawDeclaration(); S.setTop(T('Declaration'), 1); showOverlay('declare'); });
  $('decAgree').addEventListener('change', () => { $('bAgree').disabled = !$('decAgree').checked; });
  $('bDecBack').addEventListener('click', () => showReview(reviewTab));
  $('bAgree').addEventListener('click', () => {
    if (!$('decAgree').checked) return;
    cur.declared = { at: new Date().toISOString(), name: cur.policy.proposer || cur.members[0].name, lang };
    session.current = cur; save();
    drawFinal(); S.setTop(T('Completed'), 1); showOverlay('final');
    poses.set(now(), S.P.namaste); later(2, () => poses.set(now(), S.P.rest));
  });

  // ---------- final: guide and transcript ----------
  function drawFinal() {
    $('fSub').textContent = T('Declaration accepted on {d}.', { d: new Date(cur.declared.at).toLocaleString() });
    $('fGuide').innerHTML = D.guide.map((g) => `<li>${esc(L(g))}</li>`).join('');
    $('fTransBody').innerHTML = transcriptHTML(cur);
  }
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString('en-IN') : '');
  // The company's transcript format, one page per member, always in English like the exports.
  function transcriptHTML(c) {
    const p = c.policy;
    return c.members.map((m, i) => `<section class="tr">
      <h1>Medical Examination Report</h1>
      <h2>Transcript of the Digital Medical Verification Report</h2>
      <p class="trIntro">This is the transcript of the answers given for the person to be insured, to the questions asked in the digital medical verification for underwriting the proposal received by Aditya Birla Health Insurance Co. Ltd. These answers form part of the application and the basis for insurance. Please read the transcript carefully. If you disagree with anything, please tell us within 15 days of receiving it; otherwise it is taken as accepted and binding. Please keep it for future reference.</p>
      <table class="trHead">
        <tr><th>Proposal No.</th><td>${esc(p.proposal || '—')}</td><th>Date</th><td>${esc(fmtDate(p.date))}</td></tr>
        <tr><th>Proposer Name</th><td>${esc(p.proposer || '—')}</td><th>DOB of Proposer</th><td>${esc(p.proposerDob || '—')}</td></tr>
        <tr><th>Name of Member</th><td>${esc(m.name)}</td><th>Member ID</th><td>${esc(m.memberId || `Member ${m.no || i + 1}`)}</td></tr>
        <tr><th>DOB of Member</th><td>${esc(m.dob || '—')}</td><th>Gender of Member</th><td>${esc(m.gender)}</td></tr>
        <tr><th>Relationship with Proposer</th><td>${esc(m.relation)}</td><th>Contact Number</th><td>${esc(p.contact || '—')}</td></tr>
      </table>
      <p class="trLead">These are the questions asked during the verification, with the answers:</p>
      <table class="trQ"><tr><th>Question</th><th>YES</th><th>NO</th><th>If YES, details</th></tr>
      ${QUESTIONS.map((it) => {
        const x = answerFor(c, it, i, false);
        if (it.answer.type === 'measures') return x.lines.map(([k, v]) => `<tr><td><b>Q1 · ${esc(k)}</b></td><td colspan="2"></td><td>${esc(v)}</td></tr>`).join('')
          + `<tr><td colspan="4"><b>Have you suffered from any medical or surgical condition in past or currently suffering from or taken advice or undergone investigations for any of the conditions –</b></td></tr>`;
        const yes = x.a === 'Yes', no = x.a === 'No';
        return `<tr class="${yes ? 'y' : ''}"><td><b>Q${it.num}</b> ${esc(it.full || EN(it.title))}</td><td class="c">${yes ? '✓' : ''}</td><td class="c">${no ? '✓' : ''}</td>
          <td>${x.a === 'Not applicable' ? 'Not applicable' : x.lines.map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(v || '—')}</div>`).join('')}</td></tr>`;
      }).join('')}</table>
      <div class="trDec"><b>Declaration given by the prospect during verification:</b> ${esc(EN(D.declaration).split('{name}').join(c.declared ? c.declared.name : p.proposer))}
        <br><b>In agreement with the declaration:</b> ${c.declared ? 'Yes' : 'Not yet'}<br><b>Date and time of medical verification:</b> ${esc(fmtDate(c.declared && c.declared.at))}</div>
    </section>`).join('');
  }
  const TRANSCRIPT_CSS = `body{font-family:Arial,sans-serif;color:#222;margin:24px}h1{font-size:18pt;color:#C91429;margin:0}h2{font-size:12pt;margin:4px 0 10px}
    .trIntro,.trLead{font-size:9.5pt;color:#444;line-height:1.4}table{width:100%;border-collapse:collapse;font-size:9.5pt;margin:8px 0 14px}
    th,td{border:1px solid #CFCFCF;padding:5px 7px;text-align:left;vertical-align:top}th{background:#F5F6F7}.trQ tr.y td{background:#FFF5F6}
    td.c{text-align:center;font-weight:700;width:44px}.trDec{font-size:9.5pt;line-height:1.5;border-top:2px solid #C91429;padding-top:8px}
    section.tr{page-break-after:always;margin-bottom:28px}@page{margin:14mm}`;
  $('bPrint').addEventListener('click', () => {
    // the print sheet's styles apply only when printing, so they can't touch the app's own page
    document.getElementById('print').innerHTML = `<style>@media print { ${TRANSCRIPT_CSS} }</style>` + transcriptHTML(cur);
    window.print();
  });
  $('bDownT').addEventListener('click', () => download(fileBase([cur]) + '_Transcript.html',
    `<!doctype html><html><head><meta charset="utf-8"><title>Transcript of the Digital Medical Verification Report</title><style>${TRANSCRIPT_CSS}</style></head><body>${transcriptHTML(cur)}</body></html>`, 'text/html'));
  $('bDone').addEventListener('click', () => {
    session.done.push({ ...cur, completedAt: new Date().toISOString() });
    session.current = null; save();
    showSetup();
  });

  // ---------- exports: one row per member per question, every follow-up answer in its own column ----------
  const FIELD_COLS = [...new Map(Object.values(D.forms).flat().map((f) => [f.id, f])).values()];
  function rowsFor(list) {
    const out = [];
    for (const c of list) {
      c.members.forEach((m, mi) => {
        const r = c.measures[mi] || {}, bmi = bmiOf(r.cm, r.kg);
        for (const it of QUESTIONS) {
          const x = answerFor(c, it, mi, false);
          const row = { proposal: c.policy.proposal, policyNo: c.policy.policyNo || '', proposer: c.policy.proposer, proposerDob: c.policy.proposerDob, contact: c.policy.contact,
            member: m.no || mi + 1, memberName: m.name, memberId: m.memberId, relation: m.relation, gender: m.gender, marital: m.marital, dob: m.dob,
            language: D.langs[c.lang] ? c.lang : 'en', q: it.num, question: it.full || EN(it.title),
            answer: it.answer.type === 'measures' ? [`height ${r.cm || ''} cm`, `weight ${r.kg || ''} kg`, bmi ? `BMI ${bmi.value} ${bmi.cat}` : ''].filter(Boolean).join('; ') : x.a };
          const lines = Object.fromEntries(x.lines);
          for (const f of FIELD_COLS) row[f.id] = lines[EN(f.label)] || '';
          row.answeredAt = (c.answers[it.id] || {}).answeredAt || '';
          row.declaredAt = c.declared ? c.declared.at : '';
          out.push(row);
        }
      });
    }
    return out;
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    later(2, () => URL.revokeObjectURL(a.href));
  }
  const fileBase = (list) => {
    const who = list.length === 1 ? (list[0].policy.proposal || list[0].policy.proposer || 'policy') : `${list.length}-policies`;
    return `HealthAssessment_${String(who).replace(/[^\w-]+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
  };
  function exportCsv(list) {
    const rows = rowsFor(list), cols = Object.keys(rows[0]);
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    download(fileBase(list) + '.csv', '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n'), 'text/csv');
  }
  function exportJson(list) {
    const policies = list.map((c) => ({ ...c, bmi: c.members.map((_, i) => bmiOf((c.measures[i] || {}).cm, (c.measures[i] || {}).kg)) }));
    download(fileBase(list) + '.json', JSON.stringify({ exportedAt: new Date().toISOString(), policies }, null, 2), 'application/json');
  }
  $('bCsv').addEventListener('click', () => exportCsv([cur]));
  $('bJson').addEventListener('click', () => exportJson([cur]));

  // ---------- progress, reactions and help ----------
  const STEPS = [['Basic details', 1, 1], ['Medical history', 2, 13], ['Medicines & lifestyle', 14, 16], ['Review & declaration', 99, 99]];
  const answeredQ = (it) => (it.answer.type === 'measures'
    ? people(it).every(measureOk) || flow.indexOf(D.items.indexOf(it)) < cur.pos   // optional: done once passed
    : people(it).every((m) => !!byOf(it, m)));
  function drawProgress() {
    $('progress').style.display = cur && mode === 'q' ? '' : 'none';
    if (!cur || mode !== 'q') return;
    drawAskFor();
    const inFlow = QUESTIONS.filter((it) => flow.includes(D.items.indexOf(it)));
    const nowNum = run && run.it.num ? run.it.num : run ? (D.items.slice(run.i).find((x) => x.num) || {}).num : 99;
    $('steps').innerHTML = STEPS.map(([label, a, b], k) => {
      const nums = inFlow.filter((it) => it.num >= a && it.num <= b);
      const here = nowNum >= a && nowNum <= b;
      const done = !here && (a === 99 ? !!cur.declared : nums.every(answeredQ));
      return `<li class="${done ? 'done' : here ? 'now' : ''}"><i>${done ? '✓' : k + 1}</i><span>${esc(T(label))}</span></li>`;
    }).join('');
    const left = inFlow.filter((it) => !answeredQ(it)).length;
    const mins = Math.round(left * 20 / 60);
    $('timeLeft').textContent = MOBILE
      ? (left === 0 ? '✓' : mins < 1 ? T('< 1 min') : T('{n} min', { n: mins }))
      : left === 0 ? T('Completed') : mins < 1 ? T('Less than a minute left') : T('About {n} min left', { n: mins });
  }

  // A short reply from the presenter, with a nod; some are spoken (key = one of D.reactions).
  let nodT = -10, reactTimer = null, reactVoice = null, reactKey = null;
  function react(text, key = null) {
    nodT = now();
    clearTimeout(reactTimer);
    if (MOBILE) {
      $('pCapText').textContent = text;
      $('pCap').classList.add('react');
      reactTimer = setTimeout(() => { $('pCap').classList.remove('react'); }, key ? 4200 : 1300);
    } else {
      $('react').textContent = text;
      $('react').className = 'show';
      reactTimer = setTimeout(() => { $('react').className = ''; }, key ? 4200 : 1300);
    }
    if (key && voiceOn && D.reactions[key]) {
      reactVoice = reactVoice || new Audio();
      reactKey = key;
      reactVoice.src = L(D.reactions[key].audio);
      reactVoice.play().catch(() => {});
    }
  }

  $('bHelp').addEventListener('click', () => {
    $('help').className = cur && cur.callBack ? 'card show asked' : 'card show';
  });
  $('helpClose').addEventListener('click', () => { $('help').className = 'card'; });
  $('bCallBack').addEventListener('click', () => {
    if (cur) { cur.callBack = new Date().toISOString(); save(); }
    $('help').className = 'card show asked';
  });

  // ---------- sound on phones, and "install as an app" ----------
  let unlocked = false;
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
    const w = (o, s) => [...s].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    b.fill(128, 44);
    const url = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
    reactVoice = reactVoice || new Audio();
    [voice, reactVoice].forEach((a) => {
      if (a.src && !a.paused) return;
      a.src = url;
      const p = a.play();
      if (p) p.catch(() => {});
    });
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* no audio */ }
  }
  ['touchend', 'click', 'keydown'].forEach((ev) => addEventListener(ev, unlockAudio, { capture: true }));

  let installEvt = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; drawInstall(); });
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function drawInstall() {
    const box = $('sInstall');
    if (!MOBILE || standalone() || location.protocol === 'file:') { box.innerHTML = ''; return; }
    if (installEvt) {
      box.innerHTML = `<button class="nav" id="bInstall">📲 ${esc(T('Install app'))}</button>`;
      $('bInstall').addEventListener('click', async () => {
        try { installEvt.prompt(); } catch (e) { return; }   // the phone only allows it straight after a tap
        try { await installEvt.userChoice; } catch (e) { /* dismissed */ }
        installEvt = null; drawInstall();
      });
    } else box.innerHTML = isIOS ? `<span>📲 ${esc(T('To install: open the Share menu, then tap “Add to Home Screen”.'))}</span>` : '';
  }

  // ---------- frame loop ----------
  const RIGHT_LABEL = { WELCOME: 'Welcome', 'MEDICAL HISTORY': 'Medical history', 'ALL DONE': 'Completed', 'WHY IT MATTERS': 'Why it matters' };
  function frame() {
    const t = now();
    if (run) {
      const tl = t - run.t0;
      const cin = ease(clamp(tl / 0.4));
      content.style.opacity = cin;
      content.style.transform = `translateY(${(1 - cin) * (MOBILE ? 8 : 18)}px)`;
      S.updateContent(run.ctx, tl, (k) => run.segStarts[k], run.seg, run.speaking, run.body.at(tl), t);
      if (mode === 'why') S.setTop(T('Why it matters'), (run.i + clamp(tl / 6)) / D.explainer.length);
      else {
        const inFlow = QUESTIONS.filter((it) => flow.includes(D.items.indexOf(it)));
        S.setTop(run.it.num ? T('Question {n} of {t}', { n: run.it.num, t: TOTAL_Q }) : T(RIGHT_LABEL[run.it.chip.en] || ''), inFlow.filter(answeredQ).length / Math.max(1, inFlow.length));
      }
      const waiting = run.done && isQuestion(run.it);
      root.querySelectorAll('.listen i').forEach((el, k) => {
        el.style.height = (waiting ? 10 + 22 * Math.abs(Math.sin(t * 5.2 + k * 1.3)) * (0.5 + 0.5 * Math.sin(t * 2.1 + k)) : 8) + 'px';
        el.style.opacity = waiting ? 1 : 0.3;
      });
    }
    drawTip(t);
    const nodAmt = t - nodT < 0.7 ? Math.sin(Math.PI * (t - nodT) / 0.7) : 0;
    S.drawPresenter(poses.at(t), mouthNow(), t, run && run.done && isQuestion(run.it) ? 0.35 : 0, nodAmt);
    if (MOBILE) {   // a fade at the bottom when there is more below
      const m = $('mMain'), more = m.scrollTop + m.clientHeight < m.scrollHeight - 6;
      if (more !== $('mBody').classList.contains('more')) $('mBody').classList.toggle('more', more);
    }
    requestAnimationFrame(frame);
  }

  // Hooks for the checks in qa.js, features.js and motion.js; only present when the page is opened with ?qa.
  if (/[?&]qa\b/.test(location.search)) {
    // a valid answer for every field, so the checks can see every follow-up filled in
    const sample = (it, f) => {
      switch (f.type) {
        case 'pick': return it.answer.list && it.answer.list.length ? { sel: [opt(it.answer.list[0])], other: '' } : 'Hypertension, on tablets';
        case 'choice': return opt(f.options[0]);
        case 'number': return String(Math.min(f.max, Math.max(f.min, f.unit === 'month' ? 5 : 35)));
        case 'duration': return { n: '6', unit: 'years' };
        case 'month': return '2025-11';
        case 'date': return new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
        case 'text': return 'Metformin 500 mg twice a day';
        case 'multi': return { sel: [opt(f.options[2])], details: 'Regular check-ups' };
        case 'labs': return { text: 'HbA1c 7.1% (Oct 2025)', files: [] };
        case 'yesno': return f.pickFrom ? { v: 'Yes', sel: [opt(it.answer[f.pickFrom][0])], details: '' } : { v: 'Yes', details: 'Mild, under control' };
        case 'habit': return f.id === 'smoke' ? { qty: '5', unit: opt(f.units[0]), years: '10' } : null;
        default: return null;
      }
    };
    const SAMPLE = [
      { name: 'Ravi Kumar Deshpande', relation: 'Self', gender: 'Male', marital: 'Married', dob: '1981-04-12', memberId: 'M-0001' },
      { name: 'Priya Ravi Deshpande', relation: 'Spouse', gender: 'Female', marital: 'Married', dob: '1984-09-03', memberId: '' },
      { name: 'Arjun Deshpande', relation: 'Son', gender: 'Male', marital: 'Unmarried', dob: '2014-06-30', memberId: '' },
      { name: 'Ananya Deshpande', relation: 'Daughter', gender: 'Female', marital: 'Unmarried', dob: '2010-01-22', memberId: '' },
    ];
    window.QA = {
      start(code, n = 3) {
        voiceOn = false; setLang(code);
        startPolicy(newCase({ proposal: 'PR-2026-0001', proposer: SAMPLE[0].name, proposerDob: SAMPLE[0].dob, contact: '9800000000', date: new Date().toISOString() }, SAMPLE.slice(0, n)));
        token++;
      },
      item(i) { hideTip(); $('react').className = ''; mode = 'q'; editing = false; cur.pos = Math.max(0, flow.indexOf(i)); play(D.items, i); token++; },
      yes() { answerYesNo('Yes'); },
      no() { answerYesNo('No'); },
      // YES for everyone it can apply to (the details on screen stay on screen)
      pickAll() { const it = run.it, a = ans(it); eligibleIdx(it).forEach((m) => { (a.by = a.by || {})[m] = 'Yes'; }); syncAns(it); picks = people(it);
        if (curM == null) curM = picks[0]; save(); drawPeople(); showDetails(it); refreshNav(); },
      person(m) { focusPerson(m, false); },
      choose(list) { setPicks(list, false); },
      cur() { return curM; },
      picks() { return picks.slice(); },
      // the person on screen picks the first two diseases of the list (each then gets its own section)
      twoDiseases() { const it = run.it, f = (ans(it).details[curM] = ans(it).details[curM] || {});
        f.name = { sel: (it.answer.list || []).slice(0, 2).map(opt), other: '' }; normPer(it, f); drawForms(it); drawLeft(); focusBody(); refreshNav(); },
      people() { return run && isQuestion(run.it) ? people(run.it) : []; },
      fillAll() {
        const it = run.it;
        if (it.answer.type === 'measures') { cur.members.forEach((_, m) => { cur.measures[m] = { unit: 'cm', cm: 165 + m, kg: 60 + m }; }); drawMeasures(); drawLeft(); refreshNav(); return; }
        const a = ans(it);
        a.who.forEach((m) => { const form = (a.details[m] = {}); D.forms[it.answer.form].forEach((f) => { const v = sample(it, f); if (v != null) form[f.id] = v; }); });
        save(); drawForms(it); drawLeft(); refreshNav(); focusBody();
      },
      valid() { return run ? valid(run.it) : null; },
      flow() { return cur ? flow.map((i) => D.items[i].id) : []; },
      reveal() { cutSpeech(); },
      state() { return run ? { i: run.i, num: run.it.num, id: run.it.id, done: run.done, type: run.it.answer.type, mode, editing, det: $('det').classList.contains('show') } : { mode }; },
      tip(n, trying, open = true) { showTip(D.nudges[n]); if (MOBILE && open) $('tip').classList.add('open'); if (trying) startTry(); token++; },
      help() { $('help').className = 'card show asked'; },
      setup(code) { setLang(code); showSetup(); },
      addMembers(n, at = 1) { $('fProposal').value = 'PR-2026-0001'; $('fProposer').value = SAMPLE[0].name; $('fProposerDob').value = SAMPLE[0].dob; $('fContact').value = '9800000000';
        members = SAMPLE.slice(0, n).map((m) => ({ ...m })); editM = Math.min(at, n - 1); drawMembers(); },
      review(tab) { showReview(tab || 0); },
      declare() { drawDeclaration(); showOverlay('declare'); },
      final() { if (!cur.declared) cur.declared = { at: new Date().toISOString(), name: cur.policy.proposer, lang }; drawFinal(); showOverlay('final'); },
      transcript() { return transcriptHTML(cur); },
      rows() { return rowsFor([cur]); },
    };
  }

  $('fade').style.opacity = 0;
  showSetup();
  requestAnimationFrame(frame);
})();
