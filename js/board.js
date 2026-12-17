// 게임 화면: 보드·키보드 그리기(render), 게임 시작(startGame), 결과 공유
// 스크립트는 index.html에 적힌 순서대로 읽히고, 위쪽 파일의 함수와 변수를 함께 씀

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
