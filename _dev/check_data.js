// data.js 점검: 중복 id, 빈 칸, {} 개수, 분류 누락
const fs = require('fs'), vm = require('vm')
const src = fs.readFileSync(process.argv[2], 'utf8') + '\n;this.__d={VI_CATS,VI,WORDS,EN}'
const ctx = {}; vm.createContext(ctx); vm.runInContext(src, ctx)
const {VI_CATS, VI, WORDS, EN} = ctx.__d
const err = [], ids = new Set(), n = s => ((s || '').match(/\{\}/g) || []).length
const SLOTS = ['hotel', 'place', 'name', 'food', 'topic', 'gate']
const viCats = new Set(VI_CATS.map(c => c[0]))
const add = id => { if (ids.has(id)) err.push('중복 id ' + id); ids.add(id) }
for (const p of VI) {
  add(p.id)
  if (!viCats.has(p.c)) err.push('분류 없음 ' + p.id)
  if (p.kind === 'info' || p.kind === 'money') continue
  for (const k of ['ko', 'vi', 'pr']) if (!p[k]) err.push('빈 칸 ' + p.id + '.' + k)
  if (n(p.ko) !== n(p.vi) || n(p.vi) !== n(p.pr)) err.push('{} 개수 다름 ' + p.id)
  if (n(p.vi) && !SLOTS.includes(p.slot)) err.push('slot 없음 ' + p.id)
  if (!n(p.vi) && p.slot) err.push('slot 남음 ' + p.id)
}
let wc = 0
for (const [c, name, e, rows] of WORDS) {
  if (!name || !e) err.push('단어 분류 이름 없음 ' + c)
  for (const r of rows) { wc++; add('w.' + c + '.' + r[0]); if (!r[0] || !r[1] || !r[2]) err.push('단어 빈 칸 ' + c + ' ' + r[0]); if (r.length > 4) err.push('단어 칸 넘침 ' + r[0]) }
}
let ec = 0
for (const [c, name, e, rows] of EN) {
  if (!name || !e) err.push('영어 분류 이름 없음 ' + c)
  for (const r of rows) {
    ec++; add('e.' + r[1])
    if (!r[0] || !r[1]) err.push('영어 빈 칸 ' + r[1])
    if (n(r[0]) !== n(r[1])) err.push('{} 개수 다름 ' + r[1])
    if (n(r[1]) && !SLOTS.includes(r[3])) err.push('slot 없음 ' + r[1])
    if (!n(r[1]) && r[3]) err.push('slot 남음 ' + r[1])
  }
}
const vc = VI.filter(p => p.ko).length
console.log('베트남어 회화 ' + vc + ' · 단어 ' + wc + ' (' + WORDS.length + '묶음) · 영어 ' + ec + ' (' + EN.length + '묶음)')
console.log(err.length ? '오류 ' + err.length + '건\n' + err.join('\n') : '오류 0건')
