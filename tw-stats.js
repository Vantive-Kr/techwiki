/* Techwiki 방문 기록 (tw-stats.js) — 2026-12-13
 *
 *  index_pw(직원용)·ASP 입구에서만 불러옵니다.  <script src="tw-stats.js" data-edition="staff|asp"></script>
 *  기록 위치: Firestore vantive-annual-leave › tw_visits  (스키마 정본: data-schema.md)
 *
 *  남기는 것  : 서버 시각(ts) · 직원용/ASP(ed) · 종류(kind: visit=접속, page=메뉴 페이지 열기)
 *               · 페이지 파일명(page)·메뉴 이름(label) · 휴대폰/PC(dev) · 기기별 무작위 번호(vid)
 *  남기지 않음: 이름·이메일·IP·비밀번호 — 누가 봤는지는 알 수 없고, 몇 대의 기기가 봤는지만 셉니다.
 *
 *  접속(visit) : 로그인 상태에서 30분 넘게 쉬었다가 다시 열 때마다 1건
 *  페이지(page): 메뉴를 열 때마다 1건 (같은 페이지를 1분 안에 다시 열면 1건으로)
 *  읽기는 관리자(Google 로그인)만 — 통계 화면 tw-stats.html
 *  localhost·파일로 열 때는 기록하지 않음(시험 데이터 섞임 방지). ?twstat=on 을 붙이면 기록.
 */
(function () {
  'use strict';
  var me = document.currentScript;
  var ED = (me && me.getAttribute('data-edition')) === 'asp' ? 'asp' : 'staff';
  var AUTH_KEY = ED === 'asp' ? 'vantive_asp_auth' : 'vantive_tw_auth';
  var EXP_KEY  = ED === 'asp' ? 'vantive_asp_exp'  : 'vantive_tw_exp';
  var PROJECT = 'vantive-annual-leave';
  var API_KEY = 'AIzaSyDpMjh7trMGz6D-W9If2YCgPHXNzgBVl6k';
  var URL_ = 'https://firestore.googleapis.com/v1/projects/' + PROJECT +
             '/databases/(default)/documents:commit?key=' + API_KEY;
  var VISIT_GAP = 30 * 60 * 1000;   // 30분 넘게 쉬면 새 접속
  var PAGE_GAP  = 60 * 1000;        // 같은 페이지 1분 안 재열기는 1건

  var host = location.hostname;
  var local = location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  var force = /[?&]twstat=on\b/.test(location.search);
  var enabled = !local || force;

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function rand(n) {
    var a = 'abcdefghijkmnpqrstuvwxyz23456789', s = '', b;
    try { b = crypto.getRandomValues(new Uint8Array(n)); } catch (e) { b = null; }
    for (var i = 0; i < n; i++) s += a[(b ? b[i] : Math.floor(Math.random() * 256)) % a.length];
    return s;
  }
  function vid() {
    var v = ls('tw_stat_vid');
    if (!v || !/^[a-z0-9]{8,24}$/.test(v)) { v = rand(16); ls('tw_stat_vid', v); }
    return v;
  }
  function authed() {
    try {
      return sessionStorage.getItem(AUTH_KEY) === '1' &&
             parseInt(sessionStorage.getItem(EXP_KEY) || '0', 10) > Date.now();
    } catch (e) { return false; }
  }
  function dev() {
    var ua = navigator.userAgent || '';
    var mob = /iPhone|iPod|Android.*Mobile|Mobile.*Android/i.test(ua) ||
              (window.matchMedia && matchMedia('(pointer: coarse)').matches && innerWidth <= 760);
    return mob ? 'm' : 'pc';
  }
  function cut(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) : s; }

  function send(kind, page, label) {
    if (!enabled) return;
    var f = {
      ed:   { stringValue: ED },
      kind: { stringValue: kind },
      dev:  { stringValue: dev() },
      vid:  { stringValue: vid() }
    };
    if (page)  f.page  = { stringValue: cut(page, 120) };
    if (label) f.label = { stringValue: cut(label, 80) };
    var body = JSON.stringify({ writes: [{
      update: { name: 'projects/' + PROJECT + '/databases/(default)/documents/tw_visits/' + rand(20), fields: f },
      updateTransforms: [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: { exists: false }
    }] });
    try {
      fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true })
        .catch(function () {});
    } catch (e) {}
  }

  /* 접속 1건 — 로그인 직후·이미 로그인된 상태로 열었을 때·30분 쉬고 돌아왔을 때 */
  function visit() {
    if (!authed()) return;
    var k = 'tw_stat_last_' + ED, now = Date.now(), last = parseInt(ls(k) || '0', 10);
    ls(k, String(now));
    if (now - last > VISIT_GAP) send('visit');
  }

  var lastPage = { f: '', t: 0 };
  /* 메뉴 페이지 열기 — index의 loadPage()에서 호출 */
  function page(file, label) {
    if (!authed()) return;
    var f = String(file || '').split(/[?#]/)[0];
    if (!f) return;
    var now = Date.now();
    if (f === lastPage.f && now - lastPage.t < PAGE_GAP) return;
    lastPage = { f: f, t: now };
    visit();                       // 오래 열어 둔 탭에서 메뉴를 누르면 새 접속으로
    send('page', f, String(label || '').replace(/현재\s*$/, ''));
  }

  window.twStat = { visit: visit, page: page };

  visit();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) visit(); });
})();
