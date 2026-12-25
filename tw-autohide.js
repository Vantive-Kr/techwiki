/* tw-autohide.js — 휴대폰 헤더 자동 숨김 (Techwiki 공통, 2026-12-25 후속246에서 10개 페이지 공통 파일로 분리)
   760px 이하에서 아래로 스크롤하면 위 막대가 스크롤한 만큼 올라가며 흐려지고, 위로 스크롤하면 그만큼 내려오며 나타남.
   0.14초 멈췄을 때 반쯤 걸쳐 있으면 마지막 방향대로 0.42초 마무리(마무리 애니메이션 CSS .ah-snap 은 각 페이지에 있음).
   맨 위 근처·검색 입력 중·바닥 튕김에서는 항상 보임. PC는 그대로.
   사용: <script src="tw-autohide.js"></script> 다음에  twAutoHide('.hdr')  또는  twAutoHide('.topbar', { start: fn, hdrVar: '--hdr-h' })
     start  : 막대가 화면 맨 위에 붙기 시작하는 스크롤 위치를 돌려주는 함수(큰 헤더 아래 탭 줄 등)
     hdrVar : 지금 보이는 헤더 높이를 이 CSS 변수로 html에 알려 줌(아래 붙는 목차 등이 따라 올라가게)
   사용 페이지: 알람 5종 · CRRT Inspection · FSE To-Do · TS 매출 가이드 Detail · BBOX Helper v2 · BBOX 가이드
   (2026 Spare Parts Price List · TS Billing Backlog · Install Base Viewer 는 생성기 템플릿 안에 같은 방식 코드가 따로 있음) */
window.twAutoHide = function (sel, opt) {
  opt = opt || {};
  var hd = document.querySelector(sel); if (!hd) return;
  var mq = window.matchMedia('(max-width:760px)'), lastY = Math.max(0, window.scrollY), off = 0, dir = 0, ticking = false, idle = 0;
  var root = document.documentElement;
  function base() { return opt.start ? opt.start() : 0; }   /* 막대가 화면 맨 위에 붙기 시작하는 스크롤 위치 */
  function isField(el) { return el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName); }
  function paint(o, snap) {
    var h = hd.offsetHeight || 1, p = Math.min(1, o / h);
    off = o;
    hd.classList.toggle('ah-snap', !!snap);
    hd.style.transform = o > 0 ? 'translate3d(0,' + (-o).toFixed(1) + 'px,0)' : '';
    hd.style.opacity = o > 0 ? (1 - Math.pow(p, 1.4)).toFixed(3) : '';
    hd.classList.toggle('ah-hide', p >= 1);
    if (opt.hdrVar) { root.classList.toggle('ah-snap-doc', !!snap); root.style.setProperty(opt.hdrVar, Math.max(0, h - o).toFixed(1) + 'px'); }
  }
  function settle() {
    if (!mq.matches) return;
    var h = hd.offsetHeight, shown = h - off, hide;
    if (off <= 0 || off >= h) return;
    if (dir > 0 && off >= 20) hide = true; else if (dir < 0 && shown >= 20) hide = false; else hide = off > h / 2;
    paint(hide && window.scrollY - base() > h ? h : 0, true);
  }
  function onScroll() {
    ticking = false;
    var y = Math.max(0, window.scrollY), dy = y - lastY; lastY = y;
    if (!mq.matches) { if (off) paint(0, false); return; }
    if (isField(document.activeElement) && hd.contains(document.activeElement)) { if (off) paint(0, true); return; }
    if (y + window.innerHeight >= document.documentElement.scrollHeight - 2 && dy < 0) return;   /* iOS 바닥 튕김 무시 */
    if (dy) dir = dy > 0 ? 1 : -1;
    var o = Math.max(0, Math.min(hd.offsetHeight, off + dy, y - base()));   /* 맨 위 근처에서는 항상 보임 */
    if (o !== off) paint(o, false);
    clearTimeout(idle); idle = setTimeout(settle, 140);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  if (mq.addEventListener) mq.addEventListener('change', onScroll); else if (mq.addListener) mq.addListener(onScroll);
  hd.addEventListener('focusin', function (e) { if (off && (isField(e.target) || off >= hd.offsetHeight)) paint(0, true); });
};
