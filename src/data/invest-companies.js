// The made-up companies you can buy shares in at 모두증권 (game/invest.js): two
// to a sector, in the order of their ids ('semi1', 'semi2':
// core/invest.js STOCKS, supabase/087_invest_stocks.sql). Every name is
// invented (Yozi 2026-12-02 chose 코스모스뷰티, 써니코스메틱,
// DM엔터테인먼트 and DEEPSEOUL AI); no real company's name, logo or product is used. Loaded
// with the investing window, not in the first download.
const c = (ko, en, aboutKo, aboutEn, aboutJa, aboutZh) => ({ name: { ko, en }, about: { ko: aboutKo, en: aboutEn, ja: aboutJa, zh: aboutZh } });

export const COMPANIES = {
  semi: [
    c('한빛칩스', 'Hanbit Chips', '휴대폰과 서버에 들어가는 메모리 칩을 만들어요.', 'Makes memory chips for phones and servers.', 'スマホやサーバー用のメモリチップを作る会社。', '生产手机和服务器用的存储芯片。'),
    c('새벽반도체', 'Saebyeok Semiconductor', '칩을 만드는 공장에 장비를 납품해요.', 'Supplies the machines that chip factories run on.', '半導体工場に製造装置を納める会社。', '为芯片工厂供应生产设备。'),
  ],
  ai: [
    c('모두브레인', 'Modu Brain', '질문에 답하는 AI 비서를 만들어요.', 'Builds an AI assistant that answers questions.', '質問に答えるAIアシスタントを作る会社。', '开发能回答问题的AI助手。'),
    c('DEEPSEOUL AI', 'DEEPSEOUL AI', 'AI가 쓰는 데이터센터를 운영해요.', 'Runs the data centres that AI needs.', 'AIが使うデータセンターを運営する会社。', '运营AI所需的数据中心。'),
  ],
  kpop: [
    c('DM엔터테인먼트', 'DM Entertainment', '아이돌 그룹을 키우고 월드 투어를 열어요.', 'Trains idol groups and runs their world tours.', 'アイドルグループを育て、ワールドツアーを開く会社。', '培养偶像团体并举办世界巡演。'),
    c('온에어뮤직', 'On-Air Music', '드라마 음악과 음원 스트리밍을 해요.', 'Drama soundtracks and music streaming.', 'ドラマ音楽と音楽配信の会社。', '制作电视剧原声并做音乐流媒体。'),
  ],
  game: [
    c('도깨비게임즈', 'Dokkaebi Games', '모바일 RPG를 만들어 전 세계에 내요.', 'Makes mobile RPGs played around the world.', '世界中で遊ばれるモバイルRPGを作る会社。', '制作面向全球的手机RPG游戏。'),
    c('픽셀마루', 'Pixel Maru', 'PC방에서 인기 있는 온라인 게임을 운영해요.', 'Runs online games popular in PC bangs.', 'ネットカフェで人気のオンラインゲームを運営する会社。', '运营在网吧很受欢迎的网络游戏。'),
  ],
  auto: [
    c('가람모터스', 'Garam Motors', '전기차와 가족용 SUV를 만들어요.', 'Builds electric cars and family SUVs.', '電気自動車とファミリー向けSUVを作る会社。', '生产电动车和家用SUV。'),
    c('달리자동차', 'Dalli Auto', '자동차 부품과 타이어를 만들어요.', 'Makes car parts and tyres.', '自動車部品とタイヤを作る会社。', '生产汽车零部件和轮胎。'),
  ],
  battery: [
    c('번개셀', 'Beongae Cell', '전기차에 들어가는 배터리 셀을 만들어요.', 'Makes battery cells for electric cars.', '電気自動車用のバッテリーセルを作る会社。', '生产电动车用的电池电芯。'),
    c('온누리에너지', 'Onnuri Energy', '배터리 소재와 충전소를 해요.', 'Battery materials and charging stations.', 'バッテリー素材と充電スタンドの会社。', '经营电池材料和充电站。'),
  ],
  beauty: [
    c('코스모스뷰티', 'Cosmos Beauty', '스킨케어와 마스크팩을 해외에 많이 팔아요.', 'Sells skincare and sheet masks around the world.', 'スキンケアとシートマスクを海外で多く売る会社。', '护肤品和面膜畅销海外。'),
    c('써니코스메틱', 'Sunny Cosmetic', '선크림과 색조 화장품을 만들어요.', 'Makes sunscreen and colour make-up.', '日焼け止めとメイクアップ化粧品を作る会社。', '生产防晒霜和彩妆。'),
  ],
  bio: [
    c('새싹바이오', 'Saessak Bio', '새로운 약을 연구하는 신약 개발 회사예요.', 'Researches and develops new medicines.', '新しい薬を研究・開発する会社。', '研究开发新药。'),
    c('온유제약', 'Onyu Pharm', '약국에서 파는 감기약과 영양제를 만들어요.', 'Makes cold medicine and vitamins sold in pharmacies.', '薬局で売る風邪薬とサプリを作る会社。', '生产药店销售的感冒药和营养品。'),
  ],
  bank: [
    c('서울은행', 'Seoul Bank', '게임 속 을지로에 있는 그 은행이에요.', 'The bank you can visit in Euljiro in the game.', 'ゲーム内の乙支路にあるあの銀行。', '就是游戏里乙支路的那家银行。'),
    c('한가람금융', 'Hangaram Financial', '보험과 카드를 하는 금융 회사예요.', 'Insurance and credit cards.', '保険とカードの金融会社。', '经营保险和信用卡的金融公司。'),
  ],
  build: [
    c('든든건설', 'Deundeun Construction', '아파트 단지를 지어요.', 'Builds apartment complexes.', 'マンション団地を建てる会社。', '建造公寓小区。'),
    c('마루종합건설', 'Maru E&C', '다리, 터널, 지하철을 지어요.', 'Builds bridges, tunnels and subways.', '橋・トンネル・地下鉄を造る会社。', '建造桥梁、隧道和地铁。'),
  ],
  steel: [
    c('무쇠철강', 'Musoe Steel', '자동차와 배에 쓰는 강판을 만들어요.', 'Makes steel plate for cars and ships.', '自動車や船に使う鋼板を作る会社。', '生产汽车和船舶用的钢板。'),
    c('한울스틸', 'Hanul Steel', '건물에 들어가는 철근을 만들어요.', 'Makes the steel bars inside buildings.', '建物に使う鉄筋を作る会社。', '生产建筑用钢筋。'),
  ],
  energy: [
    c('햇살에너지', 'Haetsal Energy', '태양광과 풍력 발전을 해요.', 'Solar and wind power.', '太陽光と風力発電の会社。', '经营太阳能和风力发电。'),
    c('다온화학', 'Daon Chemical', '플라스틱과 섬유의 원료를 만들어요.', 'Makes the raw materials for plastics and fibres.', 'プラスチックと繊維の原料を作る会社。', '生产塑料和纤维的原料。'),
  ],
  ship: [
    c('거북선중공업', 'Geobukseon Heavy Industries', '큰 화물선과 LNG선을 지어요.', 'Builds big cargo ships and LNG carriers.', '大型貨物船とLNG船を造る会社。', '建造大型货船和LNG运输船。'),
    c('방패산업', 'Bangpae Industries', '항공기 부품과 레이더를 만들어요.', 'Makes aircraft parts and radar.', '航空機部品とレーダーを作る会社。', '生产飞机零部件和雷达。'),
  ],
};
