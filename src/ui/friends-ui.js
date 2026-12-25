// The friends panel, laid out like a phone messenger: a list of chats
// (All friends, then each friend, with the newest line and unread count),
// friend requests, adding a friend by name, and a chat view whose messages
// stay (they are kept on the server, see core/friends.js).

import { L, fmt } from './pocha-ui.js';
import { t } from '../core/i18n.js';
import { ALL, GROUP_MAX, MAX_BODY, FACES, ME, PHOTO, ROOM_NAME_MAX, STATUS_MAX, cmpId, faceOf, isRoom, photoOf } from '../core/friends.js';
import './phone-look.css'; // (the phone messenger look: status bar, yellow and white bubbles)

export const FRIEND_TEXT = {
  title: { en: 'Friends', ko: '친구', ja: 'フレンド', zh: '好友', es: 'Amigos', id: 'Teman', vi: 'Bạn bè', fr: 'Amis', pt: "Amigos", th: 'เพื่อน', ar: 'الأصدقاء' },
  allFriends: { en: 'All friends', ko: '전체 친구', ja: 'フレンド全員', zh: '全部好友', es: 'Todos mis amigos', id: 'Semua teman', vi: 'Tất cả bạn bè', fr: 'Tous les amis', pt: "Todos os amigos", th: 'เพื่อนทั้งหมด', ar: 'كل الأصدقاء' },
  everyone: { en: 'Everyone nearby', ko: '전체', ja: '全体', zh: '全体', es: 'Todos cerca', id: 'Semua di sekitar', vi: 'Mọi người', fr: 'Tout le monde autour', pt: "Todos por perto", th: 'ทุกคนที่อยู่ใกล้', ar: 'الجميع' },
  keepNote: { en: "Chats with friends are saved, so you can read them later. Only the people in a chat can read it.", ko: "친구와의 대화는 저장돼서 나중에 다시 볼 수 있어요. 그 대화방에 있는 사람만 볼 수 있어요.", ja: "フレンドとの会話は保存され、あとで読み返せます。読めるのはその会話にいる人だけです。", zh: "和好友的聊天会被保存，之后还能再看。只有聊天里的人能看到。", es: "Los chats con amigos se guardan para que puedas leerlos después. Solo las personas del chat pueden leerlos.", id: "Obrolan dengan teman disimpan, jadi bisa dibaca lagi nanti. Hanya orang di obrolan itu yang bisa membacanya.", vi: "Tin nhắn với bạn bè được lưu lại để đọc sau. Chỉ những người trong cuộc trò chuyện mới đọc được.", fr: "Les discussions avec les amis sont enregistrées, tu peux donc les lire plus tard. Seules les personnes de la discussion peuvent les lire.", pt: "As conversas com amigos ficam salvas, então você pode ler depois. Só quem está na conversa pode ler.", th: "แชทกับเพื่อนจะถูกบันทึกไว้ อ่านย้อนหลังได้ มีแค่คนในแชทนั้นที่อ่านได้", ar: "تُحفظ محادثات الأصدقاء لتقرأها لاحقًا. لا يقرؤها إلا من في المحادثة." },
  local: { en: 'Not connected to the server: friends here are other tabs of this browser.', ko: '서버에 연결되지 않아, 이 브라우저의 다른 탭끼리만 친구가 돼요.', ja: 'サーバー未接続のため、このブラウザの別タブ同士だけがフレンドになれます。', zh: '未连接服务器：只能和本浏览器的其他标签页互加好友。', es: 'Sin conexión al servidor: aquí tus amigos son otras pestañas de este navegador.', id: 'Belum terhubung ke server: teman di sini hanya tab lain di browser ini.', vi: 'Chưa kết nối máy chủ: bạn bè ở đây chỉ là các tab khác của trình duyệt này.', fr: 'Non connecté au serveur : les amis ici sont d\'autres onglets de ce navigateur.', pt: "Sem conexão com o servidor: os amigos aqui são outras abas deste navegador.", th: 'ไม่ได้เชื่อมต่อเซิร์ฟเวอร์ เพื่อนที่เห็นคือแท็บอื่นของเบราว์เซอร์นี้', ar: 'غير متصل بالخادم: الأصدقاء هنا هم علامات تبويب أخرى في هذا المتصفح.' },
  missing: { en: 'Friends are being set up. Please come back soon!', ko: '친구 기능을 준비하고 있어요. 조금만 기다려 주세요!', ja: 'フレンド機能を準備中です。もう少しお待ちください！', zh: '好友功能准备中，请稍后再来！', es: 'Estamos preparando los amigos. ¡Vuelve pronto!', id: 'Fitur teman sedang disiapkan. Kembali lagi nanti ya!', vi: 'Tính năng bạn bè đang được chuẩn bị. Quay lại sau nhé!', fr: 'Les amis sont en cours de mise en place. Reviens bientôt !', pt: "Os amigos estão sendo preparados. Volte em breve!", th: 'ระบบเพื่อนกำลังเตรียมพร้อม แวะมาใหม่เร็วๆ นี้นะ!', ar: 'نجهّز ميزة الأصدقاء. عد قريبًا!' },
  noAccount: { en: 'Friends need an online save. Please try again in a moment.', ko: '친구 기능은 온라인 저장이 연결돼야 쓸 수 있어요. 잠시 후 다시 해 주세요.', ja: 'フレンド機能にはオンライン保存が必要です。少ししてからもう一度。', zh: '好友功能需要在线存档，请稍后再试。', es: 'Los amigos necesitan una partida en línea. Inténtalo en un momento.', id: 'Fitur teman butuh simpanan online. Coba lagi sebentar lagi.', vi: 'Tính năng bạn bè cần lưu trực tuyến. Vui lòng thử lại sau.', fr: 'Les amis nécessitent une sauvegarde en ligne. Réessaie dans un moment.', pt: "Amigos precisam de progresso salvo online. Tente de novo daqui a pouco.", th: 'ระบบเพื่อนต้องใช้การบันทึกออนไลน์ โปรดลองใหม่อีกสักครู่', ar: 'تحتاج ميزة الأصدقاء إلى حفظ عبر الإنترنت. حاول بعد قليل.' },
  requests: { en: 'Friend requests', ko: '친구 신청', ja: 'フレンド申請', zh: '好友申请', es: 'Solicitudes', id: 'Permintaan teman', vi: 'Lời mời kết bạn', fr: 'Demandes d\'ami', pt: "Pedidos de amizade", th: 'คำขอเป็นเพื่อน', ar: 'طلبات الصداقة' },
  accept: { en: 'Accept', ko: '수락', ja: '承認', zh: '接受', es: 'Aceptar', id: 'Terima', vi: 'Đồng ý', fr: 'Accepter', pt: "Aceitar", th: 'รับ', ar: 'قبول' },
  decline: { en: 'Decline', ko: '거절', ja: '断る', zh: '拒绝', es: 'Rechazar', id: 'Tolak', vi: 'Từ chối', fr: 'Refuser', pt: "Recusar", th: 'ปฏิเสธ', ar: 'رفض' },
  waiting: { en: 'Waiting for {name} to accept', ko: '{name} 님의 수락을 기다리는 중', ja: '{name}さんの承認待ち', zh: '等待 {name} 接受', es: 'Esperando a que {name} acepte', id: 'Menunggu {name} menerima', vi: 'Đang chờ {name} đồng ý', fr: 'En attente de l\'acceptation de {name}', pt: "Esperando {name} aceitar", th: 'รอ {name} ตอบรับ', ar: 'بانتظار موافقة {name}' },
  cancel: { en: 'Cancel', ko: '취소', ja: '取り消す', zh: '取消', es: 'Cancelar', id: 'Batal', vi: 'Hủy', fr: 'Annuler', pt: "Cancelar", th: 'ยกเลิก', ar: 'إلغاء' },
  addPh: { en: 'Add a friend by player name', ko: '플레이어 이름으로 친구 추가', ja: 'プレイヤー名でフレンド追加', zh: '输入玩家名添加好友', es: 'Añadir amigo por nombre', id: 'Tambah teman lewat nama', vi: 'Thêm bạn bằng tên người chơi', fr: 'Ajouter un ami par son nom de joueur', pt: "Adicionar amigo pelo nome do jogador", th: 'เพิ่มเพื่อนด้วยชื่อผู้เล่น', ar: 'أضف صديقًا باسم اللاعب' },
  add: { en: 'Add', ko: '추가', ja: '追加', zh: '添加', es: 'Añadir', id: 'Tambah', vi: 'Thêm', fr: 'Ajouter', pt: "Adicionar", th: 'เพิ่ม', ar: 'إضافة' },
  addFriend: { en: 'Add friend', ko: '친구 추가', ja: 'フレンド追加', zh: '加好友', es: 'Añadir amigo', id: 'Tambah teman', vi: 'Kết bạn', fr: 'Ajouter en ami', pt: "Adicionar amigo", th: 'เพิ่มเพื่อน', ar: 'إضافة صديق' },
  isFriend: { en: 'Message', ko: '메시지', ja: 'メッセージ', zh: '发消息', es: 'Mensaje', id: 'Pesan', vi: 'Nhắn tin', fr: 'Message', pt: "Mensagem", th: 'ข้อความ', ar: 'رسالة' },
  noFriends: { en: "No friends yet. Tap a name in the chat, or add one by name with 👤＋ at the top.", ko: "아직 친구가 없어요. 채팅에서 이름을 누르거나, 위의 👤＋를 눌러 이름으로 추가해 보세요.", ja: "まだフレンドがいません。チャットの名前をタップするか、上の👤＋から名前で追加しましょう。", zh: "还没有好友。点聊天里的名字，或点上方的👤＋输入名字添加。", es: "Aún no tienes amigos. Toca un nombre en el chat o añade uno con 👤＋ arriba.", id: "Belum ada teman. Ketuk nama di obrolan, atau tambah lewat nama dengan 👤＋ di atas.", vi: "Chưa có bạn bè. Chạm vào tên trong chat, hoặc thêm bằng tên với 👤＋ ở trên.", fr: "Pas encore d'amis. Touche un nom dans le chat, ou ajoute-en un avec 👤＋ en haut.", pt: "Nenhum amigo ainda. Toque num nome no chat ou adicione pelo nome em 👤＋ no topo.", th: "ยังไม่มีเพื่อน แตะชื่อในแชท หรือเพิ่มด้วยชื่อที่ 👤＋ ด้านบน", ar: "لا أصدقاء بعد. اضغط اسمًا في الدردشة أو أضف اسمًا من 👤＋ في الأعلى." },
  noMessages: { en: 'No messages yet. Say hi!', ko: '아직 대화가 없어요. 인사해 보세요!', ja: 'まだメッセージがありません。あいさつしてみよう！', zh: '还没有消息，打个招呼吧！', es: 'Aún no hay mensajes. ¡Saluda!', id: 'Belum ada pesan. Sapa dulu!', vi: 'Chưa có tin nhắn. Chào một câu nhé!', fr: 'Pas encore de messages. Dis bonjour !', pt: "Nenhuma mensagem ainda. Diga oi!", th: 'ยังไม่มีข้อความ ทักทายกันหน่อย!', ar: 'لا رسائل بعد. قل مرحبًا!' },
  ph: { en: 'Message', ko: '메시지 보내기', ja: 'メッセージ', zh: '发消息', es: 'Mensaje', id: 'Pesan', vi: 'Tin nhắn', fr: 'Message', pt: "Mensagem", th: 'ข้อความ', ar: 'رسالة' },
  send: { en: 'Send', ko: '보내기', ja: '送信', zh: '发送', es: 'Enviar', id: 'Kirim', vi: 'Gửi', fr: 'Envoyer', pt: "Enviar", th: 'ส่ง', ar: 'إرسال' },
  back: { en: 'Back', ko: '뒤로', ja: '戻る', zh: '返回', es: 'Atrás', id: 'Kembali', vi: 'Quay lại', fr: 'Retour', pt: "Voltar", th: 'กลับ', ar: 'رجوع' },
  unfriend: { en: 'Remove friend', ko: '친구 끊기', ja: 'フレンド解除', zh: '删除好友', es: 'Quitar amigo', id: 'Hapus teman', vi: 'Hủy kết bạn', fr: 'Retirer l\'ami', pt: "Remover amigo", th: 'ลบเพื่อน', ar: 'إزالة الصديق' },
  unfriendAsk: { en: 'Remove {name} from your friends? Your chat with them will be hidden.', ko: '{name} 님을 친구에서 뺄까요? 그 친구와의 대화도 안 보이게 돼요.', ja: '{name}さんをフレンドから外しますか？会話も見えなくなります。', zh: '要把 {name} 移出好友吗？和对方的聊天也会隐藏。', es: '¿Quitar a {name} de tus amigos? Tu chat con esa persona se ocultará.', id: 'Hapus {name} dari teman? Obrolan dengannya akan disembunyikan.', vi: 'Xóa {name} khỏi bạn bè? Cuộc trò chuyện cũng sẽ bị ẩn.', fr: 'Retirer {name} de tes amis ? Ta discussion avec cette personne sera masquée.', pt: "Remover {name} dos seus amigos? A conversa com essa pessoa vai ficar escondida.", th: 'ลบ {name} ออกจากเพื่อนไหม? แชทกับเขาจะถูกซ่อน', ar: 'إزالة {name} من أصدقائك؟ ستُخفى محادثتكما.' },
  you: { en: 'You', ko: '나', ja: '自分', zh: '我', es: 'Tú', id: 'Kamu', vi: 'Bạn', fr: 'Toi', pt: "Você", th: 'คุณ', ar: 'أنت' },
  loading: { en: 'Loading…', ko: '불러오는 중…', ja: '読み込み中…', zh: '加载中…', es: 'Cargando…', id: 'Memuat…', vi: 'Đang tải…', fr: 'Chargement…', pt: "Carregando…", th: 'กำลังโหลด…', ar: 'جارٍ التحميل…' },
  // Where a player who sent a request is now (seen from me).
  w_near: { en: 'Right next to you', ko: '바로 옆에 있어요', ja: 'すぐ隣にいます', zh: '就在你旁边', es: 'Justo a tu lado', id: 'Tepat di sebelahmu', vi: 'Ngay bên cạnh bạn', fr: 'Juste à côté de toi', pt: "Bem ao seu lado", th: 'อยู่ข้างๆ คุณเลย', ar: 'بجانبك تماماً' },
  w_ahead: { en: '{m} m ahead of you', ko: '앞쪽 {m}m', ja: '前方 {m}m', zh: '前方 {m} 米', es: 'A {m} m delante de ti', id: '{m} m di depanmu', vi: 'Cách {m} m phía trước', fr: 'À {m} m devant toi', pt: "{m} m à sua frente", th: 'ข้างหน้า {m} ม.', ar: 'على بُعد {m} م أمامك' },
  w_right: { en: '{m} m to your right', ko: '오른쪽 {m}m', ja: '右 {m}m', zh: '右边 {m} 米', es: 'A {m} m a tu derecha', id: '{m} m di kananmu', vi: 'Cách {m} m bên phải', fr: 'À {m} m à ta droite', pt: "{m} m à sua direita", th: 'ทางขวา {m} ม.', ar: 'على بُعد {m} م إلى يمينك' },
  w_behind: { en: '{m} m behind you', ko: '뒤쪽 {m}m', ja: '後ろ {m}m', zh: '后面 {m} 米', es: 'A {m} m detrás de ti', id: '{m} m di belakangmu', vi: 'Cách {m} m phía sau', fr: 'À {m} m derrière toi', pt: "{m} m atrás de você", th: 'ข้างหลัง {m} ม.', ar: 'على بُعد {m} م خلفك' },
  w_left: { en: '{m} m to your left', ko: '왼쪽 {m}m', ja: '左 {m}m', zh: '左边 {m} 米', es: 'A {m} m a tu izquierda', id: '{m} m di kirimu', vi: 'Cách {m} m bên trái', fr: 'À {m} m à ta gauche', pt: "{m} m à sua esquerda", th: 'ทางซ้าย {m} ม.', ar: 'على بُعد {m} م إلى يسارك' },
  w_away: { en: 'Not around you right now', ko: '지금 근처에 없어요', ja: '今は近くにいません', zh: '现在不在你附近', es: 'No está cerca ahora', id: 'Sedang tidak di dekatmu', vi: 'Hiện không ở gần bạn', fr: 'Pas près de toi en ce moment', pt: "Não está por perto agora", th: 'ตอนนี้ไม่ได้อยู่ใกล้คุณ', ar: 'ليس بالقرب منك الآن' },
  find: { en: 'Find', ko: '찾기', ja: '探す', zh: '找人', es: 'Buscar', id: 'Cari', vi: 'Tìm', fr: 'Trouver', pt: "Encontrar", th: 'ค้นหา', ar: 'ابحث' },
  findGone: { en: '{name} isn\'t around you right now.', ko: '{name} 님은 지금 근처에 없어요.', ja: '{name}さんは今近くにいません。', zh: '{name} 现在不在你附近。', es: '{name} no está cerca ahora.', id: '{name} sedang tidak di dekatmu.', vi: '{name} hiện không ở gần bạn.', fr: '{name} n\'est pas près de toi en ce moment.', pt: "{name} não está por perto agora.", th: 'ตอนนี้ {name} ไม่ได้อยู่ใกล้คุณ', ar: '{name} ليس بالقرب منك الآن.' },
  acceptReq: { en: 'Accept friend request', ko: '친구 신청 수락', ja: 'フレンド申請を承認', zh: '接受好友申请', es: 'Aceptar solicitud', id: 'Terima permintaan teman', vi: 'Đồng ý kết bạn', fr: 'Accepter la demande d\'ami', pt: "Aceitar pedido de amizade", th: 'ตอบรับคำขอเป็นเพื่อน', ar: 'قبول طلب الصداقة' },
  // Results and errors (shown as a toast).
  r_requested: { en: 'Friend request sent to {name}.', ko: '{name} 님에게 친구 신청을 보냈어요.', ja: '{name}さんにフレンド申請を送りました。', zh: '已向 {name} 发送好友申请。', es: 'Solicitud enviada a {name}.', id: 'Permintaan teman terkirim ke {name}.', vi: 'Đã gửi lời mời kết bạn tới {name}.', fr: 'Demande d\'ami envoyée à {name}.', pt: "Pedido de amizade enviado para {name}.", th: 'ส่งคำขอเป็นเพื่อนถึง {name} แล้ว', ar: 'أُرسل طلب صداقة إلى {name}.' },
  r_friends: { en: 'You and {name} are now friends!', ko: '{name} 님과 친구가 됐어요!', ja: '{name}さんとフレンドになりました！', zh: '你和 {name} 成为好友了！', es: '¡{name} y tú ahora son amigos!', id: 'Kamu dan {name} sekarang berteman!', vi: 'Bạn và {name} đã là bạn bè!', fr: '{name} et toi êtes maintenant amis !', pt: "Você e {name} agora são amigos!", th: 'คุณกับ {name} เป็นเพื่อนกันแล้ว!', ar: 'أنت و{name} صديقان الآن!' },
  r_notfound: { en: 'No player called "{name}".', ko: '"{name}" 이름의 플레이어가 없어요.', ja: '「{name}」というプレイヤーはいません。', zh: '没有叫“{name}”的玩家。', es: 'No hay ningún jugador llamado "{name}".', id: 'Tidak ada pemain bernama "{name}".', vi: 'Không có người chơi tên "{name}".', fr: 'Aucun joueur nommé « {name} ».', pt: "Nenhum jogador chamado \"{name}\".", th: 'ไม่มีผู้เล่นชื่อ "{name}"', ar: 'لا يوجد لاعب باسم "{name}".' },
  r_self: { en: "That's you!", ko: '나 자신이에요!', ja: 'それはあなたです！', zh: '那是你自己！', es: '¡Ese eres tú!', id: 'Itu kamu sendiri!', vi: 'Đó là bạn mà!', fr: 'C\'est toi !', pt: "Esse é você!", th: 'นั่นคือคุณเอง!', ar: 'هذا أنت!' },
  r_full: { en: 'You can have up to 200 friends.', ko: '친구는 200명까지 둘 수 있어요.', ja: 'フレンドは200人までです。', zh: '最多可以有200个好友。', es: 'Puedes tener hasta 200 amigos.', id: 'Maksimal 200 teman.', vi: 'Tối đa 200 bạn bè.', fr: 'Tu peux avoir jusqu\'à 200 amis.', pt: "Você pode ter até 200 amigos.", th: 'มีเพื่อนได้สูงสุด 200 คน', ar: 'الحد الأقصى 200 صديق.' },
  r_signin: { en: 'Friends need an online save. Please try again in a moment.', ko: '친구 기능은 온라인 저장이 연결돼야 쓸 수 있어요.', ja: 'フレンド機能にはオンライン保存が必要です。', zh: '好友功能需要在线存档。', es: 'Los amigos necesitan una partida en línea.', id: 'Fitur teman butuh simpanan online.', vi: 'Tính năng bạn bè cần lưu trực tuyến.', fr: 'Les amis nécessitent une sauvegarde en ligne. Réessaie dans un moment.', pt: "Amigos precisam de progresso salvo online. Tente de novo daqui a pouco.", th: 'ระบบเพื่อนต้องใช้การบันทึกออนไลน์ โปรดลองใหม่อีกสักครู่', ar: 'تحتاج ميزة الأصدقاء إلى حفظ عبر الإنترنت.' },
  e_network: { en: 'Couldn’t reach the server. Try again in a moment.', ko: '서버에 연결하지 못했어요. 잠시 후 다시 해 주세요.', ja: 'サーバーにつながりませんでした。少ししてからもう一度。', zh: '无法连接服务器，请稍后再试。', es: 'No se pudo conectar. Inténtalo en un momento.', id: 'Tidak bisa terhubung ke server. Coba lagi nanti.', vi: 'Không kết nối được máy chủ. Thử lại sau nhé.', fr: 'Impossible de joindre le serveur. Réessaie dans un moment.', pt: "Não foi possível acessar o servidor. Tente de novo daqui a pouco.", th: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ โปรดลองใหม่อีกสักครู่', ar: 'تعذّر الاتصال بالخادم. حاول بعد قليل.' },
  e_rate: { en: 'Slow down a little!', ko: '조금 천천히 보내 주세요!', ja: '少しゆっくり送ってください！', zh: '发慢一点哦！', es: '¡Más despacio!', id: 'Pelan-pelan ya!', vi: 'Gửi chậm lại chút nhé!', fr: 'Doucement, ralentis un peu !', pt: "Vá com calma!", th: 'ช้าลงหน่อยนะ!', ar: 'تمهّل قليلًا!' },
  e_notfriend: { en: "You're not friends anymore.", ko: '이제 친구가 아니에요.', ja: 'もうフレンドではありません。', zh: '你们已经不是好友了。', es: 'Ya no son amigos.', id: 'Kalian sudah tidak berteman.', vi: 'Hai bạn không còn là bạn bè.', fr: 'Vous n\'êtes plus amis.', pt: "Vocês não são mais amigos.", th: 'คุณไม่ได้เป็นเพื่อนกันแล้ว', ar: 'لم تعودا صديقين.' },
  e_nofriends: { en: 'Add a friend first.', ko: '먼저 친구를 추가해 주세요.', ja: '先にフレンドを追加してください。', zh: '请先添加好友。', es: 'Primero añade un amigo.', id: 'Tambah teman dulu.', vi: 'Hãy thêm bạn trước.', fr: 'Ajoute d\'abord un ami.', pt: "Adicione como amigo primeiro.", th: 'เพิ่มเพื่อนก่อน', ar: 'أضف صديقًا أولًا.' },
  e_chat: { en: "You can't send chat right now (only players signed in with Google can chat).", ko: '지금은 채팅을 보낼 수 없어요 (구글로 로그인한 플레이어만 채팅할 수 있어요).', ja: '今はチャットを送れません（Googleでログインしたプレイヤーのみ）。', zh: '现在无法发送消息（只有用 Google 登录的玩家可以聊天）。', es: 'Ahora no puedes enviar mensajes (solo jugadores con Google).', id: 'Kamu belum bisa mengirim obrolan (hanya pemain yang masuk dengan Google).', vi: 'Hiện bạn chưa gửi được tin nhắn (chỉ người chơi đăng nhập Google).', fr: 'Tu ne peux pas chatter pour l\'instant (seuls les joueurs connectés avec Google peuvent chatter).', pt: "Você não pode enviar mensagens agora (só quem entrou com Google pode conversar).", th: 'ตอนนี้ส่งแชทไม่ได้ (เฉพาะผู้เล่นที่เข้าสู่ระบบด้วย Google เท่านั้นที่แชทได้)', ar: 'لا يمكنك إرسال الدردشة الآن (فقط لمن سجّل الدخول بحساب Google).' },
  e_missing: { en: 'Friends are being set up. Please come back soon!', ko: '친구 기능을 준비하고 있어요. 조금만 기다려 주세요!', ja: 'フレンド機能を準備中です。', zh: '好友功能准备中。', es: 'Estamos preparando los amigos.', id: 'Fitur teman sedang disiapkan.', vi: 'Tính năng bạn bè đang được chuẩn bị.', fr: 'Les amis sont en cours de mise en place. Reviens bientôt !', pt: "Os amigos estão sendo preparados. Volte em breve!", th: 'ระบบเพื่อนกำลังเตรียมพร้อม แวะมาใหม่เร็วๆ นี้นะ!', ar: 'نجهّز ميزة الأصدقاء.' },
};
const T = (k, v) => fmt(L(FRIEND_TEXT[k]), v);
// "12 m to your right" from whereIs() (core/friends.js).
export const whereText = (at) => T('w_' + at.dir, { m: at.m });

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// The phone's status bar: the time on this device, signal and battery.
function statusBar() {
  const d = new Date();
  const bar = el('div', 'ph-status');
  bar.setAttribute('aria-hidden', 'true');
  bar.append(el('span', 'ph-time', `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`), el('i', 'ph-notch'), el('span', 'ph-icons', '📶 🔋'));
  return bar;
}
// The panel's name on top, like a messenger app's: 모두톡 MODUTALK (the
// same in every language: it is the app's name).
function brand() {
  const b = el('strong', 'wallet-title fr-brand', '모두톡 ');
  b.append(el('small', null, 'MODUTALK'));
  return b;
}
// A gap this long between two messages gets a time line in between, like a
// phone; a run of messages from one person closer than RUN_MS sits together
// (only the first shows the face and name, only the last the time).
const GAP_MS = 15 * 60e3, RUN_MS = 3 * 60e3;

function clock(iso, now = Date.now()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return now - d.getTime() < 20 * 3600e3 && new Date(now).getDate() === d.getDate() ? hm : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}

export class FriendsUI {
  // app: { store() → backend or null, inbox() → Inbox or null, me() → my uid,
  //        friends() → current list, refresh() → reload the list, toast(s),
  //        clean(text) → filtered text, isBlocked(uid, name), onRead(),
  //        locate(name) → { id, m, dir } when they are around me, or null; ping(id),
  //        myFace() → a FACES key, ME, null (not picked) or undefined (the server can't keep one yet),
  //        setFace(key), myLook() → what I wear, portrait(look) → Promise of a data: URL or null,
  //        myStatus() → my status message or null (undefined: the server can't keep one yet), setStatus(text),
  //        cleared() → { key: last deleted message id }, clearChat(key) → delete a chat from my screen }
  constructor(root, app) {
    this.root = root;
    this.app = app;
    root.classList.add('phone-look');
    this.view = null; // null = the list; otherwise a conversation key
    this.loaded = new Set(); // conversations whose history we fetched
    this.picking = false; // the face picker is open (under my profile row)
    this.pics = new Map(); // drawn character heads: JSON of a look → data: URL
    this.photos = new Map(); // album picture key → its address (a promise)
    this.tab = 'friends'; // MODUTALK's tabs along the bottom: 'friends' or 'chats'
    this.editing = false; // the Chats tab's Edit (a Delete on each chat)
    this.statusOpen = false; // writing my status message
    this.addOpen = false; // the 👤＋ screen (adding a friend)
    this.onlineMenu = false; // choosing whether friends see me online
    this.pick = null; // picking friends for a group room: { key (null = a new room), name, uids: Set }
    this.menu = null; // a room's ☰ side menu: null, 'open', 'rename' or 'report'
    // While I type in the list (status message, room name), a refresh waits
    // until I'm done: drawing the list again would wipe what I'm writing
    // (on phones the keyboard opening alone set one off).
    // The game dimmed behind the full-height phone (computers; on a phone
    // the panel covers the screen anyway). A tap on it closes MODUTALK.
    this.dim = el('div', 'fr-backdrop');
    this.dim.hidden = true;
    this.dim.onclick = () => this.close();
    root.before(this.dim);
    root.addEventListener('focusout', () => {
      if (!this._stale) return;
      setTimeout(() => { if (this._stale && this.open && !this.typing()) { this._stale = false; this.render(); } }, 400);
    });
  }
  typing() {
    const a = document.activeElement;
    return !!a && a.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes(a.type) && this.root.contains(a) && !a.closest('.fr-send');
  }
  get open() { return !this.root.hidden; }
  close() { this.onlineMenu = false; this.root.hidden = true; this.dim.hidden = true; this.view = null; this.picking = false; this.editing = false; this.statusOpen = false; this.pick = null; this.menu = null; }

  show(key = null) {
    this.root.hidden = false;
    this.dim.hidden = false;
    this.view = key;
    this.pick = null;
    this.menu = null;
    this.addOpen = false;
    this.render();
    if (key) this._load(key);
    else this.app.refresh();
    this.app.askOnline?.();
  }

  async _load(key) {
    const st = this.app.store(), inbox = this.app.inbox();
    if (!st || !inbox) return;
    if (!this.loaded.has(key)) {
      const h = await st.history(key);
      if (Array.isArray(h)) { inbox.add(h); this.loaded.add(key); }
    }
    if (this.view === key) { this.app.onRead(key); this.render(); }
  }

  // Called by the game when something changed (new message, list changed).
  update() {
    if (!this.open) return;
    if (this.view && !this.pick) this.app.onRead(this.view);
    if (this.typing()) { this._stale = true; return; }
    this.render();
  }

  // A face in a span: the emoji, or for ME the character's head once drawn
  // (game/face-portrait.js; the emoji stands in until then).
  faceEl(cls, face, look) {
    const span = el('span', cls, faceOf(face));
    const put = (url) => {
      if (!url) return;
      const img = el('img');
      img.alt = '';
      img.onerror = () => { span.classList.remove('pic'); span.textContent = faceOf(face); }; // (the picture is gone: the plain face)
      img.src = url;
      span.textContent = '';
      span.classList.add('pic');
      span.append(img);
    };
    // A print of their album (233 SQL): the picture itself.
    if (face === PHOTO) {
      if (look?.p) this.photo(look.p).then(put, () => {});
      return span;
    }
    if (face !== ME || !look || !this.app.portrait) return span;
    const key = JSON.stringify(look);
    if (this.pics.has(key)) put(this.pics.get(key));
    else {
      span.classList.add('drawing');
      this.app.portrait(look).then((url) => {
        span.classList.remove('drawing');
        if (!url) return;
        this.pics.set(key, url);
        put(url);
      }).catch(() => span.classList.remove('drawing'));
    }
    return span;
  }
  // Where an album picture '<owner>/<file>' is (game/camera.js), asked once.
  photo(key) {
    if (!this.photos.has(key)) this.photos.set(key, Promise.resolve(this.app.photoSrc?.(key)).catch(() => null));
    return this.photos.get(key);
  }
  friendFace(cls, uid) {
    const l = this.app.friends();
    const f = [...l.friends, ...l.incoming].find((x) => x.uid === uid)
      || (this.app.rooms?.() || []).flatMap((g) => g.members).find((x) => x.uid === uid); // (in a room: maybe not my friend)
    return this.faceEl(cls, f?.face, f?.look);
  }
  room(key) { return (this.app.rooms?.() || []).find((g) => g.key === key) || null; }
  // A room's picture: up to four faces of the others in it, in a 2×2 grid.
  roomFace(cls, g) {
    const box = el('span', cls + ' fr-room-face');
    const me = this.app.me();
    const others = g.members.filter((m) => m.uid !== me).slice(0, 4);
    for (const m of others) box.append(this.faceEl('fr-mini', m.face, m.look));
    box.dataset.n = String(others.length);
    return box;
  }

  // My profile at the top of the list, like a messenger: my face and name;
  // tap it to pick a face (free): my own character, or one of FACES. The
  // picker is a pastel card under a little stage that shows the choice big.
  // Hidden until the server can keep one (supabase/110_profile_faces.sql).
  profileParts() {
    const mine = this.app.myFace?.();
    if (mine === undefined) return [];
    const myLook = () => this.app.myLook?.();
    const me = this.app.myName?.() || L(FRIEND_TEXT.you);
    const row = el('button', 'fr-row fr-me' + (this.picking ? ' open' : ''));
    const text = el('span', 'fr-text');
    text.append(el('b', 'fr-name', me), el('small', 'fr-last', t('friends.faceHint')));
    const myPhoto = this.app.myPhoto?.(), mineLook = () => (mine === PHOTO ? (myPhoto ? { p: myPhoto } : null) : myLook());
    row.append(this.faceEl('fr-avatar', mine, mineLook()), text);
    row.onclick = () => { this.picking = !this.picking; this.statusOpen = false; this.render(); };
    const out = [row];
    // My status message (112 SQL): a pill on the right; tap it to write one.
    const status = this.app.myStatus?.();
    if (status !== undefined) {
      const pill = el('button', 'fr-status-pill mine' + (status ? '' : ' empty'), status || t('friends.statusAdd'));
      pill.type = 'button';
      pill.onclick = (e) => { e.stopPropagation(); this.statusOpen = !this.statusOpen; this.picking = false; this.render(); };
      row.append(pill);
      if (this.statusOpen) out.push(this.statusForm(status));
    } else row.append(el('span', 'fr-edit', '✏️'));
    if (!this.picking) return out;
    const sheet = el('div', 'fr-faces');
    const stage = el('div', 'fr-stage');
    stage.setAttribute('aria-hidden', 'true');
    stage.append(el('i', 'fr-spark a', '✨'), el('i', 'fr-spark b', '✨'), this.faceEl('fr-stage-face', mine, mineLook()), el('b', 'fr-stage-name', me));
    sheet.append(stage, el('b', 'fr-faces-title', t('friends.myFace')), el('small', 'fr-last', t('friends.faceNote')));
    const grid = el('div', 'fr-face-grid');
    const pick = (k, b) => {
      b.type = 'button';
      b.setAttribute('aria-pressed', String(k === mine));
      b.onclick = () => this.app.setFace(k);
      grid.append(b);
    };
    if (myLook()) {
      const b = el('button', 'fr-face-pick fr-face-me' + (mine === ME ? ' on' : ''));
      b.append(this.faceEl('fr-me-pic', ME, myLook()), el('span', null, t('friends.faceMe')));
      pick(ME, b);
    }
    // 📷 A print of my album as my face (233 SQL; Yozi 2026-12-25).
    if (this.app.pickFacePhoto) {
      const b = el('button', 'fr-face-pick fr-face-me fr-face-photo' + (mine === PHOTO ? ' on' : ''));
      b.append(mine === PHOTO && myPhoto ? this.faceEl('fr-me-pic', PHOTO, { p: myPhoto }) : el('span', 'fr-me-pic', '📷'), el('span', null, t('cam.album')));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(mine === PHOTO));
      b.onclick = () => this.app.pickFacePhoto();
      grid.append(b);
    }
    for (const [k, emoji] of Object.entries(FACES)) pick(k, el('button', 'fr-face-pick' + (k === mine ? ' on' : ''), emoji));
    const done = el('button', 'chip primary fr-face-done', t('friends.faceDone'));
    done.type = 'button';
    done.onclick = () => { this.picking = false; this.render(); };
    sheet.append(grid, done);
    return [...out, sheet];
  }

  // Writing my status message: up to STATUS_MAX characters, word-filtered.
  statusForm(now) {
    const form = el('form', 'fr-status-form');
    const inp = el('input');
    inp.value = now || '';
    inp.placeholder = t('friends.statusPh');
    inp.maxLength = STATUS_MAX * 2; // (counted in characters below: emoji are two units)
    inp.autocomplete = 'off';
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.isComposing) e.preventDefault(); e.stopPropagation(); });
    const n = el('small', 'fr-status-n');
    const count = () => {
      const c = [...inp.value];
      if (c.length > STATUS_MAX) inp.value = c.slice(0, STATUS_MAX).join('');
      n.textContent = `${[...inp.value].length}/${STATUS_MAX}`;
    };
    inp.addEventListener('input', count);
    count();
    const save = el('button', 'chip primary', t('friends.save'));
    save.type = 'submit';
    form.append(inp, n, save);
    form.onsubmit = async (e) => {
      e.preventDefault();
      this.statusOpen = false;
      await this.app.setStatus(this.app.clean(inp.value));
    };
    setTimeout(() => inp.focus(), 0);
    return form;
  }

  nameOf(key) {
    if (key === ALL) return L(FRIEND_TEXT.allFriends);
    if (isRoom(key)) return this.room(key)?.name || '?';
    return this.app.friends().friends.find((f) => f.uid === key)?.name || '?';
  }

  render() {
    this._stale = false;
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', 'Close');
    x.onclick = () => this.close();
    const st = this.app.store();
    if (!st || st.missing) {
      const parts = [x, brand(), el('p', 'board-empty', L(st ? FRIEND_TEXT.missing : FRIEND_TEXT.noAccount))];
      // What the server said, so a setup problem can be told apart.
      if (st?.lastError) parts.push(el('p', 'fine', st.lastError));
      this.root.replaceChildren(statusBar(), ...parts);
      // Ask again: it may have been set up since.
      if (st && !this._retrying) { this._retrying = true; setTimeout(() => { this._retrying = false; if (this.open) this.app.refresh(); }, 5000); }
      return;
    }
    if (this.pick) this.renderPick(x, st);
    else if (this.addOpen && !this.view) this.renderAdd(x, st);
    else if (this.view) this.renderChat(x, this.view);
    else this.renderList(x, st);
    this.root.prepend(statusBar());
    this.root.classList.toggle('in-chat', !!this.view && !this.pick && !this.addOpen);
    this.root.classList.toggle('picking', !this.view && this.picking);
  }

  // MODUTALK, like a phone messenger: the Friends tab (my profile, requests,
  // friends with their status messages, adding one) and the Chats tab (each
  // chat with its newest line and unread count; Edit deletes a chat from my
  // screen only), switched with the tabs along the bottom.
  renderList(x, st) {
    const top = el('div', 'fr-top');
    top.append(brand());
    // My online status, between the title and 👤＋ (Yozi 12-08): tap to
    // choose online, away or not shown (068 SQL; not there until the server can tell).
    const shown = this.app.onlineShown?.();
    let menu = null;
    if (shown != null) {
      const mine = !shown ? 'off' : this.app.awayChosen?.() ? 'away' : 'on';
      const LOOK = { on: ['🟢', 'friends.online'], away: ['🟡', 'friends.away'], off: ['⚪', 'friends.hiddenShort'] };
      const pill = el('button', 'fr-online-pill ' + mine, LOOK[mine][0] + ' ' + t(LOOK[mine][1]) + ' ▾');
      pill.type = 'button';
      pill.setAttribute('aria-expanded', String(!!this.onlineMenu));
      pill.title = t('friends.onlineTitle');
      pill.onclick = () => { this.onlineMenu = !this.onlineMenu; this.render(); };
      top.append(pill);
      if (this.onlineMenu) {
        menu = el('div', 'fr-online-menu');
        menu.append(el('b', null, t('friends.onlineTitle')));
        for (const v of ['on', 'away', 'off']) {
          const opt = el('button', 'fr-online-opt' + (v === mine ? ' on' : ''), LOOK[v][0] + ' ' + t(LOOK[v][1]));
          opt.type = 'button';
          opt.dataset.state = v;
          opt.setAttribute('aria-pressed', String(v === mine));
          opt.onclick = () => { this.onlineMenu = false; this.app.setOnlineState(v); };
          menu.append(opt);
        }
        menu.append(el('p', 'fine', t('friends.statusNote')));
      }
    }
    if (this.tab !== 'chats') {
      const add = el('button', 'fr-add-btn', '👤＋');
      add.type = 'button';
      add.title = t('friends.addTitle');
      add.setAttribute('aria-label', t('friends.addTitle'));
      add.onclick = () => { this.addOpen = true; this.picking = false; this.statusOpen = false; this.render(); };
      top.append(add);
    }
    const parts = [x, top];
    if (menu) parts.push(menu);
    if (!st.shared) parts.push(el('p', 'fine board-warn', L(FRIEND_TEXT.local)));
    if (this.tab === 'chats') parts.push(...this.chatsTab());
    else parts.push(...this.friendsTab(st));
    parts.push(this.tabBar());
    this.root.replaceChildren(...parts);
  }

  tabBar() {
    const bar = el('div', 'fr-tabs');
    const unread = this.app.inbox()?.totalUnread?.() || 0;
    for (const [k, icon, label] of [['friends', '👤', t('friends.tabFriends')], ['chats', '💬', t('friends.tabChats')]]) {
      const b = el('button', 'fr-tab' + (this.tab === k ? ' on' : ''));
      b.type = 'button';
      b.dataset.tab = k;
      b.append(el('b', null, icon), el('span', null, label));
      if (k === 'chats' && unread) b.append(el('i', 'fr-unread', String(unread > 99 ? '99+' : unread)));
      b.onclick = () => { this.tab = k; this.editing = false; this.picking = false; this.statusOpen = false; this.render(); this.root.scrollTop = 0; };
      bar.append(b);
    }
    return bar;
  }

  dotFor(uid) {
    if (this.app.onlineShown?.() == null) return null; // the server can't tell yet (068 SQL)
    const st2 = this.app.online?.()?.has(uid) ? 'on' : this.app.away?.()?.has(uid) ? 'away' : 'off';
    const d = el('i', 'fr-dot fr-' + st2);
    d.title = st2 === 'off' ? '' : t(st2 === 'on' ? 'friends.online' : 'friends.away');
    return d;
  }

  friendsTab(st) {
    const list = this.app.friends();
    const parts = [...this.profileParts()];
    if (list.incoming.length) {
      parts.push(el('div', 'fr-section', L(FRIEND_TEXT.requests)));
      for (const f of list.incoming) {
        const row = el('div', 'fr-row fr-request');
        const ok = el('button', 'chip primary', L(FRIEND_TEXT.accept));
        ok.onclick = async () => { const r = await st.accept(f.uid); this._result(r, f.name); };
        const no = el('button', 'chip', L(FRIEND_TEXT.decline));
        no.onclick = async () => { await st.remove(f.uid); this.app.refresh(); };
        // Who is it? If they're around me, say where (and they can be found).
        const at = this.app.locate(f.name);
        const text = el('span', 'fr-text');
        text.append(el('b', 'fr-name', f.name), el('small', 'fr-last fr-where' + (at ? ' here' : ''), at ? '📍 ' + whereText(at) : L(FRIEND_TEXT.w_away)));
        row.append(this.faceEl('fr-avatar', f.face, f.look), text);
        if (at) {
          const find = el('button', 'chip', '👀 ' + L(FRIEND_TEXT.find));
          find.onclick = () => {
            const now = this.app.locate(f.name);
            if (!now) { this.app.toast(T('findGone', { name: f.name })); this.render(); return; }
            this.close();
            this.app.ping(now.id);
            this.app.toast('📍 ' + f.name + ' · ' + whereText(now));
          };
          row.append(find);
        }
        row.append(ok, no);
        parts.push(row);
      }
    }
    // Friends: online first, then by name; tap one to talk.
    const online = this.app.online?.() || new Set(), away = this.app.away?.() || new Set();
    const rank = (f) => (online.has(f.uid) ? 0 : away.has(f.uid) ? 1 : 2);
    const friends = [...list.friends].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    if (friends.length) parts.push(el('div', 'fr-section', t('friends.friendsN', { n: friends.length })));
    const box = el('div', 'fr-list');
    for (const f of friends) {
      const row = el('button', 'fr-row fr-conv');
      const name = el('b', 'fr-name', f.name);
      const d = this.dotFor(f.uid);
      if (d) name.append(d);
      const text = el('span', 'fr-text');
      text.append(name);
      row.append(this.faceEl('fr-avatar', f.face, f.look), text);
      if (f.status) row.append(el('span', 'fr-status-pill', this.app.clean(f.status)));
      row.onclick = () => this.show(f.uid);
      box.append(row);
    }
    parts.push(box);
    if (!friends.length) parts.push(el('p', 'board-empty', L(FRIEND_TEXT.noFriends)));

    for (const f of list.outgoing) {
      const row = el('div', 'fr-row fr-out');
      const c = el('button', 'chip', L(FRIEND_TEXT.cancel));
      c.onclick = async () => { await st.remove(f.uid); this.app.refresh(); };
      row.append(el('small', 'fr-wait', '⏳ ' + T('waiting', { name: f.name })), c);
      parts.push(row);
    }

    return parts;
  }

  // 👤＋ next to the title opens this screen (Yozi 12-08): adding a friend
  // by name and how it works.
  renderAdd(x, st) {
    const head = el('div', 'fr-pick-head');
    const back = el('button', 'fr-back', '‹');
    back.setAttribute('aria-label', L(FRIEND_TEXT.back));
    back.onclick = () => { this.addOpen = false; this.render(); };
    head.append(back, el('strong', 'fr-title', t('friends.addTitle')));
    const form = el('form', 'fr-add');
    const inp = el('input');
    inp.placeholder = L(FRIEND_TEXT.addPh);
    inp.maxLength = 16;
    inp.autocomplete = 'off';
    const go = el('button', 'chip primary', L(FRIEND_TEXT.add));
    go.type = 'submit';
    form.append(inp, go);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const name = inp.value.trim();
      if (!name) return;
      inp.value = '';
      this._result(await st.add(name), name);
    };
    const parts = [x, head, el('div', 'fr-section', L(FRIEND_TEXT.addFriend)), form, el('p', 'fine', t('friends.addNote'))];
    parts.push(el('p', 'fine fr-keep', '🔒 ' + L(FRIEND_TEXT.keepNote)));
    this.root.replaceChildren(...parts);
    setTimeout(() => { if (!this.app.friends().friends.length) form.querySelector('input')?.focus(); }, 0);
  }

  // The chats I have, newest first: All friends, then each friend I've
  // talked with, leaving out the ones I deleted (until a newer message).
  chatList() {
    const inbox = this.app.inbox(), list = this.app.friends(), cut = this.app.cleared?.() || {};
    const live = (key) => {
      const last = inbox?.last(key);
      return last && !(cut[key] != null && cmpId(last.id, cut[key]) <= 0) ? last : null;
    };
    // ("All friends" is gone: group rooms instead, 113 SQL. Yozi 12-08)
    const convs = [...(this.app.rooms?.() || []).map((g) => ({ key: g.key, name: g.name, room: g })),
      ...list.friends.map((f) => ({ key: f.uid, name: f.name, face: f.face, look: f.look }))]
      .map((c) => ({ ...c, last: live(c.key) }))
      .filter((c) => c.last || c.room);
    const at = (c) => Date.parse(c.last?.at || c.room?.at || 0) || 0;
    return convs.sort((a, b) => at(b) - at(a));
  }

  chatsTab() {
    const inbox = this.app.inbox();
    const parts = [];
    const chats = this.chatList();
    const tools = el('div', 'fr-chat-tools');
    if (chats.length) {
      const edit = el('button', 'fr-edit-chats', this.editing ? t('friends.faceDone') : t('friends.edit'));
      edit.type = 'button';
      edit.onclick = () => { this.editing = !this.editing; this.render(); };
      tools.append(edit);
    }
    // ＋ a group room (once the server keeps rooms, 113 SQL).
    if (this.app.rooms?.() && !this.editing) {
      const plus = el('button', 'fr-new-room', '＋');
      plus.type = 'button';
      plus.title = t('friends.newRoom');
      plus.setAttribute('aria-label', t('friends.newRoom'));
      plus.onclick = () => { this.pick = { key: null, name: '', uids: new Set() }; this.render(); };
      tools.append(plus);
    }
    // 📒 My album, from the phone too (Yozi 2026-12-25).
    if (this.app.openAlbum && !this.editing) {
      const album = el('button', 'fr-album', '📒');
      album.type = 'button';
      album.title = t('cam.album');
      album.setAttribute('aria-label', t('cam.album'));
      album.onclick = () => this.app.openAlbum();
      tools.append(album);
    }
    if (tools.childElementCount) parts.push(tools);
    const box = el('div', 'fr-list');
    for (const c of chats) {
      const row = el('div', 'fr-row fr-room');
      row.setAttribute('role', 'button');
      row.tabIndex = 0;
      const n = inbox?.unread(c.key) || 0;
      const text = el('span', 'fr-text');
      const name = el('b', 'fr-name', c.name);
      if (c.room) name.append(el('small', 'fr-count', String(c.room.members.length)));
      const d = !c.room && this.dotFor(c.key);
      if (d) name.append(d);
      const last = c.last;
      const preview = !last ? '' : last.sys ? this.sysText(last) : (last.from === this.app.me() ? L(FRIEND_TEXT.you) : c.room ? last.name : '') + (last.from === this.app.me() || c.room ? ': ' : '') + this.app.clean(last.body);
      text.append(name, el('small', 'fr-last', preview));
      row.append(c.icon ? el('span', 'fr-avatar', c.icon) : c.room ? this.roomFace('fr-avatar', c.room) : this.faceEl('fr-avatar', c.face, c.look), text);
      if (this.editing && last) {
        const del = el('button', 'fr-del', t('friends.delete'));
        del.type = 'button';
        del.onclick = (e) => {
          e.stopPropagation();
          if (!confirm(t('friends.deleteAsk', { name: c.name }))) return;
          this.app.clearChat(c.key);
          this.render();
        };
        row.append(del);
      } else {
        const side = el('span', 'fr-side');
        side.append(el('small', 'fr-time', last ? clock(last.at) : c.room ? clock(c.room.at) : ''));
        if (n) side.append(el('b', 'fr-unread', String(n > 99 ? '99+' : n)));
        row.append(side);
        row.onclick = () => this.show(c.key);
        row.onkeydown = (e) => { if (e.key === 'Enter') this.show(c.key); };
      }
      box.append(row);
    }
    parts.push(box);
    if (!chats.length) parts.push(el('p', 'board-empty', t('friends.noChats')));
    else if (this.editing) parts.push(el('p', 'fine', t('friends.deleteNote')));
    return parts;
  }

  _result(r, name) {
    const msg = { friends: 'r_friends', requested: 'r_requested', notfound: 'r_notfound', self: 'r_self', full: 'r_full', signin: 'r_signin', missing: 'e_missing' }[r] || (r === 'none' ? null : 'e_network');
    if (msg) this.app.toast(T(msg, { name }));
    this.app.refresh();
  }

  renderChat(x, key) {
    const st = this.app.store(), inbox = this.app.inbox();
    const head = el('div', 'fr-head');
    const back = el('button', 'fr-back', '‹');
    back.setAttribute('aria-label', L(FRIEND_TEXT.back));
    back.onclick = () => this.show(null);
    const who = el('div', 'fr-who');
    const title = el('strong', 'fr-title', this.nameOf(key));
    who.append(title);
    if (key !== ALL && this.app.onlineShown?.() != null) {
      const on = this.app.online?.()?.has(key), away = this.app.away?.()?.has(key);
      if (on || away) who.append(el('small', 'fr-status', (on ? '🟢 ' : '🟡 ') + t(on ? 'friends.online' : 'friends.away')));
    }
    head.append(back, who);
    const g = isRoom(key) ? this.room(key) : null;
    if (g) {
      title.append(el('small', 'fr-count', String(g.members.length)));
      const menu = el('button', 'fr-menu-btn', '☰');
      menu.type = 'button';
      menu.setAttribute('aria-label', t('friends.menu'));
      menu.onclick = () => { this.menu = this.menu ? null : 'open'; this.render(); };
      head.append(menu);
    } else if (key !== ALL) {
      const acts = el('div', 'fr-acts');
      // 🚩 Report: operators see a copy of this chat (supabase/111_player_reports.sql).
      const rep = el('button', 'chip fr-report', '🚩 ' + t('friends.report'));
      rep.onclick = async () => {
        const name = this.nameOf(key);
        if (!confirm(t('friends.reportAsk', { name }))) return;
        const r = await st.report?.(key);
        this.app.toast(r === 'ok' ? t('friends.reported', { name }) : r === 'rate' ? T('e_rate') : this.errorText(r));
      };
      const rm = el('button', 'chip fr-remove', L(FRIEND_TEXT.unfriend));
      rm.onclick = async () => {
        const name = this.nameOf(key);
        if (!confirm(T('unfriendAsk', { name }))) return;
        await st.remove(key);
        this.app.refresh();
        this.show(null);
      };
      acts.append(rep, rm);
      head.append(acts);
    }
    const msgs = el('div', 'fr-msgs');
    const list = inbox?.messages(key) || [];
    if (!this.loaded.has(key) && !list.length) msgs.append(el('p', 'board-empty', L(FRIEND_TEXT.loading)));
    else if (!list.length) msgs.append(el('p', 'board-empty', L(FRIEND_TEXT.noMessages)));
    const me = this.app.me();
    const cut = (this.app.cleared?.() || {})[key];
    const shown = list.filter((m) => (cut == null || cmpId(m.id, cut) > 0) && (m.from === me || !this.app.isBlocked(m.from, m.name)));
    const ms = (m) => Date.parse(m?.at) || 0;
    shown.forEach((m, i) => {
      // A grey notice in the middle: someone joined, left or renamed the room.
      if (m.sys) { msgs.append(el('div', 'fr-sys', this.sysText(m))); return; }
      const mine = m.from === me, prev = shown[i - 1]?.sys ? null : shown[i - 1], next = shown[i + 1]?.sys ? null : shown[i + 1];
      const gap = !shown[i - 1] || ms(m) - ms(shown[i - 1]) >= GAP_MS;
      if (gap) msgs.append(el('div', 'fr-day', clock(m.at)));
      const first = gap || !prev || prev.from !== m.from || ms(m) - ms(prev) >= RUN_MS;
      const last = !next || next.from !== m.from || ms(next) - ms(m) >= RUN_MS;
      // Theirs: face and name on the first of a run; the time sits beside
      // the last bubble, outside it (mine on its left, theirs on its right).
      const line = el('div', 'fr-line' + (mine ? ' mine' : '') + (first ? ' first' : ''));
      const col = el('div', 'fr-col');
      if (!mine) {
        line.append(first ? this.friendFace('fr-face', m.from) : el('span', 'fr-face none'));
        if (first) col.append(el('b', 'fr-from', m.name || this.nameOf(key)));
      }
      const pair = el('div', 'fr-pair');
      const bubble = el('div', 'fr-msg' + (mine ? ' mine' : '') + (first ? ' first' : ''));
      const shot = photoOf(m.body);
      if (shot) {
        // A photo sent here: the picture; a tap shows it big.
        bubble.classList.add('fr-photo');
        const img = el('img');
        img.alt = '📷';
        img.onerror = () => { img.remove(); bubble.append(el('span', 'fr-body', '📷')); };
        this.photo(shot).then((url) => { if (url) img.src = url; else img.onerror(); });
        bubble.append(img);
        if (this.app.viewPhoto) { bubble.setAttribute('role', 'button'); bubble.onclick = () => this.app.viewPhoto(shot); }
      } else bubble.append(el('span', 'fr-body', this.app.clean(m.body)));
      pair.append(bubble);
      if (last) pair.append(el('small', 'fr-at', clock(m.at)));
      col.append(pair);
      line.append(col);
      const b = line;
      msgs.append(b);
    });
    // The newest bubble slides in when it arrived while this chat was open.
    if (this._seen?.key === key && shown.length > this._seen.n) msgs.lastElementChild?.classList.add('pop');
    this._seen = { key, n: shown.length };
    const form = el('form', 'fr-send');
    const inp = el('input');
    inp.placeholder = L(FRIEND_TEXT.ph);
    inp.maxLength = MAX_BODY;
    inp.autocomplete = 'off';
    inp.setAttribute('enterkeyhint', 'send');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.isComposing) e.preventDefault(); e.stopPropagation(); });
    const go = el('button', 'fr-go', '↑');
    go.setAttribute('aria-label', L(FRIEND_TEXT.send));
    go.type = 'submit';
    // 📷 A print of my album into this talk (to one friend: a copy lands in their album).
    if (this.app.sendPhoto && key !== ALL && !isRoom(key)) {
      const cam = el('button', 'fr-cam', '📷');
      cam.type = 'button';
      cam.title = t('cam.album');
      cam.setAttribute('aria-label', t('cam.album'));
      cam.onclick = () => this.app.sendPhoto(key);
      form.append(cam);
    }
    form.append(inp, go);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = inp.value;
      if (!text.trim()) return;
      inp.value = '';
      this._draft = null; // (sent: a re-render must not put it back)
      await this.app.send(key, text);
      inp.focus();
    };
    // "All friends" takes no new messages now (113 SQL): a note instead of the input.
    const readOnly = key === ALL && !!this.app.rooms?.();
    const bottom = readOnly ? el('p', 'fine fr-readonly', t('friends.readOnlyNote')) : form;
    const hadFocus = !!document.activeElement?.closest?.('#' + this.root.id + ' .fr-send');
    this.root.replaceChildren(x, head, msgs, bottom);
    if (g && this.menu) this.root.append(this.roomMenu(g));
    msgs.scrollTop = msgs.scrollHeight;
    if (readOnly) return;
    // Keep what was being typed when a new message re-renders the view.
    if (this._draft?.key === key) { inp.value = this._draft.text; }
    if (hadFocus) inp.focus({ preventScroll: true }); // (a new message must not close the phone's keyboard)
    inp.addEventListener('input', () => { this._draft = { key, text: inp.value }; });
    form.addEventListener('submit', () => { this._draft = null; });
  }

  errorText(code) {
    const room = { name: 'friends.e_name', few: 'friends.e_few', many: 'friends.e_many', rooms: 'friends.e_rooms', notmember: 'friends.e_notmember', closed: 'friends.e_closed' }[code];
    if (room) return t(room, { n: GROUP_MAX });
    return T({ rate: 'e_rate', notfriend: 'e_notfriend', nofriends: 'e_nofriends', missing: 'e_missing', chat: 'e_chat' }[code] || 'e_network');
  }

  // A grey notice's words: 'create' | 'invite' | 'leave' | 'rename'.
  sysText(m) {
    const name = m.from === this.app.me() ? L(FRIEND_TEXT.you) : m.name || '?';
    return t('friends.sys_' + m.sys, { name, who: this.app.clean(m.body || '') });
  }

  // Picking friends for a group room: a new one (a name, then friends) or
  // more people for one I'm in. Up to GROUP_MAX people with me.
  renderPick(x, st) {
    const p = this.pick;
    const g = p.key ? this.room(p.key) : null;
    if (p.key && !g) { this.pick = null; this.render(); return; }
    const inRoom = new Set((g?.members || []).map((m) => m.uid));
    const room = GROUP_MAX - (g ? g.members.length : 1);
    const head = el('div', 'fr-pick-head');
    const back = el('button', 'fr-back', '‹');
    back.setAttribute('aria-label', L(FRIEND_TEXT.back));
    back.onclick = () => { this.pick = null; this.render(); };
    const title = el('strong', 'fr-title', g ? t('friends.inviteTitle') : t('friends.newRoom'));
    title.append(el('small', 'fr-count', `${p.uids.size + (g ? g.members.length : 1)}/${GROUP_MAX}`));
    const go = el('button', 'chip primary fr-make', g ? t('friends.invite') : t('friends.make'));
    go.type = 'button';
    go.disabled = !p.uids.size || (!g && !p.name.trim());
    head.append(back, title, go);
    const parts = [x, head];
    if (!g) {
      const nm = el('label', 'fr-room-name');
      const inp = el('input');
      inp.placeholder = t('friends.roomNamePh');
      inp.value = p.name;
      inp.maxLength = ROOM_NAME_MAX * 2;
      inp.autocomplete = 'off';
      const n = el('small', 'fr-status-n');
      const count = () => {
        const c = [...inp.value];
        if (c.length > ROOM_NAME_MAX) inp.value = c.slice(0, ROOM_NAME_MAX).join('');
        p.name = inp.value;
        n.textContent = `${[...inp.value].length}/${ROOM_NAME_MAX}`;
        go.disabled = !p.uids.size || !p.name.trim();
      };
      inp.addEventListener('input', count);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); e.stopPropagation(); });
      count();
      nm.append(inp, n);
      parts.push(nm);
    }
    const friends = [...this.app.friends().friends].filter((f) => !inRoom.has(f.uid)).sort((a, b) => a.name.localeCompare(b.name));
    if (p.uids.size) {
      const chips = el('div', 'fr-picked');
      for (const f of friends.filter((x2) => p.uids.has(x2.uid))) {
        const c = el('button', 'fr-pick-chip', faceOf(f.face) + ' ' + f.name + ' ✕');
        c.type = 'button';
        c.onclick = () => { p.uids.delete(f.uid); this.render(); };
        chips.append(c);
      }
      parts.push(chips);
    }
    parts.push(el('div', 'fr-section', t('friends.tabFriends')));
    const box = el('div', 'fr-list');
    for (const f of friends) {
      const on = p.uids.has(f.uid);
      const row = el('button', 'fr-row fr-conv fr-pick-row' + (on ? ' on' : ''));
      row.type = 'button';
      row.setAttribute('aria-pressed', String(on));
      const text = el('span', 'fr-text');
      text.append(el('b', 'fr-name', f.name));
      row.append(this.faceEl('fr-avatar', f.face, f.look), text, el('i', 'fr-check', on ? '✓' : ''));
      row.onclick = () => {
        if (on) p.uids.delete(f.uid);
        else if (p.uids.size >= room) { this.app.toast(t('friends.e_many', { n: GROUP_MAX })); return; }
        else p.uids.add(f.uid);
        this.render();
      };
      box.append(row);
    }
    parts.push(box);
    if (!friends.length) parts.push(el('p', 'board-empty', L(FRIEND_TEXT.noFriends)));
    parts.push(el('p', 'fine', t('friends.pickNote', { n: GROUP_MAX })));
    go.onclick = async () => {
      go.disabled = true;
      const uids = [...p.uids];
      if (g) {
        const r = await st.roomInvite(g.key, uids);
        if (await this.app.roomResult(r, g.key)) { this.pick = null; this.render(); }
        else go.disabled = false;
        return;
      }
      const r = await st.roomCreate(this.app.clean(p.name), uids);
      if (r?.key && await this.app.roomResult(r, r.key)) { this.show(r.key); return; }
      if (!r?.key) this.app.roomResult(r, null);
      go.disabled = false;
    };
    this.root.replaceChildren(...parts);
  }

  // A room's ☰: rename, invite, report someone, who is in it, leave.
  roomMenu(g) {
    const st = this.app.store();
    const side = el('div', 'fr-side-menu');
    const dim = el('div', 'fr-dim');
    dim.onclick = () => { this.menu = null; this.render(); };
    const panel = el('div', 'fr-side-panel');
    panel.append(el('b', 'fr-side-title', g.name));
    const act = (icon, label, fn, cls = '') => {
      const b = el('button', 'fr-act ' + cls, icon + ' ' + label);
      b.type = 'button';
      b.onclick = fn;
      panel.append(b);
      return b;
    };
    if (this.menu === 'rename') {
      const form = el('form', 'fr-status-form');
      const inp = el('input');
      inp.value = g.name;
      inp.maxLength = ROOM_NAME_MAX * 2;
      inp.autocomplete = 'off';
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.isComposing) e.preventDefault(); e.stopPropagation(); });
      inp.addEventListener('input', () => { const c = [...inp.value]; if (c.length > ROOM_NAME_MAX) inp.value = c.slice(0, ROOM_NAME_MAX).join(''); });
      const save = el('button', 'chip primary', t('friends.save'));
      save.type = 'submit';
      form.append(inp, save);
      form.onsubmit = async (e) => {
        e.preventDefault();
        const r = await st.roomRename(g.key, this.app.clean(inp.value));
        if (await this.app.roomResult(r, g.key)) { this.menu = 'open'; this._load(g.key); }
      };
      panel.append(form);
      setTimeout(() => inp.focus(), 0);
    } else act('✏️', t('friends.rename'), () => { this.menu = 'rename'; this.render(); }, 'fr-rename');
    act('➕', t('friends.inviteTitle'), () => { this.menu = null; this.pick = { key: g.key, name: '', uids: new Set() }; this.render(); }, 'fr-invite');
    act('🚩', t('friends.report'), () => { this.menu = this.menu === 'report' ? 'open' : 'report'; this.render(); }, 'fr-report-room');
    const me = this.app.me();
    panel.append(el('div', 'fr-section', this.menu === 'report' ? t('friends.reportWho') : t('friends.members', { n: g.members.length })));
    for (const m of g.members) {
      const row = el(this.menu === 'report' && m.uid !== me ? 'button' : 'div', 'fr-member');
      row.append(this.faceEl('fr-mini', m.face, m.look), el('span', null, m.uid === me ? m.name + ' (' + L(FRIEND_TEXT.you) + ')' : m.name));
      if (this.menu === 'report' && m.uid !== me) {
        row.type = 'button';
        row.classList.add('pick');
        row.onclick = async () => {
          if (!confirm(t('friends.reportAsk', { name: m.name }))) return;
          const r = await st.roomReport(g.key, m.uid);
          this.app.toast(r === 'ok' ? t('friends.reported', { name: m.name }) : r === 'rate' ? T('e_rate') : this.errorText(r));
          this.menu = 'open';
          this.render();
        };
      }
      panel.append(row);
    }
    const leave = el('button', 'fr-leave', t('friends.leave'));
    leave.type = 'button';
    leave.onclick = async () => {
      if (!confirm(t('friends.leaveAsk', { name: g.name }))) return;
      const r = await st.roomLeave(g.key);
      if (await this.app.roomResult(r, g.key)) this.show(null);
    };
    panel.append(leave);
    side.append(dim, panel);
    return side;
  }
}
