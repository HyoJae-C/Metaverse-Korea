// The news that comes out before a price at 모두증권, by sector
// (supabase/090_invest_mood.sql draws which company, which way and which of
// the three; how it turns out stays on the server until the price is out).
// Each is [what the company says, the news after if it went that way, and if
// it didn't]; {t} is the company. The first reads as the company's own
// position ("…라는 입장"), not as a rumour, and is never something a public
// figure already shows (sales, rankings): those are results (Yozi 2026-12-02).
// Korean and English only; other languages read the general lines in
// ui/invest-ui.js. Every event is made up. Loaded with the investing window.
const r = (ko, koYes, koNo, en, enYes, enNo) => ({ ko: [ko, koYes, koNo], en: [en, enYes, enNo] });

export const RUMORS = {
  semi: {
    up: [
      r('{t}, 대형 공급 계약을 협상 중이라는 입장', '{t}, 대형 공급 계약 체결', '{t}, 공급 계약 무산', '{t} says it is in talks on a big supply deal', '{t} signs a big supply deal', '{t}: the supply deal falls through'),
      r('{t}, 새 공정 수율을 끌어올리는 중이라는 입장', '{t}, 새 공정 수율 개선 성공', '{t}, 수율 개선 기대에 못 미쳐', '{t} says it is lifting yields on its new line', '{t}: yields on the new line improve', '{t}: yields fall short of hopes'),
      r('{t}, 서버용 대량 주문을 논의 중이라는 입장', '{t}, 서버용 대량 주문 확보', '{t}, 서버용 주문 논의 결렬', '{t} says it is discussing a big server order', '{t} wins a big server order', '{t}: the server order talks break down'),
    ],
    down: [
      r('{t}, 재고를 줄이려 생산 조절을 검토한다는 입장', '{t}, 재고 부담에 생산 축소', '{t}, 재고 정리 순조… 생산 유지', '{t} says it may trim output to clear stock', '{t} cuts output as stock piles up', '{t}: stock clears, output unchanged'),
      r('{t}, 주요 고객과 주문량을 다시 협의 중이라는 입장', '{t}, 주요 고객 주문 축소', '{t}, 주요 고객 주문 유지', '{t} says it is renegotiating volumes with a big customer', '{t}: a big customer cuts orders', '{t}: the big customer keeps its orders'),
      r('{t}, 공장 설비 점검에 들어간다는 입장', '{t}, 점검 길어져 생산 차질', '{t}, 점검 마치고 정상 가동', '{t} says a plant is going in for checks', '{t}: checks drag on and cut output', '{t}: checks done, plant back to normal'),
    ],
  },
  ai: {
    up: [
      r('{t}, 새 AI 모델을 곧 공개한다는 입장', '{t}, 새 AI 모델 공개… 호평', '{t}, 새 모델 공개 연기', '{t} says a new AI model is coming soon', '{t} shows its new model to good reviews', '{t} puts off its new model'),
      r('{t}, 대기업과 제휴를 협상 중이라는 입장', '{t}, 대기업과 제휴 체결', '{t}, 제휴 협상 무산', '{t} says it is in tie-up talks with a big firm', '{t} signs the tie-up', '{t}: the tie-up talks fall through'),
      r('{t}, 대형 투자 유치를 추진 중이라는 입장', '{t}, 대형 투자 유치', '{t}, 투자 유치 무산', '{t} says it is seeking a big funding round', '{t} lands a big funding round', '{t}: the funding round falls through'),
    ],
    down: [
      r('{t}, 개인정보 관리로 당국 조사를 받는다는 입장', '{t}, 개인정보 관리 소홀로 과징금', '{t}, 조사 결과 문제없음', '{t} says it faces a privacy probe', '{t} is fined over privacy', '{t}: the privacy probe finds nothing wrong'),
      r('{t}, 데이터센터 계약을 다시 협상 중이라는 입장', '{t}, 데이터센터 계약 해지… 비용 부담', '{t}, 데이터센터 계약 연장', '{t} says it is renegotiating its data centre deal', '{t} loses its data centre deal, costs rise', '{t} renews its data centre deal'),
      r('{t}, 핵심 개발진과 재계약을 협의 중이라는 입장', '{t}, 핵심 개발진 이탈', '{t}, 핵심 개발진 전원 잔류', '{t} says it is in contract talks with key engineers', '{t}: key engineers leave', '{t}: the key engineers all stay'),
    ],
  },
  kpop: {
    up: [
      r('{t}, 간판 그룹 컴백을 준비 중이라는 입장', '{t}, 간판 그룹 컴백 확정', '{t}, 컴백 일정 연기', '{t} says its top group is preparing a comeback', '{t}: the comeback is set', '{t}: the comeback is put off'),
      r('{t}, 월드 투어를 추진 중이라는 입장', '{t}, 월드 투어 발표', '{t}, 월드 투어 계획 보류', '{t} says it is working on a world tour', '{t} announces a world tour', '{t}: the world tour is shelved'),
      r('{t}, 해외 대형 음반사와 협상 중이라는 입장', '{t}, 해외 음반사와 유통 계약', '{t}, 해외 유통 협상 무산', '{t} says it is in talks with a big label abroad', '{t} signs with a label abroad', '{t}: the label talks fall through'),
    ],
    down: [
      r('{t}, 컴백 일정을 다시 검토한다는 입장', '{t}, 컴백 연기 발표', '{t}, 컴백 예정대로 진행', '{t} says it is reviewing a comeback date', '{t} puts off the comeback', '{t}: the comeback is on schedule'),
      r('{t}, 투어 일부 일정을 조정 중이라는 입장', '{t}, 투어 일부 공연 취소', '{t}, 투어 전 일정 그대로 진행', '{t} says it is reworking some tour dates', '{t}: cancels some tour dates', '{t}: every tour date goes ahead'),
      r('{t}, 간판 그룹과 재계약을 협의 중이라는 입장', '{t}, 간판 그룹 재계약 불발', '{t}, 간판 그룹 전원 재계약', '{t} says it is in contract talks with its top group', '{t}: the top group does not re-sign', '{t}: the whole top group re-signs'),
    ],
  },
  game: {
    up: [
      r('{t}, 신작을 곧 공개한다는 입장', '{t}, 신작 공개… 기대 모아', '{t}, 신작 공개 미뤄져', '{t} says a new game will be shown soon', '{t} reveals a new game to high hopes', '{t} puts off the reveal'),
      r('{t}, 신작 테스트를 시작한다는 입장', '{t}, 신작 테스트 호평', '{t}, 신작 테스트 평가 엇갈려', '{t} says tests of its new game are starting', '{t}: the new game tests well', '{t}: test reviews of the new game are mixed'),
      r('{t}, 해외 출시를 추진 중이라는 입장', '{t}, 해외 출시 확정', '{t}, 해외 출시 보류', '{t} says it is working on a launch abroad', '{t}: the launch abroad is set', '{t}: the launch abroad is shelved'),
    ],
    down: [
      r('{t}, 신작 출시 일정을 다시 검토한다는 입장', '{t}, 신작 출시 연기', '{t}, 신작 예정대로 출시', '{t} says it is reviewing its new game\'s date', '{t} delays its new game', '{t}: the new game is on schedule'),
      r('{t}, 개발 조직을 개편한다는 입장', '{t}, 핵심 개발팀 이탈', '{t}, 개편 마무리… 개발 순조', '{t} says it is reshuffling its studios', '{t}: a key team leaves', '{t}: the reshuffle is done, work on track'),
      r('{t}, 인기 게임 서비스 계약을 재협상 중이라는 입장', '{t}, 인기 게임 서비스 계약 종료', '{t}, 서비스 계약 연장', '{t} says it is renegotiating a hit game\'s licence', '{t} loses the licence for a hit game', '{t} renews the licence'),
    ],
  },
  auto: {
    up: [
      r('{t}, 새 전기차를 곧 공개한다는 입장', '{t}, 새 전기차 공개… 호평', '{t}, 새 차 공개 연기', '{t} says a new electric car is coming soon', '{t} shows a new electric car to good reviews', '{t} puts off the new car'),
      r('{t}, 해외 공장 건설을 검토 중이라는 입장', '{t}, 해외 공장 건설 확정', '{t}, 해외 공장 계획 보류', '{t} says it is weighing a plant abroad', '{t} confirms a plant abroad', '{t}: the plant abroad is shelved'),
      r('{t}, 해외 공급 계약을 협상 중이라는 입장', '{t}, 해외 공급 계약 체결', '{t}, 해외 공급 계약 무산', '{t} says it is in talks on a deal abroad', '{t} signs the deal abroad', '{t}: the deal abroad falls through'),
    ],
    down: [
      r('{t}, 일부 차량 결함을 조사 중이라는 입장', '{t}, 리콜 발표', '{t}, 조사 결과 결함 없음', '{t} says it is looking into a fault in some cars', '{t} announces a recall', '{t}: the check finds no fault'),
      r('{t}, 부품 부족으로 생산 조절을 검토한다는 입장', '{t}, 공장 일부 가동 중단', '{t}, 부품 확보… 공장 정상 가동', '{t} says a parts shortage may slow output', '{t}: part of a plant stops', '{t}: parts arrive, plant runs as usual'),
      r('{t}, 노조와 임금 협상 중이라는 입장', '{t}, 파업으로 생산 차질', '{t}, 노사 협상 타결… 파업 없어', '{t} says it is in pay talks with its union', '{t}: a strike cuts output', '{t}: a pay deal is reached, no strike'),
    ],
  },
  battery: {
    up: [
      r('{t}, 대형 납품 계약을 협상 중이라는 입장', '{t}, 대형 납품 계약 체결', '{t}, 납품 계약 무산', '{t} says it is in talks on a big supply deal', '{t} signs a big supply deal', '{t}: the supply deal falls through'),
      r('{t}, 더 오래 가는 신제품을 곧 공개한다는 입장', '{t}, 주행 거리 늘린 신제품 공개', '{t}, 신제품 공개 연기', '{t} says a longer-lasting product is coming soon', '{t} shows a longer-range product', '{t} puts off the new product'),
      r('{t}, 새 공장 건설을 검토 중이라는 입장', '{t}, 새 공장 건설 확정', '{t}, 새 공장 계획 보류', '{t} says it is weighing a new plant', '{t} confirms a new plant', '{t}: the new plant is shelved'),
    ],
    down: [
      r('{t}, 주요 고객과 주문량을 다시 협의 중이라는 입장', '{t}, 주요 고객 주문 축소', '{t}, 주요 고객 주문 유지', '{t} says it is renegotiating volumes with a big customer', '{t}: a big customer cuts orders', '{t}: the big customer keeps its orders'),
      r('{t}, 원료 공급 계약을 재협상 중이라는 입장', '{t}, 원료 공급 계약 해지… 부담 커져', '{t}, 원료 공급 계약 연장', '{t} says it is renegotiating a raw material deal', '{t} loses a raw material deal', '{t} renews the raw material deal'),
      r('{t}, 일부 제품을 자체 점검한다는 입장', '{t}, 점검 결과 일부 제품 회수', '{t}, 점검 결과 이상 없음', '{t} says it is checking some products', '{t} recalls some products after a check', '{t}: the check finds nothing wrong'),
    ],
  },
  beauty: {
    up: [
      r('{t}, 외국인 방문객 매장을 늘린다는 입장', '{t}, 외국인 방문객 구매 1위', '{t}, 매장 확대 효과 크지 않아', '{t} says it will open more shops for visitors', '{t} is visitors\' top buy', '{t}: the new shops change little'),
      r('{t}, 유명 모델과 계약을 협상 중이라는 입장', '{t}, 유명 모델과 광고 계약', '{t}, 모델 계약 무산', '{t} says it is in talks with a famous model', '{t} signs a famous model', '{t}: the model deal falls through'),
      r('{t}, 해외 매장 입점을 협상 중이라는 입장', '{t}, 해외 매장 입점 확정', '{t}, 해외 입점 무산', '{t} says it is in talks for shelves abroad', '{t} wins shelves abroad', '{t}: the deal abroad falls through'),
    ],
    down: [
      r('{t}, 해외 유통사와 재계약을 협의 중이라는 입장', '{t}, 해외 유통 계약 종료', '{t}, 해외 유통 계약 연장', '{t} says it is in renewal talks with a distributor abroad', '{t} loses a distributor abroad', '{t} renews with its distributor abroad'),
      r('{t}, 일부 제품 성분을 다시 검사한다는 입장', '{t}, 일부 제품 회수', '{t}, 검사 결과 이상 없음', '{t} says it is re-testing some products', '{t} recalls some products', '{t}: the tests find nothing wrong'),
      r('{t}, 대형 매장과 입점 조건을 재협상 중이라는 입장', '{t}, 대형 매장 입점 종료', '{t}, 대형 매장 입점 유지', '{t} says it is renegotiating with a big chain', '{t} loses shelves at a big chain', '{t} keeps its shelves at the big chain'),
    ],
  },
  bio: {
    up: [
      r('{t}, 임상 결과를 곧 발표한다는 입장', '{t}, 임상 시험 성공', '{t}, 임상 결과 기대에 못 미쳐', '{t} says trial results are coming soon', '{t}: the trial succeeds', '{t}: the trial falls short of hopes'),
      r('{t}, 신약 허가 심사를 받는 중이라는 입장', '{t}, 신약 허가 획득', '{t}, 신약 허가 미뤄져', '{t} says a new medicine is under review', '{t} wins approval for a new medicine', '{t}: the approval is put off'),
      r('{t}, 기술 수출을 협상 중이라는 입장', '{t}, 기술 수출 계약 체결', '{t}, 기술 수출 계약 무산', '{t} says it is in licensing talks', '{t} signs a licensing deal', '{t}: the licensing deal falls through'),
    ],
    down: [
      r('{t}, 임상 시험을 잠시 멈추고 살핀다는 입장', '{t}, 임상 시험 중단', '{t}, 임상 시험 재개', '{t} says it is pausing a trial to check', '{t} stops a trial', '{t}: the trial starts again'),
      r('{t}, 허가 당국이 자료 보완을 요청했다는 입장', '{t}, 허가 일정 지연', '{t}, 보완 마치고 허가 일정 그대로', '{t} says the regulator asked for more data', '{t}: the approval is delayed', '{t}: the data is in, approval on schedule'),
      r('{t}, 기술 수출 계약 조건을 다시 협의 중이라는 입장', '{t}, 기술 수출 계약 해지', '{t}, 기술 수출 계약 유지', '{t} says it is renegotiating a licensing deal', '{t}: a licensing deal is ended', '{t}: the licensing deal stands'),
    ],
  },
  bank: {
    up: [
      r('{t}, 이번 실적이 좋을 것으로 본다는 입장', '{t}, 기대 넘는 실적 발표', '{t}, 실적 기대에 못 미쳐', '{t} says it expects good results', '{t}: results beat hopes', '{t}: results fall short of hopes'),
      r('{t}, 배당 확대를 검토 중이라는 입장', '{t}, 배당 확대 발표', '{t}, 배당 그대로 유지', '{t} says it is weighing a bigger dividend', '{t} raises its dividend', '{t}: the dividend stays the same'),
      r('{t}, 대형 기관 주거래 입찰에 참여했다는 입장', '{t}, 대형 기관 주거래 계약', '{t}, 주거래 입찰 탈락', '{t} says it has bid for a big institution\'s account', '{t} wins a big institution\'s account', '{t} loses the bid for the account'),
    ],
    down: [
      r('{t}, 일부 대출 회수가 어려울 수 있다는 입장', '{t}, 부실 대출 증가', '{t}, 대출 대부분 회수… 건전성 양호', '{t} says some loans may not be repaid', '{t}: bad loans rise', '{t}: most loans are repaid'),
      r('{t}, 금융 당국 검사를 받는다는 입장', '{t}, 당국 검사 뒤 제재', '{t}, 검사 결과 문제없음', '{t} says it faces a regulator\'s check', '{t} is penalised after a check', '{t}: the check finds nothing wrong'),
      r('{t}, 이번 실적이 줄어들 수 있다는 입장', '{t}, 기대 못 미친 실적 발표', '{t}, 실적 선방', '{t} says results may be down', '{t}: results miss hopes', '{t}: results hold up'),
    ],
  },
  build: {
    up: [
      r('{t}, 대형 공사 입찰에 참여했다는 입장', '{t}, 대형 공사 수주', '{t}, 공사 수주 실패', '{t} says it has bid for a big contract', '{t} wins a big contract', '{t} loses the bid for the contract'),
      r('{t}, 재개발 시공사 선정에 참여했다는 입장', '{t}, 재개발 시공사 선정', '{t}, 시공사 선정 탈락', '{t} says it has bid for a rebuilding job', '{t} is picked for the rebuilding job', '{t} loses the rebuilding job'),
      r('{t}, 해외 사업을 협상 중이라는 입장', '{t}, 해외 사업 계약 체결', '{t}, 해외 사업 계약 무산', '{t} says it is in talks on a project abroad', '{t} signs a project abroad', '{t}: the project abroad falls through'),
    ],
    down: [
      r('{t}, 공사 일정을 다시 검토한다는 입장', '{t}, 공사 지연 확정', '{t}, 공사 예정대로 진행', '{t} says it is reviewing a project\'s schedule', '{t}: the project is late', '{t}: the project is on schedule'),
      r('{t}, 발주처와 공사비를 협의 중이라는 입장', '{t}, 공사비 미수금 발생', '{t}, 공사비 정상 수령', '{t} says it is in talks with a client over payment', '{t}: a client has not paid', '{t}: the client pays in full'),
      r('{t}, 발주처와 계약 조건을 협의 중이라는 입장', '{t}, 발주처와 분쟁… 공사 중단', '{t}, 발주처와 합의', '{t} says it is in talks with a client over terms', '{t}: a row with a client stops work', '{t} settles with its client'),
    ],
  },
  steel: {
    up: [
      r('{t}, 제품 가격 인상을 검토 중이라는 입장', '{t}, 제품 가격 인상', '{t}, 가격 인상 보류', '{t} says it is weighing a price rise', '{t} raises prices', '{t}: the price rise is shelved'),
      r('{t}, 대량 주문을 협상 중이라는 입장', '{t}, 대량 주문 확보', '{t}, 대량 주문 무산', '{t} says it is in talks on a bulk order', '{t} wins a bulk order', '{t}: the bulk order falls through'),
      r('{t}, 해외 공급 계약을 협상 중이라는 입장', '{t}, 해외 공급 계약 체결', '{t}, 해외 공급 계약 무산', '{t} says it is in talks on a deal abroad', '{t} signs the deal abroad', '{t}: the deal abroad falls through'),
    ],
    down: [
      r('{t}, 원료 공급처와 재계약을 협의 중이라는 입장', '{t}, 원료 공급 차질로 생산 감소', '{t}, 원료 공급 계약 연장', '{t} says it is in renewal talks with a raw material supplier', '{t}: a supply gap cuts output', '{t} renews its raw material deal'),
      r('{t}, 주요 고객과 재계약을 협의 중이라는 입장', '{t}, 주요 고객 이탈', '{t}, 주요 고객과 계약 연장', '{t} says it is in renewal talks with a big customer', '{t} loses a big customer', '{t} renews with its big customer'),
      r('{t}, 설비 고장으로 긴급 점검에 들어간다는 입장', '{t}, 설비 고장으로 생산 차질', '{t}, 설비 복구… 정상 가동', '{t} says a breakdown calls for urgent checks', '{t}: a breakdown cuts output', '{t}: repairs done, plant runs as usual'),
    ],
  },
  energy: {
    up: [
      r('{t}, 대형 발전 사업 입찰에 참여했다는 입장', '{t}, 대형 사업 수주', '{t}, 사업 수주 실패', '{t} says it has bid for a big project', '{t} wins a big project', '{t} loses the bid for the project'),
      r('{t}, 장기 공급 계약을 협상 중이라는 입장', '{t}, 장기 공급 계약 체결', '{t}, 장기 공급 계약 무산', '{t} says it is in talks on a long-term supply deal', '{t} signs a long-term supply deal', '{t}: the supply deal falls through'),
      r('{t}, 새 설비 가동을 준비 중이라는 입장', '{t}, 새 설비 가동 시작', '{t}, 새 설비 가동 연기', '{t} says it is getting a new plant ready', '{t} starts up its new plant', '{t} puts off the new plant'),
    ],
    down: [
      r('{t}, 설비 점검에 들어간다는 입장', '{t}, 점검 길어져 생산 차질', '{t}, 점검 마치고 정상 가동', '{t} says a plant is going in for checks', '{t}: checks drag on and cut output', '{t}: checks done, plant back to normal'),
      r('{t}, 주요 공급 계약을 재협상 중이라는 입장', '{t}, 공급 계약 해지', '{t}, 공급 계약 연장', '{t} says it is renegotiating a main supply deal', '{t} loses a main supply deal', '{t} renews the supply deal'),
      r('{t}, 사업 허가 심사가 길어지고 있다는 입장', '{t}, 사업 허가 지연', '{t}, 사업 허가 획득', '{t} says a permit review is taking longer', '{t}: the permit is delayed', '{t} wins the permit'),
    ],
  },
  ship: {
    up: [
      r('{t}, 대형 수주를 협상 중이라는 입장', '{t}, 대형 수주 계약 체결', '{t}, 수주 계약 무산', '{t} says it is in talks on a big order', '{t} signs a big order', '{t}: the order falls through'),
      r('{t}, 수출 계약을 협상 중이라는 입장', '{t}, 수출 계약 체결', '{t}, 수출 계약 무산', '{t} says it is in export talks', '{t} signs an export deal', '{t}: the export deal falls through'),
      r('{t}, 추가 주문을 협상 중이라는 입장', '{t}, 추가 주문 확보', '{t}, 추가 주문 무산', '{t} says it is in talks on a follow-on order', '{t} wins a follow-on order', '{t}: the follow-on order falls through'),
    ],
    down: [
      r('{t}, 인도 일정을 다시 협의 중이라는 입장', '{t}, 인도 지연으로 비용 부담', '{t}, 인도 예정대로 진행', '{t} says it is renegotiating delivery dates', '{t}: late deliveries cost money', '{t}: deliveries are on schedule'),
      r('{t}, 일손이 모자라 충원 중이라는 입장', '{t}, 인력 부족으로 생산 차질', '{t}, 인력 충원… 생산 순조', '{t} says it is short of workers and hiring', '{t}: a worker shortage cuts output', '{t}: hiring done, output on track'),
      r('{t}, 발주처가 계약 한 건을 다시 검토한다는 입장', '{t}, 계약 한 건 취소', '{t}, 계약 유지', '{t} says a client is reviewing one contract', '{t}: a contract is cancelled', '{t}: the contract stands'),
    ],
  },
};

// Bad news any company can have, about the people who run it (Yozi
// 2026-12-02: "사장 갑질 논란 이런 것도 뉴스에 넣을까?"). Made up like the rest:
// no real person or event.
export const BOSS_RUMORS = [
  r('{t}, 대표 갑질 의혹을 조사한다는 입장', '{t}, 대표 갑질 논란에 사과… 자리에서 물러나', '{t}, 조사 결과 갑질 의혹 사실 아냐', '{t} says it is looking into bullying claims against its boss', '{t}: the boss apologises and steps down', '{t}: the bullying claims are found untrue'),
  r('{t}, 이사회에서 경영진 교체를 논의한다는 입장', '{t}, 이사회, 대표 교체', '{t}, 이사회, 현 경영진 유지', '{t} says its board is discussing a change at the top', '{t}: the board replaces the chief', '{t}: the board keeps its chief'),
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

// Market news (supabase/094_invest_stories.sql, kind 'macro'): n is the event
// (1 oil, 2 interest rates, 3 the won, 4 electric car support, 5 chip export
// rules, 6 visitor visas, 7 housing plans, 8 rules on games and shows), and
// which sectors it moves is the server's (invest_macro_sign). All made up: no
// real country, person or policy.
const m = (ko, koYes, koNo, en, enYes, enNo) => ({ ko: [ko, koYes, koNo], en: [en, enYes, enNo] });
export const MACRO_NEWS = [
  { up: m('산유국 모임, 원유 감산을 논의 중이라는 입장', '산유국 감산 합의… 유가 급등', '감산 합의 불발… 유가 하락', 'Oil producers say they are discussing output cuts', 'Oil producers agree to cut: oil jumps', 'No deal on cuts: oil falls'),
    down: m('산유국 모임, 원유 증산을 논의 중이라는 입장', '산유국 증산 합의… 유가 급락', '증산 합의 불발… 유가 상승', 'Oil producers say they are discussing pumping more', 'Oil producers agree to pump more: oil drops', 'No deal on pumping more: oil rises') },
  { up: m('중앙은행, 금리 인하를 검토 중이라는 입장', '기준금리 인하', '기준금리 동결… 인하 기대 꺾여', 'The central bank says it is weighing a rate cut', 'The central bank cuts rates', 'Rates on hold: hopes of a cut fade'),
    down: m('중앙은행, 금리 인상을 검토 중이라는 입장', '기준금리 인상', '기준금리 동결… 인상 우려 덜어', 'The central bank says it is weighing a rate rise', 'The central bank raises rates', 'Rates on hold: fears of a rise ease') },
  { up: m('외환 당국, 환율 상승을 지켜보겠다는 입장', '환율 급등… 수출 기업에 유리', '환율 안정… 수출 기대 꺾여', 'Currency officials say they will let the won slide', 'The won slides: good for exporters', 'The won steadies: exporters\' hopes fade'),
    down: m('외환 당국, 환율 안정에 나서겠다는 입장', '환율 급락… 수출 기업에 부담', '환율 다시 상승… 수출 기업 한숨 돌려', 'Currency officials say they will prop up the won', 'The won jumps: a weight on exporters', 'The won slips again: exporters breathe out') },
  { up: m('정부, 전기차 보조금 확대를 검토 중이라는 입장', '전기차 보조금 확대 확정', '보조금 확대 보류', 'The government says it is weighing more support for electric cars', 'More support for electric cars is confirmed', 'More support for electric cars is shelved'),
    down: m('정부, 전기차 보조금 축소를 검토 중이라는 입장', '전기차 보조금 축소 확정', '보조금 축소 철회', 'The government says it is weighing less support for electric cars', 'Less support for electric cars is confirmed', 'The cut to electric car support is dropped') },
  { up: m('정부, 반도체 수출 규제 완화를 협의 중이라는 입장', '반도체 수출 규제 완화', '규제 완화 협의 결렬', 'The government says it is in talks to ease chip export rules', 'Chip export rules are eased', 'Talks on easing chip rules break down'),
    down: m('정부, 반도체 수출 규제 강화를 검토 중이라는 입장', '반도체 수출 규제 강화', '규제 강화 철회', 'The government says it is weighing tighter chip export rules', 'Chip export rules are tightened', 'Tighter chip rules are dropped') },
  { up: m('정부, 관광 비자 완화를 검토 중이라는 입장', '관광 비자 완화 확정… 방문객 기대', '비자 완화 보류', 'The government says it is weighing easier visitor visas', 'Easier visitor visas are confirmed', 'Easier visitor visas are shelved'),
    down: m('정부, 입국 심사 강화를 검토 중이라는 입장', '입국 심사 강화 확정… 방문객 감소 우려', '입국 심사 강화 철회', 'The government says it is weighing stricter entry checks', 'Stricter entry checks are confirmed', 'Stricter entry checks are dropped') },
  { up: m('정부, 주택 공급 확대 대책을 준비 중이라는 입장', '주택 공급 확대 대책 발표', '주택 대책 발표 연기', 'The government says it is preparing a plan to build more homes', 'A plan to build more homes is announced', 'The housing plan is put off'),
    down: m('정부, 대출 규제 강화를 검토 중이라는 입장', '대출 규제 강화 발표', '대출 규제 강화 보류', 'The government says it is weighing tighter loan rules', 'Tighter loan rules are announced', 'Tighter loan rules are shelved') },
  { up: m('정부, 게임·공연 규제 완화를 검토 중이라는 입장', '게임·공연 규제 완화 확정', '규제 완화 보류', 'The government says it is weighing looser rules on games and shows', 'Looser rules on games and shows are confirmed', 'Looser rules on games and shows are shelved'),
    down: m('정부, 게임·공연 규제 강화를 검토 중이라는 입장', '게임·공연 규제 강화 확정', '규제 강화 철회', 'The government says it is weighing stricter rules on games and shows', 'Stricter rules on games and shows are confirmed', 'Stricter rules on games and shows are dropped') },
];

// A big day in the air (kind 'big'): few of them happen, and then the price
// moves 20 to 30%; the rest go a little the other way.
export const BIG_NEWS = {
  up: [
    r('{t}, 인수 제안을 받아 검토 중이라는 입장', '{t}, 높은 값에 인수 합의… 주가 급등', '{t}, 인수 협상 결렬', '{t} says it is weighing a takeover offer', '{t} agrees a rich takeover: shares soar', '{t}: the takeover talks break down'),
    r('{t}, 초대형 계약의 마지막 협상 중이라는 입장', '{t}, 초대형 계약 체결… 주가 급등', '{t}, 초대형 계약 무산', '{t} says it is in final talks on a giant deal', '{t} signs a giant deal: shares soar', '{t}: the giant deal falls through'),
    r('{t}, 세계 첫 기술의 검증을 받는 중이라는 입장', '{t}, 세계 첫 기술 검증 통과… 주가 급등', '{t}, 기술 검증 통과 못 해', '{t} says a world-first technology is being checked', '{t}: the world first passes its checks, shares soar', '{t}: the technology fails its checks'),
  ],
  down: [
    r('{t}, 회계 감사를 다시 받는다는 입장', '{t}, 분식회계 확인… 주가 급락', '{t}, 재감사 결과 문제없음', '{t} says its books are being audited again', '{t}: the books were cooked, shares plunge', '{t}: the second audit finds nothing wrong'),
    r('{t}, 임원 횡령 의혹을 조사한다는 입장', '{t}, 임원 횡령 확인… 주가 급락', '{t}, 횡령 의혹 사실 아냐', '{t} says it is looking into claims a director stole funds', '{t}: a director did steal funds, shares plunge', '{t}: the theft claims are found untrue'),
    r('{t}, 주력 공장 사고 원인을 조사 중이라는 입장', '{t}, 대형 사고로 생산 전면 중단… 주가 급락', '{t}, 사고 경미… 정상 가동', '{t} says it is looking into an accident at its main plant', '{t}: a major accident stops all output, shares plunge', '{t}: the accident was minor, plant runs as usual'),
  ],
};

// Odd news (kind 'odd'): nobody can tell which way it goes, and it is a coin
// toss (Yozi 2026-12-03: "대표가 길에서 막춤 … 이건 그냥 50%", "찍먹파냐 부먹파냐
// 토론한 것으로 밝혀져…"). No real person, song or brand.
export const ODD_NEWS = [
  { ko: '{t} 대표, 어젯밤 길에서 막춤 춘 것으로 확인돼…', en: '{t}\'s boss was seen dancing wildly in the street last night…' },
  { ko: '{t} 대표, 탕수육 찍먹파냐 부먹파냐 토론한 것으로 밝혀져…', en: '{t}\'s boss was found debating: pour the sauce or dip?' },
  { ko: '{t} 대표, 회의 중 민트초코를 주문한 것으로 알려져…', en: '{t}\'s boss is said to have ordered mint chocolate in a meeting…' },
  { ko: '{t} 임원진, 점심 메뉴를 두고 40분간 논의한 것으로 전해져…', en: '{t}\'s directors are said to have spent 40 minutes on the lunch menu…' },
  { ko: '{t} 대표, 새벽 한강에서 혼자 라면 먹는 모습 포착…', en: '{t}\'s boss was spotted eating ramyeon alone by the river at dawn…' },
  { ko: '{t} 본사 앞 붕어빵 줄에 대표가 서 있었던 것으로 확인돼…', en: '{t}\'s boss was seen queuing for bungeoppang outside the office…' },
  { ko: '{t} 대표, 신입 사원과 노래방에서 3시간 있었던 것으로 밝혀져…', en: '{t}\'s boss was found to have sung karaoke with a new hire for 3 hours…' },
  { ko: '{t} 대표, 깻잎 논쟁에 "떼어 준다"는 입장…', en: '{t}\'s boss on the perilla leaf question: "I\'d peel it off for them"…' },
  { ko: '{t} 회의실 화이트보드에 "일단 해 보자"만 적혀 있었던 것으로 알려져…', en: 'The whiteboard at {t} is said to have read only "Let\'s just try"…' },
  { ko: '{t} 대표, 출근길에 계단 두 칸씩 오른 것으로 확인돼…', en: '{t}\'s boss was seen taking the stairs two at a time this morning…' },
];

// The lines of news that is not a company's usual kind, in a language that
// has them: [said, if it happened, if not] for 'macro' and 'big', one line for
// 'odd' (which way it went is the price's to say); null otherwise.
export function kindSet(kind, dir, n, lang) {
  const k = Math.max(1, Number(n) || 1) - 1, way = dir > 0 ? 'up' : 'down';
  if (kind === 'macro') return MACRO_NEWS[k % MACRO_NEWS.length][way][lang] || null;
  if (kind === 'big') return BIG_NEWS[way][k % BIG_NEWS[way].length][lang] || null;
  if (kind === 'odd') return ODD_NEWS[k % ODD_NEWS.length][lang] || null;
  return null;
}
