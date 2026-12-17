// 문제 코드: 단어·날짜·옵션을 링크 코드로 바꾸고(encode) 되돌리기(decode), 날짜 계산
// 스크립트는 index.html에 적힌 순서대로 읽히고, 위쪽 파일의 함수와 변수를 함께 씀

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
