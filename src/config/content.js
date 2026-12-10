// ============================================================================
// TOÀN BỘ NỘI DUNG DỄ CHỈNH SỬA CHO TRANG KỶ NIỆM 1 NĂM: KHANG ♥ MY
// Chỉ cần sửa chữ tại file này, giao diện sẽ tự động cập nhật theo.
// ============================================================================

export const CONTENT = {
  couple: {
    boy: {
      name: 'Khang',
      pronoun: 'anh',
      birthday: '2005-10-15',
      birthdayDisplay: '15/10/2005',
      flower: 'cosmos', // Hoa cúc cánh bướm (cosmos)
      backMessage: 'Cảm ơn cuộc đời vì đã cho anh gặp được em đúng lúc.',
      wishDone: 'Điều ước nhỏ của anh luôn có em ở trong đó ✨',
    },
    girl: {
      name: 'My',
      pronoun: 'em',
      birthday: '2007-03-31',
      birthdayDisplay: '31/03/2007',
      flower: 'daffodil', // Hoa thủy tiên
      backMessage: 'Cảm ơn vì ngày em được sinh ra, dịu dàng như nắng tháng Ba.',
      wishDone: 'Mong mọi điều dịu dàng nhất luôn ở cạnh em 🌸',
    },
    monogram: 'K♥M',
    signatureTitle: 'Khang ♥ My',
  },

  dates: {
    // Múi giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7)
    startISO: '2025-12-11T00:00:00+07:00',
    anniversaryISO: '2026-12-11T00:00:00+07:00',
    targetDays: 365,
    rangeLabel: '11.12.2025 → 11.12.2026',
    timeZone: 'Asia/Ho_Chi_Minh',
  },

  intro: {
    greetings: {
      morning: 'Chào buổi sáng, My',
      afternoon: 'Chào buổi chiều, My',
      evening: 'Chào buổi tối, My',
    },
    subtitle: 'Anh có một món quà nhỏ dành riêng cho em',
    holdPrompt: 'Chạm giữ để mở',
    holdHint: 'Giữ lâu hơn một chút nhé ♡',
    keyboardHint: 'Hoặc nhấn giữ phím Space / Enter',
  },

  hero: {
    title: 'Khang ♥ My',
    subtitle: '1 năm yêu nhau',
    dateText: '11.12.2025 → 11.12.2026',
    quote: '365 ngày, và anh vẫn chọn em mỗi ngày.',
    scrollHint: 'Cuộn nhẹ xuống nhé',
  },

  counter: {
    eyebrow: 'Từng nhịp thời gian',
    titleBefore: 'Đếm từng giây bên em',
    titleReached: 'Tròn 1 năm bên nhau',
    quote: 'Có em, ngày bình thường cũng thành ngày đặc biệt.',
    countdownPrefix: 'Còn',
    countdownSuffix: 'nữa là tròn 1 năm',
    heartTapHint: 'Chạm vào trái tim để nghe nhịp đập nhanh hơn',
  },

  // PHỤ LỤC A2: OrbitGarden
  orbitGarden: {
    eyebrow: 'Vũ trụ nhỏ dịu dàng',
    title: 'Quanh em là cả một vườn hoa',
    hint: 'Kéo để xoay · Chạm vào huy chương ảnh phía trước để xem',
  },

  timeline: {
    eyebrow: 'Chặng đường nhỏ',
    title: 'Hành trình của chúng mình',
    quote: 'Cảm ơn em vì đã đến, và ở lại.',
    items: [
      {
        date: '11.12.2025',
        title: 'Ngày mình bắt đầu',
        line: 'Từ một lời thương nhỏ, thế giới của anh bỗng dịu dàng hơn hẳn.',
      },
      {
        date: 'Mùa đầu tiên',
        title: 'Những buổi hẹn bình yên',
        line: 'Chỉ cần ngồi cạnh nhau nói chuyện vu vơ cũng thấy ngày trôi thật nhanh.',
      },
      {
        date: 'Những ngày nắng mưa',
        title: 'Học cách thương nhau hơn',
        line: 'Qua từng giận hờn nhỏ xíu, anh càng hiểu mình trân trọng em nhường nào.',
      },
      {
        date: '11.12.2026',
        title: '365 ngày có em',
        line: 'Một năm khép lại thật đẹp, mở ra thật nhiều mùa thương phía trước.',
      },
    ],
  },

  marquee: {
    phrases: [
      'Anh yêu em',
      'I love you',
      '愛してる',
      '사랑해',
      "Je t'aime",
      'Te quiero',
    ],
  },

  gallery: {
    eyebrow: 'Góc nhỏ lưu giữ',
    title: 'Từng khung hình có em',
    quote: 'Mỗi tấm ảnh là một lần anh thấy mình thật may mắn.',
    captions: [
      'Nụ cười anh thương nhất',
      'Ngày nắng rất dịu dàng',
      'Bình yên ở cạnh em',
      'Ánh mắt làm anh ngẩn ngơ',
      'Một chiều gió thật êm',
      'Khoảnh khắc nhỏ đáng yêu',
      'Thương em hơn hôm qua',
      'Góc quen của hai đứa',
      'Nắng chiều trên tóc em',
      'Tay đan tay thật chặt',
      'Dịu dàng như mây sớm',
      'Ngày vui vì có em',
      'Chỉ cần nhìn thấy em',
      'Ký ức ngọt như nắng',
      'Mãi giữ nụ cười này',
    ],
    fallbackCaption: 'Một ngày dịu dàng bên em',
  },

  heartMosaic: {
    eyebrow: 'Trái tim kỷ niệm',
    title: 'Trái tim ghép từ những bức ảnh',
    subtitle: '46 mảnh ghép yêu thương xếp thành nhịp tim mình · chạm mảnh bất kỳ để xem ảnh lớn',
    replayButton: 'Ghép lại nhịp tim 💗',
  },

  // PHỤ LỤC A3: MonthlyGarden (12 bông hoa = 12 lần tròn tháng ngày 11/MM/2026, mỗi câu <= 10 từ)
  monthlyGarden: {
    eyebrow: 'Mười hai mùa trăng nhỏ',
    title: 'Vườn hoa 12 tháng',
    subtitle: 'Mỗi bông hoa là một ngày 11 tròn tháng mình thương nhau · chạm vào hoa nhé',
    budPendingText: 'Sắp nở rồi...',
    viewPhotoButton: 'Xem ảnh',
    months: [
      { month: 1, date: '11/01/2026', note: 'Tháng đầu tiên, tim anh rộn ràng vì em.' },
      { month: 2, date: '11/02/2026', note: 'Hai tháng bên nhau, nắm tay càng thêm ấm.' },
      { month: 3, date: '11/03/2026', note: 'Tháng Ba dịu dàng, tháng sinh nhật của My.' },
      { month: 4, date: '11/04/2026', note: 'Nắng tháng Tư cũng không ngọt bằng nụ cười em.' },
      { month: 5, date: '11/05/2026', note: 'Năm tháng trôi, thương em thành thói quen đẹp.' },
      { month: 6, date: '11/06/2026', note: 'Nửa năm có em, ngày nào cũng bình yên.' },
      { month: 7, date: '11/07/2026', note: 'Mưa tháng Bảy dịu lại khi mình cạnh nhau.' },
      { month: 8, date: '11/08/2026', note: 'Tám tháng yêu nhau, thương em nhiều hơn nữa.' },
      { month: 9, date: '11/09/2026', note: 'Thu sang khẽ khàng, có em là đủ đầy.' },
      { month: 10, date: '11/10/2026', note: 'Tháng Mười của anh ấm áp vì có em.' },
      { month: 11, date: '11/11/2026', note: 'Mười một tháng, đếm ngược tới ngày tròn năm.' },
      { month: 12, date: '11/12/2026', note: 'Tròn một năm mình thương nhau, nở hoa rực rỡ.' },
    ],
  },

  videos: {
    eyebrow: 'Thước phim nhỏ',
    title: 'Những khoảnh khắc của mình',
    subtitle: 'Chạm vào từng khung hình để nghe trọn vẹn âm thanh hôm ấy.',
    captions: [
      'Tiếng cười giòn tan hôm ấy',
      'Một đoạn đường đi cùng nhau',
      'Phút giây anh muốn giữ mãi',
    ],
    fallbackCaption: 'Khoảnh khắc nhỏ cùng em',
  },

  birthdays: {
    eyebrow: 'Hai ngày đặc biệt',
    title: 'Ngày mình có mặt trên đời',
    subtitle: 'Chạm vào thẻ để lật mặt sau · chạm bánh kem để ước một điều nhé',
    cakeHint: 'Chạm bánh kem để ước',
  },

  letter: {
    eyebrow: 'Viết riêng cho em',
    title: 'Thư gửi My',
    greeting: 'My thương,',
    lines: [
      'Vậy là mình đã đi cùng nhau trọn vẹn ba trăm sáu mươi lăm ngày.',
      'Cảm ơn em vì những dịu dàng nhỏ bé đã làm ấm mọi ngày của anh.',
      'Có những lúc anh chưa thật khéo léo, cảm ơn em vẫn kiên nhẫn ở lại.',
      'Bên em, anh không cần gồng mình, chỉ cần là anh bình yên nhất.',
      'Anh không hứa điều lớn lao, chỉ hứa sẽ luôn ở đây.',
      'Mong năm thứ hai và nhiều năm sau nữa, người cạnh anh vẫn là em.',
    ],
    closing: 'Thương em thật nhiều,',
    signature: 'Khang của em ♡',
  },

  // PHỤ LỤC A7: DandelionWish (5 câu ước ngắn gọn bay theo hạt bồ công anh)
  dandelionWish: {
    eyebrow: 'Gửi vào làn gió',
    title: 'Điều ước bồ công anh',
    prompt: 'Chạm hoặc vuốt để thổi và ước một điều',
    regrowHint: 'Làn gió mang điều ước đi xa... một bông hoa mới đang nở lại ♡',
    wishes: [
      'Mong mỗi ngày đều có em',
      'Mong My luôn cười thật tươi',
      'Mong mình bình yên bên nhau',
      'Mong tay mình đan mãi không rời',
      'Mong thêm nhiều mùa kỷ niệm nữa',
    ],
  },

  finale: {
    eyebrow: 'Dưới bầu trời đêm',
    quoteLines: [
      'Mừng một năm của chúng mình.',
      'Còn nhiều năm nữa nhé, My.',
    ],
    subquote: 'Anh không hứa điều lớn lao, chỉ hứa sẽ luôn ở đây.',
    hugButton: 'Gửi một cái ôm 🤍',
    hugSuccess: 'Cảm ơn em đã ở bên anh ♡',
  },

  easterEggs: {
    secretMessages: [
      'Bí mật nhỏ: Mỗi lần nhìn em cười, tim anh vẫn lỡ nhịp y như ngày đầu 💗',
      'Điều anh thích nhất trong năm qua? Là được gọi tên My mỗi ngày đó 🌸',
    ],
    shakeMessage: 'Một cơn mưa hoa nhỏ dành tặng riêng em ✨',
  },
};
