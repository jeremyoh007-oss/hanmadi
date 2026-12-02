// 화면 동작 시험: node ui_test.js <index.html 경로 또는 http 주소>
const puppeteer = require(process.env.PUPPETEER || 'puppeteer-core')   // 다른 폴더에 깔려 있으면 PUPPETEER=<…/node_modules/puppeteer-core>
const http = require('http'), fs = require('fs'), path = require('path')
let target = process.argv[2], srv = null
const TYPE = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png'}
function serve(dir) { return new Promise(ok => { srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html'; f = path.join(dir, f); if (!f.startsWith(path.resolve(dir)) || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, {'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store'}); fs.createReadStream(f).pipe(r) }).listen(0, '127.0.0.1', () => ok('http://127.0.0.1:' + srv.address().port + '/')) }) }
const bad = [], ok = []
const is = (name, cond, more) => (cond ? ok : bad).push(name + (cond ? '' : ' — ' + JSON.stringify(more)))
const sleep = ms => new Promise(r => setTimeout(r, ms))
;(async () => {
  if (!/^http/.test(target)) target = await serve(path.resolve(path.dirname(target)))
  const b = await puppeteer.launch({executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-first-run', '--autoplay-policy=no-user-gesture-required']})
  const p = await b.newPage(); await p.setViewport({width: Number(process.env.W) || 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true})
  p.on('pageerror', e => bad.push('화면 오류: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) bad.push('콘솔 오류: ' + m.text()) })
  await p.goto(target, {waitUntil: 'load'}); await sleep(400)
  const ev = (f, ...a) => p.evaluate(f, ...a)
  const tap = async s => { const r = await ev(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true }, s); if (!r) bad.push('누를 것 없음 ' + s); await sleep(120); return r }
  const T = s => ev(s => { const e = document.querySelector(s); return e ? e.textContent : null }, s)
  // 1. 첫 화면
  is('첫 화면은 베트남어', await ev(() => S.sec) === 'vi')
  is('자료 개수', (await ev(() => ALL.length)) > 900, await ev(() => ALL.length))
  is('id 중복 없음', await ev(() => new Set(ALL.map(x => x.id)).size === ALL.length))
  // 2. 모든 탭·나눔·묶음을 돌며 목록이 그려지는지
  const walk = await ev(() => {
    const out = []
    for (const sec of Object.keys(SECS)) {
      for (const v of SECS[sec].length ? SECS[sec] : ['']) {
        S.sec = sec; if (v && sec !== 'vi') S.sub[sec] = v
        for (const c of v ? CATS[v] : [{k: ''}]) {
          if (v) S.cat[v] = c.k; render()
          const n = document.querySelectorAll('#list [data-id]').length
          if (v && !n) out.push(v + '.' + c.k + ' 빈 목록')
          const w = document.documentElement.scrollWidth; if (w > innerWidth) out.push(v + '.' + c.k + ' 가로 넘침 ' + w)
        }
      }
    }
    return out
  })
  is('모든 묶음 목록', !walk.length, walk)
  // 3. 모든 항목을 크게 보기로 열어 본다
  const opens = await ev(() => {
    const out = []
    for (const it of ALL) { if (!real(it)) continue
      try { paintShow(it, slotDefault(it)) } catch (e) { out.push(it.id + ' ' + e.message); continue }
      const st = document.querySelector('#stage')
      if (st.scrollWidth > st.clientWidth + 1) out.push(it.id + ' 가로 넘침 ' + st.scrollWidth + '>' + st.clientWidth)
      if (/undefined|null|\[object|NaN/.test(st.textContent)) out.push(it.id + ' 이상한 글: ' + st.textContent.match(/.{0,20}(undefined|null|\[object|NaN).{0,10}/)[0])
    }
    hideLayers(); return out
  })
  is('모든 항목 크게 보기', !opens.length, opens.slice(0, 12))
  // 4. 열기 → 다음 → 이전 → 뒤로가기
  await ev(() => { S.sec = 'vi'; S.cat.vi = 'basic'; render() })
  await tap('#list [data-id="b2"] [data-act=show]')
  is('크게 보기 열림', await ev(() => !document.querySelector('#show').hidden && cur.id === 'b2'))
  await tap('#sNext'); is('다음', await ev(() => cur.id === 'b3'), await ev(() => cur.id))
  await tap('#sPrev'); await tap('#sPrev'); is('이전', await ev(() => cur.id === 'b1'), await ev(() => cur.id))
  is('맨 앞에서 이전 꺼짐', await ev(() => document.querySelector('#sPrev').disabled))
  await p.goBack(); await sleep(150); is('뒤로가기로 닫힘', await ev(() => document.querySelector('#show').hidden && document.body.style.overflow === ''))
  await tap('#list [data-id="b2"] [data-act=show]'); await tap('#sClose'); await sleep(150); is('닫기 버튼', await ev(() => document.querySelector('#show').hidden && !(history.state && history.state.layer)))
  // 5. 단어 이야기 → 발음 배우기로 들어갔다가 뒤로
  const xid = await ev(() => { const it = ALL.find(i => i.ty === 'x' && soundChips(i.w)); return it && it.id })
  if (xid) {
    await ev(id => { S.sec = 'word'; S.sub.word = 'we'; S.cat.we = byId[id].c; render() }, xid)
    await ev(id => [...document.querySelectorAll('#list [data-id]')].find(n => n.dataset.id === id).querySelector('[data-act=show]').click(), xid); await sleep(120)
    await tap('#stage [data-go]'); is('발음 배우기로 이동', await ev(() => cur.ty === 'sound'))
    await p.goBack(); await sleep(150); is('뒤로가면 단어 이야기', await ev(id => cur && cur.id === id, xid))
    await tap('#stage [data-go]'); await tap('#sClose'); await sleep(200); is('두 겹에서 닫기 한 번', await ev(() => document.querySelector('#show').hidden && !(history.state && history.state.layer)), await ev(() => history.state))
  } else bad.push('소리 주의 표시가 있는 단어 없음')
  // 6. 뜻 가리기
  await ev(() => { S.sec = 'word'; S.sub.word = 'wv'; S.hide = false; render() })
  await tap('[data-act=hide]'); is('뜻 가리기 켜짐', await ev(() => document.querySelectorAll('.wrow.cover').length > 3))
  await tap('.wrow.cover [data-act=show]'); is('첫 탭은 뜻 보이기', await ev(() => document.querySelector('#show').hidden && !document.querySelector('.wrow').classList.contains('cover')))
  await tap('.wrow [data-act=show]'); is('둘째 탭은 크게', await ev(() => !document.querySelector('#show').hidden)); await tap('#sClose'); await sleep(120)
  await ev(() => { document.querySelector('#q').value = '감사'; renderList() }); is('찾기에서는 안 가림', await ev(() => !document.querySelector('.cover')))
  await ev(() => { document.querySelector('#q').value = ''; S.hide = false; save(); render() })
  // 7. 찾기
  const find = t => ev(t => { document.querySelector('#q').value = t; renderList(); return [...document.querySelectorAll('#list [data-id]')].map(n => n.dataset.id) }, t)
  for (const [t, want] of [['이그조스티드', 'x.exhausted'], ['아인트', 'sd.aint'], ['aint', 'sd.aint'], ['cam on', 'b2'], ['I think', 'wy.think'], ['스킨십', null], ['which', 'gr.which']]) { const r = await find(t); is('찾기 ' + t, want ? r.includes(want) : r.length > 0, r.slice(0, 6)) }
  is('없는 말', (await find('쀍쀍')).length === 0); await ev(() => { document.querySelector('#q').value = ''; render() })
  const said = await ev(() => unchat(clean('omw! running a few min late, ttyl'))); is('줄임말 풀어 읽기', said === 'on my way! running a few minutes late, talk to you later', said)
  // 8. 별표 저장
  await ev(() => { S.sec = 'en'; S.sub.en = 'gr'; S.cat.gr = CATS.gr[0].k; render() })
  await tap('#list .les [data-act=fav]'); is('문법 별표', await ev(() => JSON.parse(localStorage.getItem(KEY)).fav.some(x => x.startsWith('gr.'))))
  await tap('.dock [data-sec=star]'); is('별표 화면에 보임', await ev(() => [...document.querySelectorAll('#list [data-id]')].some(n => n.dataset.id.startsWith('gr.'))))
  // 9. 오늘 5분
  await tap('#dayBtn'); const n = await ev(() => seq.length); is('오늘 5분 장수', n === 7, n); is('겹침 없음', await ev(() => new Set(seq).size === seq.length))
  for (let i = 1; i < n; i++) await tap('#sNext')
  is('끝까지 보면 끝남 표시', /✓/.test(await T('#dayBtn')), await T('#dayBtn')); is('이어 간 날 저장', await ev(() => JSON.parse(localStorage.getItem(KEY)).day.n === 1))
  await tap('#sClose'); await sleep(150)
  const year = await ev(() => { const D = Date.now, seen = {}; let bad = 0; for (let k = 0; k < 60; k++) { Date.now = () => D() + k * 864e5; const l = todayList(); if (new Set(l).size !== l.length) bad++; for (const x of l) seen[x] = (seen[x] || 0) + 1 } Date.now = D; return {bad, kinds: Object.keys(seen).length, max: Math.max(...Object.values(seen))} })
  is('60일치 겹침', !year.bad, year); console.log('60일 동안 나오는 서로 다른 장: ' + year.kinds + ' · 가장 자주 나온 것 ' + year.max + '번')
  // 10. 문장 늘리기 한 칸씩
  await ev(() => { const it = ALL.find(i => i.ty === 'ladder'); openShow(it, '') }); await sleep(100)
  const total = await ev(() => cur.s.length), hid = []
  const seen = s => ev(s => { const e = document.querySelector(s); if (!e) return '없음'; const r = e.getBoundingClientRect(), v = document.querySelector('#stage').getBoundingClientRect(); return r.top >= v.top - 1 && r.bottom <= Math.min(v.bottom, innerHeight) + 1 ? '' : Math.round(r.top) + '~' + Math.round(r.bottom) + ' / ' + Math.round(v.top) + '~' + Math.round(v.bottom) }, s)
  for (let i = 1; i < total; i++) { await tap('#stage .more'); await sleep(650); if (i < total - 1) { const w = await seen('#stage .more'); if (w) hid.push(i + 1 + '칸 ' + w) } }
  is('늘리기 다음 단추가 늘 보임', !hid.length, hid)
  { const w = await seen('#stage .ln.m'); is('다 붙인 문장이 보임', !w, w) }
  is('늘리기 끝까지', await ev(() => document.querySelectorAll('#stage .stepn').length === cur.s.length && !document.querySelector('#stage .more') && document.querySelectorAll('#stage .ln.m').length === 1))
  await tap('#sClose'); await sleep(120)
  // 11. 문법 답 보기
  await ev(() => openShow(ALL.find(i => i.ty === 'gram'), '')); await sleep(100); await tap('#stage .qz'); is('답 보기', await ev(() => document.querySelectorAll('#stage .qz').length === cur.q.length - 1)); await tap('#sClose'); await sleep(120)
  // 12. 옛 저장값 옮기기
  await ev(() => localStorage.setItem('hanmadi.v1', JSON.stringify({fav: ['b1', 'e.Thank you.', 'w.who.tôi', 'x.없는말'], hotel: {name: 'H', addr: 'A'}, slow: true, sec: 'en', cat: {vi: 'food', word: 'verb', en: 'nego'}})))
  await p.reload({waitUntil: 'load'}); await sleep(300)
  const m = await ev(() => ({sec: S.sec, sub: S.sub, cat: S.cat, fav: S.fav, hotel: S.hotel, slow: S.slow, chip: (document.querySelector('.chip[aria-selected=true]') || {}).textContent}))
  is('옛 저장값', m.sec === 'en' && m.sub.en === 'e3' && m.cat.e3 === 'nego' && m.cat.vi === 'food' && m.cat.wv === 'verb' && m.fav.length === 4 && m.hotel.name === 'H' && m.slow, m)
  // 13. 머리 접힘
  await ev(() => { S.sec = 'vi'; S.cat.vi = 'basic'; render(); scrollTo(0, 600) }); await sleep(250)
  is('내리면 이름 줄 접힘', await ev(() => document.body.classList.contains('stuck') && Math.abs(document.querySelector('header').getBoundingClientRect().top + 54) < 2), await ev(() => document.querySelector('header').getBoundingClientRect().top))
  // 14. 인터넷이 끊겨도 열리는지(서비스 워커)
  await ev(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 40 && !navigator.serviceWorker.controller; i++) await new Promise(r => setTimeout(r, 100)) }); await sleep(600)
  const cached = await ev(async () => { const out = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname).filter(x => !/woff|css/.test(x)); return out })
  if (srv) srv.closeAllConnections && srv.closeAllConnections(); if (srv) await new Promise(r => srv.close(r))
  await p.setOfflineMode(true); await p.reload({waitUntil: 'load'}).catch(e => bad.push('끊긴 상태 새로고침: ' + e.message)); await sleep(500)
  is('인터넷 없이 열림', await ev(() => typeof ALL !== 'undefined' && ALL.length > 900 && document.querySelectorAll('#list [data-id]').length > 5).catch(() => false), cached)
  console.log('저장된 판: ' + Object.entries(cached).map(([k, v]) => k + '(' + v.length + '개)').join(', '))
  await b.close()
  console.log('통과 ' + ok.length + (bad.length ? ' · 실패 ' + bad.length + '\n' + bad.join('\n') : ' · 실패 0'))
  process.exitCode = bad.length ? 1 : 0
})().catch(e => { console.log('시험 중단: ' + e.message); process.exit(1) })
