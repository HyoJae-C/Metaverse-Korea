// The words of the Seoul guide pages (public/guide/), read by
// scripts/build-guide-pages.mjs. Plain English for travellers.
//
// Rules for this text (project rules, Yozi):
// - Real-place facts only when they are well established (history, what a
//   place is, which subway line). No opening hours, prices or event dates:
//   they change. Say "check before you go" instead.
// - "In Modu Seoul" says what the game really has there. The game's shops and
//   brands are fictional; say so when they come up.
// - [text](path) makes a link; path is relative to the site root.

export const REVIEWED = 'December 2026';

// Neighbourhood and landmark pages, in the order the guide lists them.
export const PLACES = [
  {
    slug: 'seongsu',
    name: 'Seongsu-dong',
    ko: '성수동',
    title: 'Seongsu-dong guide: Seoul\'s red-brick café district and Seoul Forest',
    description: 'A guide to Seongsu-dong in Seoul: old shoe workshops turned cafés and pop-up stores, Seoul Forest, the Han River at Ttukseom, how to get there, and walking it in 3D in Modu Seoul.',
    lead: 'Seongsu-dong is a neighbourhood in Seongdong-gu, on the north bank of the Han River in eastern Seoul. Its old factories and warehouses now hold cafés, galleries, design studios and pop-up stores, which is why many people call it Seoul\'s Brooklyn.',
    sections: [
      ['From workshops to cafés', [
        'For most of the twentieth century Seongsu was an industrial area. Small factories made shoes, printed paper and repaired cars, and the streets were lined with low red-brick buildings. Shoemaking is still part of the area: you can find shoe workshops and shoe shops near Seongsu Station, and the station area has been promoted as a handmade shoe street.',
        'From the 2010s, rents in central Seoul pushed artists, roasters and young brands east. Instead of knocking the old buildings down, many of them kept the brick walls, steel beams and high ceilings. A converted warehouse café or a flagship store inside an old factory is now the classic Seongsu picture. The local district has also encouraged the red-brick look, so new buildings in some blocks are built in brick too.',
        'Seongsu is best known for pop-up stores. Fashion, beauty and entertainment brands rent a space for a few weeks, decorate it completely, and then move on, so the street changes from month to month. Weekends are busy, and some popular pop-ups have queues or need a booking.',
      ]],
      ['Seoul Forest', [
        'Seoul Forest (서울숲) lies at the west end of Seongsu. The land was once part of Ttukseom, a royal hunting and military ground in the Joseon era, and in the twentieth century it held a water purification plant, a racecourse and a golf course. The park opened in 2005 and covers more than a square kilometre.',
        'It is a mix of open lawns, tree-lined paths and ponds. Metasequoia trees line one of its best-known avenues, and the Eco Forest area has a fenced meadow where sika deer live. Families picnic on the grass, and the park connects to the Han River by footbridge.',
      ]],
      ['The Han River at Ttukseom', [
        'South-east of Seongsu, Ttukseom Hangang Park is one of the Han River parks run by the city. People come for the riverside path, cycling, water sports in summer and evening picnics with a view of the river and the bridges.',
      ]],
      ['Getting there', [
        'Seongsu Station is on Seoul Subway Line 2, the green circle line. Ttukseom Station, one stop away, is also on Line 2. Seoul Forest Station is on the Suin-Bundang Line, right by the park. For Ttukseom Hangang Park, the nearest station is Jayang Station on Line 7.',
        'The streets around Yeonmujang-gil, south of Seongsu Station, have the densest mix of cafés and shops. It is an easy area to explore on foot.',
      ]],
      ['Good to know', [
        'Many cafés and pop-ups open late in the morning. Pop-up stores change often, so look up what is on before you go. The area is still a working neighbourhood with workshops and offices, so expect delivery trucks on the side streets.',
      ]],
    ],
    game: [
      'Seongsu is where Modu Seoul began. The main streets are laid out where the real ones run, at a quarter of the real size, with Seongsu Station at the centre of the map. The blocks round Yeonmujang-gil are full of small shops you can walk into: fashion, beauty, cafés and pop-up stores. Every shop and brand in the game is a fictional sample, not a real business, and shopping is virtual.',
      'Seoul Forest sits on its real outline with its ponds, the Metasequoia avenue, flower gardens and a deer meadow. From there you can walk down to the Han River path and the river park at Ttukseom.',
    ],
    related: ['han-river', 'hongdae', 'gangnam'],
  },
  {
    slug: 'bukchon',
    name: 'Bukchon Hanok Village',
    ko: '북촌 한옥마을',
    title: 'Bukchon Hanok Village guide: traditional houses between two palaces',
    description: 'A guide to Bukchon Hanok Village in Jongno, Seoul: what a hanok is, the history of the area, visiting respectfully, how to get there, and the hanok streets in Modu Seoul.',
    lead: 'Bukchon is a hillside neighbourhood in Jongno-gu, between Gyeongbokgung and Changdeokgung palaces. Its narrow lanes are lined with hanok, traditional Korean houses with tiled roofs, and people still live in most of them.',
    sections: [
      ['Why it is called Bukchon', [
        'Bukchon means "northern village". In the Joseon era it was the area north of Cheonggyecheon stream and Jongno street, close to the palaces, and many high officials and noble families lived there.',
        'Most of the hanok you see today are not that old. In the 1920s and 1930s large plots were divided and builders put up rows of smaller urban hanok, keeping the traditional layout of rooms around a courtyard but packing the houses closer together. Many were restored from the 2000s, when the city began supporting hanok preservation.',
      ]],
      ['What makes a hanok', [
        'A hanok is built mainly from wood, earth, stone and paper. The curved tiled roof with its upturned eaves is the most recognisable part. Inside, rooms traditionally had ondol, a floor heated from below, which kept houses warm in winter, and a wooden-floored hall called a maru, which stayed cool in summer. Paper-covered doors and windows let in soft light.',
        'Houses are usually arranged in an L, U or square shape around a small courtyard called a madang. Walking through Bukchon you mostly see the outside: stone walls, wooden gates and the rhythm of roof tiles going up and down the hill.',
      ]],
      ['Visiting respectfully', [
        'Bukchon is a residential area. Keep your voice down, do not open gates or look into homes, and do not leave rubbish. Because of complaints about noise and crowds, the district has set visiting-time rules for parts of the village, so check the current rules before you go.',
        'Several hanok in the area are open to visitors as small museums, craft workshops, guesthouses or tea houses. They are the best way to see a courtyard from the inside.',
      ]],
      ['Getting there', [
        'Anguk Station on Line 3 is the closest station. From its exits, walk north up the slope into the lanes. Gyeongbokgung is to the west and Changdeokgung to the east, so Bukchon fits easily into a day of palace visits.',
      ]],
      ['Good to know', [
        'The lanes are steep in places and paved with stone. Comfortable shoes help. Mornings on weekdays are the quietest time to walk around.',
      ]],
    ],
    game: [
      'Bukchon is one of the starting places in Modu Seoul. Its lanes are full of hanok, with tiled roofs, wooden gates and stone walls, and it is the one area of the game where the buildings are packed as closely as in the real village.',
      'Gyeongbokgung and Changdeokgung are a short walk away, as they are in real Seoul. Near the palace you can rent a hanbok to wear while you explore, and try Korean cooking classes such as kimchi making.',
    ],
    related: ['gyeongbokgung', 'changdeokgung-jongmyo', 'cheonggyecheon'],
  },
  {
    slug: 'gyeongbokgung',
    name: 'Gyeongbokgung Palace',
    ko: '경복궁',
    title: 'Gyeongbokgung Palace guide: the main royal palace of the Joseon dynasty',
    description: 'A guide to Gyeongbokgung in Seoul: its history since 1395, Gwanghwamun, Geunjeongjeon, Gyeonghoeru and Hyangwonjeong, wearing hanbok, getting there, and the palace in Modu Seoul.',
    lead: 'Gyeongbokgung was the first and largest royal palace of the Joseon dynasty. It stands at the north end of Sejong-daero in central Seoul, with Bugaksan mountain rising behind it.',
    sections: [
      ['A short history', [
        'King Taejo, the founder of Joseon, moved the capital to Hanyang (today\'s Seoul) and completed Gyeongbokgung in 1395. Its name is usually translated as "the palace greatly blessed by heaven".',
        'The palace burned down during the Japanese invasions of the 1590s and lay in ruins for more than 250 years, while the kings lived mainly at Changdeokgung. It was rebuilt in the 1860s under the regent Heungseon Daewongun. During the Japanese colonial period most of its buildings were taken down, and the colonial Government-General building was put up in front of the throne hall. That building was demolished in the 1990s, and restoration of the palace has continued step by step since then.',
      ]],
      ['What to see', [
        'Gwanghwamun is the main gate, facing Gwanghwamun Square. Beyond it, Heungnyemun leads to Geunjeongjeon, the throne hall, where state ceremonies were held. Stone markers in its courtyard show where officials stood by rank.',
        'Gyeonghoeru is a large pavilion standing on stone pillars in a square pond, used for royal banquets and receiving foreign envoys. Further north, Hyangwonjeong is a small hexagonal pavilion on an island in a pond, reached by a wooden bridge. The National Palace Museum of Korea and the National Folk Museum of Korea are both on the palace grounds.',
        'The royal guard changing ceremony is re-enacted at the gate on most days, with guards in colourful Joseon-era uniforms.',
      ]],
      ['Wearing hanbok', [
        'Many visitors rent a hanbok, the traditional Korean dress, from shops near the palace and walk the grounds in it for photos. Seoul\'s palaces have long offered visitors in hanbok a benefit on admission; check the current policy before you go.',
      ]],
      ['Getting there', [
        'Gyeongbokgung Station on Line 3 has an exit that leads almost directly into the palace grounds. Gwanghwamun Station on Line 5 is at the square in front of the main gate. Bukchon Hanok Village is a short walk east.',
      ]],
      ['Good to know', [
        'Seoul\'s palaces each close one day a week, and the day is not the same for every palace. Check opening days, hours and admission before you go. The grounds are large and mostly gravel, so plan for plenty of walking.',
      ]],
    ],
    game: [
      'Gyeongbokgung in Modu Seoul is built from the real layout: Gwanghwamun, the throne hall courtyard, the halls behind it, Gyeonghoeru on its pond and Hyangwonjeong to the north. You can walk through the gates and courtyards, and look up at painted eaves and name boards.',
      'Gwanghwamun Square and Cheonggyecheon are just south of the palace, and Bukchon is next door, so a walk from the palace to the stream works in the game as it does in Seoul.',
    ],
    related: ['bukchon', 'changdeokgung-jongmyo', 'cheonggyecheon'],
  },
  {
    slug: 'changdeokgung-jongmyo',
    name: 'Changdeokgung and Jongmyo',
    ko: '창덕궁·종묘',
    title: 'Changdeokgung and Jongmyo guide: two UNESCO World Heritage Sites in Seoul',
    description: 'A guide to Changdeokgung Palace and its Huwon garden, and Jongmyo Shrine in Seoul: their history, UNESCO listings, how to get there, and visiting them in Modu Seoul.',
    lead: 'Changdeokgung is the Joseon palace that follows the hills instead of a straight line, with a famous rear garden. Jongmyo, just south of it, is the shrine where the royal family honoured its ancestors. Both are UNESCO World Heritage Sites.',
    sections: [
      ['Changdeokgung', [
        'Changdeokgung was built in 1405 as a secondary palace. After Gyeongbokgung burned in the 1590s, Changdeokgung was rebuilt first and served as the main royal residence for about 270 years, longer than any other palace.',
        'Its buildings are placed to fit the slopes and valleys rather than on one strict axis, which is the main reason UNESCO added it to the World Heritage List in 1997. Donhwamun, its main gate, is one of the oldest surviving palace gates in Seoul.',
      ]],
      ['Huwon, the rear garden', [
        'Behind the palace lies Huwon, often called the Secret Garden. It was a private garden for the royal family, with ponds, pavilions, a library and wooded hills. Its best-known corner is Buyongji, a square pond with a small pavilion standing in the water and Juhamnu pavilion above it.',
        'Visits to Huwon are usually by guided tour with a limited number of places, so check how to book before you go.',
      ]],
      ['Jongmyo', [
        'Jongmyo is the royal ancestral shrine of the Joseon dynasty. The spirit tablets of kings and queens are kept in its two main halls, Jeongjeon and Yeongnyeongjeon. Jeongjeon is a long, low hall with a plain, solemn design, and it is one of the longest traditional wooden buildings in Korea. Jongmyo became a World Heritage Site in 1995.',
        'Jongmyo Jerye, the royal ancestral rite, and its ritual music are still performed once a year. They are on UNESCO\'s list of the Intangible Cultural Heritage of Humanity.',
      ]],
      ['Getting there', [
        'For Changdeokgung, Anguk Station on Line 3 is the closest. For Jongmyo, use Jongno 3-ga Station (Lines 1, 3 and 5). The two sites are close together, and Bukchon is just west of Changdeokgung.',
      ]],
      ['Good to know', [
        'Jongmyo is a place of remembrance, so visitors are asked to keep a quiet, respectful manner. Opening days, tour times and admission differ between the two sites; check before you go.',
      ]],
    ],
    game: [
      'Both sites are in Modu Seoul. At Changdeokgung you can walk from the gate to the halls and on into Huwon, with the lotus pond and its pavilions. Jongmyo has its long main hall and stone courtyard.',
    ],
    related: ['gyeongbokgung', 'bukchon', 'cheonggyecheon'],
  },
  {
    slug: 'cheonggyecheon',
    name: 'Cheonggyecheon and Gwanghwamun',
    ko: '청계천·광화문',
    title: 'Cheonggyecheon guide: Seoul\'s restored stream, Gwanghwamun Square and City Hall',
    description: 'A guide to Cheonggyecheon stream in central Seoul: its history from covered drain to restored stream, Gwanghwamun Square, Bosingak, Seoul Plaza, getting there, and walking it in Modu Seoul.',
    lead: 'Cheonggyecheon is a stream that runs east through the heart of Seoul, below street level. For decades it was hidden under a road and an elevated highway. Today it is a long walkway by the water, and one of the city\'s favourite places for an evening stroll.',
    sections: [
      ['From hidden drain to city stream', [
        'In the Joseon era Cheonggyecheon carried water from the mountains around the city to the east. It was dredged and its banks were rebuilt many times. As Seoul grew in the twentieth century the stream became polluted, and from the late 1950s it was covered with concrete. An elevated highway was built on top in the early 1970s.',
        'In 2003 the city began taking the highway down and opening the stream again. The restored Cheonggyecheon opened in 2005. It starts at Cheonggye Plaza near Gwanghwamun, where a large spiral sculpture called Spring marks the source, and flows east for about eleven kilometres to join Jungnangcheon.',
        'Along the way the walkway passes more than twenty bridges, stepping stones, waterfalls and walls of tiles and murals. One long mural shows a royal procession of King Jeongjo.',
      ]],
      ['Gwanghwamun Square', [
        'Just west of the stream\'s source, Gwanghwamun Square runs along Sejong-daero toward Gyeongbokgung. Two statues stand on it: Admiral Yi Sun-sin, who defended Korea at sea in the 1590s, and King Sejong the Great, under whom the Korean alphabet, Hangeul, was created.',
      ]],
      ['Bosingak and Seoul Plaza', [
        'Bosingak is a bell pavilion on Jongno, a few minutes north of the stream. In the Joseon era its bell signalled the opening and closing of the city gates. Today the bell is rung at midnight on New Year\'s Eve, and the ceremony draws large crowds.',
        'South of the stream, Seoul Plaza is the oval lawn in front of Seoul City Hall, where the old City Hall building and the new curved glass one stand side by side. The plaza holds festivals and events through the year.',
      ]],
      ['Getting there', [
        'Gwanghwamun Station (Line 5) and City Hall Station (Lines 1 and 2) are close to the source of the stream. Jonggak Station (Line 1) is next to Bosingak. Several other stations along Jongno and Euljiro are a short walk from the water.',
      ]],
      ['Good to know', [
        'The walkway is below street level, with stairs down at many points. After heavy rain the walkway can be closed for safety. Seasonal events such as lantern displays are held on the stream in some years; check the city\'s announcements.',
      ]],
    ],
    game: [
      'In Modu Seoul, Cheonggyecheon follows its real line from Cheonggye Plaza east past its bridges, with stairs down to walkways on both banks, stepping stones, a heron and a lantern festival along the water. You can walk down and follow the stream all the way to Dongdaemun.',
      'Gwanghwamun Square with its two statues, Bosingak and Seoul Plaza with City Hall are on the map too, on their real spots. Cheonggyecheon is also where new players first arrive.',
    ],
    related: ['gyeongbokgung', 'euljiro-dongdaemun', 'myeongdong-namsan'],
  },
  {
    slug: 'myeongdong-namsan',
    name: 'Myeongdong and Namsan',
    ko: '명동·남산',
    title: 'Myeongdong and Namsan guide: shopping streets, the cathedral and N Seoul Tower',
    description: 'A guide to Myeongdong and Namsan in Seoul: the shopping streets, Myeongdong Cathedral, Namsan mountain, its cable car, N Seoul Tower and the love locks, and visiting them in Modu Seoul.',
    lead: 'Myeongdong is one of Seoul\'s busiest shopping districts, famous for cosmetics shops and street food. Namsan, the mountain right behind it, carries N Seoul Tower, the landmark you can see from almost anywhere in the city.',
    sections: [
      ['Myeongdong', [
        'Myeongdong is in Jung-gu, the old centre of Seoul. Its pedestrian streets are lined with Korean cosmetics and skincare shops, fashion brands, department stores and money exchange counters. In the evening, food stalls set up in the middle of the main streets and sell skewers, egg bread, tteokbokki and many newer snacks.',
      ]],
      ['Myeongdong Cathedral', [
        'At the top of the hill stands Myeongdong Cathedral, the cathedral of the Catholic Archdiocese of Seoul. It was completed in 1898 in red and grey brick, in the Gothic Revival style, and it is one of the earliest brick Gothic churches in Korea. It also has a place in Korea\'s modern history as a refuge during the democracy movement. Visitors are welcome, but it is an active church, so stay quiet during services.',
      ]],
      ['Namsan and N Seoul Tower', [
        'Namsan, "south mountain", is about 260 metres high and was the southern of the four mountains that guarded the Joseon capital. The Seoul City Wall still runs along its ridge, and on the summit you can see the restored Namsan beacon towers, once part of a fire-signal network that carried news from across the country.',
        'N Seoul Tower stands on the summit. It was built as a broadcasting tower and opened to the public in 1980, and its observatory gives a view over the whole city. On the terraces around its base, couples hang padlocks with messages on the railings, and the walls of locks have become a sight of their own.',
        'You can walk up through the park on several trails, take a bus, or ride the Namsan cable car, which has carried passengers up the mountain since the early 1960s.',
      ]],
      ['Getting there', [
        'Myeongdong Station (Line 4) and Euljiro 1-ga Station (Line 2) serve the shopping streets. The cable car station is uphill from Myeongdong Station. Hoehyeon Station (Line 4), next to Namdaemun Market, is nearby too.',
      ]],
      ['Good to know', [
        'Street-food stalls and the cable car have their own schedules and prices, which change; check before you go. The trails up Namsan are paved but steep in places.',
      ]],
    ],
    game: [
      'Myeongdong in Modu Seoul has its shopping streets and Myeongdong Cathedral, which you can walk into. Inside there is a quiet confession room: what you type there never leaves your device.',
      'Namsan rises behind it with its walking trail, the cable car, the city wall and N Seoul Tower on the summit. On the tower deck you can hang a love lock with your own message, and other players can read them.',
    ],
    related: ['cheonggyecheon', 'itaewon', 'seoul-city-wall'],
  },
  {
    slug: 'hongdae',
    name: 'Hongdae, Yeonnam and Mangwon',
    ko: '홍대·연남·망원',
    title: 'Hongdae guide: street music, Yeonnam-dong\'s park and Mangwon\'s river sunsets',
    description: 'A guide to Hongdae, Yeonnam-dong and Mangwon-dong in Mapo-gu, Seoul: busking and indie music, Gyeongui Line Forest Park, Mangwon Market, sunsets at the Han River, and the area in Modu Seoul.',
    lead: 'Hongdae is the lively area around Hongik University in Mapo-gu, known for street performers, indie music, clubs and small shops. Next to it, Yeonnam-dong and Mangwon-dong are calmer neighbourhoods of cafés, a long linear park and a traditional market.',
    sections: [
      ['Hongdae', [
        'The name Hongdae is short for Hongik Daehakgyo, Hongik University, which is well known for its art and design programmes. Students and artists gave the area its creative character, and from the 1990s it became the centre of Seoul\'s indie music and live club scene.',
        'Today the streets near the station are crowded day and night. On weekends, dance crews and singers perform on the street, usually near the main pedestrian streets, and crowds gather to watch. There are small live music venues, record shops, vintage clothes shops, photo booths and arcades.',
      ]],
      ['Yeonnam-dong and Gyeongui Line Forest Park', [
        'North of Hongik University Station, an old railway line was moved underground and the land above it was turned into Gyeongui Line Forest Park, a long, narrow strip of lawn and trees. The Yeonnam-dong stretch is so popular for picnics that locals jokingly call it "Yeontral Park". The side streets around it are full of small cafés and restaurants.',
        'Near Hongik University Station, one stretch of the park is Gyeongui Line Book Street, with small book stalls and reading spaces built from railway-themed kiosks along an old track.',
      ]],
      ['Mangwon-dong', [
        'West of Hongdae, Mangwon-dong is a residential neighbourhood with a busy traditional market, Mangwon Market, known for affordable street food and side dishes. A short walk south brings you to Mangwon Hangang Park, a good spot to watch the sun set over the Han River.',
      ]],
      ['Getting there', [
        'Hongik University Station is on Line 2, the Airport Railroad and the Gyeongui-Jungang Line, so it is easy to reach from Incheon and Gimpo airports. Mangwon Station on Line 6 serves Mangwon-dong.',
      ]],
      ['Good to know', [
        'Hongdae gets very busy on Friday and Saturday nights. Street performances are informal and depend on the weather and the day. Busking is usually done in the evening; if you enjoy a performance, it is common to clap, film politely and drop a tip in the case.',
      ]],
    ],
    game: [
      'In Modu Seoul, Hongdae has its busking spots, where you can stop and watch street performers or play yourself, plus clubs and music places. Yeonnam-dong and its forest park lie to the north, and Mangwon has a sunset spot by the river.',
      'A road leads down from Hongdae to the Han River, where Seogang Bridge crosses to Yeouido.',
    ],
    related: ['han-river', 'itaewon', 'seongsu'],
  },
  {
    slug: 'itaewon',
    name: 'Itaewon and Gyeongnidan-gil',
    ko: '이태원·경리단길',
    title: 'Itaewon guide: Seoul\'s international neighbourhood, Gyeongnidan-gil and museums nearby',
    description: 'A guide to Itaewon and Gyeongnidan-gil in Yongsan-gu, Seoul: food from around the world, Seoul Central Mosque, hillside cafés, nearby museums, getting there, and the area in Modu Seoul.',
    lead: 'Itaewon, in Yongsan-gu below Namsan, is Seoul\'s most international neighbourhood. Its streets mix restaurants from many countries, bars, vintage shops and hillside lanes.',
    sections: [
      ['An international neighbourhood', [
        'For decades a large United States Army base stood next to Itaewon in Yongsan, and the area grew up with shops and restaurants for soldiers, diplomats and foreign residents. Today you can find food from across the world here, from Turkish and Indian to Mexican and Middle Eastern, along with tailors, antique shops and nightlife.',
        'Seoul Central Mosque, Korea\'s first mosque, opened in Itaewon in 1976. The streets around it have halal restaurants and shops, and the mosque itself, with its white walls and two minarets, is a landmark of the area.',
      ]],
      ['Gyeongnidan-gil', [
        'Gyeongnidan-gil is a sloping street west of Itaewon, named after the army finance office (Gyeongnidan) that once stood at its foot. In the 2010s it became known for small restaurants and cafés, and the name "-ridan-gil" was copied by trendy streets all over Korea.',
      ]],
      ['Hannam-dong', [
        'East of Itaewon, Hannam-dong is a quieter, more upmarket neighbourhood of embassies, designer boutiques, galleries and concept stores. The Leeum Museum of Art, run by the Samsung Foundation of Culture, shows traditional Korean art alongside modern and contemporary works in buildings by several well-known architects.',
      ]],
      ['Museums nearby', [
        'Yongsan has some of Seoul\'s biggest museums. The National Museum of Korea, in Ichon-dong to the south-west, holds national treasures from prehistory to the Joseon dynasty. The War Memorial of Korea, between Itaewon and Samgakji, tells the story of the Korean War and other conflicts.',
      ]],
      ['Getting there', [
        'Itaewon Station on Line 6 is in the middle of the main street. Noksapyeong Station (Line 6) is closer to Gyeongnidan-gil. For the National Museum of Korea, use Ichon Station (Line 4 and the Gyeongui-Jungang Line).',
      ]],
      ['Good to know', [
        'The side streets are steep. Itaewon is quieter in the daytime and busiest late in the evening, especially on weekends.',
      ]],
    ],
    game: [
      'Modu Seoul has Itaewon\'s main street and Gyeongnidan-gil on their real lines, with museums nearby. From Itaewon a road leads up to Namsan, as it does in Seoul.',
    ],
    related: ['myeongdong-namsan', 'hongdae', 'han-river'],
  },
  {
    slug: 'gangnam',
    name: 'Gangnam and Samseong',
    ko: '강남·삼성',
    title: 'Gangnam guide: Gangnam Station, Bongeunsa Temple and the royal tombs of Seonjeongneung',
    description: 'A guide to Gangnam in Seoul: Gangnam Station and Teheran-ro, Samseong-dong, Bongeunsa Temple, the Joseon royal tombs at Seonjeongneung, getting there, and Gangnam in Modu Seoul.',
    lead: 'Gangnam means "south of the river". It is the newer half of Seoul, with wide avenues, office towers and shopping, but it also keeps a thousand-year-old temple and Joseon royal tombs among the skyscrapers.',
    sections: [
      ['Gangnam Station and Teheran-ro', [
        'Most of Gangnam was farmland until the 1970s, when the city planned a new district south of the Han River. Today Gangnam Station, where Line 2 meets the Shinbundang Line, is one of the busiest stations in Seoul, surrounded by shops, restaurants, academies and clinics.',
        'Teheran-ro runs east from Gangnam Station to Samseong-dong. It was named after Tehran when Seoul and Tehran became sister cities in 1977, and it is lined with offices, many of them Korean technology companies.',
        'Gangnam became famous around the world in 2012 with PSY\'s song "Gangnam Style", which poked fun at the area\'s flashy image.',
      ]],
      ['Bongeunsa Temple', [
        'Bongeunsa is a Buddhist temple in Samseong-dong, across the road from the COEX convention and shopping complex. It traces its founding to 794, in the Silla period. Its large standing statue of Maitreya Buddha, about 23 metres tall, looks out over the city. The temple offers templestay programmes where visitors can try temple life for a day or overnight.',
      ]],
      ['Seonjeongneung', [
        'Seonjeongneung is a wooded park between Seolleung and Samseong where three Joseon royal tombs lie: King Seongjong, his queen Jeonghyeon, and King Jungjong. The burial mounds are surrounded by stone figures of officials and animals. Like the other royal tombs of the Joseon dynasty, it has been a UNESCO World Heritage Site since 2009.',
      ]],
      ['Garosu-gil and Apgujeong', [
        'North-west of Gangnam Station, near the river, Garosu-gil in Sinsa-dong is a street lined with ginkgo trees, whose name simply means "tree-lined road". It and its side streets are full of fashion and beauty shops and cafés. Further east, Apgujeong and Cheongdam are known for luxury boutiques, beauty clinics and the entertainment companies that made the area a stop on many K-pop fans\' trips.',
      ]],
      ['Getting there', [
        'Gangnam Station is on Line 2 and the Shinbundang Line. Samseong Station (Line 2) serves COEX, and Bongeunsa Station on Line 9 is next to the temple. For Seonjeongneung, use Seolleung or Seonjeongneung station.',
      ]],
      ['Good to know', [
        'Bongeunsa is an active temple: dress modestly and keep quiet near the halls. Templestay programmes need booking in advance.',
      ]],
    ],
    game: [
      'Modu Seoul has Gangnam Station and Samseong-dong on their real streets. In Samseong, KONEXT is a fictional shopping mall standing in for the convention centre, with an aquarium you can visit. Bongeunsa Temple and Seonjeongneung are on the map too, and Gangnam has furniture and interior shops for decorating your home.',
    ],
    related: ['seongsu', 'han-river', 'myeongdong-namsan'],
  },
  {
    slug: 'han-river',
    name: 'Yeouido and the Han River',
    ko: '여의도·한강',
    title: 'Han River guide: Yeouido, the Hangang parks, Banpo Bridge\'s fountain and the fireworks',
    description: 'A guide to the Han River in Seoul: Yeouido island, the Hangang parks, the Banpo Bridge rainbow fountain, the fireworks festival, picnics, and the river in Modu Seoul.',
    lead: 'The Han River flows west through the middle of Seoul. Its banks are lined with parks, cycle paths and more than thirty bridges, and on warm evenings it feels like the city\'s living room.',
    sections: [
      ['The Hangang parks', [
        'Both banks of the Han are lined with parks run by the city, with lawns, sports courts, swimming pools in summer, and a continuous cycle path. People come for picnics, night walks and the view of the bridges lit up. Ordering food to a park, or cooking instant ramen with the machines at the riverside convenience stores, is a classic Seoul summer evening.',
      ]],
      ['Yeouido', [
        'Yeouido is an island in the river in Yeongdeungpo-gu. It is Seoul\'s financial district and the home of the National Assembly. The gold-coloured 63 Building at its east end, completed in 1985, was for years the tallest building in Korea. Yeouido Hangang Park runs along its north shore.',
        'In spring, the cherry trees along the road behind the National Assembly bloom, and the area is one of the city\'s best-known places to see the blossoms. In autumn, a large international fireworks festival is held over the river at Yeouido; the date changes each year.',
      ]],
      ['Banpo Bridge', [
        'Banpo Bridge, on the south bank near Seocho-gu, carries the Moonlight Rainbow Fountain: water jets along both sides of the bridge that pour into the river, lit in colours and set to music on spring to autumn evenings. It was recognised as the longest bridge fountain in the world. Banpo Hangang Park below the bridge is a popular place to watch it.',
      ]],
      ['Getting there', [
        'Yeouinaru Station (Line 5) is next to Yeouido Hangang Park. For Banpo, the Express Bus Terminal and Sinbanpo stations are within walking distance. Many other stations have signs pointing to the nearest Hangang park.',
      ]],
      ['Good to know', [
        'Fountain shows, ferries and festivals run on seasonal schedules. Check before you go, especially in winter, when many of them pause.',
      ]],
    ],
    game: [
      'The Han River in Modu Seoul follows its real banks, with several Hangang parks along it. At Banpo you can fish and watch the rainbow fountain on the bridge. A boat taxi crosses the river between parks.',
      'Yeouido has its river park, the 63 tower and a balloon ride, Seoul Dal, that lifts you up for a view over the river. A few times each game day there are short evening shows over the river, such as fireworks and drone shows, and every player sees them at the same moment.',
    ],
    related: ['seongsu', 'hongdae', 'gangnam'],
  },
  {
    slug: 'euljiro-dongdaemun',
    name: 'Euljiro and Dongdaemun',
    ko: '을지로·동대문',
    title: 'Euljiro and Dongdaemun guide: old printing alleys, DDP and the East Gate',
    description: 'A guide to Euljiro and Dongdaemun in Seoul: the printing and tool alleys of "Hipjiro", Dongdaemun Design Plaza, Heunginjimun gate, the fashion markets, and the area in Modu Seoul.',
    lead: 'Euljiro is an old commercial street of print shops, tool stores and lighting shops that has gained a second life with hidden bars and cafés. At its east end, Dongdaemun mixes a historic city gate with fashion markets and the curving Dongdaemun Design Plaza.',
    sections: [
      ['Euljiro', [
        'Euljiro runs east from City Hall toward Dongdaemun. Its side streets have been home for decades to small printing shops, hardware and tool dealers, lighting and tile shops, and the workshops that serve them. Many are still working.',
        'From the late 2010s, young owners began opening bars, cafés and restaurants on the upper floors of these old buildings, often without a big sign. The mix of old workshops and hidden new places earned the area the nickname "Hipjiro", from "hip" and Euljiro.',
      ]],
      ['Dongdaemun Design Plaza', [
        'Dongdaemun Design Plaza, usually called DDP, opened in 2014. It was designed by the architect Zaha Hadid, and its smooth, curving silver shell has no straight facade. It hosts exhibitions, design shows and fashion events. During construction, remains of the old city wall and military facilities were found on the site, and part of them is displayed in the park next to it.',
      ]],
      ['Heunginjimun and the markets', [
        'Heunginjimun, better known as Dongdaemun ("East Gate"), was the eastern great gate of the Seoul City Wall. Unlike the other gates it has a half-moon outer wall, called an ongseong, built to strengthen its defence.',
        'The streets around DDP have long been the centre of Korea\'s fashion wholesale trade, with large market buildings selling fabric, clothes and accessories, some of them busiest at night.',
      ]],
      ['Getting there', [
        'Euljiro 3-ga and Euljiro 4-ga stations (Lines 2 and 3, Lines 2 and 5) are in the middle of the alleys. Dongdaemun History & Culture Park Station (Lines 2, 4 and 5) connects directly to DDP. Dongdaemun Station (Lines 1 and 4) is next to the gate.',
      ]],
      ['Good to know', [
        'Many Euljiro workshops close early in the evening and on Sundays, while the bars open later. Market opening hours vary a lot by building.',
      ]],
    ],
    game: [
      'Euljiro and Dongdaemun in Modu Seoul are laid out on their real streets, with DDP\'s curving shape and a neon-lit alley. Cheonggyecheon runs along the north side, so you can walk down to the stream and follow it west to Gwanghwamun.',
    ],
    related: ['cheonggyecheon', 'seoul-city-wall', 'myeongdong-namsan'],
  },
  {
    slug: 'seoul-city-wall',
    name: 'The Seoul City Wall',
    ko: '한양도성',
    title: 'Seoul City Wall guide: walking the Joseon capital\'s 600-year-old fortress wall',
    description: 'A guide to the Seoul City Wall (Hanyangdoseong): its history since 1396, the four mountains and the great gates, the Naksan section and Ihwa village, and walking the wall in Modu Seoul.',
    lead: 'The Seoul City Wall, Hanyangdoseong, once enclosed the whole Joseon capital. Large parts of it still stand, running over the four mountains around central Seoul, and a trail lets you walk along it.',
    sections: [
      ['A wall over four mountains', [
        'King Taejo had the wall built in 1396, soon after the capital moved to Hanyang. It followed the ridges of the four inner mountains: Bugaksan to the north, Naksan to the east, Namsan to the south and Inwangsan to the west. The full loop was about 18.6 kilometres long.',
        'The wall was repaired and rebuilt many times. You can often see the different periods in the stones: rough, uneven stones from the early Joseon period, and later sections with larger, neatly cut square blocks.',
        'In the twentieth century parts of the wall were lost to roads, tram lines and buildings. Since then many sections have been restored, and today most of the route can be walked.',
      ]],
      ['The great gates', [
        'There were four great gates. Sungnyemun (Namdaemun) in the south and Heunginjimun (Dongdaemun) in the east still stand. Sungnyemun was badly damaged by fire in 2008 and restored by 2013. Sukjeongmun in the north stands on Bugaksan, while Donuimun, the western gate, was demolished in the early twentieth century. Four smaller gates stood between them; Gwanghuimun, south of Dongdaemun, is one of them.',
      ]],
      ['Naksan and Ihwa village', [
        'The Naksan section, north of Dongdaemun, is one of the easiest stretches to walk. The wall climbs gently through Naksan Park, with views over the rooftops of Jongno and Seongbuk. Below it, Ihwa-dong became known for murals painted on its hillside houses. People still live there, so keep quiet as you pass.',
      ]],
      ['Walking the wall', [
        'The trail is usually walked in sections, each a few hours long. Bugaksan has some steep stairs. Naksan and Namsan are gentler. Signs along the way show the route and the history of each part.',
      ]],
      ['Getting there', [
        'For Naksan, start from Dongdaemun Station (Lines 1 and 4) or Hyehwa Station (Line 4). For Namsan, Myeongdong Station (Line 4) is close to the trails. Gyeongbokgung Station (Line 3) is a starting point for the Inwangsan and Bugaksan sections.',
      ]],
      ['Good to know', [
        'Some parts of the Bugaksan section have their own access rules and opening times. Check before you go, and bring water: there are few shops on the mountain sections.',
      ]],
    ],
    game: [
      'In Modu Seoul you can walk long stretches of the city wall: over Naksan, along Namsan\'s ridge, and around Inwangsan and Bugaksan. Gwanghuimun and the great gates stand on their real spots on the map.',
    ],
    related: ['euljiro-dongdaemun', 'myeongdong-namsan', 'bukhansan'],
  },
  {
    slug: 'bukhansan',
    name: 'Bukhansan',
    ko: '북한산',
    title: 'Bukhansan guide: hiking to Baegundae, the highest peak in Seoul',
    description: 'A guide to Bukhansan National Park in Seoul: its granite peaks, the Baegundae trail, the mountain fortress, safety tips, getting there, and climbing it in Modu Seoul.',
    lead: 'Bukhansan is the big granite mountain on Seoul\'s northern edge. It is a national park inside a city of ten million, and on a clear day its bare rock peaks are visible from much of Seoul.',
    sections: [
      ['A national park in the city', [
        'Bukhansan was named a national park in 1983. Its highest peak, Baegundae, is about 836 metres high. Next to it stand Insubong, a huge granite dome popular with rock climbers, and Mangyeongdae. Together they give the mountain its old name, Samgaksan, "three-horned mountain".',
        'Bukhansanseong, a mountain fortress, was built along the ridges in the early eighteenth century as a refuge for the king in times of war. Parts of its wall and gates can be seen from the trails.',
      ]],
      ['The Baegundae trail', [
        'The most popular route to the top starts near Bukhansan Ui Station and climbs through forest past Baegundae Shelter to the summit. The last part is steep bare rock, with steel cables and steps to hold on to. From the top, on a clear day, you can see across Seoul to the Han River.',
      ]],
      ['Safety', [
        'Bukhansan is a real mountain. Wear hiking shoes, bring water and a layer for the summit, and start early so you are down before dark. The rock near the top gets slippery in rain and icy in winter. Some trails close in dry seasons to prevent forest fires; check the national park\'s notices.',
      ]],
      ['Hiking in Korea', [
        'Hiking is one of the most popular pastimes in Korea, and Bukhansan is busiest on weekends and holidays. Expect to meet groups of hikers in full outdoor gear, greeting each other on the trail and stopping to share fruit and snacks on the rocks.',
        'Each season changes the mountain. Spring brings azaleas and fresh green leaves, summer is hot and humid with shady valleys and streams, autumn turns the forest red and gold and draws the biggest crowds, and winter leaves snow and ice on the upper slopes, when hikers fit small crampons to their boots.',
      ]],
      ['Getting there', [
        'Bukhansan Ui Station, the last stop on the Ui LRT line, is close to the Baegundae trailheads. Other trailheads are reached by bus from Gupabal Station (Line 3) and other stations around the park.',
      ]],
    ],
    game: [
      'Modu Seoul has the Baegundae course, from the trailhead through the forest to the rocky summit, with steps and cables on the steep part, wild animals along the way and a view back over the city from the top.',
    ],
    related: ['seoul-city-wall', 'bukchon', 'gyeongbokgung'],
  },
  {
    slug: 'subway',
    topic: true,
    name: 'Getting around Seoul by subway',
    ko: '서울 지하철',
    title: 'Seoul subway guide for visitors: lines, T-money cards, transfers and taxis',
    description: 'How to get around Seoul by subway: line numbers and colours, T-money cards, transfers to buses, exits, the airport railroad, taxis, and riding the subway in Modu Seoul.',
    lead: 'Seoul\'s subway is one of the easiest ways to get around any big city. Trains are frequent, clean and signposted in Korean and English, and almost every place in these guides is a short walk from a station.',
    sections: [
      ['Lines and colours', [
        'The network has numbered lines from 1 to 9, plus lines with names such as the Suin-Bundang Line, the Shinbundang Line, the Gyeongui-Jungang Line and the Airport Railroad. Each line has its own colour, used on maps, signs and the stripes on the trains: Line 2, the circle line through Gangnam, Hongdae and Seongsu, is green, Line 3 is orange, Line 4 is sky blue and Line 5 is purple.',
        'Every station also has a number. The first digit usually shows the line, so if you can\'t read a station\'s name you can still match the number on the map. Announcements on the trains are made in Korean and English, and on many lines in Chinese and Japanese too.',
      ]],
      ['Paying the fare', [
        'Most visitors use a rechargeable transport card such as T-money. You can buy and top it up at convenience stores and at machines in stations, then tap it on the gate when you go in and again when you come out. The same card works on city buses and in many taxis. Some foreign credit and debit cards and phone wallets also work at the gates; check with your card issuer.',
        'If you change between the subway and a bus within a short time, tapping your card on the way out of each gives you a transfer discount, so always tap out, even on buses.',
      ]],
      ['Changing lines and finding your exit', [
        'Transfers are signposted with the colour and number of the line you want. Large interchange stations can mean a long walk underground. Exits are numbered, and maps, shops and restaurants usually give directions as "exit 3" or "exit 7", so look for the exit number before you go up to the street.',
      ]],
      ['From the airports', [
        'The Airport Railroad (AREX) links Incheon International Airport and Gimpo Airport with Hongik University Station and Seoul Station. It runs all-stop trains and faster express trains to Seoul Station. Gimpo Airport is also on Line 5 and Line 9.',
      ]],
      ['Taxis', [
        'Taxis are plentiful. Regular taxis are the cheapest; black deluxe taxis cost more. Many visitors use a taxi app so they don\'t have to explain the destination in Korean, or show the driver the address written in Korean.',
      ]],
      ['Subway manners', [
        'Seats at the ends of each car are for older people, disabled passengers and pregnant women, and many trains have pink seats kept for pregnant women; leave them free. Talk quietly, take your backpack off in a crowded car, and let people off before you get on.',
      ]],
    ],
    game: [
      'Modu Seoul has a subway too. Go down into a station, pick where you want to go and ride to another part of the city. Taxis, bikes and a boat taxi across the Han River are there for shorter trips.',
    ],
    related: ['cheonggyecheon', 'hongdae', 'korean-phrases'],
  },
  {
    slug: 'korean-phrases',
    topic: true,
    name: 'Korean phrases for travellers',
    ko: '여행 한국어',
    title: 'Korean phrases for your Seoul trip: greetings, ordering food, shopping and directions',
    description: 'Simple Korean phrases for travellers, with Hangeul, romanization and meaning: greetings, ordering in a restaurant, shopping, asking the way, plus how Hangeul works. Practise them in Modu Seoul.',
    lead: 'You can travel around Seoul without speaking Korean, but a few words go a long way. Here are phrases visitors use every day, written in Hangeul with romanization and English.',
    sections: [
      ['Hangeul in five minutes', [
        'Hangeul, the Korean alphabet, was created under King Sejong the Great and published in 1446. It was designed to be easy to learn: the basic letters are 14 consonants and 10 vowels, and the shapes of some consonants are based on the position of the mouth and tongue when you say them.',
        'Letters are grouped into square syllable blocks. For example, 한 (han) is ㅎ (h) + ㅏ (a) + ㄴ (n), and 국 (guk) is ㄱ (g) + ㅜ (u) + ㄱ (k). Together they make 한국, Hanguk, Korea. Learning the letters takes an afternoon, and it helps a lot with reading station names and menus.',
      ]],
      ['Greetings and basics', [
        '안녕하세요 (annyeonghaseyo): hello. Works at any time of day.',
        '감사합니다 (gamsahamnida): thank you.',
        '죄송합니다 (joesonghamnida): I\'m sorry. 실례합니다 (sillyehamnida): excuse me.',
        '네 (ne): yes. 아니요 (aniyo): no.',
        '괜찮아요 (gwaenchanayo): it\'s okay, or no thank you.',
        '영어 하실 수 있어요? (yeongeo hasil su isseoyo?): can you speak English?',
      ]],
      ['In a restaurant or café', [
        '저기요 (jeogiyo): excuse me! The polite way to call staff to your table.',
        '이거 주세요 (igeo juseyo): this one, please. Point at the menu as you say it.',
        '물 주세요 (mul juseyo): water, please. In many restaurants water is self-service.',
        '맛있어요 (masisseoyo): it\'s delicious.',
        '계산해 주세요 (gyesanhae juseyo): the bill, please. In many places you pay at the counter by the door.',
      ]],
      ['Shopping', [
        '얼마예요? (eolmayeyo?): how much is it?',
        '카드 돼요? (kadeu dwaeyo?): can I pay by card?',
        '입어 봐도 돼요? (ibeo bwado dwaeyo?): can I try it on?',
        '봉투 주세요 (bongtu juseyo): a bag, please. Shops often charge for bags or don\'t offer them.',
      ]],
      ['Getting around', [
        '화장실 어디예요? (hwajangsil eodiyeyo?): where is the toilet?',
        '[place] 어디예요? ([place] eodiyeyo?): where is [place]? For example, 성수역 어디예요? (Seongsu-yeok eodiyeyo?): where is Seongsu Station?',
        '여기로 가 주세요 (yeogiro ga juseyo): please take me here. Say it to a taxi driver while showing the address.',
      ]],
      ['A note on politeness', [
        'Korean changes its endings depending on how polite you want to be. The phrases here use the polite -요 (-yo) and -니다 (-nida) endings, which are always safe with people you don\'t know. A small bow with your greeting is a friendly touch.',
      ]],
    ],
    game: [
      'Modu Seoul is a good place to practise. Street signs and shop names are in Korean, with a translate button. At the academy you can study Korean words with reviews after one, three and seven days, and in some shops and snack bars you can try ordering in Korean.',
    ],
    related: ['subway', 'myeongdong-namsan', 'bukchon'],
  },
];

// How to play, FAQ and the guide's front page.
export const HOW_TO_PLAY = {
  title: 'How to play Modu Seoul: controls, getting around and things to do',
  description: 'How to play Modu Seoul, the free 3D Seoul trip in your browser: controls on PC and phone, the map, subway and taxis, missions and stamps, shops, your home and playing with friends.',
  h1: 'How to play Modu Seoul',
  lead: 'Modu Seoul runs in your web browser on a computer, phone or tablet. There is nothing to install. Here is how to get started and what you can do.',
  sections: [
    ['Starting out', [
      'Open [moduseoul.com](), choose your language and make your character. The game is available in Korean, Japanese, Traditional and Simplified Chinese, Indonesian, French, Vietnamese, Thai, Portuguese, Arabic, English and Spanish, and you can change the language later in the settings.',
      'You can play as a guest straight away. If you link a Google account, your progress is saved to your account and you can continue on another device.',
    ]],
    ['Controls', [
      'On a computer: move with WASD or the arrow keys, hold Shift to run, drag with the mouse to look around and scroll to zoom.',
      'On a phone or tablet: move with the stick in the bottom left corner, drag with one finger to look around and pinch to zoom.',
      'Tap or click on people, doors and signs to talk to them, go in or read them. Street signs and shop names are in Korean, with a translate button that shows them in your language.',
    ]],
    ['Getting around', [
      'The map shows all of Seoul that is open in the game. Tap a place on the map to see it, and the auto-walk button will take you there.',
      'For longer trips, take the subway or a taxi between areas, rent a bike or another ride, or cross the Han River by boat taxi. The city is real Seoul at a quarter of its size, so neighbourhoods, landmarks and the river are where you would expect them, and walking from one area to the next takes minutes, not hours.',
    ]],
    ['Things to do', [
      'Daily missions send you around the city. Finishing them, visiting landmarks and pressing stamps earns coins and stamps for your collection.',
      'Spend coins in shops on clothes, hair and accessories for your character, and on furniture for your home. Every shop, brand and product in the game is a fictional sample, and shopping uses game coins only.',
      'There is plenty to try along the way: fishing on the Han River, cooking classes, board games in a board-game café, bowling, ice skating, karaoke, Korean word study at the academy, and seasonal events such as snow play in winter.',
    ]],
    ['Your home', [
      'Every player has a flat in the game\'s apartment towers by Seoul Forest. Decorate it with furniture, appliances, plants and pets, and invite friends over. You choose whether your home is open to everyone, to friends only, or closed.',
    ]],
    ['Playing with friends', [
      'Other players appear on the streets in real time. Wave with emotes, chat with people nearby, send friend requests, and see on the map where your friends are. Evening shows such as the lantern parade and fireworks happen at the same moment for everyone, so they are a good time to meet up.',
    ]],
    ['Play fair and stay safe', [
      'Be kind in chat. You can report or block players who bother you, and the operator can stop accounts that break the rules. See the [terms of use](terms.html) and the [privacy policy](privacy.html) for details.',
    ]],
  ],
};

export const FAQ = {
  title: 'Modu Seoul FAQ: common questions about the 3D Seoul game',
  description: 'Answers to common questions about Modu Seoul: is it free, which devices work, how saving works, is it the real Seoul, are the shops real, and how to contact us.',
  h1: 'Frequently asked questions',
  lead: 'Short answers to the questions players ask most often.',
  qa: [
    ['Is Modu Seoul free?', 'Yes. You can play the whole game for free in your browser. Game coins are earned by playing.'],
    ['Do I need to download anything?', 'No. Modu Seoul runs in a modern web browser such as Chrome, Safari, Edge or Firefox. On a phone it can be added to the home screen like an app, but that is optional.'],
    ['Which devices work?', 'Computers with a keyboard and mouse, and phones and tablets with touch. A recent device gives the smoothest picture. On older phones, lower the graphics quality in the settings.'],
    ['How is my progress saved?', 'As a guest, your progress is kept in your browser and on our server under a random guest ID. Clearing your browser data can lose a guest save, so link a Google account in the settings to keep it safe and play on more than one device.'],
    ['Is it the real Seoul?', 'The map is real Seoul at a quarter of its size. Each area, its main roads, the river banks and the landmarks are placed on their real spots using OpenStreetMap data and aerial photos. Inside the blocks, side streets and ordinary buildings are simplified or made up, and some places are made larger or smaller so they are fun to visit.'],
    ['Are the shops and brands real?', 'No. All shops, brands and products in the game are fictional samples, not real businesses, and shopping uses game coins, not real money. A few landmarks are given fictional names in the game.'],
    ['Can I use Modu Seoul to plan a real trip?', 'It is a good way to get a feel for where places are and what neighbourhoods look like before you go. Our [Seoul guide](guide/) describes the real places. Opening hours, prices and events change, so always check official sources before you travel.'],
    ['Which languages are available?', 'Korean, Japanese, Traditional and Simplified Chinese, Indonesian, French, Vietnamese, Thai, Portuguese, Arabic, English and Spanish. Signs in the game are in Korean, with a translate button.'],
    ['Can I play with my friends?', 'Yes. Everyone in the same area sees each other. Add friends in the game to message them, see where they are on the map and visit each other\'s homes.'],
    ['Someone is bothering me in chat. What can I do?', 'Block or report them in the game. You can also email us with their nickname, the time and what happened; the address is below.'],
    ['How do I delete my data?', 'Email us from the address linked to your account and we will delete it. The [privacy policy](privacy.html) explains what we keep and for how long.'],
    ['Who makes Modu Seoul?', 'Modu Seoul is an independent project made in Korea. See the [about page](about/) for more, and contact us at the address below.'],
  ],
};

export const GUIDE_HOME = {
  title: 'Seoul neighbourhood guide: palaces, markets, parks and streets to explore',
  description: 'A traveller\'s guide to Seoul\'s neighbourhoods and landmarks, from Gyeongbokgung and Bukchon to Seongsu, Hongdae, Gangnam and the Han River, with how to get there and how to walk them in 3D in Modu Seoul.',
  h1: 'Seoul neighbourhood guide',
  lead: 'Seoul is a city of neighbourhoods, each with its own mood: royal palaces and hanok lanes in the old centre, café streets in old factory districts, nightlife in university areas and parks all along the Han River. These pages introduce the places you can visit, both in real Seoul and in Modu Seoul, the free 3D trip to Seoul in your browser.',
  intro: [
    'Each guide explains what the place is and how it came to be, how to get there by subway, and a few tips for visiting. We only include facts that are well established. Opening hours, prices and event dates change often, so we leave them out: check official sources before you go.',
    'At the end of each page, "In Modu Seoul" tells you what you will find there in the game, where the city is real Seoul at a quarter of its size.',
  ],
  groups: [
    ['Palaces and the old centre', ['gyeongbokgung', 'changdeokgung-jongmyo', 'bukchon', 'cheonggyecheon', 'seoul-city-wall']],
    ['Shopping and city streets', ['seongsu', 'myeongdong-namsan', 'hongdae', 'itaewon', 'euljiro-dongdaemun', 'gangnam']],
    ['River and mountains', ['han-river', 'bukhansan']],
    ['Travel basics', ['subway', 'korean-phrases']],
  ],
};

export const UPDATES = {
  title: 'Modu Seoul updates: what\'s new in the 3D Seoul game',
  description: 'The latest updates to Modu Seoul: new places, activities and features added to the free 3D Seoul trip in your browser.',
  h1: 'What\'s new in Modu Seoul',
  lead: 'Modu Seoul grows every week. These are the latest updates, the same news the TVs show in your home in the game.',
};
