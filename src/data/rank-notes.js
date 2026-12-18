// One line on what each level post was (Yozi 2026-12-18: "부봉사가 뭔지 솔직히
// 한국 사람도 몰라서 간략 설명 있으면 어떨까?"). Shown under the post on the
// level window and the profile card; loaded when one of them opens.
// Kept to what the Encyclopedia of Korean Culture says of each post (its rank
// and the kind of office it sat in). A post could sit at another rank in
// another office or age, so each line is a typical case. 나그네 and 유생 are
// the game's own steps before any post. Four languages (others read English).
export const RANK_NOTES = {
  wanderer: { ko: '벼슬 없이 서울을 여행하는 사람이에요.', en: 'A traveler in Seoul, with no post yet.', ja: '官職のない、ソウルを旅する人です。', zh: '还没有官职、在首尔旅行的人。' },
  scholar: { ko: '유학을 공부하며 벼슬길을 준비하던 선비예요.', en: 'A student of the Confucian classics, preparing for office.', ja: '儒学を学び、官職を目指した書生です。', zh: '研读儒学、准备做官的书生。' },
  chambong: { ko: '왕릉이나 여러 관청에 둔 가장 낮은 종9품 벼슬이에요.', en: 'The lowest post (junior 9th rank), at royal tombs and various offices.', ja: '王陵や各官庁に置かれた、最も低い従九品の官職です。', zh: '设在王陵和各官署的最低官职（从九品）。' },
  bubongsa: { ko: '중앙의 여러 관청에서 봉사를 돕던 정9품 벼슬이에요.', en: 'A senior 9th-rank post in the central offices, below the bongsa.', ja: '中央の各官庁で奉事の下に置かれた正九品の官職です。', zh: '中央各官署中位于奉事之下的正九品官职。' },
  bongsa: { ko: '중앙의 여러 관청에 둔 종8품 벼슬이에요.', en: 'A junior 8th-rank post in many of the central offices.', ja: '中央の各官庁に置かれた従八品の官職です。', zh: '设在中央各官署的从八品官职。' },
  jeojak: { ko: '홍문관·승문원 같은 글을 다루는 관청의 정8품 벼슬이에요.', en: 'A senior 8th-rank post in the offices that handled writing and documents.', ja: '弘文館・承文院など文書を扱う官庁の正八品の官職です。', zh: '弘文馆、承文院等文书机构的正八品官职。' },
  jikjang: { ko: '중앙의 여러 관청에 둔 종7품 벼슬이에요.', en: 'A junior 7th-rank post in the central offices.', ja: '中央の各官庁に置かれた従七品の官職です。', zh: '设在中央各官署的从七品官职。' },
  baksa: { ko: '성균관·홍문관 같은 학문 기관의 정7품 벼슬이에요.', en: 'A senior 7th-rank post at places of learning such as Sungkyunkwan.', ja: '成均館・弘文館など学問機関の正七品の官職です。', zh: '成均馆、弘文馆等学术机构的正七品官职。' },
  hyeongam: { ko: '작은 고을(현)을 다스리던 종6품 수령이에요.', en: 'The magistrate of a small county (junior 6th rank).', ja: '小さな県を治めた従六品の守令です。', zh: '治理小县的从六品县官。' },
  jwarang: { ko: '육조에서 실무를 맡던 정6품 벼슬이에요.', en: 'A senior 6th-rank official doing the working business of the Six Ministries.', ja: '六曹で実務を担った正六品の官職です。', zh: '在六曹负责具体事务的正六品官职。' },
  hyeollyeong: { ko: '큰 고을(현)을 다스리던 종5품 수령이에요.', en: 'The magistrate of a larger county (junior 5th rank).', ja: '大きな県を治めた従五品の守令です。', zh: '治理大县的从五品县官。' },
  jeongnang: { ko: '육조에서 실무를 이끌던 정5품 벼슬이에요.', en: 'A senior 5th-rank section head in the Six Ministries.', ja: '六曹で実務を率いた正五品の官職です。', zh: '在六曹主持具体事务的正五品官职。' },
  gunsu: { ko: '군을 다스리던 종4품 수령이에요.', en: 'The magistrate of a gun, a larger district (junior 4th rank).', ja: '郡を治めた従四品の守令です。', zh: '治理一郡的从四品郡守。' },
  sain: { ko: '의정부에서 정승을 돕던 정4품 벼슬이에요.', en: 'A senior 4th-rank official of the State Council, serving the councillors.', ja: '議政府で政丞を補佐した正四品の官職です。', zh: '在议政府辅佐政丞的正四品官职。' },
  dohobusa: { ko: '도호부라는 큰 고을을 다스리던 종3품 수령이에요.', en: 'The magistrate of a dohobu, a major district (junior 3rd rank).', ja: '都護府という大きな邑を治めた従三品の守令です。', zh: '治理都护府这一大邑的从三品长官。' },
  chamui: { ko: '육조에서 판서·참판 다음가는 정3품 벼슬이에요.', en: 'Third in a ministry, after the minister and vice-minister (senior 3rd rank).', ja: '六曹で判書・参判に次ぐ正三品の官職です。', zh: '六曹中仅次于判书、参判的正三品官职。' },
  champan: { ko: '육조에서 판서 다음가는 종2품 벼슬이에요.', en: 'Second in a ministry, right under the minister (junior 2nd rank).', ja: '六曹で判書に次ぐ従二品の官職です。', zh: '六曹中仅次于判书的从二品官职。' },
  panseo: { ko: '육조의 으뜸인 정2품 벼슬이에요.', en: 'The head of one of the Six Ministries (senior 2nd rank).', ja: '六曹の長である正二品の官職です。', zh: '六曹之长，正二品官职。' },
  jwachanseong: { ko: '의정부에서 세 정승 다음가는 종1품 벼슬이에요.', en: 'In the State Council, next below the three state councillors (junior 1st rank).', ja: '議政府で三政丞に次ぐ従一品の官職です。', zh: '议政府中仅次于三位政丞的从一品官职。' },
  uuijeong: { ko: '의정부의 세 정승 가운데 한 명인 정1품 벼슬이에요.', en: 'One of the three state councillors (senior 1st rank).', ja: '議政府の三政丞の一人、正一品の官職です。', zh: '议政府三位政丞之一，正一品官职。' },
  yeonguijeong: { ko: '의정부의 으뜸, 신하 가운데 가장 높은 정1품 벼슬이에요.', en: 'The Chief State Councillor, the highest post a subject could hold.', ja: '議政府の長で、臣下として最も高い正一品の官職です。', zh: '议政府之首，臣子中最高的正一品官职。' },
};
