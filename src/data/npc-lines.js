// What the street NPCs of each meeting zone (zones.json id) say when you
// greet them: a line about their own part of town, so a greeting is a small
// local tip instead of only "hello" (Yozi 2026-12-15: "의미 없는 NPC").
// Korean, romanization (Revised Romanization), English, as in core/npcs.js
// PHRASES. Loaded with import() on the first greeting (not in the first
// download). Keep each line true in the game: name only what is there.
export const ZONE_LINES = {
  'A-1': [
    ['광장 안내원한테 가면 할 일을 줘요.', 'gwangjang annaewonhante gamyeon hal ireul jwoyo.', 'The guide on the square will give you an errand.'],
    ['성수동 처음이에요?', 'seongsudong cheoeumieyo?', 'Is this your first time in Seongsu?'],
  ],
  'A-2': [
    ['이 골목은 카페가 정말 많아요.', 'i golmogeun kapega jeongmal manayo.', 'This corner is full of cafés.'],
    ['커피 한잔하고 가세요!', 'keopi hanjanhago gaseyo!', 'Grab a coffee before you go!'],
  ],
  'A-3': [
    ['연무장길 팝업스토어는 철마다 바뀌어요.', 'yeonmujanggil papeopseutoeoneun cheolmada bakkwieoyo.', 'The pop-up stores on Yeonmujang-gil change with the seasons.'],
    ['옷 가게 구경해 보세요.', 'ot gage gugyeonghae boseyo.', 'Have a look around the clothes shops.'],
  ],
  'A-4': [
    ['성수동엔 옛날 공장 건물이 많아요.', 'seongsudongen yennal gongjang geonmuri manayo.', 'Seongsu has lots of old factory buildings.'],
    ['붉은 벽돌 건물 예쁘죠?', 'bulgeun byeokdol geonmul yeppeujyo?', 'Pretty red brick, isn’t it?'],
  ],
  'A-5': [
    ['오늘은 어떤 팝업이 열렸을까요?', 'oneureun eotteon pabeobi yeollyeosseulkkayo?', 'I wonder which pop-ups are open today.'],
    ['여기 사진 찍기 좋아요.', 'yeogi sajin jjikgi joayo.', 'This is a great spot for photos.'],
  ],
  'A-6': [
    ['성수역은 지하철 2호선이에요.', 'seongsuyeogeun jihacheol ihoseonieyo.', 'Seongsu Station is on subway Line 2.'],
    ['지하철 타면 서울 어디든 금방 가요.', 'jihacheol tamyeon seoul eodideun geumbang gayo.', 'The subway gets you anywhere in Seoul fast.'],
  ],
  'A-7': [
    ['서울숲에서 2인용 자전거를 빌릴 수 있어요.', 'seoulsupeseo iinyong jajeongeoreul billil su isseoyo.', 'You can rent a two-seater bike in Seoul Forest.'],
    ['서울숲 안에 전시관도 있어요.', 'seoulsup ane jeonsigwando isseoyo.', 'There are exhibition halls inside Seoul Forest.'],
  ],
  'B-1': [
    ['저기 세종대왕 동상 보여요?', 'jeogi sejongdaewang dongsang boyeoyo?', 'Can you see King Sejong’s statue over there?'],
    ['경복궁은 바로 북쪽이에요.', 'gyeongbokgung-eun baro bukjjogieyo.', 'Gyeongbokgung Palace is just to the north.'],
  ],
  'B-2': [
    ['청계천 따라 걸어 보세요.', 'cheonggyecheon ttara georeo boseyo.', 'Take a walk along Cheonggyecheon stream.'],
    ['저녁엔 연등 행렬이 지나가요.', 'jeonyeogen yeondeung haengnyeori jinagayo.', 'The lantern parade comes by in the evening.'],
  ],
  'B-3': [
    ['북촌은 사람이 사는 동네라 조용히 다녀요.', 'bukchoneun sarami saneun dongnera joyonghi danyeoyo.', 'People live in Bukchon, so we walk quietly.'],
    ['한복 입으면 더 예뻐요!', 'hanbok ibeumyeon deo yeppeoyo!', 'You’d look even better in hanbok!'],
  ],
  'B-4': [
    ['종묘는 조선 왕들을 모신 곳이에요.', 'jongmyoneun joseon wangdeureul mosin gosieyo.', 'Jongmyo is the shrine of the kings of Joseon.'],
    ['종묘 안에서는 조용히 둘러봐 주세요.', 'jongmyo aneseoneun joyonghi dulleobwa juseyo.', 'Please look around Jongmyo quietly.'],
  ],
  'B-5': [
    ['감자마켓에서 중고 옷을 사고팔 수 있어요.', 'gamjamakeseseo junggo oseul sagopal su isseoyo.', 'You can buy and sell used clothes at Potato Market.'],
    ['잘 찾으면 보물이 있어요.', 'jal chajeumyeon bomuri isseoyo.', 'Look closely and you’ll find treasures.'],
  ],
  'C-1': [
    ['이태원엔 세계 음식이 다 있어요.', 'itaewonen segye eumsigi da isseoyo.', 'Itaewon has food from all over the world.'],
    ['경리단길 따라가면 남산까지 걸어갈 수 있어요.', 'gyeongnidangil ttaragamyeon namsankkaji georeogal su isseoyo.', 'Follow Gyeongnidan-gil and you can walk up Namsan.'],
  ],
  'D-1': [
    ['신촌은 대학생이 많은 동네예요.', 'sinchoneun daehaksaeng-i maneun dongneyeyo.', 'Sinchon is a students’ neighbourhood.'],
    ['PC방에서 게임 한 판 어때요?', 'pisibang-eseo geim han pan eottaeyo?', 'How about a game at the PC bang?'],
  ],
  'E-1': [
    ['홍대 거리에선 버스킹을 자주 해요.', 'hongdae georieseon beoseukingeul jaju haeyo.', 'There’s often busking on Hongdae’s streets.'],
    ['홍대는 밤에 더 신나요.', 'hongdaeneun bame deo sinnayo.', 'Hongdae gets livelier at night.'],
  ],
  'E-2': [
    ['이 공원은 옛날에 기찻길이었어요.', 'i gongwoneun yennare gichatgirieosseoyo.', 'This park used to be a railway line.'],
    ['잔디에 앉아 쉬어 가세요.', 'jandie anja swieo gaseyo.', 'Sit on the grass and take a break.'],
  ],
  'E-3': [
    ['망원시장은 먹거리가 싸고 맛있어요.', 'mangwonsijang-eun meokgeoriga ssago masisseoyo.', 'Mangwon Market’s food is cheap and tasty.'],
    ['해 질 때 망원한강공원 노을이 예뻐요.', 'hae jil ttae mangwonhangang-gongwon noeuri yeppeoyo.', 'The sunset at Mangwon Han River Park is lovely.'],
  ],
  'F-1': [
    ['올림픽공원은 정말 넓어요.', 'ollimpikgongwoneun jeongmal neolbeoyo.', 'Olympic Park is really big.'],
    ['산책하기 좋은 날이에요.', 'sanchaekhagi joeun narieyo.', 'It’s a good day for a walk.'],
  ],
  'F-2': [
    ['석촌호수 한 바퀴 걸어 보세요.', 'seokchonhosu han bakwi georeo boseyo.', 'Take a walk around Seokchon Lake.'],
    ['호수 건너편에 놀이공원이 있어요.', 'hosu geonneopyeone norigongwoni isseoyo.', 'There’s an amusement park across the lake.'],
  ],
  'G-1': [
    ['이 은색 건물이 DDP예요.', 'i eunsaek geonmuri didipiyeyo.', 'This silver building is the DDP.'],
    ['동대문은 밤늦게까지 북적여요.', 'dongdaemuneun bamneutgekkaji bukjeogyeoyo.', 'Dongdaemun stays busy late into the night.'],
  ],
  'G-2': [
    ['명동성당도 꼭 들러 보세요.', 'myeongdongseongdangdo kkok deulleo boseyo.', 'Do drop by Myeongdong Cathedral.'],
    ['사람 구경하기 좋은 거리예요.', 'saram gugyeonghagi joeun georiyeyo.', 'A great street for people-watching.'],
  ],
  'G-3': [
    ['옛 서울역 건물은 백 년이 넘었어요.', 'yet seoullyeok geonmureun baek nyeoni neomeosseoyo.', 'The old Seoul Station building is over 100 years old.'],
    ['어디로 여행 가세요?', 'eodiro yeohaeng gaseyo?', 'Where are you travelling to?'],
  ],
  'H-1': [
    ['동물원 안에서는 카트를 무료로 탈 수 있어요.', 'dongmurwon aneseoneun kateureul muryoro tal su isseoyo.', 'Inside the zoo you can ride a cart for free.'],
    ['사육사님께 인사해 보세요.', 'sayuksanimkke insahae boseyo.', 'Say hello to the zookeeper.'],
  ],
  'J-1': [
    ['길 건너편이 봉은사예요.', 'gil geonneopyeoni bongeunsayeyo.', 'Bongeunsa Temple is just across the road.'],
    ['강남은 빌딩이 정말 높죠?', 'gangnameun bildingi jeongmal nopjyo?', 'Gangnam’s buildings are really tall, huh?'],
  ],
  'K-1': [
    ['밤에는 여의도 하늘에 불꽃이나 드론쇼가 떠요.', 'bameneun yeouido haneure bulkkochina deuronsyoga tteoyo.', 'At night, fireworks or a drone show light up the sky over Yeouido.'],
    ['63빌딩 전망대에 올라가 봤어요?', 'yuksambilding jeonmangdaee ollaga bwasseoyo?', 'Have you been up to the 63 Building’s observatory?'],
  ],
  'K-2': [
    ['서울달은 하늘로 올라가는 큰 풍선이에요.', 'seouldareun haneullo ollaganeun keun pungseonieyo.', 'Seoul Dal is a big balloon that rises into the sky.'],
    ['한강 보면서 쉬어 가세요.', 'hangang bomyeonseo swieo gaseyo.', 'Rest a while and enjoy the view of the Han.'],
  ],
};
