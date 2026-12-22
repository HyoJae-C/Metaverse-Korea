// The ride shops' few words the street needs (the bag's ride list, the worn
// warning, the shop button). The shop panel itself (ui/bike-shop-ui.js)
// downloads the first time a ride shop is opened.
export const TIER_STARS = ['★', '★★', '★★★'];

export const BIKE_LABELS = {
  open: { en: 'Rides & upgrades', ko: '탈것·업그레이드', ja: '乗り物・アップグレード', zh: '选车·升级', es: 'Vehículos y mejoras' },
  speed: { en: 'Speed', ko: '속도', ja: '速さ', zh: '速度', es: 'Velocidad' },
  dur: { en: 'Condition {n}%', ko: '내구도 {n}%', ja: '状態 {n}%', zh: '耐久 {n}%', es: 'Estado {n}%' },
  use: { en: 'Ride this', ko: '이걸로 타기', ja: 'これに乗る', zh: '用这个', es: 'Usar' },
  using: { en: 'Riding', ko: '타는 중', ja: '使用中', zh: '使用中', es: 'En uso' },
  picked: { en: 'Picked', ko: '선택됨', ja: '選択中', zh: '已选', es: 'Elegido' },
  switched: { en: 'Now riding {name}.', ko: '{name}(으)로 바꿔 탔어요.', ja: '{name}に乗り換えました。', zh: '换成了{name}。', es: 'Ahora vas en {name}.' },
  pickedNote: { en: '{name} is ready. Tap 🚲 on the street to ride.', ko: '{name}을(를) 골랐어요. 거리에서 🚲를 누르면 타요.', ja: '{name}を選びました。通りで🚲を押すと乗れます。', zh: '已选{name}。在街上点🚲就能骑。', es: '{name} listo. Toca 🚲 en la calle para subir.' },
  worn: { en: 'Your ride is getting worn: a repair at any ride shop makes it good as new.', ko: '탈것이 많이 닳았어요. 탈것 가게에서 수리하면 새것처럼 돼요.', ja: '乗り物がすり減ってきました。乗り物店で修理できます。', zh: '车磨损了，去车店修一下吧。', es: 'Tu vehículo está gastado: repáralo en una tienda de vehículos.' },
};
