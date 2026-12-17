// 출제 화면: 직접 출제, 랜덤 출제, 랜덤 정답 목록 불러오기
// 스크립트는 index.html에 적힌 순서대로 읽히고, 위쪽 파일의 함수와 변수를 함께 씀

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
