# 한마디 — 작업 규칙

jeremy 개인용 휴대폰 회화 웹앱(베트남어·영어). GitHub Pages 정적 사이트라 **main 에 push 하면 바로 배포**된다.
주소: https://jeremyoh007-oss.github.io/hanmadi/

## jeremy 에게 말할 때
- 한국어 존댓말, 결론 먼저, 짧게(결론 한 줄 + 3~5줄). 개발 용어는 쉬운 말로
- '됐다·통과'는 직접 돌려 본 것만 쓴다. 못 본 것은 '아직 확인 못 함'으로 따로 적는다

## 파일
| 파일 | 내용 |
|---|---|
| `data.js` | 내용 전부(베트남어 회화 `VI` · 단어장 `WORDS` · 영어 `EN`). 대부분의 작업은 여기만 고친다 |
| `index.html` | 화면·동작(CSS·JS 한 파일) |
| `sw.js` | 오프라인 캐시. **무엇이든 바꾸면 `V` 숫자를 올린다**(`hanmadi-v3` → `v4` …). 안 올리면 휴대폰에 옛 판이 남는다 |
| `_dev/check_data.js` | 내용 점검. `node _dev/check_data.js data.js` → `오류 0건` 이어야 커밋 |

## data.js 형식
- **베트남어 회화** `VI_CATS = [[key, 이름, 이모지], …]`, `VI = [{id, c, ko, vi, pr, tip?, slot?, kind?}, …]`
  - `id` 는 별표 저장 키라 **기존 id 는 절대 바꾸거나 다시 쓰지 않는다.** 새 문장은 분류 접두어 + 다음 번호(예: `t23`, `k18`). 접두어: basic `b` · talk `t` · food `f` · shop `s` · move `m` · stay `h` · way `w` · work `k` · help `e` · num `n` · react `r` · app `p` · clinic `y`
  - 새 분류를 만들면 접두어도 새로 정하고(기존과 겹치지 않게) 이 표에 적는다
  - `pr` = 한글 발음(아래 북부 규칙). `tip` = 짧은 팁(선택)
  - `kind:'n'` 은 숫자 격자, `kind:'info'`·`'money'` 는 특수 카드(건드리지 않는다)
- **단어장** `WORDS = [[key, 이름, 이모지, [[vi, pr, ko, tip?], …]], …]` — id 는 `'w.'+key+'.'+vi` 자동. 같은 묶음 안에서 같은 베트남어를 두 번 넣지 않는다
- **영어** `EN = [[key, 이름, 이모지, [[ko, en, tip?, slot?], …]], …]` — id 는 `'e.'+en`(영어 문장 그대로). **기존 영어 문장을 고치면 그 문장의 별표가 사라진다** → 기존 문장은 두고, 더 나은 표현은 `tip` 에 `한 단계 위: …` 로 붙이거나 새 줄로 더한다
- `{}` = 사용자가 채우는 자리. ko·vi·pr(영어는 ko·en)의 `{}` 개수가 같아야 하고 `slot` 이 필요하다: `hotel` 숙소 · `place` 장소 · `name` 이름 · `food` 음식 · `topic` 주제 · `gate` 탑승구. 새 slot 을 만들면 `index.html` 의 `SLOT_LABEL` 과 `_dev/check_data.js` 의 `SLOTS` 에도 넣는다
- 팁 말투: `짧게: …` · `더 깊게: …` · `조금 더 격식: …` · `한 단계 위: …` 처럼 앞에 이름표

## 한글 발음 — 하노이(북부) 기준
| 구분 | 규칙 |
|---|---|
| 첫소리 | d·gi·r→ㅈ · ch·tr→ㅉ · s·x→ㅆ · t→ㄸ · th→ㅌ · kh→ㅋ · nh→니·냐 · ng·ngh→응 · ph→ㅍ · đ→ㄷ · v→ㅂ · c·k·q→ㄲ |
| 끝소리 | -c→ㄱ · -ch→익(sạch 싸익, khách 카익) · -nh→잉 · -t→ㅅ · -p→ㅂ |
| 모음 | ư→으 · ơ·â→어 · e→애(khỏe 쾌, nhé 냬, thẻ 태) · ê→에 · ươ→으어(người 응으어이) · iê→이에 · uô→우오 · oa→와(toán 똰) · ay→아이 · ây→어이 |
- 굳은 표기는 그대로: Hoàn Kiếm = 호안 끼엠
- 베트남어는 성조 부호를 빠짐없이. 남부에서만 쓰는 말이면 팁에 적는다

## 배포 순서
1. `node _dev/check_data.js data.js` → 오류 0건
2. `sw.js` 의 `V` 올리기, `README.md` 의 개수 고치기
3. 커밋 — 이 저장소는 git 사용자 설정이 없을 수 있다. 전역 설정을 바꾸지 말고 명령마다:
   `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -m "…"` (메시지 끝 줄 `Co-Authored-By: Claude <noreply@anthropic.com>`)
4. `git push origin main`
5. 확인: `gh api repos/jeremyoh007-oss/hanmadi/pages/builds/latest --jq '.status+" "+.commit[0:7]'` 가 `built <새 커밋>` · 실제 주소의 `data.js`·`sw.js` 를 받아 새 내용·새 `V` 인지 확인(`curl -s https://jeremyoh007-oss.github.io/hanmadi/sw.js | head -3`). Pages 는 1~3분 걸린다
6. jeremy 안내: 휴대폰에서 앱을 한 번 열었다 닫고 다시 열면 새 판이 뜬다

## 하지 말 것
- 일장기·욱일기를 떠올리게 하는 디자인(흰 바탕 빨간 원 등) 금지
- 저장값 키 `hanmadi.v1` 이름 바꾸지 않기(바꾸면 jeremy 의 별표·숙소가 사라짐)
- 외부 글꼴·스크립트 추가는 `sw.js` 의 `FONT_HOSTS`·`FILES` 도 같이 고친다
