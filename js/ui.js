// 공통 화면 도구: $(), 다크 모드 전환, 알림(toast), 복사(copy)
// 스크립트는 index.html에 적힌 순서대로 읽히고, 위쪽 파일의 함수와 변수를 함께 씀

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
