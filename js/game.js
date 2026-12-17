// 게임 상태와 규칙: 키보드 배열, 상태 변수, 사전 불러오기, 채점, 입력 처리
// 스크립트는 index.html에 적힌 순서대로 읽히고, 위쪽 파일의 함수와 변수를 함께 씀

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
