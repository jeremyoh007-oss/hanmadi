// 줄바꿈·잘림 전수 측정: node _dev/wrap_scan.js index.html [폭 …]   (폭을 안 적으면 360 390 412)
// 모든 화면을 열어 ① 넘친 칸 ② 조사로 시작하는 줄 ③ 붙은 덩어리가 중간에서 갈라진 곳 ④ 크게 보기 이름표 잘림을 센다.
// ①·②·④ 는 0 이 목표(① 은 색칠 여백 3px 두 곳이 남아 있다), ③ 은 가운뎃점 뒤·긴 괄호 앞만 남으면 된다.
const puppeteer = require(process.env.PUPPETEER || 'puppeteer-core')   // 다른 폴더에 깔려 있으면 PUPPETEER=<…/node_modules/puppeteer-core>
const path = require('path'), CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const a = process.argv[2] || 'index.html', page = /^https?:/.test(a) ? a : require('url').pathToFileURL(path.resolve(a)).href
const widths = process.argv.slice(3).map(Number).filter(Boolean)

function inPage() {
  const JO = /^(은|는|이|가|을|를|와|과|의|에|에서|로|으로|도|만|처럼|보다|부터|까지|라고|이라고|하고|예요|이에요|이고|고|인|죠|이죠|뒤|앞)[.,)]?$/
  const BOX = ['block', 'flex', 'grid', 'inline-block', 'inline-flex', 'list-item', 'table']
  const leaf = e => e.offsetParent && e.textContent.trim().length > 12 && getComputedStyle(e).display !== 'inline' && ![...e.children].some(c => BOX.includes(getComputedStyle(c).display))
  const r = {n: 0, over: [], josa: [], mid: [], pill: []}, seen = new Set(), rg = document.createRange()
  const scan = (root, at) => {
    for (const e of root.querySelectorAll('*')) {
      if (!leaf(e)) continue
      const key = e.className + '|' + e.textContent; if (seen.has(key)) continue; seen.add(key); r.n++
      const cs = getComputedStyle(e), where = at + ' .' + (e.className || e.tagName) + ' '
      if (e.clientWidth && e.scrollWidth > e.clientWidth + 2 && cs.textOverflow !== 'ellipsis') r.over.push(where + e.textContent.slice(0, 40))
      if (cs.whiteSpace === 'nowrap') continue
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let nd, prev = null, word = '', last = ''
      const end = () => { if (word) last = word; word = '' }
      let first = null   // 새 줄 첫 낱말이면 앞 낱말을 담아 둔다
      const check = () => { if (first !== null && JO.test(word) && /[A-Za-z’”)]$/.test(first)) r.josa.push(where + '«' + first + ' / ' + word + '»'); first = null }
      while (nd = w.nextNode()) for (let i = 0; i < nd.data.length; i++) {
        const ch = nd.data[i]
        if (/\s/.test(ch)) { check(); end(); if (prev) prev.gap = true; continue }
        rg.setStart(nd, i); rg.setEnd(nd, i + 1); const q = rg.getClientRects()[0]; if (!q || !q.width) continue
        if (prev && q.top - prev.top > q.height * .7) { if (prev.gap) first = last; else r.mid.push(where + '«' + nd.data.slice(Math.max(0, i - 10), i) + ' ⏎ ' + nd.data.slice(i, i + 10) + '»') }
        word += ch; prev = {top: q.top, gap: false}
      }
      check()
    }
  }
  const groups = new Map(), box = document.querySelector('#stage')
  for (const it of ALL) {
    if (!real(it)) continue
    const k = it.v + '|' + it.c; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it)
    openShow(it, ''); for (let k = 0; k < 9 && box.querySelector('.more'); k++) box.querySelector('.more').click()
    scan(box, it.id); hideLayers()
  }
  for (const list of groups.values()) {
    openShow(list[list.length - 1], '', list.map(x => x.id))
    const s = document.querySelector('#sCat'); if ([s, ...s.children].some(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1)) r.pill.push(s.textContent)
    hideLayers()
  }
  for (const sec of Object.keys(SECS)) for (const v of SECS[sec].length ? SECS[sec] : ['']) {
    S.sec = sec; if (v && sec !== 'vi') S.sub[sec] = v
    for (const c of v ? CATS[v] : [{k: ''}]) { if (v) S.cat[v] = c.k; render(); scan(document.querySelector('#list'), '목록 ' + v + '.' + c.k) }
  }
  return r
}

;(async () => {
  const b = await puppeteer.launch({executablePath: CHROME, headless: 'new', args: ['--no-first-run', '--allow-file-access-from-files']})
  for (const W of widths.length ? widths : [360, 390, 412]) {
    const p = await b.newPage(); p.on('pageerror', e => console.log('화면 오류', e.message))
    await p.setViewport({width: W, height: 844, isMobile: true, hasTouch: true}); await p.goto(page, {waitUntil: 'load'}); await new Promise(r => setTimeout(r, 900))
    const r = await p.evaluate(inPage)
    console.log('폭 ' + W + ' · 문단 ' + r.n + ' · 넘친 칸 ' + r.over.length + ' · 조사로 시작하는 줄 ' + r.josa.length + ' · 중간에서 갈라진 곳 ' + r.mid.length + ' · 잘린 이름표 ' + r.pill.length)
    for (const [k, l] of [['넘침', r.over], ['조사', r.josa], ['갈라짐', r.mid], ['이름표', r.pill]]) l.slice(0, 6).forEach(x => console.log('   ' + k, x))
    await p.close()
  }
  await b.close()
})().catch(e => { console.error('멈춤', e.message); process.exit(1) })
