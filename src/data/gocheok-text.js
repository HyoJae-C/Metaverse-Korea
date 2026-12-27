// The concert in Gocheok Sky Dome (game/gocheok-concert.js): its words, in
// every language the game speaks. Downloaded with the hall, not the street.

const tr = ([en, ko, ja, zh, es, id, vi, fr, th, ar, pt]) => ({ en, ko, ja, zh, es, id, vi, fr, th, ar, pt });

export const GOCHEOK_TEXT = {
  stick: tr(['Light stick', '응원봉', 'ペンライト', '应援棒', 'Barra de luz', 'Light stick', 'Gậy cổ vũ', 'Bâton lumineux', 'แท่งไฟ', 'عصا الضوء', 'Bastão de luz']),
  hint: tr([
    'Tap the light stick as the ring closes on the button. 8 on the beat in a row sends a wave through the whole hall.',
    '버튼을 감싼 고리가 닫힐 때 응원봉을 눌러요. 박자에 8번 이어서 맞추면 공연장 전체로 파도가 퍼져요.',
    'ボタンのまわりの輪が閉じる瞬間にペンライトをタップ。8回続けて拍に合うと、会場全体にウェーブが広がるよ。',
    '在按钮外的光圈合拢时点应援棒。连续8次踩中节拍，灯海就会传遍全场。',
    'Toca la barra de luz cuando el anillo se cierre sobre el botón. 8 seguidos al ritmo lanzan una ola por todo el recinto.',
    'Ketuk light stick saat cincin menutup di tombol. 8 kali berturut-turut pas ketukan mengirim ombak ke seluruh aula.',
    'Chạm gậy cổ vũ khi vòng sáng khép vào nút. Đúng nhịp 8 lần liên tiếp sẽ tạo làn sóng khắp khán phòng.',
    'Touche le bâton quand l\'anneau se referme sur le bouton. 8 fois de suite en rythme : une vague traverse la salle.',
    'แตะแท่งไฟตอนวงแหวนหุบเข้าหาปุ่ม ตรงจังหวะ 8 ครั้งติดกันจะเกิดคลื่นแสงทั่วฮอลล์',
    'اضغط عصا الضوء عندما تنغلق الحلقة على الزر. 8 مرات متتالية على الإيقاع تطلق موجة في القاعة كلها.',
    'Toque no bastão quando o anel fechar sobre o botão. 8 seguidas no ritmo mandam uma onda por todo o salão.',
  ]),
  wave: tr(['🌊 {name} sent a wave through the hall!', '🌊 {name}님이 파도를 일으켰어요!', '🌊 {name}さんがウェーブを起こした！', '🌊 {name} 掀起了灯海！', '🌊 ¡{name} lanzó una ola!', '🌊 {name} memulai ombak!', '🌊 {name} đã tạo làn sóng!', '🌊 {name} a lancé une vague !', '🌊 {name} ปล่อยคลื่นแสงแล้ว!', '🌊 {name} أطلق موجة!', '🌊 {name} mandou uma onda!']),
  myWave: tr(['🌊 Your wave is going round the hall!', '🌊 내 파도가 공연장으로 퍼져요!', '🌊 あなたのウェーブが会場に広がる！', '🌊 你的灯海传遍全场！', '🌊 ¡Tu ola recorre el recinto!', '🌊 Ombakmu menyebar ke seluruh aula!', '🌊 Làn sóng của bạn lan khắp khán phòng!', '🌊 Ta vague traverse la salle !', '🌊 คลื่นของคุณกำลังแผ่ไปทั่วฮอลล์!', '🌊 موجتك تنتشر في القاعة!', '🌊 Sua onda está correndo o salão!']),
  seats: tr(['Choose a spot', '자리 고르기', '席を選ぶ', '选座位', 'Elegir lugar', 'Pilih tempat', 'Chọn chỗ', 'Choisir sa place', 'เลือกที่', 'اختر مكانك', 'Escolher lugar']),
  floor: tr(['Standing, by the stage', '무대 앞 스탠딩', 'ステージ前スタンディング', '舞台前站席', 'De pie, junto al escenario', 'Berdiri, dekat panggung', 'Đứng sát sân khấu', 'Debout, devant la scène', 'ยืนหน้าเวที', 'وقوف قرب المسرح', 'Em pé, perto do palco']),
  lower: tr(['Lower stand', '1층', '1階スタンド', '一层看台', 'Grada baja', 'Tribun bawah', 'Khán đài dưới', 'Gradin bas', 'อัฒจันทร์ชั้นล่าง', 'المدرج السفلي', 'Arquibancada inferior']),
  upper: tr(['Upper stand: the whole sea of lights', '위층: 불빛 바다가 한눈에', '上の階：光の海を一望', '上层：一览灯海', 'Grada alta: todo el mar de luces', 'Tribun atas: seluruh lautan cahaya', 'Khán đài trên: cả biển ánh sáng', 'Gradin haut : toute la mer de lumières', 'ชั้นบน: เห็นทะเลไฟทั้งหมด', 'المدرج العلوي: بحر الأضواء كله', 'Arquibancada superior: o mar de luzes inteiro']),
  next: tr(['🎤 Next show in {m} min. MOREIZ are rehearsing now.', '🎤 {m}분 뒤에 공연해요. 지금은 모레이즈가 리허설 중이에요.', '🎤 次の公演まで{m}分。いまMOREIZがリハーサル中。', '🎤 {m}分钟后开演。MOREIZ正在彩排。', '🎤 Próximo concierto en {m} min. MOREIZ está ensayando.', '🎤 Konser berikutnya {m} menit lagi. MOREIZ sedang gladi.', '🎤 Buổi diễn tiếp theo sau {m} phút. MOREIZ đang tổng duyệt.', '🎤 Prochain concert dans {m} min. MOREIZ répète.', '🎤 โชว์ถัดไปอีก {m} นาที ตอนนี้ MOREIZ กำลังซ้อม', '🎤 العرض التالي بعد {m} دقيقة. فرقة MOREIZ تتدرب الآن.', '🎤 Próximo show em {m} min. MOREIZ está ensaiando.']),
  soon: tr(['🎤 The show starts in {m} min. Pick a good spot!', '🎤 {m}분 뒤에 공연이 시작돼요. 좋은 자리를 골라요!', '🎤 あと{m}分で開演。いい場所を選ぼう！', '🎤 {m}分钟后开演，选个好位置吧！', '🎤 Empieza en {m} min. ¡Elige un buen lugar!', '🎤 Konser mulai {m} menit lagi. Pilih tempat terbaik!', '🎤 Còn {m} phút nữa là bắt đầu. Chọn chỗ đẹp nhé!', '🎤 Le concert commence dans {m} min. Choisis bien ta place !', '🎤 อีก {m} นาทีเริ่มแล้ว เลือกที่ดีๆ เลย!', '🎤 يبدأ العرض بعد {m} دقيقة. اختر مكانًا جيدًا!', '🎤 O show começa em {m} min. Escolha um bom lugar!']),
  call: tr(['📣 Encore! Tap together and fill the gauge for one more song.', '📣 앙코르! 다 같이 눌러서 게이지를 채우면 한 곡 더 해요.', '📣 アンコール！みんなでタップしてゲージを満たすともう1曲。', '📣 安可！大家一起点，填满能量条就再唱一首。', '📣 ¡Otra! Toquen juntos y llenen la barra para una canción más.', '📣 Encore! Ketuk bersama sampai penuh untuk satu lagu lagi.', '📣 Encore! Cùng chạm để đầy thanh và nghe thêm một bài.', '📣 Bis ! Touchez ensemble pour remplir la jauge : une chanson de plus.', '📣 อังกอร์! ช่วยกันแตะให้เกจเต็ม แล้วจะได้ฟังอีกเพลง', '📣 أغنية أخرى! اضغطوا معًا واملؤوا المؤشر.', '📣 Bis! Toquem juntos e encham a barra para mais uma música.']),
  callBtn: tr(['Encore!', '앙코르!', 'アンコール！', '安可！', '¡Otra!', 'Encore!', 'Encore!', 'Bis !', 'อังกอร์!', 'أغنية أخرى!', 'Bis!']),
  full: tr(['🎉 They\'re coming back for one more song!', '🎉 한 곡 더 하러 나와요!', '🎉 もう1曲やりに戻ってくる！', '🎉 他们回来再唱一首！', '🎉 ¡Vuelven para una canción más!', '🎉 Mereka kembali untuk satu lagu lagi!', '🎉 Họ quay lại hát thêm một bài!', '🎉 Ils reviennent pour une chanson de plus !', '🎉 พวกเขากลับมาอีกหนึ่งเพลง!', '🎉 سيعودون لأغنية أخرى!', '🎉 Eles vão voltar para mais uma música!']),
  up: tr(['Go up on stage', '무대로 올라가기', 'ステージに上がる', '上台', 'Subir al escenario', 'Naik ke panggung', 'Lên sân khấu', 'Monter sur scène', 'ขึ้นเวที', 'اصعد إلى المسرح', 'Subir ao palco']),
  asked: tr(['🎤 MOREIZ are calling you up on stage!', '🎤 모레이즈가 무대로 불러요!', '🎤 MOREIZがステージに呼んでいる！', '🎤 MOREIZ 邀请你上台！', '🎤 ¡MOREIZ te llama al escenario!', '🎤 MOREIZ memanggilmu ke panggung!', '🎤 MOREIZ mời bạn lên sân khấu!', '🎤 MOREIZ t\'appelle sur scène !', '🎤 MOREIZ เรียกคุณขึ้นเวที!', '🎤 فرقة MOREIZ تدعوك إلى المسرح!', '🎤 MOREIZ está chamando você ao palco!']),
  photo: tr(['✨ The light sticks are writing for you. Time for a photo!', '✨ 객석의 응원봉이 글씨를 만들었어요. 사진 찍기 좋은 때예요!', '✨ 客席のペンライトが文字に！写真のチャンス。', '✨ 应援棒拼出了字，快拍照吧！', '✨ Las luces escriben para ti. ¡Hora de la foto!', '✨ Light stick menulis untukmu. Saatnya foto!', '✨ Gậy cổ vũ đang xếp chữ cho bạn. Chụp ảnh thôi!', '✨ Les bâtons écrivent pour toi. C\'est le moment de la photo !', '✨ แท่งไฟแปรอักษรให้คุณแล้ว ถ่ายรูปเลย!', '✨ عصي الضوء تكتب لك. حان وقت الصورة!', '✨ Os bastões escrevem para você. Hora da foto!']),
  guest: tr(['🌟 {name} is up on stage!', '🌟 {name}님이 무대에 올랐어요!', '🌟 {name}さんがステージに！', '🌟 {name} 上台了！', '🌟 ¡{name} está en el escenario!', '🌟 {name} naik ke panggung!', '🌟 {name} đã lên sân khấu!', '🌟 {name} est sur scène !', '🌟 {name} ขึ้นเวทีแล้ว!', '🌟 {name} على المسرح!', '🌟 {name} está no palco!']),
};
