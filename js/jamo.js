// 한글 자모 처리: 글자를 자모로 나누기(toJamo), 자모 줄이 한글 글자로 조립되는지 확인(canCompose)
// 스크립트는 index.html에 적힌 순서대로 읽히고, 위쪽 파일의 함수와 변수를 함께 씀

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
