// What each guide page shows of the game itself: screenshots taken in Modu
// Seoul (public/guide/<slug>/<file>.webp, made by scripts/guide-shots.mjs)
// and a short list of things to try there. This is the part of the guide no
// other site can have, so keep it specific to the game and true to what is
// in it now. Fictional shops are named as the game names them.
//   shots: [file, alt text, caption]   (the first one sits under the intro)
//   tryIt: things to do there in the game
export const GAME_EXTRA = {
  seongsu: {
    shots: [
      ['seongsu-square', 'A player character standing on the brick square by Seongsu Station in Modu Seoul, with notice boards and shop signs behind', 'Seongsu Square, where every new street walk begins. The shop signs are in Korean; tap one in the game to translate it.'],
      ['seoul-forest', 'A grassy part of Seoul Forest in Modu Seoul, with pine trees and autumn-coloured trees and two tall towers behind', 'Seoul Forest in the game. The two towers behind the trees are the Modumodu Foret flats, where your own home is.'],
    ],
    tryIt: [
      'Visit the three pop-up stores on Yeonmujang-gil. Their stock changes with the season, the way real Seongsu pop-ups come and go.',
      'Try the perfume labs, take a strip of photos in a photo booth, then sit down for a meal or a coffee.',
      'Rent a tandem bike in Seoul Forest and ride it with a friend, or look round the small galleries in the park.',
      'Go home to your own flat in Modumodu Foret, next to Seoul Forest Station, and furnish it.',
    ],
  },
  bukchon: {
    shots: [
      ['bukchon-class', 'A hanok building with a tiled roof and brick walls on a stone-paved lane in Bukchon, Modu Seoul', 'One of the cooking-class hanok on Bukchon\'s lanes.'],
      ['bukchon-hanbok', 'Hanok roofs and stone walls along a narrow lane in Bukchon, Modu Seoul', 'The lane with the hanbok rental and the teahouse.'],
    ],
    tryIt: [
      'Take a cooking class in a hanok: kimchi, royal court food, tteok (rice cakes), bibimbap or gimbap. Each one is a short hands-on game, and you keep what you make.',
      'Rent a hanbok for the day and wear it to the palaces next door.',
      'Make a knotted bracelet at the knot workshop, or buy coloured hanji paper to write a letter to a friend.',
      'Stop at the teahouse, and take a photo in the tiled-roof photo studio.',
    ],
  },
  gyeongbokgung: {
    shots: [
      ['gbg-throne', 'Geunjeongmun gate seen across the stone-paved courtyard of Gyeongbokgung in Modu Seoul', 'Walking up to Geunjeongmun, the gate in front of the throne hall.'],
    ],
    tryIt: [
      'Rent a hanbok on the street by the palace before you go in.',
      'Walk the line of gates from Gwanghwamun to the throne hall, then go round the back to Gyeonghoeru on its pond and on to Hyangwonjeong.',
      'Try traditional Korean archery at the Modu Archery Range west of the palace.',
      'Have a cup of tea at the teahouse near the palace, then cross Gwanghwamun Square past the two statues.',
    ],
  },
  'changdeokgung-jongmyo': {
    shots: [
      ['changdeok', 'Donhwamun, the main gate of Changdeokgung, seen across a paved forecourt in Modu Seoul', 'Donhwamun, the way in to Changdeokgung.'],
      ['jongmyo', 'A raised stone path leading to a red gate in the wall of Jongmyo Shrine in Modu Seoul', 'The raised path at Jongmyo leading to the main shrine hall. The centre lane was for the spirits; the game lets you walk it, with a note on why it is special.'],
    ],
    tryIt: [
      'Walk from Donhwamun to Injeongjeon, then on into Huwon, the Secret Garden, and round the lotus pond.',
      'At Jongmyo, follow the stone paths to the long main hall, Jeongjeon, and the smaller Yeongnyeongjeon behind it.',
      'Find the janggi (Korean chess) tables in the park in front of Jongmyo, where people play in real life too.',
    ],
  },
  cheonggyecheon: {
    shots: [
      ['cheonggye-in', 'The Cheonggyecheon stream in Modu Seoul, with colourful paper lanterns strung over the water between office buildings', 'Down on the stream bank, under the lanterns, a few steps east of Cheonggye Plaza.'],
    ],
    tryIt: [
      'Take the stairs down from Cheonggye Plaza and walk east along the water. Cross on the stepping stones and look out for the heron.',
      'Follow the lantern figures on the water, then climb back up to the street at any bridge.',
      'Walk on to Bosingak, the old bell pavilion, and to Seoul Plaza and City Hall nearby.',
    ],
  },
  'myeongdong-namsan': {
    shots: [
      ['cathedral', 'Myeongdong Cathedral seen above a red-brick wall, with the city behind it, in Modu Seoul', 'Myeongdong Cathedral above the brick wall of its yard.'],
    ],
    tryIt: [
      'Shop the Myeongdong streets: lipstick and make-up shops let you test colours at a mirror for free.',
      'Come back after dark for the street-food carts.',
      'Go into the cathedral, and sit in the confession room if you like: what you type there never leaves your device.',
      'Ride the cable car up Namsan, then go up the tower and hang a love lock with a friend.',
    ],
  },
  hongdae: {
    shots: [
      ['hongdae', 'A wide brick-paved street in Hongdae in Modu Seoul, lined with colourful low buildings and shop signs', 'The busking street in Hongdae.'],
      ['yeonnam', 'The long, tree-lined park on the old Gyeongui railway line in Yeonnam-dong, Modu Seoul, with a subway exit sign', 'Gyeongui Line Forest Park in Yeonnam-dong, on the old railway line.'],
    ],
    tryIt: [
      'Stand at the busking stage and watch a street show, or take the stage yourself.',
      'Visit an animal café: there are raccoon, hamster, cat and dog cafés here.',
      'Learn K-pop moves at the Modu Dance Academy, or have your fortune read at a tarot café.',
      'Walk north up the Gyeongui Line Forest Park into Yeonnam-dong, with its small cafés and bakery.',
    ],
  },
  itaewon: {
    shots: [
      ['itaewon', 'Itaewon\'s main street in Modu Seoul, with low shop buildings on both sides', 'Itaewon-ro, the main street.'],
      ['warmemorial', 'The War Memorial of Korea, a large stone building with a dome, behind a wide brick plaza in Modu Seoul', 'The War Memorial of Korea, at the west end of Itaewon.'],
    ],
    tryIt: [
      'Eat your way round the world on one street: Indonesian, Thai, Vietnamese, Indian, Mexican, Turkish, Middle Eastern and halal food are all close together, as in the real Itaewon.',
      'Get a haircut at the barbershop, or try a night out at the clubs and bars.',
      'Visit the War Memorial of Korea and the outdoor exhibits beside it.',
    ],
  },
  gangnam: {
    shots: [
      ['bongeunsa', 'The red-pillared halls of Bongeunsa Temple with dark tiled roofs, seen across a lawn in Modu Seoul', 'Bongeunsa Temple, across the road from the KONEXT mall.'],
      ['gangnam2', 'A wide pavement by tall glass towers near Gangnam Station in Modu Seoul', 'Near Gangnam Station.'],
    ],
    tryIt: [
      'Change your look at a clinic near Gangnam Station: eyes, nose and chin, or a glow treatment at the skin clinic.',
      'Shop for TVs and appliances on Teheran-ro, and furniture for your home at the interior stores.',
      'Play screen golf, see the fish at the aquarium in KONEXT, and visit Bongeunsa Temple.',
      'Walk among the royal tombs at Seonjeongneung, a quiet park in the middle of the offices.',
    ],
  },
  'han-river': {
    shots: [
      ['yeouido', 'The lawn of Yeouido Hangang Park in Modu Seoul, with the golden 63 tower in the distance and the river on the left', 'Yeouido Hangang Park with the 63 tower behind.'],
      ['mangwon', 'A riverside path in Mangwon Hangang Park, Modu Seoul, with trees on one side and a bridge in the distance', 'The riverside path in Mangwon Hangang Park.'],
    ],
    tryIt: [
      'Go fishing at a river park and fill in your fish book. Some fish only bite at certain spots.',
      'Take the Han River Boat Taxi between the piers.',
      'Watch the sunset at Mangwon, and stay for the fireworks or drone show over Yeouido on the nights they are on.',
      'Ride the Seoul Dal balloon at Yeouido, or go up the 63 tower for the view.',
    ],
  },
  'euljiro-dongdaemun': {
    shots: [
      ['ddp', 'The curving silver side of Dongdaemun Design Plaza beside a road in Modu Seoul', 'The curving side of DDP.'],
      ['heunginjimun', 'Heunginjimun, the great east gate of Seoul, seen down a road in Modu Seoul', 'Heunginjimun, the east gate, a short walk from DDP.'],
    ],
    tryIt: [
      'Walk the neon-lit alley in Euljiro, then shop the lighting and furniture stores for your home.',
      'Go inside DDP\'s hall.',
      'Buy and sell second-hand things from other players at the flea market by Dongmyo.',
      'Walk up from Heunginjimun onto the city wall towards Naksan Park.',
    ],
  },
  'seoul-city-wall': {
    shots: [
      ['sungnyemun', 'Sungnyemun, the great south gate, on a lawn between office towers in Modu Seoul', 'Sungnyemun, the south gate, between the office towers.'],
      ['heunginjimun', 'Heunginjimun, the great east gate of Seoul, seen down a road in Modu Seoul', 'Heunginjimun, the east gate.'],
    ],
    tryIt: [
      'Start at Heunginjimun and follow the wall up over Naksan, as on the real trail.',
      'See Sungnyemun from all sides, then walk up to Namsan, where the wall runs along the ridge.',
    ],
  },
  bukhansan: {
    shots: [],
    tryIt: [
      'Climb the Baegundae course from the visitor centre to the summit. The steep last part has steps and cables.',
      'Watch for wild animals on the way, and read the notice on what to do if you meet a wild boar.',
    ],
  },
};
