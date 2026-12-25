/* ─────────────────────────────────────────────────────────────────────
 * tw-offline.js — 오프라인 저장 (인터넷이 안 되는 병원 기계실·지하에서도 보기)
 *
 *  - 메인 화면 '오프라인 저장' 버튼 → 메뉴(알람·점검·장비 정보·Tools 기본 선택)를 골라
 *    이 기기에 저장합니다. 페이지 + 페이지가 쓰는 파일(tw-guard.js 등) + Techwiki 첫 화면·검색 색인.
 *  - 저장한 뒤에는 인터넷이 끊겨도 저장된 페이지가 열리고, 통합 검색도 됩니다.
 *    인터넷이 될 때 그 페이지를 열면 sw.js가 저장본도 자동으로 최신으로 바꿉니다.
 *  - 저장 안 되는 것: 서비스 플랜 PDF, Schedules(휴가·작업 일정 — 인터넷 필요), 다른 사이트.
 *  - 오프라인이면 화면 아래 '오프라인' 표시, 메뉴에서 저장 안 된 페이지는 흐리게.
 *  - 저장 위치: 브라우저 Cache Storage 'tw-offline-v1' (sw.js가 지우지 않음),
 *    기록 localStorage tw_offline_v1_{staff|asp} = {files:[…], at, bytes}
 *  - 사용: <script src="tw-offline.js" data-edition="staff|asp"></script> (tw-nav.js 다음)
 * ───────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  var me = document.currentScript;
  var ED = (me && me.getAttribute('data-edition')) || 'staff';
  var CACHE = 'tw-offline-v1';
  var KEY = 'tw_offline_v1_' + ED, KEY_SEL = 'tw_offline_sel_v1_' + ED;
  var SKIP_CATS = { schedules: 1 };                       // 인터넷이 있어야 쓰는 메뉴
  var DEF_CATS = { alarm: 1, inspection: 1, info: 1, tools: 1 };
  var INDEX_FILE = location.pathname.split('/').pop() || 'Vantive_Techwiki_index_pw.html';
  var BASE_FILES = [INDEX_FILE, 'sw.js', 'manifest.webmanifest', 'vantive logo.png', 'icon-192.png', 'apple-touch-icon.png',
    'tw-guard.js', 'tw-autohide.js', 'tw-updates.js', 'tw-nav.js', 'tw-search.js', 'tw-offline.js',
    ED === 'asp' ? 'tw-search-index-asp.js' : 'tw-search-index.js'];

  if (typeof TREE === 'undefined' || !('caches' in window)) return;

  /* ── 메뉴 → 저장 대상 ───────────────────────────────────────────── */
  var tmp = document.createElement('textarea');
  function dec(s) { tmp.innerHTML = s; return tmp.value; }
  function okFile(f) { return f && !/^https?:/i.test(f) && !/\.pdf$/i.test(f.split('?')[0]); }
  var CATS = [];
  TREE.forEach(function (c) {
    if (SKIP_CATS[c.id]) return;
    var files = [];
    (c.items || []).forEach(function (it) {
      if (okFile(it.file)) { var b = it.file.split('?')[0]; if (files.indexOf(b) < 0) files.push(b); }
    });
    if (files.length) CATS.push({ id: c.id, label: dec(c.label), files: files });
  });
  function keyOf(f) { var u = new URL(f, location.href); return u.origin + u.pathname; }

  function rec() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function setRec(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} }
  function selCats() {
    try { var s = JSON.parse(localStorage.getItem(KEY_SEL) || 'null'); if (s && s.length) return s; } catch (e) {}
    return Object.keys(DEF_CATS);
  }
  function mb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; }
  function md(t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  /* ── 스타일 ─────────────────────────────────────────────────────── */
  var css = [
    '.two-bar{width:100%;max-width:1280px;margin:-8px 0 18px;display:flex;justify-content:center}',
    '.two-open{display:inline-flex;align-items:center;gap:7px;padding:6px 13px;border-radius:999px;border:1px dashed rgba(16,87,66,.35);background:rgba(255,255,255,.55);color:#105742;font:600 12.5px/1.2 -apple-system,BlinkMacSystemFont,sans-serif;cursor:pointer}',
    '.two-open:hover{background:#fff;border-style:solid}',
    '.two-open svg,.two-pn svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.two-open small{font-weight:500;color:#6B5468}',
    '.two-open.saved{border-style:solid;border-color:rgba(16,87,66,.25)}',
    '@media (max-width:700px){.two-bar{margin:-6px 0 14px;justify-content:flex-start}}',
    '.two-ov{position:fixed;inset:0;z-index:10050;background:rgba(27,18,25,.42);display:flex;align-items:center;justify-content:center;padding:16px}',
    '.two-ov[hidden]{display:none}',
    '.two-pn{width:100%;max-width:440px;max-height:calc(100vh - 32px);overflow:auto;background:#fff;border-radius:20px;box-shadow:0 24px 60px rgba(27,18,25,.28);padding:20px 20px 18px;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#1B1219}',
    '.two-pn h3{margin:0 0 4px;font-size:17px;display:flex;align-items:center;gap:8px;color:#105742}',
    '.two-pn h3 svg{width:18px;height:18px}',
    '.two-pn p.sub{margin:0 0 14px;color:#6B5468;font-size:13px;word-break:keep-all}',
    '.two-list{display:flex;flex-direction:column;gap:6px;margin:0 0 12px}',
    '.two-list label{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:#F6F0EA;cursor:pointer}',
    '.two-list input{width:17px;height:17px;accent-color:#72256B;margin:0}',
    '.two-list span{flex:1;font-weight:600}',
    '.two-list em{font-style:normal;color:#9B879A;font-size:12px}',
    '.two-note{margin:0 0 12px;font-size:12px;color:#9B879A;word-break:keep-all}',
    '.two-st{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:rgba(16,87,66,.07);color:#105742;font-size:13px;word-break:keep-all}',
    '.two-st[hidden]{display:none}',
    '.two-st.err{background:rgba(174,64,72,.08);color:#9A3F46}',
    '.two-prog{height:6px;border-radius:99px;background:rgba(16,87,66,.12);overflow:hidden;margin-top:8px}',
    '.two-prog i{display:block;height:100%;width:0;background:#105742;border-radius:99px;transition:width .2s}',
    '.two-btns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}',
    '.two-btns button{min-height:38px;padding:0 14px;border-radius:11px;font:600 13.5px/1 -apple-system,BlinkMacSystemFont,sans-serif;cursor:pointer;border:1px solid rgba(114,37,107,.2);background:#fff;color:#6B5468}',
    '.two-btns .go{background:#72256B;border-color:#72256B;color:#fff}',
    '.two-btns .go:disabled{opacity:.55;cursor:default}',
    '.two-btns .del{margin-right:auto;color:#9A3F46;border-color:rgba(174,64,72,.25)}',
    '.two-btns .del[hidden]{display:none}',
    '.two-off{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9990;display:flex;align-items:center;gap:7px;padding:7px 14px;border-radius:999px;background:#1B1219;color:#FFFAEB;font:600 12.5px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);max-width:calc(100vw - 24px)}',
    '.two-off[hidden]{display:none}',
    '.two-off i{width:8px;height:8px;border-radius:50%;background:#E09A1F;flex:none}',
    '.nav-item.two-miss{opacity:.42}',
    '@media print{.two-bar,.two-ov,.two-off{display:none!important}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'tw-offline-style'; st.textContent = css; document.head.appendChild(st);
  var ICON_DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/></svg>';

  /* ── 메인 화면 버튼 ─────────────────────────────────────────────── */
  var bar = document.createElement('div'); bar.className = 'two-bar';
  var openBtn = document.createElement('button'); openBtn.type = 'button'; openBtn.className = 'two-open';
  bar.appendChild(openBtn);
  var anchor = document.querySelector('.twn-row') || document.getElementById('welcome-cards-wrap');
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
  function renderBtn() {
    var r = rec();
    if (r && r.files && r.files.length) {
      openBtn.className = 'two-open saved';
      openBtn.innerHTML = ICON_OK + '<span>오프라인 저장됨</span><small>' + r.files.length + '개 · ' + md(r.at) + '</small>';
    } else {
      openBtn.className = 'two-open';
      openBtn.innerHTML = ICON_DL + '<span>오프라인 저장</span><small>인터넷 없이 보기</small>';
    }
  }
  renderBtn();

  /* ── 패널 ───────────────────────────────────────────────────────── */
  var ov = document.createElement('div'); ov.className = 'two-ov'; ov.hidden = true;
  ov.innerHTML = '<div class="two-pn" role="dialog" aria-modal="true" aria-labelledby="two-h">' +
    '<h3 id="two-h">' + ICON_DL + '오프라인 저장</h3>' +
    '<p class="sub">인터넷이 안 되는 곳(기계실·지하)에서도 열리도록 이 기기에 저장합니다. 고른 메뉴의 페이지와 통합 검색이 저장됩니다.</p>' +
    '<div class="two-list"></div>' +
    '<p class="two-note">서비스 플랜 PDF와 Schedules(휴가·작업 일정)는 인터넷이 필요해 저장하지 않습니다. 인터넷이 될 때 페이지를 열면 저장본도 자동으로 최신이 됩니다.</p>' +
    '<div class="two-st" hidden></div>' +
    '<div class="two-btns"><button type="button" class="del" hidden>저장 지우기</button><button type="button" class="cls">닫기</button><button type="button" class="go">저장하기</button></div>' +
    '</div>';
  document.body.appendChild(ov);
  var listEl = ov.querySelector('.two-list'), stEl = ov.querySelector('.two-st');
  var goBtn = ov.querySelector('.go'), delBtn = ov.querySelector('.del'), busy = false;

  function renderList() {
    var sel = selCats(), r = rec();
    listEl.innerHTML = '';
    CATS.forEach(function (c) {
      var l = document.createElement('label');
      var savedN = r ? c.files.filter(function (f) { return r.files.indexOf(f) >= 0; }).length : 0;
      l.innerHTML = '<input type="checkbox"><span></span><em></em>';
      l.querySelector('input').checked = sel.indexOf(c.id) >= 0;
      l.querySelector('input').value = c.id;
      l.querySelector('span').textContent = c.label;
      l.querySelector('em').textContent = c.files.length + '개' + (savedN ? ' · 저장됨 ' + savedN : '');
      listEl.appendChild(l);
    });
    delBtn.hidden = !(r && r.files && r.files.length);
    if (r && r.files && r.files.length && !busy) showSt('지금 저장: ' + r.files.length + '개 페이지 · ' + mb(r.bytes || 0) + ' · ' + md(r.at));
    else if (!busy) stEl.hidden = true;
    goBtn.textContent = r ? '다시 저장하기' : '저장하기';
  }
  function showSt(html, err, pct) {
    stEl.hidden = false; stEl.className = 'two-st' + (err ? ' err' : '');
    stEl.innerHTML = '';
    var t = document.createElement('div'); t.textContent = html; stEl.appendChild(t);
    if (pct != null) { var p = document.createElement('div'); p.className = 'two-prog'; p.innerHTML = '<i></i>'; p.firstChild.style.width = Math.round(pct * 100) + '%'; stEl.appendChild(p); }
  }
  function open() { renderList(); ov.hidden = false; goBtn.focus(); }
  function close() { if (!busy) ov.hidden = true; }
  openBtn.addEventListener('click', open);
  ov.querySelector('.cls').addEventListener('click', close);
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) close(); });

  /* ── 저장 ───────────────────────────────────────────────────────── */
  function assetsOf(html) {
    var out = [], re = /(?:src|href)\s*=\s*["']([^"'#?]+)/gi, m;
    while ((m = re.exec(html))) {
      var r = m[1];
      if (/^(https?:|data:|mailto:|tel:|javascript:|\/\/|#)/i.test(r) || /\.(html?|pdf)$/i.test(r)) continue;
      if (!/\.(js|css|png|jpe?g|gif|svg|webp|ico|json|webmanifest)$/i.test(r)) continue;
      try { r = decodeURI(r); } catch (e) {}
      if (out.indexOf(r) < 0) out.push(r);
    }
    return out;
  }
  function grab(cache, f) {
    return fetch(new URL(f, location.href).href, { cache: 'no-cache', credentials: 'same-origin' }).then(function (resp) {
      if (!resp.ok) throw new Error(resp.status);
      var c = resp.clone();
      return resp.blob().then(function (b) { return cache.put(keyOf(f), c).then(function () { return b; }); });
    });
  }
  goBtn.addEventListener('click', function () {
    if (busy) return;
    if (!navigator.onLine) { showSt('지금은 인터넷이 연결되어 있지 않습니다. 연결된 곳에서 저장해 주세요.', true); return; }
    var ids = [].map.call(listEl.querySelectorAll('input:checked'), function (i) { return i.value; });
    if (!ids.length) { showSt('저장할 메뉴를 하나 이상 고르세요.', true); return; }
    try { localStorage.setItem(KEY_SEL, JSON.stringify(ids)); } catch (e) {}
    var pages = [];
    CATS.forEach(function (c) { if (ids.indexOf(c.id) >= 0) c.files.forEach(function (f) { if (pages.indexOf(f) < 0) pages.push(f); }); });
    var extra = BASE_FILES.slice(), ok = [], fail = [], bytes = 0, done = 0, total = pages.length + extra.length;
    busy = true; goBtn.disabled = true; delBtn.hidden = true;
    showSt('저장 중… 0 / ' + pages.length, false, 0);
    caches.open(CACHE).then(function (cache) {
      var q = pages.slice(), running = 0;
      return new Promise(function (resolve) {
        function next() {
          if (!q.length && !running) return resolve(cache);
          while (running < 3 && q.length) {
            (function (f) {
              running++;
              grab(cache, f).then(function (b) {
                ok.push(f); bytes += b.size;
                return b.text().then(function (t) { assetsOf(t).forEach(function (a) { if (extra.indexOf(a) < 0) { extra.push(a); total++; } }); });
              }).catch(function () { fail.push(f); }).then(function () {
                running--; done++;
                showSt('저장 중… ' + ok.length + ' / ' + pages.length, false, done / total);
                next();
              });
            })(q.shift());
          }
        }
        next();
      });
    }).then(function (cache) {
      return Promise.all(extra.map(function (f) {
        return grab(cache, f).then(function (b) { bytes += b.size; }).catch(function () {}).then(function () { done++; });
      }));
    }).then(function () {
      // 이번에 안 고른 메뉴의 예전 저장본은 지움
      var keep = {}; pages.concat(extra).forEach(function (f) { keep[keyOf(f)] = 1; });
      return caches.open(CACHE).then(function (cache) {
        return cache.keys().then(function (ks) { return Promise.all(ks.filter(function (r) { return !keep[r.url]; }).map(function (r) { return cache.delete(r); })); });
      });
    }).then(function () {
      setRec({ files: ok, at: Date.now(), bytes: bytes });
      busy = false; goBtn.disabled = false;
      renderBtn(); renderList();
      showSt(fail.length ? ('저장 완료 ' + ok.length + '개 · ' + mb(bytes) + ' — 실패 ' + fail.length + '개: ' + fail.join(', ')) :
        ('저장 완료 — ' + ok.length + '개 페이지 · ' + mb(bytes) + '. 이제 인터넷이 없어도 열립니다.'), !!fail.length);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      markMenu();
    }).catch(function (e) {
      busy = false; goBtn.disabled = false;
      showSt('저장하지 못했습니다(' + (e && e.message || e) + '). 저장 공간이 부족하거나 브라우저가 막았을 수 있습니다.', true);
    });
  });
  delBtn.addEventListener('click', function () {
    if (busy || !confirm('이 기기에 저장한 오프라인 페이지를 지울까요?')) return;
    caches.delete(CACHE).then(function () { setRec(null); renderBtn(); renderList(); showSt('지웠습니다.'); markMenu(); });
  });

  /* ── 오프라인 표시 ─────────────────────────────────────────────── */
  var offEl = document.createElement('div'); offEl.className = 'two-off'; offEl.hidden = true; offEl.setAttribute('role', 'status');
  offEl.innerHTML = '<i></i><span>오프라인 — 저장된 페이지만 열립니다</span>';
  document.body.appendChild(offEl);
  var FILE_OF = {};
  TREE.forEach(function (c) { (c.items || []).forEach(function (it) { if (it.file) FILE_OF[dec(it.label)] = it.file.split('?')[0]; }); });
  function markMenu() {
    var off = !navigator.onLine, r = rec(), saved = (r && r.files) || [];
    offEl.hidden = !off;
    [].forEach.call(document.querySelectorAll('.nav-item'), function (el) {
      var f = FILE_OF[el.textContent.trim()];
      el.classList.toggle('two-miss', !!(off && f && saved.indexOf(f) < 0));
    });
  }
  window.addEventListener('online', markMenu);
  window.addEventListener('offline', markMenu);
  markMenu();

  window.twOffline = { open: open, saved: function () { var r = rec(); return (r && r.files) || []; } };
})();
