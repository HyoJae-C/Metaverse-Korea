// The rumours that go round before a price at 모두증권, by sector
// (supabase/090_invest_mood.sql draws which company, which way and which of
// the three; whether it is true stays on the server until the price is out).
// Each is [what is said, what the news says after if it was true, and if it
// wasn't]; {t} is the company. Korean and English (Yozi 2026-12-02: "이건
// 한국어랑 영어로만 하면 어때?"); other languages read the general lines in
// ui/invest-ui.js. Every event is made up. Loaded with the investing window.
const r = (ko, koYes, koNo, en, enYes, enNo) => ({ ko: [ko, koYes, koNo], en: [en, enYes, enNo] });

export const RUMORS = {
  semi: {
    up: [
      r('{t}, 대형 공급 계약 임박설', '{t}, 대형 공급 계약 체결', '{t}, 공급 계약 무산', '{t} said to be close to a big supply deal', '{t} signs a big supply deal', '{t}: the supply deal falls through'),
      r('{t}, 새 공정 수율이 크게 올랐다는 이야기', '{t}, 새 공정 수율 개선 확인', '{t}, 수율 개선설 사실무근', '{t}: talk of much better yields on its new line', '{t} confirms better yields', '{t}: the yield story was not true'),
      r('{t}, 서버용 주문이 몰린다는 소문', '{t}, 서버용 주문 급증 확인', '{t}, 주문 급증설 사실과 달라', '{t}: server orders said to be pouring in', '{t}: server orders did jump', '{t}: no jump in orders after all'),
    ],
    down: [
      r('{t}, 재고가 쌓인다는 이야기', '{t}, 재고 부담 확인', '{t}, 재고 우려 과도… 출하 순조', '{t}: stock said to be piling up', '{t}: stock is piling up', '{t}: stock worries overdone, shipments fine'),
      r('{t}, 주요 고객이 주문을 줄인다는 소문', '{t}, 주요 고객 주문 축소', '{t}, 주문 축소설 사실무근', '{t}: a big customer said to be cutting orders', '{t}: a big customer cuts orders', '{t}: the order cut was not true'),
      r('{t}, 공장 가동이 멈췄다는 이야기', '{t}, 공장 일부 가동 중단', '{t}, 공장 정상 가동 중', '{t}: a plant said to have stopped', '{t}: part of a plant stops', '{t}: the plant is running as usual'),
    ],
  },
  ai: {
    up: [
      r('{t}, 새 AI 모델 공개가 가깝다는 소문', '{t}, 새 AI 모델 공개… 호평', '{t}, 새 모델 공개 연기', '{t} said to be about to show a new AI model', '{t} shows its new model to good reviews', '{t} puts off its new model'),
      r('{t}, 대기업과 손잡는다는 이야기', '{t}, 대기업과 제휴 체결', '{t}, 제휴 협상 무산', '{t}: talk of a tie-up with a big firm', '{t} signs the tie-up', '{t}: the tie-up talks fall through'),
      r('{t}, 이용자가 빠르게 는다는 소문', '{t}, 이용자 수 최고 기록', '{t}, 이용자 급증설 사실과 달라', '{t}: users said to be growing fast', '{t}: users hit a record', '{t}: no jump in users after all'),
    ],
    down: [
      r('{t}, 서비스 장애가 잦다는 이야기', '{t}, 서비스 장애로 이용자 불만', '{t}, 장애 우려 과도… 서비스 정상', '{t}: its service said to keep going down', '{t}: outages upset users', '{t}: outage worries overdone, service fine'),
      r('{t}, 전기요금 부담이 커졌다는 소문', '{t}, 운영 비용 급증 확인', '{t}, 비용 우려 과도… 실적 선방', '{t}: power bills said to be biting', '{t}: running costs did jump', '{t}: cost worries overdone, results hold up'),
      r('{t}, 핵심 개발자들이 떠난다는 이야기', '{t}, 핵심 개발진 이탈', '{t}, 개발진 이탈설 사실무근', '{t}: key engineers said to be leaving', '{t}: key engineers leave', '{t}: the engineers are staying'),
    ],
  },
  kpop: {
    up: [
      r('{t}, 간판 그룹 컴백이 가깝다는 소문', '{t}, 간판 그룹 컴백 확정', '{t}, 컴백 일정 연기', '{t}: its top group said to be coming back soon', '{t}: the comeback is set', '{t}: the comeback is put off'),
      r('{t}, 월드 투어 표가 매진됐다는 이야기', '{t}, 월드 투어 전석 매진', '{t}, 투어 매진설 사실과 달라', '{t}: world tour said to be sold out', '{t}: the world tour sells out', '{t}: the tour did not sell out'),
      r('{t}, 신곡이 해외 차트 상위권이라는 소문', '{t}, 신곡 해외 차트 상위권 진입', '{t}, 차트 성적 기대에 못 미쳐', '{t}: new song said to be high in charts abroad', '{t}: the new song charts high abroad', '{t}: the song charts below hopes'),
    ],
    down: [
      r('{t}, 컴백이 미뤄진다는 이야기', '{t}, 컴백 연기 발표', '{t}, 컴백 예정대로 진행', '{t}: a comeback said to be slipping', '{t} puts off the comeback', '{t}: the comeback is on schedule'),
      r('{t}, 투어 일부가 취소된다는 소문', '{t}, 투어 일부 공연 취소', '{t}, 투어 취소설 사실무근', '{t}: some tour dates said to be cancelled', '{t} cancels some tour dates', '{t}: no tour dates are cancelled'),
      r('{t}, 앨범 판매가 줄었다는 이야기', '{t}, 앨범 판매 감소 확인', '{t}, 판매 우려 과도… 실적 선방', '{t}: album sales said to be down', '{t}: album sales are down', '{t}: sales worries overdone'),
    ],
  },
  game: {
    up: [
      r('{t}, 신작 사전 예약이 몰린다는 소문', '{t}, 신작 사전 예약 흥행', '{t}, 사전 예약 기대에 못 미쳐', '{t}: sign-ups for its new game said to be huge', '{t}: the new game\'s sign-ups are huge', '{t}: sign-ups fall short of hopes'),
      r('{t}, 신작 평가가 좋다는 이야기', '{t}, 신작 호평', '{t}, 신작 평가 엇갈려', '{t}: early reviews of its new game said to be good', '{t}: the new game wins good reviews', '{t}: reviews of the new game are mixed'),
      r('{t}, 해외 출시가 확정됐다는 소문', '{t}, 해외 출시 확정', '{t}, 해외 출시 미정', '{t}: a launch abroad said to be set', '{t}: the launch abroad is set', '{t}: no launch date abroad yet'),
    ],
    down: [
      r('{t}, 신작 출시가 미뤄진다는 이야기', '{t}, 신작 출시 연기', '{t}, 신작 예정대로 출시', '{t}: its new game said to be delayed', '{t} delays its new game', '{t}: the new game is on schedule'),
      r('{t}, 접속자가 줄고 있다는 소문', '{t}, 접속자 감소 확인', '{t}, 접속자 우려 과도… 평소 수준', '{t}: players said to be drifting away', '{t}: player numbers are down', '{t}: player worries overdone'),
      r('{t}, 서버 문제가 심하다는 이야기', '{t}, 서버 장애로 보상 지급', '{t}, 서버 문제 금방 해결', '{t}: server trouble said to be bad', '{t}: server trouble, players compensated', '{t}: the server trouble is fixed fast'),
    ],
  },
  auto: {
    up: [
      r('{t}, 신차 계약이 몰린다는 소문', '{t}, 신차 계약 기록 경신', '{t}, 신차 계약 기대에 못 미쳐', '{t}: orders for its new car said to be pouring in', '{t}: the new car sets an order record', '{t}: new car orders fall short'),
      r('{t}, 수출이 크게 늘었다는 이야기', '{t}, 수출 급증 확인', '{t}, 수출 증가설 사실과 달라', '{t}: exports said to be well up', '{t}: exports did jump', '{t}: no jump in exports after all'),
      r('{t}, 해외 공급 계약 임박설', '{t}, 해외 공급 계약 체결', '{t}, 해외 공급 계약 무산', '{t} said to be close to a deal abroad', '{t} signs the deal abroad', '{t}: the deal abroad falls through'),
    ],
    down: [
      r('{t}, 리콜을 한다는 이야기', '{t}, 리콜 발표', '{t}, 리콜설 사실무근', '{t}: talk of a recall', '{t} announces a recall', '{t}: no recall'),
      r('{t}, 공장이 멈춘다는 소문', '{t}, 공장 일부 가동 중단', '{t}, 공장 정상 가동 중', '{t}: a plant said to be stopping', '{t}: part of a plant stops', '{t}: the plant is running as usual'),
      r('{t}, 판매가 부진하다는 이야기', '{t}, 판매 부진 확인', '{t}, 판매 우려 과도… 실적 선방', '{t}: sales said to be weak', '{t}: sales are weak', '{t}: sales worries overdone'),
    ],
  },
  battery: {
    up: [
      r('{t}, 대형 납품 계약 임박설', '{t}, 대형 납품 계약 체결', '{t}, 납품 계약 무산', '{t} said to be close to a big supply deal', '{t} signs a big supply deal', '{t}: the supply deal falls through'),
      r('{t}, 더 오래 가는 신제품이 나온다는 소문', '{t}, 주행 거리 늘린 신제품 공개', '{t}, 신제품 공개 연기', '{t}: a longer-lasting product said to be coming', '{t} shows a longer-range product', '{t} puts off the new product'),
      r('{t}, 새 공장을 짓는다는 이야기', '{t}, 새 공장 건설 발표', '{t}, 새 공장 계획 없어', '{t}: talk of a new plant', '{t} announces a new plant', '{t}: no plan for a new plant'),
    ],
    down: [
      r('{t}, 전기차 주문이 줄었다는 이야기', '{t}, 주문 감소 확인', '{t}, 주문 우려 과도… 출하 순조', '{t}: orders said to be falling', '{t}: orders are falling', '{t}: order worries overdone'),
      r('{t}, 원료 값이 뛰었다는 소문', '{t}, 원료 값 급등으로 부담', '{t}, 원료 값 우려 과도… 실적 선방', '{t}: raw material prices said to be jumping', '{t}: raw material costs bite', '{t}: cost worries overdone'),
      r('{t}, 제품 점검에 들어간다는 이야기', '{t}, 제품 자진 점검 발표', '{t}, 점검설 사실무근', '{t}: talk of a product check', '{t} announces a product check', '{t}: no product check'),
    ],
  },
  beauty: {
    up: [
      r('{t}, 외국인 방문객 구매 1위라는 소문', '{t}, 외국인 방문객 구매 1위', '{t}, 구매 1위설 사실과 달라', '{t} said to be visitors\' top buy', '{t} is visitors\' top buy', '{t}: not visitors\' top buy after all'),
      r('{t}, 신제품이 품절이라는 이야기', '{t}, 신제품 호평… 품절 행렬', '{t}, 신제품 반응 기대에 못 미쳐', '{t}: its new product said to be sold out', '{t}: the new product sells out', '{t}: the new product falls short of hopes'),
      r('{t}, 해외 매장 입점 임박설', '{t}, 해외 매장 입점 확정', '{t}, 해외 입점 무산', '{t} said to be close to shelves abroad', '{t} wins shelves abroad', '{t}: the deal abroad falls through'),
    ],
    down: [
      r('{t}, 해외 판매가 줄었다는 이야기', '{t}, 해외 판매 감소 확인', '{t}, 판매 우려 과도… 실적 선방', '{t}: sales abroad said to be down', '{t}: sales abroad are down', '{t}: sales worries overdone'),
      r('{t}, 제품을 회수한다는 소문', '{t}, 일부 제품 회수', '{t}, 회수설 사실무근', '{t}: talk of a product recall', '{t} recalls some products', '{t}: no recall'),
      r('{t}, 경쟁 제품에 밀린다는 이야기', '{t}, 인기 순위 하락', '{t}, 인기 순위 그대로', '{t} said to be losing out to rivals', '{t} slips down the rankings', '{t} holds its place in the rankings'),
    ],
  },
  bio: {
    up: [
      r('{t}, 임상 결과가 좋다는 소문', '{t}, 임상 시험 성공', '{t}, 임상 결과 기대에 못 미쳐', '{t}: trial results said to be good', '{t}: the trial succeeds', '{t}: the trial falls short of hopes'),
      r('{t}, 신약 허가가 가깝다는 이야기', '{t}, 신약 허가 획득', '{t}, 신약 허가 미뤄져', '{t}: approval for a new medicine said to be near', '{t} wins approval for a new medicine', '{t}: the approval is put off'),
      r('{t}, 기술 수출 계약 임박설', '{t}, 기술 수출 계약 체결', '{t}, 기술 수출 계약 무산', '{t} said to be close to a licensing deal', '{t} signs a licensing deal', '{t}: the licensing deal falls through'),
    ],
    down: [
      r('{t}, 임상이 중단된다는 이야기', '{t}, 임상 시험 중단', '{t}, 임상 예정대로 진행', '{t}: a trial said to be stopping', '{t} stops a trial', '{t}: the trial goes on as planned'),
      r('{t}, 허가가 늦어진다는 소문', '{t}, 허가 일정 지연', '{t}, 허가 지연설 사실무근', '{t}: an approval said to be slipping', '{t}: the approval is delayed', '{t}: the approval is on schedule'),
      r('{t}, 연구비 부담이 크다는 이야기', '{t}, 연구비 급증으로 실적 부진', '{t}, 비용 우려 과도… 실적 선방', '{t}: research costs said to be heavy', '{t}: research costs hurt results', '{t}: cost worries overdone'),
    ],
  },
  bank: {
    up: [
      r('{t}, 실적이 기대보다 좋다는 소문', '{t}, 기대 넘는 실적 발표', '{t}, 실적 기대에 못 미쳐', '{t}: results said to beat hopes', '{t}: results beat hopes', '{t}: results fall short of hopes'),
      r('{t}, 배당을 늘린다는 이야기', '{t}, 배당 확대 발표', '{t}, 배당 확대 계획 없어', '{t}: talk of a bigger dividend', '{t} raises its dividend', '{t}: no plan for a bigger dividend'),
      r('{t}, 새 고객이 몰린다는 소문', '{t}, 신규 고객 급증 확인', '{t}, 고객 급증설 사실과 달라', '{t}: new customers said to be flocking in', '{t}: new customers did jump', '{t}: no jump in customers after all'),
    ],
    down: [
      r('{t}, 못 받는 대출이 늘었다는 이야기', '{t}, 부실 대출 증가 확인', '{t}, 대출 우려 과도… 건전성 양호', '{t}: bad loans said to be rising', '{t}: bad loans are rising', '{t}: loan worries overdone'),
      r('{t}, 전산 장애가 났다는 소문', '{t}, 전산 장애로 고객 불편', '{t}, 전산 정상… 장애설 사실무근', '{t}: its systems said to be down', '{t}: a systems outage upsets customers', '{t}: systems are fine'),
      r('{t}, 이익이 줄었다는 이야기', '{t}, 이익 감소 확인', '{t}, 이익 우려 과도… 실적 선방', '{t}: profit said to be down', '{t}: profit is down', '{t}: profit worries overdone'),
    ],
  },
  build: {
    up: [
      r('{t}, 대형 공사 수주 임박설', '{t}, 대형 공사 수주', '{t}, 공사 수주 무산', '{t} said to be close to a big contract', '{t} wins a big contract', '{t}: the contract falls through'),
      r('{t}, 분양이 완판됐다는 소문', '{t}, 분양 완판', '{t}, 분양 성적 기대에 못 미쳐', '{t}: its new homes said to be sold out', '{t}: the new homes sell out', '{t}: home sales fall short of hopes'),
      r('{t}, 해외 사업을 따낸다는 이야기', '{t}, 해외 사업 계약 체결', '{t}, 해외 사업 계약 무산', '{t}: talk of a project abroad', '{t} signs a project abroad', '{t}: the project abroad falls through'),
    ],
    down: [
      r('{t}, 공사가 늦어진다는 이야기', '{t}, 공사 지연 확인', '{t}, 공사 예정대로 진행', '{t}: a project said to be running late', '{t}: the project is late', '{t}: the project is on schedule'),
      r('{t}, 자재 값이 뛰었다는 소문', '{t}, 자재 값 급등으로 부담', '{t}, 자재 값 우려 과도… 실적 선방', '{t}: material prices said to be jumping', '{t}: material costs bite', '{t}: cost worries overdone'),
      r('{t}, 안 팔린 집이 늘었다는 이야기', '{t}, 미분양 증가 확인', '{t}, 미분양 우려 과도', '{t}: unsold homes said to be piling up', '{t}: unsold homes are piling up', '{t}: unsold-home worries overdone'),
    ],
  },
  steel: {
    up: [
      r('{t}, 제품 값을 올린다는 소문', '{t}, 제품 가격 인상', '{t}, 가격 인상 계획 없어', '{t} said to be raising prices', '{t} raises prices', '{t}: no price rise'),
      r('{t}, 대량 주문이 들어왔다는 이야기', '{t}, 대량 주문 확보', '{t}, 대량 주문 무산', '{t}: a bulk order said to be in', '{t} wins a bulk order', '{t}: the bulk order falls through'),
      r('{t}, 수출이 늘었다는 소문', '{t}, 수출 증가 확인', '{t}, 수출 증가설 사실과 달라', '{t}: exports said to be up', '{t}: exports are up', '{t}: no rise in exports after all'),
    ],
    down: [
      r('{t}, 원료 값이 뛰었다는 이야기', '{t}, 원료 값 급등으로 부담', '{t}, 원료 값 우려 과도… 실적 선방', '{t}: raw material prices said to be jumping', '{t}: raw material costs bite', '{t}: cost worries overdone'),
      r('{t}, 값싼 수입품이 몰려온다는 소문', '{t}, 수입품 경쟁에 판매 감소', '{t}, 수입품 영향 크지 않아', '{t}: cheap imports said to be flooding in', '{t}: imports cut into sales', '{t}: imports are doing little harm'),
      r('{t}, 설비 고장으로 생산이 멈췄다는 이야기', '{t}, 설비 고장으로 생산 차질', '{t}, 설비 정상 가동 중', '{t}: a breakdown said to have stopped output', '{t}: a breakdown cuts output', '{t}: the plant is running as usual'),
    ],
  },
  energy: {
    up: [
      r('{t}, 대형 발전 사업을 따낸다는 소문', '{t}, 대형 사업 수주', '{t}, 사업 수주 무산', '{t} said to be close to a big project', '{t} wins a big project', '{t}: the project falls through'),
      r('{t}, 제품 값이 올랐다는 이야기', '{t}, 제품 가격 상승으로 이익 증가', '{t}, 가격 상승 효과 크지 않아', '{t}: its product prices said to be up', '{t}: higher prices lift profit', '{t}: little gain from prices'),
      r('{t}, 새 설비를 가동한다는 소문', '{t}, 새 설비 가동 시작', '{t}, 새 설비 가동 연기', '{t}: a new plant said to be starting up', '{t} starts up its new plant', '{t} puts off the new plant'),
    ],
    down: [
      r('{t}, 설비 점검으로 멈춘다는 이야기', '{t}, 설비 점검으로 생산 차질', '{t}, 설비 정상 가동 중', '{t}: a shutdown for checks said to be coming', '{t}: a shutdown cuts output', '{t}: the plant is running as usual'),
      r('{t}, 수요가 줄었다는 소문', '{t}, 수요 감소 확인', '{t}, 수요 우려 과도… 실적 선방', '{t}: demand said to be falling', '{t}: demand is falling', '{t}: demand worries overdone'),
      r('{t}, 원료 값이 뛰었다는 이야기', '{t}, 원료 값 급등으로 부담', '{t}, 원료 값 우려 과도', '{t}: raw material prices said to be jumping', '{t}: raw material costs bite', '{t}: cost worries overdone'),
    ],
  },
  ship: {
    up: [
      r('{t}, 대형 수주 임박설', '{t}, 대형 수주 계약 체결', '{t}, 수주 계약 무산', '{t} said to be close to a big order', '{t} signs a big order', '{t}: the order falls through'),
      r('{t}, 수출 계약 협상이 잘 된다는 이야기', '{t}, 수출 계약 체결', '{t}, 수출 계약 무산', '{t}: export talks said to be going well', '{t} signs an export deal', '{t}: the export deal falls through'),
      r('{t}, 일감이 몇 년 치 찼다는 소문', '{t}, 일감 최고 기록', '{t}, 일감 증가설 사실과 달라', '{t}: its order book said to be full for years', '{t}: the order book hits a record', '{t}: no jump in the order book'),
    ],
    down: [
      r('{t}, 인도가 늦어진다는 이야기', '{t}, 인도 지연으로 비용 부담', '{t}, 인도 예정대로 진행', '{t}: deliveries said to be running late', '{t}: late deliveries cost money', '{t}: deliveries are on schedule'),
      r('{t}, 일손이 모자란다는 소문', '{t}, 인력 부족으로 생산 차질', '{t}, 인력 우려 과도… 생산 순조', '{t}: said to be short of workers', '{t}: a worker shortage cuts output', '{t}: worker worries overdone'),
      r('{t}, 계약이 취소됐다는 이야기', '{t}, 계약 한 건 취소', '{t}, 계약 취소설 사실무근', '{t}: a contract said to be cancelled', '{t}: a contract is cancelled', '{t}: no contract is cancelled'),
    ],
  },
};

// Bad rumours any company can have, about the people who run it (Yozi
// 2026-12-02: "사장 갑질 논란 이런 것도 뉴스에 넣을까?"). Made up like the rest:
// no real person or event.
export const BOSS_RUMORS = [
  r('{t}, 대표 갑질 논란이 돈다는 이야기', '{t}, 대표 갑질 논란에 사과… 자리에서 물러나', '{t}, 갑질 논란 해명… 오해로 밝혀져', '{t}: talk of the boss bullying staff', '{t}: the boss apologises and steps down', '{t}: the bullying claim was a misunderstanding'),
  r('{t}, 경영진끼리 다툰다는 소문', '{t}, 경영진 다툼 끝에 대표 교체', '{t}, 경영진 다툼설 사실무근', '{t}: the bosses said to be fighting', '{t}: the chief is replaced after a boardroom fight', '{t}: no boardroom fight after all'),
];

// A number from a rumour's price time and company, the same for everyone.
const mix = (text) => { let h = 7; for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// The rumour's three lines in a language that has them ('ko', 'en'), or null.
// One bad rumour in four is about the bosses instead of the sector's own
// (picked by the rumour's price time `at` and company, so it reads the same
// before the price and after).
export function rumorSet(sector, dir, n, lang, at = '', id = '') {
  const k = Math.min(3, Math.max(1, Number(n) || 1)) - 1;
  if (!RUMORS[sector]) return null;
  const h = at ? mix(`${String(at).slice(0, 16)}|${id}`) : 1;
  const set = dir < 0 && h % 4 === 0 ? BOSS_RUMORS[(h >>> 2) % BOSS_RUMORS.length] : RUMORS[sector][dir > 0 ? 'up' : 'down'][k];
  return set?.[lang] || null;
}
