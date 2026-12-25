/* Vantive Techwiki Service Worker
 * 전략: 같은 출처 HTML 문서는 network-first(오프라인 시 캐시), 그 외 정적 자산은 stale-while-revalidate.
 * 교차 출처(Firestore firestore.googleapis.com / Firebase·gstatic CDN /
 * Google Fonts / vantive-annual-leave.web.app 등)는 fetch 핸들러가
 * 가로채지 않으므로 절대 캐시되지 않는다.
 * GitHub Pages 프로젝트 페이지(/techwiki/ 하위 scope) 대응: 전부 상대경로.
 */
'use strict';

const CACHE_NAME = 'vantive-techwiki-v3';
/* 사용자가 '오프라인 저장'(tw-offline.js)으로 받은 페이지 — 버전이 바뀌어도 지우지 않음 */
const OFFLINE_CACHE = 'tw-offline-v1';

/* 오프라인일 때 저장되지 않은 페이지 자리에 보여 줄 안내 */
function offlineNotice() {
  const html = '<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>오프라인</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F6F0EA;' +
    'font:15px/1.6 -apple-system,BlinkMacSystemFont,\'Apple SD Gothic Neo\',sans-serif;color:#1B1219;text-align:center;padding:24px;box-sizing:border-box">' +
    '<div><div style="font-size:34px">📴</div><h2 style="margin:6px 0 6px;font-size:18px;color:#72256B">오프라인 — 저장되지 않은 페이지</h2>' +
    '<p style="margin:0;color:#6B5468;word-break:keep-all">인터넷이 연결되면 다시 열어 주세요.<br>현장에서 자주 쓰는 페이지는 메인 화면의 <b>오프라인 저장</b>으로 미리 받아 두세요.</p></div></body></html>';
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

/* 오프라인 저장본이 있는 파일이면 새로 받은 내용으로 함께 갱신 */
function refreshOffline(key, resp) {
  return caches.has(OFFLINE_CACHE).then((has) => {
    if (!has) return;
    return caches.open(OFFLINE_CACHE).then((oc) => oc.match(key).then((hit) => { if (hit) return oc.put(key, resp); }));
  }).catch(() => {});
}

/* 설치 시 미리 캐시할 핵심 자산 (모두 상대경로 → scope 기준으로 해석됨) */
const PRECACHE_URLS = [
  './Vantive_Techwiki_index_pw.html',
  './annual_leave_calendar.html',
  './manifest.webmanifest',
  './vantive logo.png',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== OFFLINE_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  /* GET 이외(Firestore 쓰기 POST 등)는 관여하지 않음 */
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  /* 교차 출처는 관여하지 않음 → Firestore·gstatic CDN·폰트는 항상 네트워크 직행 */
  if (url.origin !== self.location.origin) return;

  /* PDF와 Range 요청은 관여하지 않음.
   * PDF 뷰어(브라우저 내장·iOS 네이티브)는 'Range: bytes=' 부분 요청으로 문서를
   * 나눠 받는다. 여기서 가로채 캐시본(200 전체 응답)을 돌려주면 뷰어가 기대하는
   * 206 Partial Content가 아니어서 렌더링이 깨지고, 206 응답은 cache.put()이
   * 스펙상 거부해 조용한 rejection까지 남긴다. 네트워크로 직행시킨다. */
  if (req.headers.has('range')) return;
  if (/\.pdf$/i.test(url.pathname)) return;

  /* 캐시 키는 쿼리 제거로 정규화 — index 로더가 ?v=타임스탬프, ?r=지역을
   * 붙여도 같은 파일 하나로 캐시된다 (지역 파싱은 문서 내 클라이언트 코드 몫). */
  const cacheKey = url.origin + url.pathname;

  /* HTML 문서(메인·iframe 페이지)는 network-first.
   * stale-while-revalidate로 두면 GitHub에 새 페이지를 올려도 첫 열람은
   * 항상 이전 캐시본이 뜨고(키가 쿼리 제거라 index의 ?v=타임스탬프도 무력화),
   * 1.7MB 같은 큰 페이지는 백그라운드 갱신이 끝나기 전에 닫히면 계속 옛 버전이 남는다.
   * 온라인이면 항상 서버 최신본(cache:'no-cache' → ETag 재검증, 변경 없으면 304로 가벼움),
   * 오프라인일 때만 캐시본 → index 폴백. */
  const isDoc = req.mode === 'navigate' || req.destination === 'document' ||
                req.destination === 'iframe' || /\.html?$/i.test(url.pathname) || url.pathname.endsWith('/');
  if (isDoc) {
    event.respondWith(
      fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
        .then((resp) => {
          if (resp && resp.ok && (resp.type === 'basic' || resp.type === 'default')) {
            const copy = resp.clone(), copy2 = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
            refreshOffline(cacheKey, copy2);
          }
          return resp;
        })
        /* 오프라인: 일반 캐시 + 오프라인 저장본 어디서든 → 없으면 index */
        .catch(() => caches.match(cacheKey, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          /* 메뉴 안(iframe)·스크립트 요청에는 Techwiki 첫 화면 대신 짧은 안내 */
          if (req.mode !== 'navigate' || req.destination === 'iframe' || req.destination === 'frame') return offlineNotice();
          return caches.match(new URL('./Vantive_Techwiki_index_pw.html', self.location.href).href)
            .then((ix) => ix || offlineNotice());
        }))
    );
    return;
  }

  /* 그 외 정적 자산(이미지·아이콘·manifest 등): stale-while-revalidate 유지 */
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(cacheKey).then((cached) => {
        const network = fetch(req)
          .then((resp) => {
            if (resp && resp.ok && (resp.type === 'basic' || resp.type === 'default')) {
              cache.put(cacheKey, resp.clone());
              refreshOffline(cacheKey, resp.clone());
            }
            return resp;
          })
          .catch(() => {
            /* 오프라인: 캐시본 → 오프라인 저장본 → 내비게이션이면 index 폴백 */
            if (cached) return cached;
            return caches.match(cacheKey, { ignoreSearch: true }).then((hit) => {
              if (hit) return hit;
              if (req.mode === 'navigate') {
                return cache.match(new URL('./Vantive_Techwiki_index_pw.html', self.location.href).href);
              }
              return Response.error();
            });
          });
        /* stale-while-revalidate: 캐시본 즉시 응답 + 백그라운드 갱신 */
        return cached || network;
      })
    )
  );
});
