// Interactive health assessment: the presenter asks each question in the chosen language, the customer (or an
// operator) records the answers, health tips pop up along the way, and the answers can be reviewed, edited and
// exported. Nothing leaves this device unless it is exported.
(function () {
  const D = window.QDATA, S = window.Stage, BM = window.BodyMap;
  const TOTAL_Q = 31;
  const STORE = 'abhi.health.v1', TIPS_PREF = 'abhi.health.tips';
  const { clamp, ease } = S;
  const now = () => performance.now() / 1000;
  const later = (sec, fn) => setTimeout(fn, sec * 1000);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- language ----------
  let lang = 'en';
  function T(en, vars) {
    let s = (D.tr[en] && D.tr[en][lang]) || en;
    if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
    return s;
  }
  const L = (x) => (x && typeof x === 'object' ? (x[lang] ?? x.en) : x);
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
    $('mBubble').append(root.querySelector('.pFor'));   // "answering for" sits in the question card's corner
    $('mBar').append($('tip'));
    $('mScene').append($('react'));
    root.querySelector('#setup .sOpts').after(root.querySelector('#side .badge'));
    $('mMain').append($('setup'), $('review'));
    $('bReplay').textContent = '⟲'; delete $('bReplay').dataset.t;
    $('presenter').setAttribute('preserveAspectRatio', 'xMidYMax meet');
    $('bPrint').setAttribute('aria-label', 'Print / PDF');
    addEventListener('focusin', (e) => { if (typingIn(e.target)) setTimeout(() => { fit(); e.target.scrollIntoView({ block: 'nearest' }); }, 350); });
    addEventListener('focusout', () => setTimeout(fit, 100));
    // Only the middle area scrolls; if the browser shifts the screen itself (older phones), put it back.
    [root, viewport].forEach((el) => el.addEventListener('scroll', () => {
      if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; }
    }));
    // The answer panel changes height when follow-up boxes, a file list or feet / inches appear: let the question
    // card take its natural height then, so the panel never covers part of it (the middle area scrolls instead).
    new ResizeObserver(() => { if (run && content.style.height && content.style.height !== 'auto') content.style.height = 'auto'; }).observe($('panel'));
  }

  // Desktop: scale the 1920 x 1080 screen to the window. Phone: fill the visible area, which shrinks while the
  // keyboard is open (visualViewport), so the answer panel stays just above the keyboard.
  let appH = innerHeight, fullH = 0, fullW = 0, sceneSmall = false;
  const typingIn = (el) => el && ((el.tagName === 'INPUT' && !['checkbox', 'file', 'button'].includes(el.type)) || el.tagName === 'TEXTAREA');
  // Sideways = how the phone is held, not the shape of the visible area: an open keyboard makes a phone held upright
  // look wide and short, and it must keep the upright layout.
  const held = () => (screen.orientation && screen.orientation.type) ? screen.orientation.type.startsWith('landscape')
    : typeof window.orientation === 'number' ? Math.abs(window.orientation) === 90 : innerWidth > innerHeight;
  const landscape = () => root.classList.contains('land');
  // Height of the presenter tile: smaller on short screens, behind the setup and review cards, and when a long
  // question needs the room.
  function sceneH() {
    if (sceneSmall) return 96;
    const [off, max] = landscape() ? [240, 200] : root.classList.contains('ov') ? [560, 170] : [520, 240];
    return Math.round(clamp(appH - off, 96, max));
  }
  // Her view: head to hips in a short tile, head to mid-thigh in a tall one, with some room around her either way.
  function setScene(h) {
    $('mScene').style.height = h + 'px';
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
      // keyboard open: hide the header so the answer box stays in view
      const kb = appH < fullH - 120 && typingIn(document.activeElement);
      root.classList.toggle('kb', kb);
      root.classList.toggle('land', held() && innerWidth > innerHeight && innerHeight <= 520 && !kb);
      setScene(sceneH());
      if (run && content.style.height && content.style.height !== 'auto') content.style.height = 'auto';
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
  let session = load(STORE) || load('abhi.digimer.v1') || { members: [], current: null };   // the old key is from before the rename
  const save = () => store(STORE, session);
  let tipsOn = load(TIPS_PREF) !== 'off';
  let cur = null;   // { member, lang, answers: { [num]: record }, pos, tips, startedAt }

  const isQuestion = (it) => it.answer && it.answer.type !== 'none';
  function applies(it, m) {
    if (it.only === 'female') return m.gender === 'Female';
    if (it.only === 'marriedWoman') return m.gender === 'Female' && m.marital === 'Married' && ['Self', 'Spouse'].includes(m.relation);
    return true;
  }
  let flow = [];
  function startMember(c) {
    cur = c;
    cur.tips = cur.tips || { shown: [], tried: 0, lastQ: null };
    setLang(cur.lang || lang);
    flow = D.items.map((_, i) => i).filter((i) => applies(D.items[i], cur.member));
    D.items.forEach((it) => {
      if (it.num && !applies(it, cur.member)) cur.answers[it.num] = { num: it.num, answer: 'Not applicable', auto: true };
    });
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
    const segs = [...D.items, ...D.explainer].flatMap((it) => it.segs).concat([D.reactions.yes]);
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
    const gender = (cur ? cur.member.gender : form.gender) === 'Female' ? 'female' : 'male';
    buildPanel(it);   // first, so the phone layout knows how much room the question card has
    drawProgress();
    const build = () => { fitBubble(); run.ctx = S.buildContent(loc(it), it.gender && !cur ? it.gender : gender, MOBILE ? $('bodyTile') : null); };
    const over = () => { const col = content.querySelector('.textcol'); return col.scrollHeight > col.clientHeight + 1; };
    if (MOBILE) sceneSmall = false;
    build();
    if (MOBILE) {
      if (over()) { sceneSmall = true; build(); }
      if (over()) content.style.height = 'auto';   // still too long: the page scrolls
      $('mMain').scrollTop = 0;
      if ($('pFollow').classList.contains('show')) showCard();
    }
    run.body = S.bodyTrack();
    run.specs = S.bodySpecs(it);
    later(it.pre, () => playSeg(0, tok));
  }

  // Phone: give the question card the height left under the presenter, so buildContent can shrink the text and
  // pictures to fit it; anything that still doesn't fit scrolls.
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
  // Phone, after a YES: the follow-up boxes take room, so make sure the question's title is still in view.
  function showCard() {
    requestAnimationFrame(() => {
      const main = $('mMain'), t = content.querySelector('.title');
      if (!t) return;
      const over = t.getBoundingClientRect().bottom - main.getBoundingClientRect().bottom + 14;
      if (over > 0) main.scrollTop += over;
    });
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
      focusMain();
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
    if (reactVoice && !reactVoice.paused) return L(D.reactions.yes.mouth)[Math.floor(reactVoice.currentTime * D.fps)] || 0;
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
    if (mode === 'why') return;
    let p = cur.pos - 1;
    while (p > 0 && !isQuestion(D.items[flow[p]])) p--;
    if (p < 0 || !isQuestion(D.items[flow[p]])) return;
    editing = false; cur.pos = p; save(); play(D.items, flow[p]);
  }
  function replay() { if (run) play(run.list, run.i); }
  function next() {
    if (!run) return;
    const it = run.it;
    if (isQuestion(it) && !valid(it)) { $('bNext').classList.remove('shake'); void $('bNext').offsetWidth; $('bNext').classList.add('shake'); return; }
    cutSpeech();
    advance();
  }

  // ---------- answers ----------
  const rec = (num) => cur.answers[num] || (cur.answers[num] = { num });
  function stamp(r) { r.answeredAt = new Date().toISOString(); r.secs = Math.round((now() - run.t0) * 10) / 10; r.auto = false; }
  function valid(it) {
    const a = it.answer, r = cur.answers[it.num];
    if (a.type === 'upload') return true;
    if (a.type === 'number') return !!(r && (a.field === 'height' ? r.cm : r.kg));
    return !!(r && (r.answer === 'Yes' || r.answer === 'No'));
  }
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
    $('bNext').disabled = isQuestion(it) && !valid(it);
    $('bNext').textContent = !isQuestion(it) ? T('Skip ▶') : editing ? T('Save ▶') : T('Next ▶');
    $('bBack').disabled = mode === 'why' || !flow.slice(0, cur.pos).some((i) => isQuestion(D.items[i]));
  }

  function buildPanel(it) {
    const a = it.answer, main = $('pMain'), follow = $('pFollow');
    follow.className = ''; follow.innerHTML = ''; $('panel').classList.remove('fol');
    $('pCapText').textContent = ''; $('pCap').classList.remove('react');
    const r = it.num && cur ? cur.answers[it.num] : null;
    if (a.type === 'yesno') {
      main.innerHTML = `<button class="ans yes" data-v="Yes">${T('YES')}</button><button class="ans no" data-v="No">${T('NO')}</button>
        <div class="listen"><i></i><i></i><i></i><i></i><i></i></div><div class="pHint">${esc(it.only ? T('Say YES or NO') : L(a.hint))}</div>`;
      main.querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => answerYesNo(b.dataset.v)));
      if (r && r.answer) markYesNo(r.answer);
      if (r && r.answer === 'Yes' && a.follow) showFollow(it);
    } else if (a.type === 'number' && a.field === 'height') {
      const ft = r && r.unit === 'ft';
      main.innerHTML = `<div class="num" id="hCmBox"><input id="hCm" type="number" inputmode="decimal" min="50" max="250" placeholder="160"><span class="unit">cm</span></div>
        <div class="num" id="hFtBox"><input id="hFt" class="small" type="number" min="1" max="8" placeholder="5"><span class="unit">ft</span><input id="hIn" class="small" type="number" min="0" max="11" placeholder="3"><span class="unit">in</span></div>
        <div class="seg" id="hUnit"><button data-u="cm">cm</button><button data-u="ft">${T('feet / inches')}</button></div>
        <div class="pHint">${esc(L(a.hint))}</div>`;
      const setUnit = (u) => { $('hCmBox').style.display = u === 'cm' ? '' : 'none'; $('hFtBox').style.display = u === 'ft' ? '' : 'none';
        $('hUnit').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.u === u)); rec(1).unit = u; };
      $('hUnit').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { setUnit(b.dataset.u); onHeight(); focusMain(); }));
      if (r && r.cm) { if (ft) { $('hFt').value = r.ft; $('hIn').value = r.in; } else $('hCm').value = r.cm; }
      setUnit(ft ? 'ft' : 'cm');
      ['hCm', 'hFt', 'hIn'].forEach((id) => $(id).addEventListener('input', onHeight));
    } else if (a.type === 'number' && a.field === 'weight') {
      main.innerHTML = `<div class="num"><input id="wKg" type="number" inputmode="decimal" min="2" max="300" placeholder="62"><span class="unit">kg</span></div>
        <div class="pHint">${esc(L(a.hint))}</div>`;
      if (r && r.kg) $('wKg').value = r.kg;
      $('wKg').addEventListener('input', onWeight);
    } else if (a.type === 'upload') {
      main.innerHTML = `<label class="filebtn"><svg width="30" height="30" viewBox="0 0 34 34"><path d="M17 28 V7 M8 15 L17 6 L26 15" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>${T('Choose files')}
        <input id="upFiles" type="file" multiple accept=".pdf,image/*"></label><div class="files" id="upList"></div>`;
      const show = () => { const f = (cur.answers[31] || {}).files || [];
        $('upList').innerHTML = f.length ? f.map((x) => `📄 ${esc(x.name)} <span style="color:#9AA7B8">(${Math.max(1, Math.round(x.size / 1024))} KB)</span>`).join('<br>') : `${esc(L(a.hint))} · ${T('optional — press Next to skip')}`; };
      $('upFiles').addEventListener('change', (e) => {
        const r1 = rec(31); r1.files = [...e.target.files].map((f) => ({ name: f.name, size: f.size, type: f.type }));
        r1.answer = r1.files.length ? `${r1.files.length} file(s)` : 'None'; stamp(r1); save(); show(); cutSpeech();
      });
      show();
    } else {
      const text = mode === 'why' ? 'Watching: why this matters — it returns to the start when done.'
        : run.i === D.items.length - 1 ? 'All questions done — the review opens next.' : 'Listening to the presenter — the questions start automatically.';
      main.innerHTML = `<div class="pInfo">${T(text)}</div>`;
    }
    if (a.type === 'number') focusMain();
    refreshNav();
  }

  function focusMain() {
    if (MOBILE) return;   // on a phone the keyboard would cover the screen while she is still asking
    const el = $('hCmBox') && $('hCmBox').style.display !== 'none' ? $('hCm') : $('hFtBox') && $('hFtBox').style.display !== 'none' ? $('hFt') : $('wKg');
    if (el) el.focus({ preventScroll: true });
  }

  function onHeight() {
    const r = rec(1);
    let cm = null;
    if (r.unit === 'ft') {
      const f = parseFloat($('hFt').value), i = parseFloat($('hIn').value || '0');
      if (f >= 1 && f <= 8 && i >= 0 && i < 12) { cm = Math.round(f * 30.48 + i * 2.54); r.ft = f; r.in = i; r.answer = `${f} ft ${i} in (${cm} cm)`; }
    } else {
      const v = parseFloat($('hCm').value);
      if (v >= 50 && v <= 250) { cm = Math.round(v); r.answer = `${cm} cm`; }
    }
    r.cm = cm;
    if (!cm) r.answer = '';
    else { stamp(r); cutSpeech(); }
    save(); refreshNav();
  }
  function onWeight() {
    const r = rec(2), v = parseFloat($('wKg').value);
    r.kg = v >= 2 && v <= 300 ? Math.round(v * 10) / 10 : null;
    r.answer = r.kg ? `${r.kg} kg` : '';
    if (r.kg) { stamp(r); cutSpeech(); }
    save(); refreshNav();
  }

  function markYesNo(v) { $('pMain').querySelectorAll('.ans').forEach((b) => b.classList.toggle('sel', b.dataset.v === v)); }
  function answerYesNo(v) {
    if (!run || mode === 'why') return;
    const it = run.it;
    if (!it.answer || it.answer.type !== 'yesno') return;
    const r = rec(it.num);
    r.answer = v; stamp(r);
    if (v === 'No') { delete r.when; delete r.treat; delete r.details; $('panel').classList.remove('fol'); }
    markYesNo(v); cutSpeech(); save(); refreshNav(); drawProgress();
    if (v === 'Yes' && it.answer.follow) {
      showFollow(it); if (!MOBILE) $('fDet').focus({ preventScroll: true });
      react(L(D.reactions.yes.say), true);
      return;
    }
    react(`${T('Got it')} 👍`);
    $('pFollow').className = '';
    const i = run.i;
    later(0.45, () => { if (run && run.i === i && mode === 'q' && cur.answers[it.num].answer === v) advance(); });
  }

  function showFollow(it) {
    const f = it.answer.follow, r = rec(it.num), box = $('pFollow');
    box.innerHTML = `${f.when ? `<label class="f">${esc(L(f.when))}<input id="fWhen" type="month"></label>` : ''}
      ${f.treat ? `<div class="f">${T('On treatment now?')}<div class="seg" id="fTreat"><button data-v="Yes">${T('Yes')}</button><button data-v="No">${T('No')}</button></div></div>` : ''}
      <label class="f det">${T('Details')}<input id="fDet" type="text" autocomplete="off" placeholder="${esc(L(f.detail))}"></label>`;
    box.className = 'show';
    if (MOBILE) {
      // the question stays in view above the boxes, also while the keyboard covers the rest of the screen
      $('pQ').innerHTML = `<span class="pQn">Q${it.num}</span><span class="pQt">${esc(L(it.title))}</span>`;
      $('panel').classList.add('fol');
      content.style.height = 'auto'; showCard();   // the panel just grew: the card scrolls instead of being cut
    }
    if ($('fWhen')) { $('fWhen').value = r.when || ''; $('fWhen').addEventListener('input', (e) => { r.when = e.target.value; save(); }); }
    if ($('fTreat')) {
      const mark = () => $('fTreat').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === r.treat));
      $('fTreat').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { r.treat = b.dataset.v; mark(); save(); }));
      mark();
    }
    $('fDet').value = r.details || '';
    const flag = () => $('fDet').classList.toggle('missing', !r.details);
    $('fDet').addEventListener('input', (e) => { r.details = e.target.value.trim(); flag(); save(); });
    flag();
  }

  // ---------- health tips ----------
  // At most one tip every 4 questions, each tip once per member, and none once the customer stops them.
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

  // ---------- keyboard ----------
  addEventListener('keydown', (e) => {
    if ($('setup').classList.contains('show') || $('review').classList.contains('show') || !run || (tip && tip.trying)) return;
    const tag = document.activeElement && document.activeElement.tagName;
    const typing = (tag === 'INPUT' && document.activeElement.type !== 'checkbox') || tag === 'SELECT';
    if (e.key === 'Enter') { e.preventDefault(); next(); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const act = { y: () => answerYesNo('Yes'), n: () => answerYesNo('No'), b: back, arrowleft: back, r: replay, arrowright: next }[k];
    // preventDefault so the key isn't also typed into a box that the action focuses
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
    if ($('setup').classList.contains('show')) S.setTop(T('Your details'), 0);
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

  // ---------- setup ----------
  const form = { gender: null, marital: null, relation: null };
  let pendingResume = null;
  function showOverlay(id) {
    ['setup', 'review'].forEach((o) => $(o).classList.toggle('show', o === id));
    $('panel').style.display = id ? 'none' : '';
    content.style.visibility = id ? 'hidden' : '';
    $('side').style.visibility = id ? 'hidden' : '';
    if (MOBILE) { $('mBubble').style.display = id ? 'none' : ''; root.classList.toggle('ov', !!id); sceneSmall = false; fit(); $('mMain').scrollTop = 0; }
    if (id) { hideTip(); $('help').className = 'card'; $('react').className = ''; }
    drawProgress();
  }
  function showSetup() {
    token++; stopVoice(); run = null; cur = null; editing = false; mode = 'q';
    content.innerHTML = '';
    $('fName').value = ''; $('fApp').value = '';
    Object.keys(form).forEach((k) => { form[k] = null; });
    root.querySelectorAll('#setup .seg[data-f] button').forEach((b) => b.classList.remove('on'));
    const pending = session.current;
    pendingResume = pending ? (pending.member.name || '—') : null;
    $('bResume').hidden = !pending;
    const n = session.members.length;
    $('sSession').innerHTML = n ? `<span>✓ ${n}</span>
      <button class="nav" id="bAllCsv">⬇ CSV (${n})</button><button class="nav" id="bAllJson">⬇ JSON (${n})</button><button class="nav" id="bClear">✕</button>` : '';
    if (n) {
      $('bAllCsv').addEventListener('click', () => exportCsv(session.members));
      $('bAllJson').addEventListener('click', () => exportJson(session.members));
      $('bClear').addEventListener('click', () => { if (confirm('Delete all saved answers from this device?')) { session = { members: [], current: null }; save(); showSetup(); } });
    }
    $('fTips').checked = tipsOn;
    S.setTop(T('Your details'), 0);
    showOverlay('setup');
    applyLang();
    checkSetup();
    poses.set(now(), S.P.wave);
    later(2.4, () => { if (!run) poses.set(now(), S.P.rest); });
  }
  function checkSetup() { $('bStart').disabled = !(form.gender && form.marital && form.relation); }
  root.querySelectorAll('#setup .seg[data-f]').forEach((seg) => seg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    form[seg.dataset.f] = b.dataset.v;
    seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    checkSetup();
  })));
  function readOptions() {
    voiceOn = $('fVoice').checked;
    if (tipsOn !== $('fTips').checked) { tipsOn = $('fTips').checked; store(TIPS_PREF, tipsOn ? 'on' : 'off'); }
  }
  $('bStart').addEventListener('click', () => {
    readOptions();
    const member = { name: $('fName').value.trim(), appNo: $('fApp').value.trim(), ...form };
    startMember({ member, lang, answers: {}, pos: 0, startedAt: new Date().toISOString() });
  });
  $('bResume').addEventListener('click', () => { readOptions(); startMember(session.current); });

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

  // ---------- review and export ----------
  const QUESTIONS = D.items.filter((it) => it.num);
  const CANON = ['Yes', 'No', 'Not applicable', 'None', 'Not answered'];
  function rowInfo(it) {
    const r = cur.answers[it.num] || {};
    const a = r.answer || '';
    const extra = [];
    if (r.when) extra.push(`${T('when')} ${r.when}`);
    if (r.treat) extra.push(`${T('on treatment')}: ${T(r.treat)}`);
    if (r.details) extra.push(r.details);
    if (r.files && r.files.length) extra.push(r.files.map((f) => f.name).join(', '));
    const missing = !a || (a === 'Yes' && it.answer.follow && !r.details);
    const cls = it.answer.type === 'upload' ? '' : !a ? 'miss' : a === 'Yes' ? (missing ? 'yes miss' : 'yes') : a === 'No' ? 'no' : a === 'Not applicable' ? 'na' : '';
    const shown = a || (it.answer.type === 'upload' ? 'None' : 'Not answered');
    return { a, shown: CANON.includes(shown) ? T(shown) : shown, extra: extra.join(' · '), cls, missing: missing && it.answer.type !== 'upload' };
  }
  function showReview() {
    token++; stopVoice(); run = null;
    hideTip();
    poses.set(now(), S.P.namaste);
    later(2, () => poses.set(now(), S.P.rest));
    const m = cur.member;
    $('rWho').textContent = [m.name || '—', m.appNo && `#${m.appNo}`, T(m.gender), T(m.marital), T(m.relation)].filter(Boolean).join(' · ');
    const info = QUESTIONS.map((it) => ({ it, ...rowInfo(it) }));
    const yes = info.filter((x) => x.a === 'Yes').length, gaps = info.filter((x) => x.missing).length;
    $('rStats').innerHTML = `<span class="stat yes">${T('{n} YES', { n: yes })}</span>${gaps ? `<span class="stat warn">${T('{n} need attention', { n: gaps })}</span>` : ''}`
      + (cur.tips.tried ? `<span class="stat tip">💡 ${T('{n} health tips tried', { n: cur.tips.tried })}</span>` : '');
    $('rList').innerHTML = info.map(({ it, shown, extra, cls }) => `<div class="row ${cls}"><span class="rn">Q${it.num}</span>
      <span class="rq">${esc(L(it.title))}${extra ? `<span class="rd">${esc(extra)}</span>` : ''}</span><span class="ra">${esc(shown)}</span>
      ${cur.answers[it.num] && cur.answers[it.num].auto ? '<span></span>' : `<button class="edit" data-num="${it.num}">${T('Edit')}</button>`}</div>`).join('');
    $('rList').querySelectorAll('.edit').forEach((b) => b.addEventListener('click', () => {
      const idx = D.items.findIndex((x) => x.num === +b.dataset.num);
      cur.pos = flow.indexOf(idx); editing = true; showOverlay(null); play(D.items, idx);
    }));
    S.setTop(T('Review'), 1);
    showOverlay('review');
    session.current = cur; save();
  }
  $('bDone').addEventListener('click', () => {
    session.members.push({ ...cur, completedAt: new Date().toISOString() });
    session.current = null; save();
    showSetup();
  });

  // Exports are always in English so they read the same whatever language the customer used.
  function rowsFor(list) {
    const out = [];
    for (const c of list) {
      const bmi = bmiOf((c.answers[1] || {}).cm, (c.answers[2] || {}).kg);
      for (const it of QUESTIONS) {
        const r = c.answers[it.num] || {};
        out.push({ member: c.member.name, appNo: c.member.appNo, gender: c.member.gender, marital: c.member.marital, relation: c.member.relation,
          language: D.langs[c.lang] ? c.lang : 'en', q: it.num, question: it.title.en, answer: r.answer || '', when: r.when || '', onTreatment: r.treat || '',
          details: [r.details, r.files && r.files.map((f) => f.name).join('; '), it.num === 2 && bmi ? `BMI ${bmi.value} ${bmi.cat}` : ''].filter(Boolean).join(' | '),
          answeredAt: r.answeredAt || '', callBackRequested: c.callBack || '' });
      }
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
    const who = list.length === 1 ? (list[0].member.appNo || list[0].member.name || 'member') : `${list.length}-members`;
    return `HealthAssessment_${who.replace(/[^\w-]+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
  };
  function exportCsv(list) {
    const rows = rowsFor(list), cols = Object.keys(rows[0]);
    const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
    download(fileBase(list) + '.csv', '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n'), 'text/csv');
  }
  function exportJson(list) {
    const members = list.map((c) => ({ ...c, bmi: bmiOf((c.answers[1] || {}).cm, (c.answers[2] || {}).kg) }));
    download(fileBase(list) + '.json', JSON.stringify({ exportedAt: new Date().toISOString(), members }, null, 2), 'application/json');
  }
  $('bCsv').addEventListener('click', () => exportCsv([cur]));
  $('bJson').addEventListener('click', () => exportJson([cur]));
  $('bPrint').addEventListener('click', () => {
    const m = cur.member, saved = lang;
    lang = 'en';   // the printed record is in English, like the exports
    // the print sheet sits outside the app screen, so it is looked up in the whole page
    document.getElementById('print').innerHTML = `<div class="member"><h1>Health Assessment</h1>
      <div class="who">${esc([m.name || 'Member', m.appNo && `Application ${m.appNo}`, m.gender, m.marital, `Relationship: ${m.relation}`, `Language: ${D.langs[cur.lang] || 'English'}`].filter(Boolean).join(' · '))}<br>Recorded ${esc(new Date().toLocaleString())}</div>
      <table><tr><th>Q</th><th>Question</th><th>Answer</th><th>Details</th></tr>
      ${QUESTIONS.map((it) => { const x = rowInfo(it); return `<tr class="${x.a === 'Yes' ? 'yes' : ''}"><td>${it.num}</td><td>${esc(it.title.en)}</td><td><b>${esc(x.shown)}</b></td><td>${esc(x.extra)}</td></tr>`; }).join('')}
      </table></div>`;
    lang = saved;
    window.print();
  });

  // ---------- progress, reactions and help (left of the presenter) ----------
  const STEPS = [['Basic details', 1, 2], ['Medical history', 3, 24], ['Medicines & lifestyle', 25, 30], ['Documents & review', 31, 31]];
  function drawProgress() {
    $('progress').style.display = cur && mode === 'q' ? '' : 'none';
    root.querySelector('.pFor').style.display = cur && mode === 'q' ? '' : 'none';
    if (!cur || mode !== 'q') return;
    const m = cur.member;
    $('forWho').textContent = [m.name, T(m.relation)].filter(Boolean).join(' · ');
    const nowNum = run && run.it.num ? run.it.num : (run ? (D.items.slice(run.i).find((x) => x.num) || {}).num : null);
    // the optional upload counts as done once the customer has moved past it
    const passed = (n) => flow.indexOf(D.items.findIndex((x) => x.num === n)) < cur.pos;
    const answered = (n) => !!(cur.answers[n] && cur.answers[n].answer) || (D.items.find((x) => x.num === n).answer.type === 'upload' && passed(n));
    $('steps').innerHTML = STEPS.map(([label, a, b], k) => {
      const nums = QUESTIONS.filter((it) => it.num >= a && it.num <= b).map((it) => it.num);
      const done = nums.every(answered) && !(nowNum >= a && nowNum <= b);
      const here = nowNum >= a && nowNum <= b;
      return `<li class="${done ? 'done' : here ? 'now' : ''}"><i>${done ? '✓' : k + 1}</i><span>${esc(T(label))}</span></li>`;
    }).join('');
    const left = QUESTIONS.filter((it) => !answered(it.num)).length;
    const mins = Math.round(left * 15 / 60);   // about 15 seconds per question
    $('timeLeft').textContent = MOBILE   // short form on phones, so the line never runs out of room
      ? (left === 0 ? '✓' : mins < 1 ? T('< 1 min') : T('{n} min', { n: mins }))
      : left === 0 ? T('Completed') : mins < 1 ? T('Less than a minute left') : T('About {n} min left', { n: mins });
  }

  // A short reply from the presenter after each answer, with a nod; a YES also gets a spoken line.
  let nodT = -10, reactTimer = null, reactVoice = null;
  function react(text, speak = false) {
    nodT = now();
    clearTimeout(reactTimer);
    if (MOBILE) {
      // phone: her reply goes in the caption line above the answer buttons, so it never covers anything
      $('pCapText').textContent = text;
      $('pCap').classList.add('react');
      reactTimer = setTimeout(() => { $('pCap').classList.remove('react'); }, speak ? 4200 : 1300);
    } else {
      $('react').textContent = text;
      $('react').className = 'show';
      reactTimer = setTimeout(() => { $('react').className = ''; }, speak ? 4200 : 1300);
    }
    if (speak && voiceOn) {
      reactVoice = reactVoice || new Audio();
      reactVoice.src = L(D.reactions.yes.audio);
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
  // iPhones only let a page play sound that a tap started, so the first tap plays a moment of silence on both voice
  // players; after that the presenter can speak on her own.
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

  // Android offers its own install prompt; on an iPhone the page explains where "Add to Home Screen" is.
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
        installEvt.prompt();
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
      content.style.transform = `translateY(${(1 - cin) * (MOBILE ? 8 : 18)}px)`;   // phone: stays inside the card's padding
      S.updateContent(run.ctx, tl, (k) => run.segStarts[k], run.seg, run.speaking, run.body.at(tl), t);
      if (mode === 'why') S.setTop(T('Why it matters'), (run.i + clamp(tl / 6)) / D.explainer.length);
      else {
        const answered = Object.values(cur.answers).filter((r) => r.answer).length;
        S.setTop(run.it.num ? T('Question {n} of 31', { n: run.it.num }) : T(RIGHT_LABEL[run.it.chip.en] || ''), answered / TOTAL_Q);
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
    if (MOBILE) {   // a fade at the bottom when there is more of the question below
      const m = $('mMain'), more = m.scrollTop + m.clientHeight < m.scrollHeight - 6;
      if (more !== $('mBody').classList.contains('more')) $('mBody').classList.toggle('more', more);
    }
    requestAnimationFrame(frame);
  }

  // Hook for the layout checks in qa.js; only present when the page is opened with ?qa.
  if (/[?&]qa\b/.test(location.search)) {
    window.QA = {
      start(code) {
        voiceOn = false; setLang(code);
        startMember({ member: { name: 'QA Member', appNo: '', gender: 'Female', marital: 'Married', relation: 'Spouse' }, lang: code, answers: {}, pos: 0 });
        token++;
      },
      item(i) { hideTip(); $('react').className = ''; mode = 'q'; play(D.items, i); token++; },   // token++ stops the speech timers
      yes() { answerYesNo('Yes'); },
      reveal() { cutSpeech(); },
      state() { return run ? { i: run.i, num: run.it.num, done: run.done, type: run.it.answer.type, mode, editing } : { mode }; },   // show everything the question would have shown (for screenshots)
      tip(n, trying, open = true) { showTip(D.nudges[n]); if (MOBILE && open) $('tip').classList.add('open'); if (trying) startTry(); token++; },
      help() { $('help').className = 'card show asked'; },
      setup(code) { setLang(code); showSetup(); },
      review() { showReview(); },
    };
  }

  $('fade').style.opacity = 0;
  showSetup();
  requestAnimationFrame(frame);
})();
