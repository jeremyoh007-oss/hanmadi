// 앱 자료 점검: node _dev/check_data.js [폴더]   (폴더를 안 주면 저장소 루트)
// data.js · en-words.js · en-learn.js 의 중복 id, 빈 칸, {} 개수, 분류 누락, 한글 발음 모양, 보관 목록(sw.js)을 본다
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process')
let root = process.argv[2] || path.join(__dirname, '..')
if (/\.js$/.test(root)) root = path.dirname(path.resolve(root))
const read = f => fs.readFileSync(path.join(root, f), 'utf8')
const ctx = {}; vm.createContext(ctx)
vm.runInContext(['data.js', 'en-words.js', 'en-learn.js'].map(read).join('\n').replace(/^'use strict'$/gm, '') + '\n;this.d={VI_CATS,VI,WORDS,EN_GROUP,EN,EW,EN_LEARN}', ctx)
const {VI_CATS, VI, WORDS, EN_GROUP, EN, EW, EN_LEARN} = ctx.d
const err = [], warn = [], ids = new Set()
const n = s => ((s || '').match(/\{\}/g) || []).length
const SLOTS = ['hotel', 'place', 'name', 'food', 'topic', 'gate']
const add = id => { if (ids.has(id)) err.push('중복 id ' + id); ids.add(id) }
const KO = /[가-힣]/, LAT = /[A-Za-z]/
const ko = (at, s) => { if (!s || !KO.test(s)) err.push(at + ' 한국어 빈 칸') }
const en = (at, s) => { if (!s || !LAT.test(s)) err.push(at + ' 영어 빈 칸'); else if (KO.test(s)) err.push(at + ' 영어 칸에 한글: ' + s) }
// 영어 한글 발음: [ ] 짝이 맞고, 세게 읽는 곳이 lo~hi 개, 알파벳이 없어야 한다
function pr(at, s, lo, hi) {
  if (!s) { err.push(at + ' 발음 빈 칸'); return }
  let d = 0, c = 0, bad = false
  for (const ch of s) { if (ch === '[') { d++; c++; if (d > 1) bad = true } if (ch === ']' && --d < 0) bad = true }
  if (bad || d || /\[\s*\]/.test(s)) err.push(at + ' 발음 [ ] 짝: ' + s)
  else if (c < lo || c > hi) warn.push(at + ' 발음 [ ] ' + c + '개: ' + s)
  if (LAT.test(s)) err.push(at + ' 발음에 알파벳: ' + s)
  if (!KO.test(s)) err.push(at + ' 발음에 한글 없음')
}
const tri = (at, x, lo, hi) => { if (!Array.isArray(x) || x.length !== 3) return err.push(at + ' [영어, 발음, 한국어] 아님'); en(at, x[0]); pr(at, x[1], lo, hi); ko(at, x[2]) }
const need = (r, ks) => { for (const k of ks) if (r[k] == null || r[k].length === 0) err.push(r.id + ' 빈 칸 ' + k) }

/* 베트남어 */
const viCats = new Set(VI_CATS.map(c => c[0]))
for (const p of VI) {
  add(p.id)
  if (!viCats.has(p.c)) err.push('분류 없음 ' + p.id)
  if (p.kind === 'info' || p.kind === 'money') continue
  for (const k of ['ko', 'vi', 'pr']) if (!p[k]) err.push('빈 칸 ' + p.id + '.' + k)
  if (n(p.ko) !== n(p.vi) || n(p.vi) !== n(p.pr)) err.push('{} 개수 다름 ' + p.id)
  if (n(p.vi) && !SLOTS.includes(p.slot)) err.push('slot 없음 ' + p.id)
  if (!n(p.vi) && p.slot) err.push('slot 남음 ' + p.id)
  if (LAT.test(p.pr)) err.push('발음에 알파벳 ' + p.id + ' ' + p.pr)
}
let wc = 0
for (const [c, name, e, rows] of WORDS) {
  if (!name || !e) err.push('단어 분류 이름 없음 ' + c)
  for (const r of rows) { wc++; add('w.' + c + '.' + r[0]); if (!r[0] || !r[1] || !r[2]) err.push('단어 빈 칸 ' + c + ' ' + r[0]); if (r.length > 4) err.push('단어 칸 넘침 ' + r[0]) }
}

/* 영어 회화 */
let ec = 0
const inG = Object.values(EN_GROUP).flat()
for (const k of EN.map(g => g[0])) if (inG.filter(x => x === k).length !== 1) err.push('EN_GROUP 에 한 번만 있어야 함: ' + k)
for (const k of inG) if (!EN.some(g => g[0] === k)) err.push('EN_GROUP 에 없는 묶음 ' + k)
for (const [c, name, e, rows] of EN) {
  if (!name || !e) err.push('영어 분류 이름 없음 ' + c)
  for (const r of rows) {
    ec++; add('e.' + r[1]); const at = c + ' ' + r[1]
    if (r.length > 5) err.push(at + ' 칸 넘침')
    ko(at, r[0]); en(at, r[1]); pr(at, r[2], 1, 8)
    if (n(r[0]) !== n(r[1]) || n(r[1]) !== n(r[2])) err.push('{} 개수 다름 ' + r[1])
    if (n(r[1]) && !SLOTS.includes(r[4])) err.push('slot 없음 ' + r[1])
    if (!n(r[1]) && r[4]) err.push('slot 남음 ' + r[1])
  }
}

/* 영어 단어집 */
let xc = 0
for (const [c, name, e, rows] of EW) {
  if (!name || !e) err.push('단어집 분류 이름 없음 ' + c)
  for (const r of rows) {
    xc++; add('x.' + r.w); const at = c + '.' + r.w
    en(at, r.w); pr(at, r.pr, 1, / /.test(r.w) ? 4 : 1); ko(at, r.ko); if (!r.st) err.push(at + ' 이야기 빈 칸')
    tri(at + ' 예문', r.ex, 1, 9)
    if (r.kind === 'root') { if (!Array.isArray(r.ws) || r.ws.length < 4) err.push(at + ' ws 4개 미만'); else for (const w of r.ws) tri(at + '/' + w[0], w, 1, 2) }
    for (const k of Object.keys(r)) if (!['w', 'kind', 'pr', 'ko', 'up', 'st', 'ws', 'ex', 'fam', 'no'].includes(k)) err.push(at + ' 모르는 칸 ' + k)
  }
}

/* 길게·문법·발음 */
const L = EN_LEARN, VIEW = {ladder: 'lg', frame: 'lg', ways: 'lg', talk: 'lg', gram: 'gr', sound: 'sd'}, cnt = {}
for (const ty of Object.keys(VIEW)) for (const r of L[ty]) {
  cnt[ty] = (cnt[ty] || 0) + 1; add(r.id)
  if (!L.cats[VIEW[ty]].some(c => c[0] === r.c)) err.push(r.id + ' 분류 없음 ' + r.c)
  if (!r.t) err.push(r.id + ' 제목 없음')
  const each = (k, f) => (r[k] || []).forEach((x, i) => f(x, r.id + ' ' + k + '#' + i))
  if (ty === 'ladder') {
    need(r, ['e', 's', 'my', 'sw'])
    each('s', (x, at) => { if (x.length !== 4) return err.push(at + ' 칸 4개 아님'); en(at, x[1]); pr(at, x[2], 1, 16); ko(at, x[3]); const m = (x[1].match(/\*/g) || []).length; if (m % 2 || (at.endsWith('#0') ? m : !m)) err.push(at + ' * 표시 확인') })
  }
  if (ty === 'frame') { need(r, ['e', 'one', 's', 'full']); each('s', (x, at) => x[1].forEach((y, i) => tri(at + '.' + i, y, 0, 9))); each('full', (x, at) => tri(at, x, 1, 12)) }
  if (ty === 'ways') { need(r, ['ko', 'rows']); each('rows', (x, at) => { tri(at, x.slice(0, 3), 1, 8); if (x.length > 4) err.push(at + ' 칸 넘침') }); if (r.ex) tri(r.id + ' ex', r.ex, 1, 14) }
  if (ty === 'talk') { need(r, ['ko', 's']); each('s', (x, at) => tri(at, x, 1, 12)) }
  if (ty === 'gram') {
    need(r, ['e', 'one', 'f', 'p', 'ba', 'no', 'q', 'fun'])
    each('ba', (x, at) => { if (x.length !== 4) return err.push(at + ' 칸 4개 아님'); en(at, x[0]); tri(at, x.slice(1), 1, 12) })
    each('no', (x, at) => { if (x.length !== 3) return err.push(at + ' 칸 3개 아님'); en(at, x[0]); en(at, x[1]); ko(at, x[2]) })
    each('q', (x, at) => { if (x.length !== 3) return err.push(at + ' 칸 3개 아님'); ko(at, x[0]); en(at, x[1]); pr(at, x[2], 1, 12) })
  }
  if (ty === 'sound') {
    need(r, ['e', 'one', 'p', 'rows', 'fun'])
    each('rows', (x, at) => tri(at, x, 0, 9))
    each('pair', (x, at) => { if (x.length !== 6) return err.push(at + ' 칸 6개 아님'); tri(at, x.slice(0, 3), 0, 4); tri(at, x.slice(3), 0, 4) })
    if (r.no != null && typeof r.no !== 'string') err.push(r.id + ' no 는 글 한 줄')
  }
}

/* 별표 id — 마지막 커밋에 있던 id 가 사라지면 휴대폰에 저장된 그 별표도 사라진다 */
try {
  const git = (...a) => cp.execFileSync('git', ['-C', root, ...a], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26})
  const has = git('ls-tree', '--name-only', 'HEAD').split('\n').map(s => s.trim())
  const src = ['data.js', 'en-words.js', 'en-learn.js'].filter(f => has.includes(f)).map(f => git('show', 'HEAD:./' + f)).join('\n').replace(/^'use strict'$/gm, '')
  const o = {}; vm.createContext(o)
  vm.runInContext(src + '\n;this.d={' + ['VI', 'WORDS', 'EN', 'EW', 'EN_LEARN'].map(k => k + ':typeof ' + k + "==='undefined'?null:" + k).join(',') + '}', o)
  const old = []
  for (const p of o.d.VI || []) old.push(p.id)
  for (const g of o.d.WORDS || []) for (const w of g[3]) old.push('w.' + g[0] + '.' + w[0])
  for (const g of o.d.EN || []) for (const w of g[3]) old.push('e.' + w[1])
  for (const g of o.d.EW || []) for (const w of g[3]) old.push('x.' + w.w)
  for (const [k, v] of Object.entries(o.d.EN_LEARN || {})) if (k !== 'cats') for (const r of v) old.push(r.id)
  const gone = old.filter(i => !ids.has(i))
  if (gone.length) err.push('별표 id 가 사라짐 ' + gone.length + '개: ' + gone.slice(0, 10).join(' / '))
  else if (old.length) console.log('지난 판 별표 id ' + old.length + '개 그대로')
} catch (e) { warn.push('git 이 없거나 저장소 밖이라 별표 id 대조는 건너뜀') }

/* 보관 목록·판 번호 */
try {
  const sw = read('sw.js'), html = read('index.html')
  for (const [, f] of html.matchAll(/<script src="([^"]+)"/g)) if (!sw.includes("'./" + f + "'")) err.push('sw.js FILES 에 없음: ' + f)
  const V = s => (/const V = '([^']+)'/.exec(s) || [])[1]
  const git = (...a) => cp.execFileSync('git', ['-C', root, ...a], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']})
  const changed = git('diff', '--name-only', 'HEAD', '--', 'index.html', 'data.js', 'en-words.js', 'en-learn.js').trim()
  if (changed && V(git('show', 'HEAD:sw.js')) === V(sw)) err.push('내용이 바뀌었는데 sw.js 의 V 가 그대로예요: ' + V(sw))
} catch (e) { if (/ENOENT/.test(e.message)) warn.push('sw.js·index.html 없이 자료만 점검') }

console.log('베트남어 회화 ' + VI.filter(p => p.ko).length + ' · 단어 ' + wc + ' (' + WORDS.length + '묶음) · 영어 회화 ' + ec + ' (' + EN.length + '묶음) · 영어 단어 ' + xc + ' (' + EW.length + '묶음)')
console.log('문장 늘리기 ' + (cnt.ladder || 0) + ' · 말하기 틀 ' + (cnt.frame || 0) + ' · 여러 가지로·이어 주는 말 ' + (cnt.ways || 0) + ' · 1분 말하기 ' + (cnt.talk || 0) + ' · 문법 ' + (cnt.gram || 0) + ' · 발음 ' + (cnt.sound || 0))
if (warn.length) console.log('살펴볼 것 ' + warn.length + '건\n' + warn.slice(0, 40).join('\n'))
console.log(err.length ? '오류 ' + err.length + '건\n' + err.slice(0, 80).join('\n') : '오류 0건')
process.exitCode = err.length ? 1 : 0
