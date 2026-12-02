// 베트남어 → 북부(하노이) 한글 발음. 규칙 정본 = CLAUDE.md '한글 발음' 표
// 사용: const {toPr} = require('./vi_pr.js'); toPr('Cảm ơn nhiều') → '깜 언 니에우'
//       node vi_pr.js "Cảm ơn nhiều"
'use strict'

/* ---------- 예외표 ---------- */
// 굳은 표기(여러 낱말이 함께 있을 때)
const PHRASE = [
  ['hoàn kiếm', '호안 끼엠'],
]
// 외래어·약어·상표 (소문자로 적는다)
const LOAN = {
  grab: '그랩', grabbike: '그랩바이크', zalo: '잘로', zalopay: '잘로페이', momo: '모모', shopee: '쇼피', facebook: '페이스북', instagram: '인스타그램',
  wifi: '와이파이', taxi: '딱씨', app: '앱', sim: '씸', web: '웹', size: '싸이', email: '이메일', mail: '메일', file: '파일', photo: '포또', link: '링크',
  qr: '큐알', atm: '에이띠엠', vat: '브이에이티', ok: '오케이', ot: '오띠', tv: '띠비', it: '아이띠', pm: '피엠', hr: '에이치알', kpi: '케이피아이',
  gym: '짐', game: '게임', fan: '팬', yoga: '요가', karaoke: '까라오께', pickleball: '피클볼', spa: '스파', shipper: '쉬퍼', guitar: '기타',
  viettel: '비엣뗄', vinaphone: '비나폰', mobifone: '모비폰',
  park: '박', nail: '네일', jean: '진', seoul: '서울',
}

/* ---------- 규칙표 ---------- */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ']
const hangul = (c, v, f) => String.fromCharCode(0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(f || ''))

// 첫소리 (긴 것부터 맞춘다)
const INIT = [['ngh', 'NG'], ['ng', 'NG'], ['nh', 'NH'], ['gh', 'ㄱ'], ['kh', 'ㅋ'], ['ph', 'ㅍ'], ['th', 'ㅌ'], ['tr', 'ㅉ'], ['ch', 'ㅉ'],
  ['b', 'ㅂ'], ['c', 'ㄲ'], ['k', 'ㄲ'], ['d', 'ㅈ'], ['đ', 'ㄷ'], ['g', 'ㄱ'], ['h', 'ㅎ'], ['l', 'ㄹ'], ['m', 'ㅁ'], ['n', 'ㄴ'],
  ['p', 'ㅃ'], ['r', 'ㅈ'], ['s', 'ㅆ'], ['x', 'ㅆ'], ['t', 'ㄸ'], ['v', 'ㅂ']]
// 모음 (한 글자 = 한글 한 음절)
const NUC = {
  a: 'ㅏ', ă: 'ㅏ', â: 'ㅓ', e: 'ㅐ', ê: 'ㅔ', i: 'ㅣ', y: 'ㅣ', o: 'ㅗ', ô: 'ㅗ', ơ: 'ㅓ', u: 'ㅜ', ư: 'ㅡ', oo: 'ㅗ', ôô: 'ㅗ',
  ai: 'ㅏㅣ', ay: 'ㅏㅣ', ây: 'ㅓㅣ', ao: 'ㅏㅗ', au: 'ㅏㅜ', âu: 'ㅓㅜ', eo: 'ㅐㅗ', êu: 'ㅔㅜ', iu: 'ㅣㅜ',
  ia: 'ㅣㅏ', iê: 'ㅣㅔ', yê: 'ㅣㅔ', iêu: 'ㅣㅔㅜ', yêu: 'ㅣㅔㅜ',
  oi: 'ㅗㅣ', ôi: 'ㅗㅣ', ơi: 'ㅓㅣ', ui: 'ㅜㅣ', ưi: 'ㅡㅣ', ưu: 'ㅡㅜ',
  ua: 'ㅜㅓ', ưa: 'ㅡㅓ', uô: 'ㅜㅗ', uôi: 'ㅜㅗㅣ', ươ: 'ㅡㅓ', ươi: 'ㅡㅓㅣ', ươu: 'ㅡㅓㅜ',
  oa: 'ㅘ', oă: 'ㅘ', oe: 'ㅙ', oai: 'ㅘㅣ', oay: 'ㅘㅣ', oao: 'ㅘㅗ', oeo: 'ㅙㅗ',
  uâ: 'ㅜㅓ', uây: 'ㅜㅓㅣ', uê: 'ㅜㅔ', uơ: 'ㅜㅓ', uy: 'ㅟ', uya: 'ㅟㅏ', uyê: 'ㅜㅖ', uyu: 'ㅟㅜ',
}
// q 뒤 (qu = 꾸) — 여기 없으면 NUC 로
const QNUC = {ua: 'ㅘ', uă: 'ㅘ', uai: 'ㅘㅣ', uay: 'ㅘㅣ', uao: 'ㅘㅗ', uau: 'ㅘㅜ', ue: 'ㅙ', ueo: 'ㅙㅗ', uê: 'ㅞ', ui: 'ㅟ', uôi: 'ㅜㅗㅣ'}
const FIN = [['ch', 'CH'], ['nh', 'NH'], ['ng', 'ㅇ'], ['c', 'ㄱ'], ['m', 'ㅁ'], ['n', 'ㄴ'], ['p', 'ㅂ'], ['t', 'ㅅ']]
const GLIDE = {ㅏ: 'ㅑ', ㅓ: 'ㅕ', ㅗ: 'ㅛ', ㅜ: 'ㅠ', ㅐ: 'ㅒ', ㅔ: 'ㅖ'}

// 성조 부호만 뗀다(모음 모양 â ê ô ơ ư ă 는 남긴다)
const TONES = new Set([0x300, 0x301, 0x303, 0x309, 0x323])
const noTone = s => [...s.normalize('NFD')].filter(ch => !TONES.has(ch.codePointAt(0))).join('').normalize('NFC')

function syllable(word) {
  const w = noTone(word.toLowerCase())
  let c = 'ㅇ', rest = w, q = false
  if (w.startsWith('gi')) {                       // gi: 지·자·저… (gì = 지, giếng = 지엥)
    c = 'ㅈ'; rest = w.slice(2)
    if (!rest || !/^[aăâeoôơuưiy]/.test(rest)) rest = 'i' + rest   // gì · gìn · giếng(i+ê)
  } else if (w.startsWith('qu')) { c = 'ㄲ'; rest = w.slice(1); q = true }
  else for (const [k, v] of INIT) if (w.startsWith(k)) { c = v; rest = w.slice(k.length); break }
  let f = ''
  for (const [k, v] of FIN) if (rest.length > k.length && rest.endsWith(k)) { f = v; rest = rest.slice(0, -k.length); break }
  let vs = (q && QNUC[rest]) || NUC[rest]
  if (!vs) return null
  if (f && rest === 'uy') vs = 'ㅜㅣ'              // buýt 부잇 · huỳnh 후잉
  const piece = [...vs].map(v => [v, ''])
  if (f === 'CH' || f === 'NH') {                 // sạch 싸익 · anh 아잉 · lịch 릭 · mình 밍
    const jf = f === 'CH' ? 'ㄱ' : 'ㅇ'
    if (piece[piece.length - 1][0] === 'ㅣ') piece[piece.length - 1][1] = jf
    else piece.push(['ㅣ', jf])
  } else if (f) piece[piece.length - 1][1] = f
  let out = ''
  if (c === 'NG') { out = '응'; c = 'ㅇ' }
  if (c === 'NH') { c = 'ㄴ'; piece[0][0] = GLIDE[piece[0][0]] || piece[0][0] }
  piece.forEach(([v, j], i) => { out += hangul(i ? 'ㅇ' : c, v, j) })
  return out
}

const isWord = /[\p{L}\p{M}]+/gu
function toPr(vi, miss) {
  let s = vi.normalize('NFC')
  for (const [k, v] of PHRASE) {
    let i
    while ((i = s.toLowerCase().indexOf(k)) >= 0) s = s.slice(0, i) + v + s.slice(i + k.length)
  }
  return s.replace(isWord, w => {
    if (/^[가-힣]+$/.test(w)) return w
    const lo = w.toLowerCase()
    if (Object.hasOwn(LOAN, lo)) return LOAN[lo]
    const r = syllable(w)
    if (r === null) { if (miss) miss.push(w); return w }
    return r
  })
}

module.exports = {toPr, syllable, LOAN}
if (require.main === module) for (const a of process.argv.slice(2)) console.log(toPr(a))
