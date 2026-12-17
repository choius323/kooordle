// ===== 자모 분리 =====
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const SPLIT = {
  'ㄲ':'ㄱㄱ','ㄸ':'ㄷㄷ','ㅃ':'ㅂㅂ','ㅆ':'ㅅㅅ','ㅉ':'ㅈㅈ',
  'ㅐ':'ㅏㅣ','ㅒ':'ㅑㅣ','ㅔ':'ㅓㅣ','ㅖ':'ㅕㅣ','ㅘ':'ㅗㅏ','ㅙ':'ㅗㅏㅣ','ㅚ':'ㅗㅣ',
  'ㅝ':'ㅜㅓ','ㅞ':'ㅜㅓㅣ','ㅟ':'ㅜㅣ','ㅢ':'ㅡㅣ',
  'ㄳ':'ㄱㅅ','ㄵ':'ㄴㅈ','ㄶ':'ㄴㅎ','ㄺ':'ㄹㄱ','ㄻ':'ㄹㅁ','ㄼ':'ㄹㅂ','ㄽ':'ㄹㅅ',
  'ㄾ':'ㄹㅌ','ㄿ':'ㄹㅍ','ㅀ':'ㄹㅎ','ㅄ':'ㅂㅅ'
};
const sp = j => [...(SPLIT[j] || j)];

function toJamo(w) {
  const o = [];
  for (const ch of w) {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return null;
    o.push(...sp(CHO[Math.floor(c / 588)]), ...sp(JUNG[Math.floor(c % 588 / 28)]));
    if (c % 28) o.push(...sp(JONG[c % 28]));
  }
  return o;
}

// ===== 문제 코드 인코딩/디코딩 (62진법) =====
const B = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const en = (n, l) => { let s = ''; for (let i = 0; i < l; i++) { s = B[n % 62] + s; n = Math.floor(n / 62); } return s; };
const de = s => { let n = 0; for (const c of s) { const i = B.indexOf(c); if (i < 0) return NaN; n = n * 62 + i; } return n; };
const E0 = Date.UTC(2025, 0, 1), S = 11172;
const dayOf = str => { const [y, m, d] = str.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - E0) / 864e5); };
const dateOf = n => { const t = new Date(E0 + n * 864e5); return `${t.getUTCFullYear()}년 ${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일`; };

// 코드 구조: [자모 수 1자][날짜 2자][옵션 1자][글자마다 3자][검증 1자]
// 옵션 = (시도 횟수 - 3) + (글자 확인 표시 ? 8 : 0)
// 옵션 칸이 없는 예전 코드도 읽음 (시도 5번, 글자 확인 끔). 길이를 3으로 나눈 나머지로 구분됨
function encode(word, dateStr, tries = 5, hint = false) {
  const j = toJamo(word), day = dayOf(dateStr);
  if (!j || j.length > 61 || !(day >= 0 && day <= 3843)) return null;
  if (!(tries >= 3 && tries <= 10)) return null;
  const opt = tries - 3 + (hint ? 8 : 0);
  let sum = j.length + day + opt, body = '';
  [...word].forEach((ch, i) => {
    const c = ch.charCodeAt(0) - 0xAC00;
    sum += c;
    body += en((c + 1237 * (i + 1) + 97 * day) % S, 3);
  });
  return en(j.length, 1) + en(day, 2) + en(opt, 1) + body + en(sum % 62, 1);
}

function decode(q) {
  if (!q || q.length < 7) return null;
  const extra = (q.length - 4) % 3 === 0 ? 0 : (q.length - 5) % 3 === 0 ? 1 : -1;
  if (extra < 0) return null;
  const len = de(q[0]), day = de(q.slice(1, 3)), opt = extra ? de(q[3]) : 0;
  if (isNaN(len) || isNaN(day) || isNaN(opt) || opt > 15) return null;
  const tries = extra ? (opt & 7) + 3 : 5, hint = extra ? opt >= 8 : false;
  let w = '', sum = len + day + opt;
  for (let i = 0; i < (q.length - 4 - extra) / 3; i++) {
    const v = de(q.substr(3 + extra + i * 3, 3));
    if (isNaN(v) || v >= S) return null;
    const c = (((v - 1237 * (i + 1) - 97 * day) % S) + S) % S;
    sum += c;
    w += String.fromCharCode(0xAC00 + c);
  }
  if (de(q.slice(-1)) !== sum % 62) return null;
  const j = toJamo(w);
  if (!j || j.length !== len) return null;
  return { word: w, jamo: j, day, tries, hint };
}

// ===== 글자 확인 표시 (사전을 못 불러왔을 때 대신 쓰는 기준): 자모 줄을 한글 글자들로 나눌 수 있는지 =====
// 모든 한글 음절(11,172개)의 나눈 자모열을 모아 두고, 앞에서부터 이어 붙일 수 있는지 확인함.
// 음절 하나는 자모 2~7개 (초성 최대 2 + 중성 최대 3 + 종성 최대 2)
let SYLS = null;
function canCompose(js) {
  if (!SYLS) {
    SYLS = new Set();
    for (let c = 0; c < S; c++) SYLS.add(toJamo(String.fromCharCode(0xAC00 + c)).join(''));
  }
  const s = js.join(''), n = s.length, ok = Array(n + 1).fill(false);
  ok[n] = true;
  for (let i = n - 1; i >= 0; i--) {
    for (let l = 2; l <= 7 && i + l <= n; l++) {
      if (ok[i + l] && SYLS.has(s.slice(i, i + l))) { ok[i] = true; break; }
    }
  }
  return ok[0];
}

// ===== 공통 유틸 =====
const $ = id => document.getElementById(id);

// ===== 다크 모드 =====
function setTheme(t, save) {
  document.documentElement.dataset.theme = t;
  $('theme').textContent = t === 'dark' ? '☀️' : '🌙';
  if (save) { try { localStorage.setItem('kooordle_theme', t); } catch (e) {} }
}
setTheme(document.documentElement.dataset.theme, false);
$('theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);

function toast(m) {
  const t = $('toast');
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), 1800);
}

function copy(t, msg) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(t)
      .then(() => toast(msg || '복사했어요'))
      .catch(() => prompt('복사해 주세요', t));
  } else {
    prompt('복사해 주세요', t);
  }
}

// ===== 게임 상태 =====
const KB = [
  [...'ㅂㅈㄷㄱㅅㅛㅕㅑ', '지우기'],
  [...'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ'],
  [...'ㅋㅌㅊㅍㅠㅜㅡ'],
  ['입력']
];
const LABEL = { '지우기': '←' };
const KEYS = new Set(KB.flat().filter(k => k.length === 1));
const QW = {
  q:'ㅂ', w:'ㅈ', e:'ㄷ', r:'ㄱ', t:'ㅅ', y:'ㅛ', u:'ㅕ', i:'ㅑ',
  a:'ㅁ', s:'ㄴ', d:'ㅇ', f:'ㄹ', g:'ㅎ', h:'ㅗ', j:'ㅓ', k:'ㅏ', l:'ㅣ',
  z:'ㅋ', x:'ㅌ', c:'ㅊ', v:'ㅍ', b:'ㅠ', n:'ㅜ', m:'ㅡ'
};
const RANK = { x: 1, y: 2, g: 3 };
let MAX = 5; // 시도 횟수. 문제 코드에서 읽음
let P = null, N = 0, rows = [], cur = [], done = false, win = false;
let tiles = [], keyEl = {}, keyState = {};
let DICT = null, DICT_OFF = false;
const q = new URLSearchParams(location.search).get('q');
const SKEY = 'kooordle_' + q, OLD_SKEY = 'kordle_' + q; // 예전 이름 기록도 읽음

// ===== 사전 불러오기 =====
function loadDict() {
  fetch(`dict/${N}.txt`)
    .then(r => { if (!r.ok) throw 0; return r.text(); })
    .then(t => {
      const s = new Set([P.jamo.join('')]);
      t.split('\n').forEach(w => {
        const j = toJamo(w.trim());
        if (j && j.length === N) s.add(j.join(''));
      });
      DICT = s;
      render(); // 사전이 늦게 와도 이미 채운 줄의 글자 확인 표시를 바로 반영
    })
    .catch(() => { DICT_OFF = true; toast('사전 없이 진행해요'); render(); });
}

// ===== 출제 화면 =====
function showMaker() {
  $('maker').classList.remove('hidden');
  const t = new Date(), p = n => String(n).padStart(2, '0');
  $('md').value = `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
  // 날짜 표기를 모든 기기에서 '2026. 11. 13. (금)'으로 통일
  const showDate = () => {
    const v = $('md').value;
    if (!v) { $('mdv').textContent = '날짜를 골라 주세요'; return; }
    const [y, m, d] = v.split('-').map(Number);
    $('mdv').textContent = `${y}. ${m}. ${d}. (${'일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
  };
  $('md').oninput = $('md').onchange = showDate;
  // 글자를 숨겼으니 칸 아무 곳이나 누르면 달력이 열리게 함 (모바일은 원래 열림)
  $('md').onclick = () => { try { $('md').showPicker(); } catch (e) {} };
  showDate();
  for (let n = 3; n <= 10; n++) $('mt').add(new Option(`${n}번`, n, n === 5, n === 5));
  // 결과: true(사전에 있음) / false(사전에 없음) / null(사전을 못 읽음 → 제한 없이 허용)
  const cache = {};
  const inDict = w => {
    const n = toJamo(w).length;
    cache[n] = cache[n] || fetch(`dict/${n}.txt`)
      .then(r => { if (!r.ok) throw 0; return r.text(); })
      .then(t => new Set(t.split(/\r?\n/).map(x => x.trim())))
      .catch(() => { delete cache[n]; return null; });
    return cache[n].then(set => set ? set.has(w) : null);
  };
  // 링크를 만들어 보여 줌. hide가 참이면 랜덤 문제라 단어를 숨김
  const makeLink = (w, hide) => {
    const tries = Number($('mt').value), hint = $('mh').checked;
    const code = encode(w, $('md').value, tries, hint);
    if (!code) { toast('단어나 날짜를 확인해 주세요'); return false; }
    const link = location.origin + location.pathname + '?q=' + code;
    const o = $('out');
    o.classList.remove('hidden');
    o.innerHTML = `${hide ? '🎲 랜덤 출제' : '✏️ 직접 출제'} · 자모 ${toJamo(w).length}개 · 시도 ${tries}번` +
      `${hint ? ' · 글자 확인' : ''} · 코드 <b>${code}</b><br><a href="${link}">${link}</a>` +
      `<button class="btn" style="width:100%;margin:10px 0 0" id="cp">링크 복사</button>`;
    $('cp').onclick = () => copy(link, '링크를 복사했어요');
    return true;
  };
  $('mk').onclick = async () => {
    const w = $('mw').value.trim();
    if (!/^[가-힣]+$/.test(w)) { toast('한글 단어만 입력해 주세요'); return; }
    const ok = await inDict(w);
    if (ok === false) { toast('사전에 없는 단어예요'); return; }
    if (ok === null) toast('사전 없이 출제해요');
    makeLink(w, false);
  };
  for (let n = ANS_MIN; n <= ANS_MAX; n++) $('rn').add(new Option(`${n}개`, n));
  $('rnd').onclick = async () => {
    const by = await loadAnswers(), n = $('rn').value;
    const pool = n ? by[n] || [] : Object.values(by).flat();
    if (!pool.length) { toast('정답 목록을 불러오지 못했어요'); return; }
    // 이 브라우저에서 이미 랜덤으로 낸 단어는 빼고 뽑음.
    // 고른 자모 수의 단어를 다 쓰면 그 자모 수의 기록만 지우고 처음부터 다시
    let used = [];
    try { used = JSON.parse(localStorage.getItem(USED_KEY)) || []; } catch (e) {}
    const usedSet = new Set(used);
    let left = pool.filter(w => !usedSet.has(w));
    if (!left.length) {
      const poolSet = new Set(pool);
      used = used.filter(w => !poolSet.has(w));
      left = pool;
    }
    const w = left[Math.floor(Math.random() * left.length)];
    if (!makeLink(w, true)) return;
    $('mw').value = '';
    used.push(w);
    try { localStorage.setItem(USED_KEY, JSON.stringify(used)); } catch (e) {}
  };
}

// ===== 랜덤 출제용 정답 목록 (answers/4.txt ~ 15.txt) =====
// 결과: { 자모 수: [단어, ...] }
const USED_KEY = 'kooordle_used', ANS_MIN = 4, ANS_MAX = 15;
let answersP = null;
function loadAnswers() {
  answersP = answersP || Promise.all(
    Array.from({ length: ANS_MAX - ANS_MIN + 1 }, (_, i) => fetch(`answers/${i + ANS_MIN}.txt`)
      .then(r => r.ok ? r.text() : '')
      .catch(() => ''))
  ).then(ts => {
    const by = {};
    ts.forEach((t, i) => {
      by[i + ANS_MIN] = t.split(/\r?\n/).map(x => x.trim()).filter(x => /^[가-힣]+$/.test(x));
    });
    if (!Object.values(by).some(a => a.length)) answersP = null; // 실패하면 다음에 다시 시도
    return by;
  });
  return answersP;
}

// ===== 채점 =====
function score(g) {
  const a = P.jamo, res = Array(N).fill('x'), cnt = {};
  for (let i = 0; i < N; i++) {
    if (g[i] === a[i]) res[i] = 'g';
    else cnt[a[i]] = (cnt[a[i]] || 0) + 1;
  }
  for (let i = 0; i < N; i++) {
    if (res[i] !== 'g' && cnt[g[i]] > 0) { res[i] = 'y'; cnt[g[i]]--; }
  }
  return res;
}

function commit(g, save) {
  const res = score(g);
  rows.push({ g: [...g], res });
  g.forEach((j, i) => {
    if ((RANK[res[i]] || 0) > (RANK[keyState[j]] || 0)) keyState[j] = res[i];
  });
  if (res.every(v => v === 'g')) { done = true; win = true; }
  else if (rows.length >= MAX) done = true;
  if (save) {
    try { localStorage.setItem(SKEY, JSON.stringify({ rows: rows.map(r => r.g) })); } catch (e) {}
  }
}

// ===== 입력 처리 =====
function press(k) {
  if (done) return;
  if (k === '입력') {
    if (cur.length < N) { toast(`자모 ${N}개를 모두 입력해 주세요`); return; }
    if (!DICT_OFF) {
      if (!DICT) { toast('사전을 불러오는 중이에요'); return; }
      if (!DICT.has(cur.join(''))) { toast('사전에 없는 단어예요'); return; }
    }
    commit(cur, true);
    cur = [];
  } else if (k === '지우기') {
    cur.pop();
  } else if (cur.length < N) {
    cur.push(k);
  }
  render();
}

// ===== 화면 그리기 =====
// 값이 실제로 바뀔 때만 DOM을 건드림.
// 광고 차단 확장(유니콘 등)은 DOM이 바뀔 때마다 페이지를 검사하므로, 변경 횟수가 곧 입력 딜레이가 됨.
function setEl(el, text, cls) {
  if (el._t !== text) { el.textContent = text; el._t = text; }
  if (el._c !== cls) { el.className = cls; el._c = cls; }
}

function render() {
  // 글자 확인 표시: 다 채웠는데 사전에 없는 단어면 빨간 글자.
  // 사전을 못 불러왔으면 한글 글자로 만들 수 없는 조합만 빨간색. 사전을 불러오는 중에는 표시 안 함
  const full = P.hint && cur.length === N;
  const bad = full && (DICT ? !DICT.has(cur.join('')) : DICT_OFF && !canCompose(cur)) ? ' bad' : '';
  for (let r = 0; r < MAX; r++) {
    for (let c = 0; c < N; c++) {
      const t = tiles[r][c];
      if (r < rows.length) setEl(t, rows[r].g[c], 'tile ' + rows[r].res[c]);
      else if (r === rows.length && !done) setEl(t, cur[c] || '', 'tile' + (cur[c] ? ' f' + bad : ''));
      else setEl(t, '', 'tile');
    }
  }
  for (const k in keyEl) {
    const b = keyEl[k];
    const cls = 'k' + (k === '입력' ? ' enter' : '') + (keyState[k] ? ' ' + keyState[k] : '');
    if (b._c !== cls) { b.className = cls; b._c = cls; }
  }
  const st = $('status');
  setEl(st, done
    ? (win ? `${rows.length}/${MAX} 정답! (${P.word})` : `아쉬워요, 정답은 '${P.word}'`)
    : `${rows.length}/${MAX} 도전 중`, st.className);
  const sh = $('share');
  if (sh.classList.contains('hidden') === done) sh.classList.toggle('hidden', !done);
}

// ===== 게임 시작 =====
function startGame() {
  $('back').classList.remove('hidden');
  N = P.jamo.length;
  MAX = P.tries;
  loadDict();
  $('game').classList.remove('hidden');
  $('kb').classList.remove('hidden');
  $('date').textContent = dateOf(P.day) + (P.hint ? ' · 글자 확인 켜짐' : '');

  // 보드 만들기. 시도 횟수가 많으면 칸을 줄여 키보드까지 한 화면에 들어가게 함
  const board = $('board');
  const cell = MAX > 6 ? Math.max(30, Math.floor(330 / MAX) - 6) : 48;
  board.style.maxWidth = Math.min(N * (cell + 6) + 26, 420) + 'px';
  for (let r = 0; r < MAX; r++) {
    const row = document.createElement('div');
    row.className = 'row';
    row.style.gridTemplateColumns = `repeat(${N},1fr)`;
    tiles[r] = [];
    for (let c = 0; c < N; c++) {
      const t = document.createElement('div');
      t.className = 'tile';
      t.style.fontSize = (N > 8 ? 16 : 20) + 'px';
      row.appendChild(t);
      tiles[r].push(t);
    }
    board.appendChild(row);
  }

  // 화면 키보드 만들기
  KB.forEach((line, r) => {
    const kr = document.createElement('div');
    kr.className = 'kr';
    line.forEach((k, i) => {
      const b = document.createElement('button');
      b.className = 'k' + (k === '입력' ? ' enter' : '');
      b.textContent = LABEL[k] || k;
      if (LABEL[k]) b.setAttribute('aria-label', k);
      // 손가락이 닿는 순간 입력(click은 손을 뗀 뒤에야 발생). 키보드 접근(Enter/Space)은 click으로 처리
      b.onpointerdown = e => { if (e.button === 0) { e.preventDefault(); press(k); } };
      b.onclick = e => { if (e.detail === 0) press(k); };
      kr.appendChild(b);
      keyEl[k] = b;
    });
    $('kb').appendChild(kr);
  });

  // 이전 진행 기록 불러오기
  try {
    const s = JSON.parse(localStorage.getItem(SKEY) || localStorage.getItem(OLD_SKEY));
    if (s && Array.isArray(s.rows)) {
      s.rows.forEach(g => { if (!done && g.length === N) commit(g, false); });
    }
  } catch (e) {}

  // 결과 공유
  $('share').onclick = () => {
    const em = { g: '🟩', y: '🟨', x: '⬜' };
    const lines = rows.map(r => r.res.map(v => em[v]).join('')).join('\n');
    const text = `오늘의 단어 ${dateOf(P.day)} ${win ? rows.length : 'X'}/${MAX}\n${lines}\n${location.href}`;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
      || matchMedia('(pointer:coarse)').matches;

    if (isMobile && navigator.share) {
      // 휴대폰: 공유 창 (카톡 등 선택)
      navigator.share({ text }).catch(e => {
        if (e.name !== 'AbortError') copy(text, '결과를 복사했어요');
      });
    } else {
      // PC: 클립보드에 복사
      copy(text, '결과를 복사했어요');
    }
  };

  // PC 키보드 입력 (영문 자판 → 한글 자모)
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter') press('입력');
    else if (e.key === 'Backspace') press('지우기');
    else {
      const k = QW[e.key.toLowerCase()] || e.key;
      if (KEYS.has(k)) press(k);
    }
  });

  render();
}

// ===== 시작점 =====
if (q) {
  P = decode(q);
  if (P) startGame();
  else { showMaker(); toast('잘못된 문제 코드예요'); }
} else {
  showMaker();
}
