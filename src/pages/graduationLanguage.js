export function readGraduationLanguage() {
  try { return window.localStorage.getItem('graduation-language') === 'vi' ? 'vi' : 'en'; }
  catch { return 'en'; }
}
export function graduationCountry(location, language) {
  if (language === 'vi' && location.country_code && typeof Intl.DisplayNames === 'function') {
    try { return new Intl.DisplayNames(['vi'], {type:'region'}).of(location.country_code); } catch { /* Keep provider name. */ }
  }
  return location.country;
}
export const graduationCopy = {
  en: {
    linkUnavailable:'Invitation unavailable', generalInvitation:'Open the general invitation',
    editIntro:'Update your name or city without leaving your invitation.', editRequired:'Please enter your name and city.', cancelEdit:'Cancel', saveGuest:'Update invitation',
    downloadInvitation:'Download invitation (PNG)', downloadPreparing:'Preparing your invitation…', downloadHint:'Creating your personalized high-resolution image.', downloadReady:'Your invitation is ready to save.', downloadError:'Could not create your invitation. Please try again.',
    title:"Cuong's Graduation | You're Invited", loading:'Loading invitation', invitation:'Invitation',
    previewInvitation:'View invitation', flagPhotoAlt:'Cuong wearing the Vietnamese flag at the University of South Florida', finding:'Finding your city…', chooseHint:'Choose your city to finish opening.',
    tapHint:'Fill in your details, then tap the left edge to tear it open.', tearHint:'Fill in your details, then move your mouse down the left edge to tear.',
    open:'Tear to open', tapOpen:'Tap to tear', tear:'Tear open your invitation', tearHelp:'torn. Move down over the paper edge, or press Enter.',
    invitedLead:'YOU’RE', invitedWord:'INVITED.', fullName:'Your full name', namePlaceholder:'Who’s joining me?',
    city:'Where are you coming from?', cityPlaceholder:'City, country', chooseCity:'Choose your city', selectCity:'Select a matching location',
    noCity:'No city found. Try the city name followed by its country.', lookupError:'Could not look up that city. Please try again.',
    personalized:'Personalized graduation invitation', boardingPass:'Your boarding pass', from:'FROM', to:'TO', approx:'Approx.',
    passenger:'Full name', origin:'Origin', event:'Event', date:'Date', destination:'Destination', degree:'Degree',
    eventName:'Cuong’s Graduation', dateValue:'December 12, 2026', degreeValue:'BS in Computer Science',
    photo:'Photo of Cuong', photoAlt:'Cuong beside the University of South Florida name and bull logo', edit:'Edit guest details',
    revealed:name=>`Invitation revealed for ${name}.`, ready:'Invitation ready to open.',
    countdown:'Time remaining until graduation', countdownLabels:['Days','Hours','Minutes','Seconds'],
    eventTime:'December 12, 2026 · 9:00 a.m. EST', location:'Location', calendar:'Add to calendar', directions:'Open directions',
    venueMap:'Map pinned at USF Yuengling Center', cityMap:name=>`City outline map of ${name}`,
    airport:'Nearest commercial airport', outlineUnavailable:'City outline unavailable', retry:'Retry', outlineLoading:'Loading city outline…',
    contactTitle:'Please reach out if you need more information or have any questions.',
    wishes:'Send warm wishes', wishesForm:'Send graduation wishes',
    quote:'Even if you can’t be here in person, your warm wishes would mean a lot. Leave a message below.',
    message:'Your warm wishes', messagePlaceholder:'Leave a little warmth here…', send:'Send', sending:'Sending…',
    sent:'Thank you—your wishes have been sent!', preview:'Please use the published invitation to send your wishes.',
    sendError:'Your wishes couldn’t be sent. Please try again.',
  },
  vi: {
    linkUnavailable:'Thiệp mời không khả dụng', generalInvitation:'Mở thiệp mời chung',
    editIntro:'Chỉnh sửa tên hoặc thành phố ngay trên thiệp mời.', editRequired:'Vui lòng nhập tên và thành phố của bạn.', cancelEdit:'Hủy', saveGuest:'Cập nhật thiệp mời',
    downloadInvitation:'Tải thiệp mời (PNG)', downloadPreparing:'Đang tạo thiệp mời…', downloadHint:'Đang tạo ảnh thiệp mời chất lượng cao dành riêng cho bạn.', downloadReady:'Thiệp mời đã sẵn sàng để lưu.', downloadError:'Chưa thể tạo thiệp mời. Bạn thử lại nhé.',
    title:'Lễ tốt nghiệp của Cường | Trân trọng kính mời', loading:'Đang tải thiệp mời', invitation:'Thiệp mời',
    previewInvitation:'Xem thiệp mời', flagPhotoAlt:'Cường khoác cờ Việt Nam tại University of South Florida', finding:'Đang tìm thành phố…', chooseHint:'Chọn thành phố của bạn để mở thiệp mời.',
    tapHint:'Điền thông tin, rồi chạm vào mép trái để xé mở thiệp.', tearHint:'Điền thông tin, rồi di chuột từ trên xuống dọc mép trái để xé mở thiệp.',
    open:'Xé để mở thiệp', tapOpen:'Chạm để xé mở', tear:'Xé để mở thiệp', tearHelp:'đã xé. Di chuột xuống dọc mép giấy hoặc nhấn Enter.',
    invitedLead:'TRÂN TRỌNG', invitedWord:'KÍNH MỜI.', fullName:'Tên đầy đủ / nickname của bạn', namePlaceholder:'Bạn tên là gì?',
    city:'Thành phố nơi bạn đang sinh sống', cityPlaceholder:'Thành phố, quốc gia', chooseCity:'Chọn thành phố của bạn', selectCity:'Chọn địa điểm phù hợp',
    noCity:'Chưa tìm thấy thành phố. Hãy thử nhập tên thành phố kèm quốc gia.', lookupError:'Chưa thể tìm thành phố lúc này. Bạn thử lại nhé.',
    personalized:'Thiệp mời tốt nghiệp dành riêng cho bạn', boardingPass:'Thẻ lên máy bay của bạn', from:'TỪ', to:'ĐẾN', approx:'Khoảng',
    passenger:'Tên đầy đủ / nickname của bạn', origin:'Nơi khởi hành', event:'Sự kiện', date:'Thời gian', destination:'Điểm đến', degree:'Bằng tốt nghiệp',
    eventName:'Lễ tốt nghiệp của Cường', dateValue:'12 tháng 12 năm 2026', degreeValue:'Cử nhân Khoa học Máy tính',
    photo:'Ảnh của Cường', photoAlt:'Cường bên tên và biểu tượng University of South Florida', edit:'Chỉnh sửa thông tin',
    revealed:name=>`Đã mở thiệp mời dành cho ${name}.`, ready:'Thiệp mời đã sẵn sàng để mở.',
    countdown:'Thời gian còn lại đến lễ tốt nghiệp', countdownLabels:['Ngày','Giờ','Phút','Giây'],
    eventTime:'12 tháng 12 năm 2026 · 9:00 sáng (giờ Tampa, EST)', location:'Địa điểm', calendar:'Thêm vào lịch', directions:'Xem đường đi',
    venueMap:'Bản đồ ghim Yuengling Center tại USF', cityMap:name=>`Bản đồ đường viền thành phố ${name}`,
    airport:'Sân bay thương mại gần nhất', outlineUnavailable:'Chưa có đường viền thành phố', retry:'Thử lại', outlineLoading:'Đang tải đường viền thành phố…',
    contactTitle:'Nếu cần thêm thông tin hoặc có câu hỏi, vui lòng liên hệ qua một trong các trang sau',
    wishes:'Gửi lời chúc', wishesForm:'Gửi lời chúc tốt nghiệp',
    quote:'Dù không thể đến chung vui, những lời chúc của bạn vẫn có ý nghĩa rất lớn với mình. Hãy để lại lời nhắn bên dưới nhé.',
    message:'Lời chúc của bạn', messagePlaceholder:'Gửi một chút yêu thương tại đây…', send:'Gửi', sending:'Đang gửi…',
    sent:'Cảm ơn bạn! Lời chúc đã được gửi.', preview:'Hãy mở thiệp mời trên trang đã xuất bản để gửi lời chúc nhé.',
    sendError:'Chưa gửi được lời chúc. Bạn thử lại nhé.',
  },
};
