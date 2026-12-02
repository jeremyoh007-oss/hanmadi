// 위키낱말사전에서 영어 낱말의 어원·발음기호를 뽑아 보여 준다.
// 사용: node wik.js [--len 480] exhaust quarantine "break the ice" …   (한 번에 여러 개를 주면 50개씩 묶어 한 번만 물어본다. --file 목록.txt 도 된다)
// '항목 없음' = 사전에 정말 없음 · '조회 막힘' = 한도에 걸려 못 받음(없다는 뜻이 아님, 조금 뒤 다시)
const fs = require('fs'), path = require('path'), https = require('https')
const DIR = path.join(require('os').tmpdir(), 'hanmadi_wik')
fs.mkdirSync(DIR, {recursive: true})
const args = process.argv.slice(2)
let LEN = 480
const opt = n => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v }
LEN = Number(opt('--len')) || LEN
const list = opt('--file'); if (list) args.push(...fs.readFileSync(list, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean))
const sleep = ms => new Promise(r => setTimeout(r, ms))
const base = w => path.join(DIR, encodeURIComponent(w).replace(/[*]/g, '_'))
const oldF = w => base(w) + '.txt', newF = w => base(w) + '.en.txt'     // 옛 캐시(글만) · 새 캐시(위키 원문의 영어 칸, 없으면 'MISSING')
const read = f => { try { return fs.readFileSync(f, 'utf8') } catch (e) { return '' } }
function get(url) {
  return new Promise((ok, no) => {
    https.get(url, {headers: {'User-Agent': 'dict-lookup/1.0'}}, res => {
      let b = ''; res.setEncoding('utf8'); res.on('data', d => b += d); res.on('end', () => ok({code: res.statusCode, body: b, retry: Number(res.headers['retry-after'] || 0)}))
    }).on('error', no)
  })
}
const have = w => read(oldF(w)) || read(newF(w))
async function fetchAll(words) {
  const todo = [...new Set(words)].filter(w => !have(w))
  for (let i = 0; i < todo.length; i += 50) {
    const part = todo.slice(i, i + 50)
    for (let k = 0; k < 8; k++) {
      let r; try { r = await get('https://en.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&format=json&formatversion=2&titles=' + encodeURIComponent(part.join('|'))) } catch (e) { r = {code: 0} }
      if (r.code === 200) {
        const q = JSON.parse(r.body).query, to = {}
        for (const x of [...(q.normalized || []), ...(q.redirects || [])]) to[x.from] = x.to
        const by = {}; for (const p of q.pages || []) by[p.title] = p.missing ? 'MISSING' : section((p.revisions[0].slots.main || {}).content || '') || 'MISSING'
        for (const w of part) { let t = w; for (let n = 0; n < 4 && to[t]; n++) t = to[t]; if (by[t]) fs.writeFileSync(newF(w), by[t]) }
        break
      }
      await sleep(Math.max(r.retry * 1000, 7000 + Math.random() * 6000))
    }
  }
}
function section(t) {
  const m = /(^|\n)==\s*English\s*==\s*\n/.exec(t); if (!m) return ''
  const rest = t.slice(m.index + m[0].length), j = rest.search(/\n==[^=]/)
  return j < 0 ? rest : rest.slice(0, j)
}
/* ---------- 위키 원문을 읽을 수 있는 글로 ---------- */
const LANG = {la: 'Latin', grc: 'Ancient Greek', el: 'Greek', fr: 'French', fro: 'Old French', frm: 'Middle French', xno: 'Anglo-Norman', enm: 'Middle English', ang: 'Old English', 'gem-pro': 'Proto-Germanic', 'gmw-pro': 'Proto-West Germanic', 'ine-pro': 'Proto-Indo-European', 'itc-pro': 'Proto-Italic', it: 'Italian', es: 'Spanish', pt: 'Portuguese', nl: 'Dutch', dum: 'Middle Dutch', odt: 'Old Dutch', de: 'German', goh: 'Old High German', gmh: 'Middle High German', gml: 'Middle Low German', non: 'Old Norse', sv: 'Swedish', da: 'Danish', no: 'Norwegian', is: 'Icelandic', ar: 'Arabic', fa: 'Persian', sa: 'Sanskrit', hi: 'Hindi', tr: 'Turkish', ota: 'Ottoman Turkish', ru: 'Russian', ja: 'Japanese', zh: 'Chinese', ko: 'Korean', 'LL.': 'Late Latin', 'ML.': 'Medieval Latin', 'VL.': 'Vulgar Latin', 'NL.': 'New Latin', 'EL.': 'Ecclesiastical Latin', ga: 'Irish', gd: 'Scottish Gaelic', cy: 'Welsh', sco: 'Scots', he: 'Hebrew', yi: 'Yiddish', en: 'English', frk: 'Frankish', vi: 'Vietnamese', ms: 'Malay', 'roa-opt': 'Old Portuguese', osp: 'Old Spanish', ca: 'Catalan', oc: 'Occitan', pro: 'Old Occitan', fy: 'West Frisian', af: 'Afrikaans', pl: 'Polish', cs: 'Czech', hu: 'Hungarian'}
const ln = c => LANG[c] || c || ''
function tpl(s) {
  const parts = []; let d = 0, b = ''
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2)
    if (two === '[[') { d++; b += two; i++ } else if (two === ']]') { d--; b += two; i++ } else if (s[i] === '|' && !d) { parts.push(b); b = '' } else b += s[i]
  }
  parts.push(b)
  const name = parts.shift().trim(), p = [], n = {}
  for (const x of parts) { const m = /^\s*([a-zA-Z]+\d*)\s*=(.*)$/s.exec(x); if (m) n[m[1]] = m[2].trim(); else p.push(x.trim()) }
  const g = t => t ? ' “' + t + '”' : '', term = (t, alt, gl, tr) => (alt || t || '').replace(/#.*$/, '') + (tr ? ' (' + tr + ')' : '') + g(gl)
  if (/^(inh|der|bor|lbor|slbor|ubor|uder|cal|calque|clq|psm|obor|inherited|derived|borrowed|learned borrowing|sl|semantic loan)\+?$/.test(name)) return (/\+$/.test(name) ? 'From ' : '') + ln(p[1]) + ' ' + term(p[2], p[3], p[4] || n.t, n.tr)
  if (/^(cog|cognate|m\+|ncog|noncog|nc)$/.test(name)) return ln(p[0]) + ' ' + term(p[1], p[2], p[3] || n.t, n.tr)
  if (/^(m|l|ll|mention|link|m-self|l-self|alt|alter|alternative form of)$/.test(name)) return term(p[1], p[2], p[3] || n.t, n.tr)
  if (/^(af|affix|prefix|pre|suffix|suf|compound|com|com\+|confix|con|blend|blend of|surf|surface analysis|univ|univerbation|circumfix)$/.test(name)) {
    const a = p.slice(1).map((x, i) => { let y = x; if (/^(prefix|pre|confix|con)$/.test(name) && i === 0) y = x + '-'; if (/^(suffix|suf)$/.test(name) && i) y = '-' + x; if (/^(confix|con)$/.test(name) && i === p.length - 2) y = '-' + x; return y + g(n['t' + (i + 1)] || n['gloss' + (i + 1)]) })
    return (/^(surf|surface)/.test(name) ? 'by surface analysis, ' : /^blend/.test(name) ? 'blend of ' : '') + a.join(' + ')
  }
  if (/^(clipping|clip|abbreviation of|abbrev|short for|ellipsis|ellipsis of|initialism of|acronym of|back-formation|back-form|bf|deverbal|rebracketing|alteration|eye dialect of|contraction of|contr)$/.test(name)) return name + ' ' + term(p[1], p[2], p[3] || n.t)
  if (/^(named-after|coinage|coin|coined)$/.test(name)) return name + ' ' + p.slice(1).join(' ') + ' ' + Object.entries(n).filter(([k]) => /^(occ|in|nat|born|died|w)$/.test(k)).map(([k, v]) => k + '=' + v).join(' ')
  if (/^(onomatopoeic|onom|unknown|unk|uncertain|unc)$/.test(name)) return name
  if (/^(etymon)$/.test(name)) return '〔' + p.join(' › ') + '〕'
  if (/^(gloss|gl|q|qual|qualifier|i|ng|n-g|non-gloss|lb|lbl|label|s|sense|a|accent|taxlink|w|W|pedlink|lang|defdate|defdt|circa|c\.|dercat|C)$/.test(name)) return /^(w|W|pedlink)$/.test(name) ? p[p.length - 1] : /^lang$/.test(name) ? p[1] : /^dercat|^C$/.test(name) ? '' : '(' + p.filter(x => x !== 'en').join(' ') + ')'
  if (/^(R:|RQ:|ref|cite|quote|root|word|wikipedia|wp|rfe|rfv|attn|tea|senseid|etymid|slim|was|PIE|multiple images|image|enPR|audio|rhymes|hmp|homophones|hyph|hyphenation)/.test(name)) return ''
  return p.length ? '{' + name + ' ' + p.join(' ') + '}' : ''
}
function plain(s) {
  s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '')
  for (let i = 0; i < 8 && /\{\{/.test(s); i++) s = s.replace(/\{\{([^{}]*)\}\}/g, (_, x) => tpl(x))
  return s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}
function parseOld(t) {          // 옛 캐시(글만 있는 판)
  const i = t.indexOf('\n== English =='); if (i < 0) return null
  const r = t.slice(i + 5), j = r.search(/\n== [^=]/), en = j < 0 ? r : r.slice(0, j)
  const ety = [], ipa = []; let on = false, buf = []
  for (const l of en.split('\n')) {
    if (/^=+ /.test(l)) { if (on && buf.length) { ety.push(buf.join(' ')); buf = [] } on = /^=+ Etymology/.test(l); continue }
    if (on && l.trim()) buf.push(l.trim()); if (/IPA\(key\)/.test(l)) ipa.push(l.trim())
  }
  if (on && buf.length) ety.push(buf.join(' '))
  return {ety, ipa: (ipa.find(x => /General American|GenAm|\bUS\b|American/.test(x)) || ipa[0] || '').replace(/IPA\(key\): /, '')}
}
function parseNew(t) {
  const ety = [], ipa = []; let on = false, buf = []
  for (const l of t.split('\n')) {
    if (/^=+[^=]+=+\s*$/.test(l)) { if (on && buf.length) { ety.push(plain(buf.join(' '))); buf = [] } on = /^=+\s*Etymology/.test(l); continue }
    if (on && l.trim()) buf.push(l.trim())
    if (/\{\{IPA\|/.test(l)) ipa.push((/\{\{a(?:ccent)?\|([^}]*)\}\}/.exec(l) || [, ''])[1].replace(/^en\|/, '') + ' ' + [...l.matchAll(/\{\{IPA\|en\|([^}]*)\}\}/g)].map(m => m[1]).join(' ; '))
  }
  if (on && buf.length) ety.push(plain(buf.join(' ')))
  return {ety: ety.filter(Boolean), ipa: (ipa.find(x => /\b(GA|GenAm|US|CA)\b/.test(x)) || ipa[0] || '').trim()}
}
;(async () => {
  await fetchAll(args)
  const low = args.filter(w => /^[A-Z]/.test(w) && read(newF(w)) === 'MISSING').map(w => w.toLowerCase()); if (low.length) await fetchAll(low)
  for (const w of args) {
    const show = x => { const o = read(oldF(x)); if (o) { const r = parseOld(o); if (r) return r } const n = read(newF(x)); return n && n !== 'MISSING' ? parseNew(n) : null }
    const r = show(w) || (/^[A-Z]/.test(w) ? show(w.toLowerCase()) : null)
    if (!r) { console.log('## ' + w + (have(w) ? ' — 항목 없음' : ' — 조회 막힘(사전에 없다는 뜻이 아님. 1분 뒤 다시)')); continue }
    console.log('## ' + w + '  ' + r.ipa)
    if (!r.ety.length) console.log('   (어원 칸 없음)')
    r.ety.slice(0, 3).forEach((e, i) => console.log((r.ety.length > 1 ? '   [' + (i + 1) + '] ' : '   ') + e.slice(0, LEN)))
  }
})()
