// 시작점: 링크에 문제 코드가 있으면 게임, 없으면 출제 화면
// 스크립트는 index.html에 적힌 순서대로 읽히고, 위쪽 파일의 함수와 변수를 함께 씀

// ===== 시작점 =====
if (q) {
  P = decode(q);
  if (P) startGame();
  else { showMaker(); toast('잘못된 문제 코드예요'); }
} else {
  showMaker();
}
