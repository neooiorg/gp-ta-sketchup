// GP_BoQ_Mau_Ra_Soat_Code_Du_Lieu · 30/12/2026. Template, status rules and routing only.
window.BoqSource=(()=>{
const NHOM=[
{"ma":"A","ten":"Chuẩn bị và tổ chức thi công","gd":"Chung"},
{"ma":"B","ten":"Cọc và gia cố nền","gd":"1. Cọc"},
{"ma":"C","ten":"Đất và móng","gd":"2. Thô"},
{"ma":"D","ten":"Tầng hầm, bể ngầm","gd":"2. Thô"},
{"ma":"E","ten":"Khung bê tông cốt thép","gd":"2. Thô"},
{"ma":"F","ten":"Kết cấu thép và mái","gd":"2. Thô"},
{"ma":"G","ten":"Xây tường","gd":"2. Thô"},
{"ma":"H","ten":"Tô trát và cán nền","gd":"2. Thô"},
{"ma":"I","ten":"Chống thấm","gd":"2. Thô"},
{"ma":"K","ten":"Điện: phần đi âm","gd":"2. Thô"},
{"ma":"L","ten":"Nước và điều hòa: phần đi âm","gd":"2. Thô"},
{"ma":"M","ten":"Ốp lát","gd":"3. Hoàn thiện"},
{"ma":"N","ten":"Trần, sơn","gd":"3. Hoàn thiện"},
{"ma":"O","ten":"Cửa, lan can, kim loại","gd":"3. Hoàn thiện"},
{"ma":"P","ten":"Điện: dây và thiết bị","gd":"3. Hoàn thiện"},
{"ma":"Q","ten":"Điện nhẹ, PCCC, thang máy","gd":"3. Hoàn thiện"},
{"ma":"R","ten":"Nước: thiết bị","gd":"3. Hoàn thiện"},
{"ma":"S","ten":"Ngoài nhà","gd":"3. Hoàn thiện"},
{"ma":"T","ten":"Hoàn tất và bàn giao","gd":"Chung"},
{"ma":"U","ten":"Ranh giới dễ tranh cãi (phải ghi rõ trong báo giá)","gd":"Chung"}
];
const DONG=[
{"id":"A01","nhom":"A","ten":"Khảo sát hiện trạng, chụp ảnh, lập biên bản nhà liền kề","dvt":"trọn gói","cach":"Theo số nhà giáp ranh","sot":"Không có biên bản thì khó cãi khi nhà bên báo nứt","cao":true,"dk":"lienke","gd":"Chung"},
{"id":"A02","nhom":"A","ten":"Tháo dỡ nhà, kết cấu cũ","dvt":"m³","cach":"Theo khối tích hoặc m² sàn phá dỡ","sot":"Móng cũ, bể phốt cũ và cọc cũ dưới đất","cao":true,"dk":"phado","gd":"Chung"},
{"id":"A03","nhom":"A","ten":"Vận chuyển, đổ xà bần tháo dỡ","dvt":"m³","cach":"Khối tháo dỡ nhân hệ số tơi xốp","sot":"Quên hệ số tơi; hẻm nhỏ phải trung chuyển","cao":true,"dk":"phado","gd":"Chung"},
{"id":"A04","nhom":"A","ten":"Cắt, dời điện nước, cáp viễn thông hiện hữu","dvt":"trọn gói","cach":"Theo điểm đấu nối","sot":"Phí của điện lực và cấp nước","dk":"phado","gd":"Chung"},
{"id":"A05","nhom":"A","ten":"Dọn mặt bằng, phát quang, bóc lớp hữu cơ","dvt":"m²","cach":"Diện tích khu đất","sot":"Hay coi là có sẵn","gd":"Chung"},
{"id":"A06","nhom":"A","ten":"Định vị tim trục, cao độ, gửi mốc","dvt":"trọn gói","cach":"Một lần, kiểm lại mỗi tầng","sot":"Thường chỉ tính lần đầu","gd":"Chung"},
{"id":"A07","nhom":"A","ten":"Hàng rào tạm, cổng tạm, biển báo, biển công trình","dvt":"m","cach":"Chu vi mặt tiếp giáp","sot":"Biển công trình và đèn cảnh báo ban đêm","gd":"Chung"},
{"id":"A08","nhom":"A","ten":"Lán trại, kho, nhà vệ sinh tạm","dvt":"trọn gói","cach":"Theo thời gian thi công","sot":"Nhà liền kề phải thuê chỗ ở cho thợ","gd":"Chung"},
{"id":"A09","nhom":"A","ten":"Điện, nước phục vụ thi công","dvt":"tháng","cach":"Số tháng thi công","sot":"Lắp đồng hồ tạm và tiền dùng hằng tháng; ghi rõ ai trả","cao":true,"gd":"Chung"},
{"id":"A10","nhom":"A","khoa":"giao","ten":"Dàn giáo ngoài","dvt":"m²","cach":"Diện tích mặt đứng chiếu theo chiều cao","sot":"Mặt bên và mặt sau nhà","cao":true,"dm":"AL.61110","gd":"Chung"},
{"id":"A11","nhom":"A","ten":"Lưới bao che, bạt chống bụi, sàn hứng vật rơi","dvt":"m²","cach":"Theo diện tích dàn giáo ngoài","sot":"Tách với dàn giáo nên dễ mất","cao":true,"gd":"Chung"},
{"id":"A12","nhom":"A","ten":"Dàn giáo trong để tô, trần, sơn chỗ thông tầng","dvt":"m²","cach":"Diện tích hình chiếu nơi cao","sot":"Ô thang, phòng khách thông tầng","gd":"Chung"},
{"id":"A13","nhom":"A","ten":"Vận thăng, tời, cẩu đưa vật tư lên cao","dvt":"tháng","cach":"Số tháng dùng","sot":"Cả chi phí lắp, tháo","dk":"lau","gd":"Chung"},
{"id":"A14","nhom":"A","ten":"Trung chuyển vật tư từ đầu hẻm","dvt":"m³","cach":"Khối vật tư nhân cự ly","sot":"Cát, đá, gạch, bê tông đều phải trung chuyển","cao":true,"dk":"hem","gd":"Chung"},
{"id":"A15","nhom":"A","ten":"Phép chiếm dụng lòng lề đường, đậu xe bơm","dvt":"trọn gói","cach":"Theo số đợt đổ","sot":"Giờ cấm tải, phí ban đêm","gd":"Chung"},
{"id":"A16","nhom":"A","ten":"Chống đỡ, che chắn, bảo vệ nhà liền kề","dvt":"trọn gói","cach":"Theo biện pháp","sot":"Che tôn khe giáp nhà trong lúc thi công","cao":true,"dk":"lienke","gd":"Chung"},
{"id":"A17","nhom":"A","ten":"Thí nghiệm bê tông, thép, vật liệu","dvt":"tổ mẫu","cach":"Số đợt đổ và số lô thép","sot":"Mẫu thép và công lấy mẫu","gd":"Chung"},
{"id":"A18","nhom":"A","ten":"Bảo hiểm công trình, bảo hiểm tai nạn","dvt":"trọn gói","cach":"Theo giá trị hợp đồng","sot":"Cả bảo hiểm bên thứ ba","gd":"Chung"},
{"id":"A19","nhom":"A","ten":"An toàn lao động, bảo hộ, bình chữa cháy tạm","dvt":"trọn gói","cach":"Theo số thợ và thời gian","sot":"Lan can tạm mép sàn, lỗ kỹ thuật","gd":"Chung"},
{"id":"A20","nhom":"A","ten":"Chỉ huy, giám sát, bảo vệ công trường","dvt":"tháng","cach":"Số tháng thi công","sot":"Nếu đã nằm trong % quản lý thì chọn Gộp mã khác, tránh tính hai lần","gd":"Chung"},
{"id":"A21","nhom":"A","ten":"Vệ sinh hằng ngày, chở xà bần thi công","dvt":"chuyến","cach":"Theo tiến độ","sot":"Xà bần cắt gạch, đục tường MEP rất nhiều","cao":true,"gd":"Chung"},
{"id":"B01","nhom":"B","ten":"Khoan khảo sát địa chất","dvt":"hố","cach":"Số hố nhân chiều sâu","sot":"Có số liệu mới chốt được chiều dài cọc","dk":"coc","gd":"1. Cọc"},
{"id":"B02","nhom":"B","ten":"Vận chuyển máy ép, đối trọng đến và đi","dvt":"lượt","cach":"Trọn gói mỗi đợt","sot":"Ép nhiều đợt thì tính nhiều lần","cao":true,"dk":"ep","gd":"1. Cọc"},
{"id":"B03","nhom":"B","ten":"Cung cấp cọc đúc sẵn","dvt":"m","cach":"Số tim nhân chiều dài cọc","sot":"Đoạn cọc lẻ, mũi cọc","dk":"ep","ho":"FND-005 Cọc BTCT vuông","gd":"1. Cọc"},
{"id":"B04","nhom":"B","khoa":"ep","ten":"Ép cọc","dvt":"m","cach":"Số tim nhân chiều dài ngập đất","sot":"Dùng đúng loại máy và tiết diện","dk":"ep","dm":"AC.26211","ho":"FND-005 Cọc BTCT vuông","gd":"1. Cọc"},
{"id":"B05","nhom":"B","ten":"Ép âm (đoạn cọc dẫn)","dvt":"m","cach":"Số tim nhân chiều sâu từ mặt đất đến đầu cọc","sot":"Sót nhiều nhất trong phần cọc","cao":true,"dk":"ep","ho":"FND-005 Cọc BTCT vuông","gd":"1. Cọc"},
{"id":"B06","nhom":"B","ten":"Nối cọc","dvt":"mối","cach":"Số tim nhân (số đoạn trừ 1)","sot":"Bản mã, que hàn đã gồm hay chưa","cao":true,"dk":"ep","dm":"AC.29331","ho":"FND-005 Cọc BTCT vuông","gd":"1. Cọc"},
{"id":"B07","nhom":"B","ten":"Ép thử hoặc thí nghiệm tải trọng cọc","dvt":"tim","cach":"Theo chỉ định thiết kế","sot":"Phí thí nghiệm tính riêng với cọc","cao":true,"dk":"coc","gd":"1. Cọc"},
{"id":"B08","nhom":"B","ten":"Khoan dẫn qua lớp cứng, gần nhà liền kề","dvt":"m","cach":"Theo địa chất","sot":"Ghi điều kiện phát sinh vào báo giá","dk":"ep","gd":"1. Cọc"},
{"id":"B09","nhom":"B","ten":"Khoan tạo lỗ cọc nhồi","dvt":"m","cach":"Số cọc nhân chiều sâu khoan","sot":"Đoạn khoan qua đá tính riêng","dk":"nhoi","dm":"AC.31110","ho":"FND-007 Cọc khoan nhồi","gd":"1. Cọc"},
{"id":"B10","nhom":"B","ten":"Bê tông cọc nhồi","dvt":"m³","cach":"Thể tích hình học cộng phần đổ vượt đầu cọc","sot":"Phần đổ vượt sẽ đập bỏ","cao":true,"dk":"nhoi","dm":"AF.35110","ho":"FND-007 Cọc khoan nhồi","gd":"1. Cọc"},
{"id":"B11","nhom":"B","ten":"Cốt thép cọc nhồi","dvt":"kg","cach":"Theo bảng thống kê","sot":"Con kê, thép nối lồng, thép chờ vào đài","dk":"nhoi","dm":"AF.67110","ho":"FND-007 Cọc khoan nhồi","gd":"1. Cọc"},
{"id":"B12","nhom":"B","ten":"Ống vách, dung dịch khoan","dvt":"m","cach":"Theo biện pháp","sot":"Thu hồi hay để lại","dk":"nhoi","ho":"FND-007 Cọc khoan nhồi","gd":"1. Cọc"},
{"id":"B13","nhom":"B","ten":"Chở đất khoan, bùn khoan đi đổ","dvt":"m³","cach":"Khối khoan nhân hệ số tơi","sot":"Bùn đổ đắt hơn đất thường","cao":true,"dk":"nhoi","gd":"1. Cọc"},
{"id":"B14","nhom":"B","ten":"Siêu âm, kiểm tra chất lượng cọc nhồi","dvt":"cọc","cach":"Theo chỉ định","sot":"Ống siêu âm đặt sẵn trong lồng thép","dk":"nhoi","gd":"1. Cọc"},
{"id":"B15","nhom":"B","ten":"Đóng cừ tràm","dvt":"m","cach":"Diện tích đáy móng nhân mật độ nhân chiều dài","sot":"Phần mở rộng ngoài mép móng","dk":"cutram","dm":"AC.12221","gd":"1. Cọc"},
{"id":"B16","nhom":"B","ten":"Đệm cát đầu cừ tràm","dvt":"m³","cach":"Diện tích gia cố nhân chiều dày","sot":"Vét bùn đầu cừ trước khi đệm","cao":true,"dk":"cutram","dm":"AB.66142","ho":"FND-010 Lớp đệm nền","gd":"1. Cọc"},
{"id":"C01","nhom":"C","ten":"Đập đầu cọc","dvt":"m³","cach":"Số tim nhân đoạn đập nhân tiết diện","sot":"Uốn thép chờ và chở bê tông vụn đi","cao":true,"dk":"coc","dm":"AA.22410","ho":"FND-004 Đài cọc BTCT","gd":"2. Thô"},
{"id":"C02","nhom":"C","khoa":"dao","ten":"Đào đất móng, giằng móng","dvt":"m³","cach":"Thể tích hố có mở mái và khoảng thao tác","sot":"Đào giằng móng và sửa đáy bằng tay","dm":"AB.25101","gd":"2. Thô"},
{"id":"C03","nhom":"C","ten":"Chống vách hố đào, cừ larsen","dvt":"m²","cach":"Chu vi hố nhân chiều sâu","sot":"Nhà sát ranh gần như luôn phải có","cao":true,"dk":"lienke","gd":"2. Thô"},
{"id":"C04","nhom":"C","ten":"Bơm hút nước hố móng","dvt":"ca","cach":"Theo mực nước ngầm và mùa thi công","sot":"Đào mùa mưa","cao":true,"gd":"2. Thô"},
{"id":"C05","nhom":"C","ten":"Bê tông lót móng, giằng","dvt":"m³","cach":"Diện tích đáy cộng 100 mm mỗi bên nhân chiều dày","sot":"Lót dưới giằng và dưới dầm trệt","cao":true,"dm":"AF.11110","ho":"FND-009 Bê tông lót","gd":"2. Thô"},
{"id":"C06","nhom":"C","khoa":"btmong","ten":"Bê tông móng, đài cọc","dvt":"m³","cach":"Theo hình học kết cấu","sot":"Cổ móng, cổ cột","dm":"AF.31110","ho":"FND-004 Đài cọc BTCT","gd":"2. Thô"},
{"id":"C07","nhom":"C","khoa":"vkmong","ten":"Ván khuôn móng, đài","dvt":"m²","cach":"Diện tích mặt tiếp xúc","sot":"Ván khuôn cổ cột; móng sát ranh xây gạch thay cốp pha","dm":"AF.81122","ho":"FND-004 Đài cọc BTCT","gd":"2. Thô"},
{"id":"C08","nhom":"C","khoa":"tmong","ten":"Cốt thép móng, đài","dvt":"kg","cach":"Theo bảng thống kê","sot":"Thép chờ cột, chân chó","dm":"AF.61120","ho":"FND-004 Đài cọc BTCT","gd":"2. Thô"},
{"id":"C09","nhom":"C","khoa":"btgiang","ten":"Bê tông giằng móng, dầm trệt","dvt":"m³","cach":"Rộng nhân cao nhân chiều dài thông thủy","sot":"Giằng đỡ tường ngăn, giằng WC","cao":true,"dm":"AF.12310","ho":"FND-008 Giằng móng BTCT","gd":"2. Thô"},
{"id":"C10","nhom":"C","khoa":"vkgiang","ten":"Ván khuôn giằng móng","dvt":"m²","cach":"Hai thành (thêm đáy nếu không có lót)","sot":"Xem có dùng gạch làm cốp pha","dm":"AF.81141","ho":"FND-008 Giằng móng BTCT","gd":"2. Thô"},
{"id":"C11","nhom":"C","khoa":"tgiang","ten":"Cốt thép giằng móng","dvt":"kg","cach":"Theo bảng thống kê","dm":"AF.61521","ho":"FND-008 Giằng móng BTCT","gd":"2. Thô"},
{"id":"C12","nhom":"C","ten":"Bản lót, giằng, bổ trụ gạch móng tường","dvt":"m³","cach":"Theo chi tiết móng tường","sot":"Tường trệt không nằm trên giằng","cao":true,"dm":"AE.51110","gd":"2. Thô"},
{"id":"C13","nhom":"C","ten":"Chống thấm, chống ẩm chân tường","dvt":"m","cach":"Chiều dài tường trệt","sot":"Lớp ngăn ẩm giữa giằng và tường","cao":true,"ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"C14","nhom":"C","khoa":"dap","ten":"Đắp đất trả hố móng","dvt":"m³","cach":"Đào trừ phần kết cấu chiếm chỗ","sot":"Đầm từng lớp","dm":"AB.65120","gd":"2. Thô"},
{"id":"C15","nhom":"C","ten":"Đắp cát tôn nền","dvt":"m³","cach":"Diện tích nhân chiều cao tôn, sau đầm","sot":"Hệ số lún, đầm chặt khi mua cát","cao":true,"dk":"tonnen","dm":"AB.66142","ho":"FND-010 Lớp đệm nền","gd":"2. Thô"},
{"id":"C16","nhom":"C","khoa":"chodat","ten":"Vận chuyển đất thừa đi đổ","dvt":"m³","cach":"Đào trừ đắp, đo theo đất nguyên thổ","sot":"Phí bãi đổ và hệ số tơi khi tính chuyến","cao":true,"dm":"AB.41421","gd":"2. Thô"},
{"id":"C17","nhom":"C","ten":"Xử lý chống mối nền, hào chống mối","dvt":"m²","cach":"Diện tích nền và chu vi","sot":"Phải làm trước khi đổ nền trệt","dk":"moi","gd":"2. Thô"},
{"id":"C18","nhom":"C","ten":"Lót nền trệt, nilon chống mất nước","dvt":"m²","cach":"Diện tích nền trong nhà","sot":"Hay bị quên vì không có trên bản vẽ","ho":"FND-010 Lớp đệm nền","gd":"2. Thô"},
{"id":"C19","nhom":"C","ten":"Bê tông nền trệt","dvt":"m³","cach":"Diện tích nền nhân chiều dày","sot":"Nền gara chịu xe dày hơn","dm":"AF.11310","gd":"2. Thô"},
{"id":"C20","nhom":"C","ten":"Cốt thép, lưới thép nền trệt","dvt":"kg","cach":"Theo thiết kế","sot":"Nền trệt có thép hay không, hỏi kết cấu","gd":"2. Thô"},
{"id":"D01","nhom":"D","ten":"Tường vây, cừ chắn đất, hệ chống","dvt":"m²","cach":"Chu vi nhân chiều sâu","sot":"Cả nhổ cừ hoặc để lại","cao":true,"dk":"ham","gd":"2. Thô"},
{"id":"D02","nhom":"D","ten":"Quan trắc lún, nghiêng nhà liền kề","dvt":"chu kỳ","cach":"Số chu kỳ đo","sot":"Kéo dài đến khi xong hầm","cao":true,"dk":"ham","gd":"2. Thô"},
{"id":"D03","nhom":"D","ten":"Bê tông sàn đáy, tường hầm","dvt":"m³","cach":"Theo hình học","sot":"Hố thu nước, dốc xuống hầm","dk":"ham","dm":"AF.32110","ho":"STR-017 Vách BTCT","gd":"2. Thô"},
{"id":"D04","nhom":"D","ten":"Ván khuôn tường hầm","dvt":"m²","cach":"Hai mặt tường","sot":"Ty chống thấm","dk":"ham","dm":"AF.89121","ho":"STR-017 Vách BTCT","gd":"2. Thô"},
{"id":"D05","nhom":"D","ten":"Cốt thép sàn đáy, tường hầm","dvt":"kg","cach":"Theo bảng thống kê","dk":"ham","dm":"AF.61321","ho":"STR-017 Vách BTCT","gd":"2. Thô"},
{"id":"D06","nhom":"D","ten":"Băng cản nước mạch ngừng","dvt":"m","cach":"Chiều dài mạch ngừng","sot":"Không thể bù sau khi đã đổ","cao":true,"dk":"ham","gd":"2. Thô"},
{"id":"D07","nhom":"D","ten":"Chống thấm đáy và tường hầm","dvt":"m²","cach":"Diện tích mặt chống thấm","sot":"Lớp bảo vệ mặt ngoài","cao":true,"dk":"ham","ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"D08","nhom":"D","ten":"Bơm nước hố thu tầng hầm","dvt":"bộ","cach":"Theo thiết kế","sot":"Bơm dự phòng, phao tự động","cao":true,"dk":"ham","ho":"PLB-069 Bơm cấp thoát","gd":"2. Thô"},
{"id":"D09","nhom":"D","khoa":"behoai","ten":"Bể tự hoại (đào, xây hoặc đúc, nắp, chống thấm)","dvt":"bể","cach":"Theo bể hoàn chỉnh","sot":"Ống thông hơi, ngăn lắng, nắp thăm","cao":true,"dk":"tuhoai","gd":"2. Thô"},
{"id":"D10","nhom":"D","ten":"Bể nước ngầm (đào, bê tông, chống thấm, nắp)","dvt":"bể","cach":"Theo bể hoàn chỉnh","sot":"Đánh dốc, nắp inox, ống tràn, ốp gạch trong bể","cao":true,"dk":"bengam","dm":"AK.42210","gd":"2. Thô"},
{"id":"D11","nhom":"D","ten":"Hố ga trong và ngoài nhà","dvt":"cái","cach":"Đếm trên bản vẽ thoát nước","sot":"Hố ga đấu nối ra cống chung","cao":true,"ho":"INF-087 Hố ga đúc sẵn","gd":"2. Thô"},
{"id":"D12","nhom":"D","ten":"Hồ bơi, hồ cảnh phần kết cấu và chống thấm","dvt":"m²","cach":"Diện tích mặt trong","sot":"Thử nước, đường ống đặt sẵn","dk":"hoboi","gd":"2. Thô"},
{"id":"E01","nhom":"E","khoa":"btcot","ten":"Bê tông cột","dvt":"m³","cach":"Tiết diện nhân chiều cao đến đáy dầm","sot":"Cột mái, cột ngắn chiếu nghỉ","dm":"AF.12210","ho":"STR-011 Cột chữ nhật BTCT","gd":"2. Thô"},
{"id":"E02","nhom":"E","khoa":"vkcot","ten":"Ván khuôn cột","dvt":"m²","cach":"Chu vi nhân chiều cao","sot":"Cột sát nhà bên không tháo được","dm":"AF.89141","ho":"STR-011 Cột chữ nhật BTCT","gd":"2. Thô"},
{"id":"E03","nhom":"E","khoa":"tcot","ten":"Cốt thép cột","dvt":"kg","cach":"Theo bảng thống kê","sot":"Nối chồng, thép chờ, râu tường","dm":"AF.61421","ho":"STR-011 Cột chữ nhật BTCT","gd":"2. Thô"},
{"id":"E04","nhom":"E","ten":"Bê tông vách, lõi thang","dvt":"m³","cach":"Theo hình học","sot":"Đáy hố thang máy","dk":"vach","dm":"AF.32110","ho":"STR-017 Vách BTCT","gd":"2. Thô"},
{"id":"E05","nhom":"E","ten":"Ván khuôn vách","dvt":"m²","cach":"Hai mặt vách","dk":"vach","dm":"AF.89121","ho":"STR-017 Vách BTCT","gd":"2. Thô"},
{"id":"E06","nhom":"E","ten":"Cốt thép vách","dvt":"kg","cach":"Theo bảng thống kê","sot":"Thép gia cường quanh lỗ cửa","dk":"vach","dm":"AF.61321","ho":"STR-017 Vách BTCT","gd":"2. Thô"},
{"id":"E07","nhom":"E","khoa":"btdam","ten":"Bê tông dầm","dvt":"m³","cach":"Rộng nhân (cao trừ dày sàn) nhân chiều dài thông thủy","sot":"Dầm phụ đỡ WC, dầm chiếu nghỉ, dầm môi","dm":"AF.32310","ho":"STR-013 Dầm chính BTCT","gd":"2. Thô"},
{"id":"E08","nhom":"E","khoa":"vkdam","ten":"Ván khuôn dầm","dvt":"m²","cach":"Đáy cộng hai thành dưới sàn","sot":"Dầm biên thành ngoài cao đến mặt sàn","dm":"AF.89131","ho":"STR-013 Dầm chính BTCT","gd":"2. Thô"},
{"id":"E09","nhom":"E","khoa":"tdam","ten":"Cốt thép dầm","dvt":"kg","cach":"Theo bảng thống kê","sot":"Thép treo, thép giá, vai bò","dm":"AF.61521","ho":"STR-013 Dầm chính BTCT","gd":"2. Thô"},
{"id":"E10","nhom":"E","khoa":"btsan","ten":"Bê tông sàn các tầng","dvt":"m³","cach":"Diện tích nhân chiều dày, trừ lỗ mở","sot":"Sàn âm WC, ban công, ô văng liền sàn","dm":"AF.32310","ho":"STR-015 Sàn đặc BTCT","gd":"2. Thô"},
{"id":"E11","nhom":"E","khoa":"vksan","ten":"Ván khuôn sàn","dvt":"m²","cach":"Diện tích mặt dưới sàn","sot":"Thành mép sàn, thành lỗ kỹ thuật, giật cấp","dm":"AF.89111","ho":"STR-015 Sàn đặc BTCT","gd":"2. Thô"},
{"id":"E12","nhom":"E","khoa":"tsan","ten":"Cốt thép sàn","dvt":"kg","cach":"Theo bảng thống kê","sot":"Thép mũ, con kê, thép gia cường lỗ mở","cao":true,"dm":"AF.61711","ho":"STR-015 Sàn đặc BTCT","gd":"2. Thô"},
{"id":"E13","nhom":"E","ten":"Bê tông sàn mái","dvt":"m³","cach":"Diện tích nhân chiều dày","sot":"Tách với sàn tầng để không cộng trùng","dk":"maibang","dm":"AF.32310","ho":"STR-016 Sàn mái BTCT","gd":"2. Thô"},
{"id":"E14","nhom":"E","ten":"Ván khuôn sàn mái","dvt":"m²","cach":"Diện tích mặt dưới","dk":"maibang","dm":"AF.89111","ho":"STR-016 Sàn mái BTCT","gd":"2. Thô"},
{"id":"E15","nhom":"E","ten":"Cốt thép sàn mái","dvt":"kg","cach":"Theo bảng thống kê","sot":"Hai lớp thép chống nứt nhiệt","dk":"maibang","dm":"AF.61711","ho":"STR-016 Sàn mái BTCT","gd":"2. Thô"},
{"id":"E16","nhom":"E","khoa":"btthang","ten":"Bê tông cầu thang bộ","dvt":"m³","cach":"Bản nghiêng, chiếu nghỉ, dầm thang","sot":"Bậc đúc liền hay xây gạch","dk":"lau","dm":"AF.12610","ho":"STR-018 Cầu thang BTCT","gd":"2. Thô"},
{"id":"E17","nhom":"E","khoa":"vkthang","ten":"Ván khuôn cầu thang","dvt":"m²","cach":"Mặt dưới, thành, cổ bậc","sot":"Thành bên","dk":"lau","dm":"AF.81161","ho":"STR-018 Cầu thang BTCT","gd":"2. Thô"},
{"id":"E18","nhom":"E","khoa":"tthang","ten":"Cốt thép cầu thang","dvt":"kg","cach":"Theo bảng thống kê","dk":"lau","dm":"AF.61811","ho":"STR-018 Cầu thang BTCT","gd":"2. Thô"},
{"id":"E19","nhom":"E","khoa":"lanhto","ten":"Bê tông lanh tô, bổ trụ, giằng tường","dvt":"m³","cach":"Số cửa nhân kích thước, cộng phần gối","sot":"Giằng đỉnh tường, bổ trụ tường dài, giằng lan can","cao":true,"dm":"AF.12510","ho":"STR-019 Lanh tô BTCT","gd":"2. Thô"},
{"id":"E20","nhom":"E","ten":"Ván khuôn lanh tô, bổ trụ, giằng tường","dvt":"m²","cach":"Diện tích mặt tiếp xúc","sot":"Thường quên cả ba dòng cùng lúc","cao":true,"dm":"AF.81152","ho":"STR-019 Lanh tô BTCT","gd":"2. Thô"},
{"id":"E21","nhom":"E","ten":"Cốt thép lanh tô, bổ trụ, giằng tường","dvt":"kg","cach":"Theo chi tiết điển hình","cao":true,"dm":"AF.61611","ho":"STR-019 Lanh tô BTCT","gd":"2. Thô"},
{"id":"E22","nhom":"E","ten":"Bê tông, ván khuôn, thép ô văng, sê nô, gờ mái","dvt":"m³","cach":"Theo mặt cắt","sot":"Thành sê nô, gờ chắn nước mái","cao":true,"dm":"AF.12510","ho":"STR-019 Lanh tô BTCT","gd":"2. Thô"},
{"id":"E23","nhom":"E","ten":"Gờ chân WC, ban công, chân tường mái đổ bê tông","dvt":"m³","cach":"Chiều dài nhân tiết diện","sot":"Chân tường WC cao khoảng 200 mm chống thấm","cao":true,"gd":"2. Thô"},
{"id":"E24","nhom":"E","ten":"Bệ máy, bệ bồn nước, bệ cục nóng trên mái","dvt":"cái","cach":"Đếm trên mặt bằng mái","sot":"Kết cấu ít khi vẽ","cao":true,"gd":"2. Thô"},
{"id":"E25","nhom":"E","ten":"Bơm bê tông, ca bơm tối thiểu","dvt":"ca","cach":"Số đợt đổ","sot":"Cột, cầu thang ít khối vẫn trả đủ ca bơm","cao":true,"gd":"2. Thô"},
{"id":"E26","nhom":"E","ten":"Cây chống, tăng cường chống tầng cao","dvt":"m²","cach":"Diện tích sàn cao hơn bình thường","sot":"Thông tầng, sảnh cao","gd":"2. Thô"},
{"id":"E27","nhom":"E","ten":"Đặt lỗ chờ xuyên dầm sàn, ống lồng","dvt":"cái","cach":"Đếm theo bản vẽ MEP","sot":"Quên thì phải khoan rút lõi","cao":true,"gd":"2. Thô"},
{"id":"E28","nhom":"E","ten":"Bảo dưỡng, phụ gia bê tông","dvt":"m³","cach":"Khối bê tông có yêu cầu","sot":"Phụ gia chống thấm, đông kết nhanh","gd":"2. Thô"},
{"id":"E29","nhom":"E","ten":"Khoan cấy thép","dvt":"lỗ","cach":"Theo vị trí","sot":"Râu tường, bổ trụ khoan cấy","gd":"2. Thô"},
{"id":"F01","nhom":"F","ten":"Gia công, lắp dựng cột dầm thép","dvt":"kg","cach":"Theo bảng thống kê thép","sot":"Bản mã, sườn, đường hàn","dk":"thep","dm":"AI.11131","ho":"STL-021 Cột thép hình H","gd":"2. Thô"},
{"id":"F02","nhom":"F","ten":"Bu lông neo, bu lông liên kết","dvt":"bộ","cach":"Đếm theo chi tiết","sot":"Vữa rót không co ngót chân cột","cao":true,"dk":"thep","ho":"STL-028 Bu lông neo","gd":"2. Thô"},
{"id":"F03","nhom":"F","ten":"Sàn deck, đinh chống cắt","dvt":"m²","cach":"Diện tích sàn","sot":"Thép lưới và bê tông đổ trên deck","dk":"thep","ho":"STL-030 Sàn deck","gd":"2. Thô"},
{"id":"F04","nhom":"F","ten":"Sơn chống rỉ, sơn chống cháy kết cấu thép","dvt":"m²","cach":"Diện tích bề mặt cấu kiện","sot":"Sơn dặm mối hàn tại công trường","cao":true,"dk":"thep","dm":"AK.83520","ho":"FIN-046 Sơn phủ","gd":"2. Thô"},
{"id":"F05","nhom":"F","ten":"Kèo, xà gồ mái tôn","dvt":"kg","cach":"Chiều dài nhân trọng lượng riêng","sot":"Chồng nối, bát đỡ, giằng xà gồ","dk":"maiton","dm":"AI.11221","ho":"STL-024 Xà gồ thép C","gd":"2. Thô"},
{"id":"F06","nhom":"F","ten":"Lợp tôn","dvt":"m²","cach":"Diện tích theo mái dốc, không theo mặt bằng","sot":"Dùng mặt bằng sẽ thiếu","cao":true,"dk":"maiton","dm":"AK.12222","ho":"FIN-048 Tấm lợp mái","gd":"2. Thô"},
{"id":"F07","nhom":"F","ten":"Tôn úp nóc, diềm, máng xối, ke chống bão","dvt":"m","cach":"Chiều dài cạnh mái","sot":"Diềm giáp tường và keo","cao":true,"dk":"maiton","ho":"FIN-048 Tấm lợp mái","gd":"2. Thô"},
{"id":"F08","nhom":"F","ten":"Cách nhiệt mái tôn","dvt":"m²","cach":"Diện tích mái","sot":"Tôn liền xốp hay lớp cách nhiệt rời","dk":"maiton","gd":"2. Thô"},
{"id":"F09","nhom":"F","ten":"Khung kèo, li tô mái ngói","dvt":"m²","cach":"Diện tích mái dốc","dk":"maingoi","gd":"2. Thô"},
{"id":"F10","nhom":"F","ten":"Lợp ngói","dvt":"m²","cach":"Diện tích mái dốc nhân số viên trên m²","sot":"Ngói rìa, ngói nóc, ngói chạc","cao":true,"dk":"maingoi","ho":"FIN-048 Tấm lợp mái","gd":"2. Thô"},
{"id":"F11","nhom":"F","ten":"Mái kính, mái lấy sáng giếng trời","dvt":"m²","cach":"Diện tích mái dốc","sot":"Khung thép, chống dột, thông gió","cao":true,"dk":"sankhau","dm":"AK.12331","ho":"ARC-036 Vách kính","gd":"2. Thô"},
{"id":"G01","nhom":"G","khoa":"x100","ten":"Xây tường 100","dvt":"m³","cach":"Diện tích trừ cửa và khung nhân chiều dày","sot":"Tường hộp gen, tường WC, tường thu hồi","dm":"AE.63110","ho":"ARC-031 Tường gạch ống 9x9x19","gd":"2. Thô"},
{"id":"G02","nhom":"G","khoa":"x200","ten":"Xây tường 200","dvt":"m³","cach":"Diện tích trừ cửa và khung nhân chiều dày","sot":"Tường bao mái, tường chắn mái","dm":"AE.64110","ho":"ARC-031 Tường gạch ống 9x9x19","gd":"2. Thô"},
{"id":"G03","nhom":"G","ten":"Xây hộp gen, ốp cột, bít ống kỹ thuật","dvt":"m³","cach":"Đếm từng hộp gen qua các tầng","sot":"Hộp gen có mặt ở mọi tầng","cao":true,"dm":"AE.63110","gd":"2. Thô"},
{"id":"G04","nhom":"G","ten":"Xây bậc cầu thang","dvt":"m³","cach":"Số bậc nhân thể tích bậc","sot":"Bậc xây trên bản nghiêng","cao":true,"dk":"lau","dm":"AE.54110","gd":"2. Thô"},
{"id":"G05","nhom":"G","ten":"Xây bậc tam cấp, bồn hoa","dvt":"m³","cach":"Theo chi tiết","sot":"Bậc vào nhà, bậc ra sân sau","cao":true,"dm":"AE.54110","gd":"2. Thô"},
{"id":"G06","nhom":"G","ten":"Xây bệ bếp, bệ tắm, bệ lavabo","dvt":"m³","cach":"Theo chi tiết","sot":"Bản vẽ kiến trúc có, bảng khối lượng thường không","cao":true,"dm":"AE.52110","gd":"2. Thô"},
{"id":"G07","nhom":"G","ten":"Lưới chống nứt chỗ giáp cột, dầm và tường","dvt":"m","cach":"Chiều dài mạch giáp","sot":"Cả rãnh đục đi ống MEP","cao":true,"gd":"2. Thô"},
{"id":"G08","nhom":"G","ten":"Lớp gạch đinh chân WC, hàng gạch chèn đỉnh tường","dvt":"m","cach":"Chiều dài tường","gd":"2. Thô"},
{"id":"G09","nhom":"G","ten":"Chèn khe giáp nhà liền kề, tôn che khe","dvt":"m","cach":"Chiều dài nhân số cạnh","sot":"Không xử lý thì nước mưa chảy vào tường","cao":true,"dk":"lienke","gd":"2. Thô"},
{"id":"H01","nhom":"H","khoa":"totrong","ten":"Trát tường trong","dvt":"m²","cach":"Diện tích mặt tường trong trừ cửa","sot":"Tường sau tủ bếp, trong kho, trên trần","dm":"AK.21220","ho":"FIN-045 Lớp trát","gd":"2. Thô"},
{"id":"H02","nhom":"H","khoa":"tongoai","ten":"Trát tường ngoài","dvt":"m²","cach":"Diện tích mặt ngoài trừ cửa","sot":"Tường thu hồi, mặt trong tường chắn mái","dm":"AK.21120","ho":"FIN-045 Lớp trát","gd":"2. Thô"},
{"id":"H03","nhom":"H","ten":"Trát cạnh cửa, má cửa","dvt":"m²","cach":"Chu vi cửa nhân bề dày tường","sot":"Trừ cửa mà quên cộng má cửa","cao":true,"ho":"FIN-045 Lớp trát","gd":"2. Thô"},
{"id":"H04","nhom":"H","ten":"Trát cột, dầm, cầu thang","dvt":"m²","cach":"Diện tích mặt lộ","sot":"Mặt dưới bản thang","dm":"AK.22120","ho":"FIN-045 Lớp trát","gd":"2. Thô"},
{"id":"H05","nhom":"H","ten":"Trát trần","dvt":"m²","cach":"Diện tích trần không đóng thạch cao","sot":"Trần ban công, trần gara","dm":"AK.23210","ho":"FIN-045 Lớp trát","gd":"2. Thô"},
{"id":"H06","nhom":"H","ten":"Trát sê nô, ô văng, gờ chỉ, phào","dvt":"m²","cach":"Diện tích mặt; gờ chỉ tính theo m","sot":"Gờ móc nước, chỉ mặt tiền tốn công","cao":true,"dm":"AK.25110","ho":"FIN-045 Lớp trát","gd":"2. Thô"},
{"id":"H07","nhom":"H","ten":"Tô mặt tường giáp nhà bên","dvt":"m²","cach":"Diện tích còn thao tác được","sot":"Không tô được thì phải xây trát trước","cao":true,"dk":"lienke","dm":"AK.21120","ho":"FIN-045 Lớp trát","gd":"2. Thô"},
{"id":"H08","nhom":"H","khoa":"can","ten":"Cán nền các tầng","dvt":"m²","cach":"Diện tích sàn hoàn thiện","sot":"Chênh cốt lớn phải tôn thêm","cao":true,"dm":"AK.41120","gd":"2. Thô"},
{"id":"H09","nhom":"H","ten":"Tôn nền WC sàn âm","dvt":"m³","cach":"Diện tích WC nhân độ sâu âm","sot":"Vật liệu nhẹ hay cát, xà bần","cao":true,"gd":"2. Thô"},
{"id":"H10","nhom":"H","ten":"Cán tạo dốc ban công, sân thượng, mái","dvt":"m²","cach":"Diện tích","sot":"Dốc về phễu thu, dày trung bình lớn hơn 30 mm","cao":true,"dm":"AK.41120","gd":"2. Thô"},
{"id":"I01","nhom":"I","khoa":"ctwc","ten":"Chống thấm WC","dvt":"m²","cach":"Sàn cộng chân tường vén lên, khu tắm vén cao","sot":"Chỉ tính sàn là thiếu","cao":true,"dm":"AK.92111","ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"I02","nhom":"I","ten":"Chống thấm ban công, lô gia","dvt":"m²","cach":"Sàn cộng chân tường","sot":"Ngạch cửa ra ban công","cao":true,"dk":"bancong","dm":"AK.92111","ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"I03","nhom":"I","ten":"Chống thấm mái, sân thượng","dvt":"m²","cach":"Sàn cộng chân tường","sot":"Lớp vữa bảo vệ phía trên","cao":true,"dk":"maibang","dm":"AK.92111","ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"I04","nhom":"I","ten":"Chống thấm sê nô, ô văng, bồn hoa","dvt":"m²","cach":"Diện tích mặt trong triển khai","sot":"Bồn hoa trên lầu","cao":true,"dm":"AK.92111","ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"I05","nhom":"I","ten":"Chống thấm tường ngoài, tường giáp ranh","dvt":"m²","cach":"Diện tích tường hứng mưa","sot":"Sơn chống thấm hay vật liệu gốc xi măng","ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"I06","nhom":"I","ten":"Chống thấm hố thang máy","dvt":"m²","cach":"Đáy và thành hố","cao":true,"dk":"thangmay","ho":"FIN-047 Chống thấm","gd":"2. Thô"},
{"id":"I07","nhom":"I","ten":"Xử lý cổ ống xuyên sàn, phễu thu","dvt":"vị trí","cach":"Đếm số ống xuyên sàn","sot":"Rót vữa không co ngót, thanh trương nở","cao":true,"gd":"2. Thô"},
{"id":"I08","nhom":"I","ten":"Ngâm thử nước, nghiệm thu chống thấm","dvt":"lần","cach":"Số khu vực","sot":"Có lần thử lại sau khi lát","gd":"2. Thô"},
{"id":"I09","nhom":"I","ten":"Cách nhiệt sàn mái","dvt":"m²","cach":"Diện tích mái","sot":"Gạch mát, tấm xốp, gạch bộng","dk":"maibang","gd":"2. Thô"},
{"id":"K01","nhom":"K","khoa":"ong","ten":"Ống luồn dây âm sàn, tường","dvt":"m","cach":"Theo tuyến ngang cộng đoạn đứng","sot":"Đoạn đứng xuống công tắc, ổ cắm","cao":true,"dm":"BA.14402","ho":"ELE-055 Ống luồn điện","gd":"2. Thô"},
{"id":"K02","nhom":"K","khoa":"de","ten":"Đế âm, hộp nối","dvt":"cái","cach":"Bằng số vị trí công tắc, ổ cắm, điện nhẹ","sot":"Hộp chia đèn trên trần","cao":true,"dm":"BA.15402","gd":"2. Thô"},
{"id":"K03","nhom":"K","ten":"Cắt đục tường, trám rãnh","dvt":"m","cach":"Chiều dài ống âm tường","sot":"Mã ống chìm trong thư viện đã gồm đục trát, đừng tính hai lần","gd":"2. Thô"},
{"id":"K04","nhom":"K","ten":"Ống chờ điện nguồn từ đồng hồ vào nhà","dvt":"m","cach":"Khoảng cách từ trụ đến tủ tổng","sot":"Đi ngầm hay đi nổi","cao":true,"ho":"ELE-055 Ống luồn điện","gd":"2. Thô"},
{"id":"K05","nhom":"K","ten":"Tiếp địa an toàn: cọc, dây, hộp kiểm tra","dvt":"hệ","cach":"Theo thiết kế","sot":"Đo điện trở đất","cao":true,"gd":"2. Thô"},
{"id":"K06","nhom":"K","ten":"Ống chờ điện nhẹ","dvt":"m","cach":"Theo tuyến","sot":"Đi tách với ống điện lực","cao":true,"dk":"diennhe","dm":"BA.14402","ho":"ELE-055 Ống luồn điện","gd":"2. Thô"},
{"id":"K07","nhom":"K","ten":"Ống chờ rèm tự động, chuông, cổng tự động","dvt":"vị trí","cach":"Theo yêu cầu của chủ nhà","sot":"Hỏi trước khi đổ sàn","cao":true,"gd":"2. Thô"},
{"id":"K08","nhom":"K","ten":"Ống chờ điện mặt trời, máy phát, sạc xe điện","dvt":"vị trí","cach":"Theo tuyến từ mái, gara về tủ","sot":"Chủ nhà hay yêu cầu sau khi đã tô","cao":true,"dk":"dudien","gd":"2. Thô"},
{"id":"L01","nhom":"L","khoa":"capnuoc","ten":"Ống cấp nước lạnh","dvt":"m","cach":"Tuyến ngang cộng trục đứng cộng đoạn xuống thiết bị","sot":"Đoạn từ đồng hồ vào bể, lên bồn mái","dm":"BB.42021","ho":"PLB-062 Ống PPR","gd":"2. Thô"},
{"id":"L02","nhom":"L","ten":"Ống cấp nước nóng","dvt":"m","cach":"Theo tuyến","sot":"Đường hồi, bọc cách nhiệt","dk":"nuocnong","dm":"BB.42011","ho":"PLB-062 Ống PPR","gd":"2. Thô"},
{"id":"L03","nhom":"L","ten":"Phụ kiện ống cấp: co, tê, măng sông, co ren","dvt":"cái","cach":"Đếm hoặc tính tỷ lệ theo chiều dài ống","sot":"Co ren trong đắt hơn hẳn co thường","cao":true,"dm":"BB.80121","ho":"PLB-065 Co ống","gd":"2. Thô"},
{"id":"L04","nhom":"L","ten":"Ống thoát phân, thoát nước bẩn","dvt":"m","cach":"Trục đứng cộng nhánh, tách đường kính","sot":"Tách trục phân và trục nước rửa","dm":"BB.41109","ho":"PLB-064 Ống thoát uPVC","gd":"2. Thô"},
{"id":"L05","nhom":"L","ten":"Ống thông hơi","dvt":"m","cach":"Từ trục và bể tự hoại lên mái","sot":"Rất hay bị quên","cao":true,"dm":"BB.41106","ho":"PLB-064 Ống thoát uPVC","gd":"2. Thô"},
{"id":"L06","nhom":"L","ten":"Ống thoát nước mưa, phễu và cầu chắn rác","dvt":"m","cach":"Số trục nhân chiều cao","sot":"Thoát ban công, thoát mái phụ","cao":true,"dm":"BB.41107","ho":"PLB-064 Ống thoát uPVC","gd":"2. Thô"},
{"id":"L07","nhom":"L","ten":"Phụ kiện ống thoát: co, Y, nắp thông tắc","dvt":"cái","cach":"Đếm theo sơ đồ","sot":"Xi phông, chếch 45 độ","cao":true,"dm":"BB.75107","ho":"PLB-065 Co ống","gd":"2. Thô"},
{"id":"L08","nhom":"L","ten":"Ống thoát ra hố ga, cống ngoài nhà","dvt":"m","cach":"Từ nhà đến điểm đấu nối","sot":"Đào, lấp rãnh đặt ống","cao":true,"dm":"BB.41110","ho":"PLB-064 Ống thoát uPVC","gd":"2. Thô"},
{"id":"L09","nhom":"L","ten":"Giá treo, đai, ty ống","dvt":"bộ","cach":"Theo bước đỡ ống","sot":"Hộp gen và trên trần","gd":"2. Thô"},
{"id":"L10","nhom":"L","ten":"Thử áp lực, thử kín đường ống","dvt":"hệ","cach":"Trước khi trát và lát","sot":"Có biên bản, ảnh","gd":"2. Thô"},
{"id":"L11","nhom":"L","khoa":"ongdong","ten":"Ống đồng máy lạnh và bảo ôn","dvt":"m","cach":"Khoảng cách dàn nóng, dàn lạnh","sot":"Dây tín hiệu đi kèm","cao":true,"dk":"lanh","dm":"BB.51001","ho":"MEP-074 Ống đồng lạnh","gd":"2. Thô"},
{"id":"L12","nhom":"L","ten":"Ống nước ngưng máy lạnh","dvt":"m","cach":"Từ dàn lạnh đến trục thoát","sot":"Độ dốc và bọc cách nhiệt","cao":true,"dk":"lanh","dm":"BB.41402","ho":"PLB-061 Ống PVC nối măng sông dài 8m","gd":"2. Thô"},
{"id":"L13","nhom":"L","ten":"Ống hút khí WC, hút mùi bếp","dvt":"m","cach":"Từ quạt ra ngoài hoặc lên mái","sot":"Nắp chụp ngoài, van một chiều","cao":true,"dm":"BB.62001","ho":"MEP-072 Ống gió tròn","gd":"2. Thô"},
{"id":"M01","nhom":"M","khoa":"lat","ten":"Lát nền phòng, hành lang","dvt":"m²","cach":"Diện tích thông thủy từng phòng","sot":"Hao cắt gạch khổ lớn, ngạch cửa","dm":"AK.51280","ho":"FIN-042 Gạch porcelain","gd":"3. Hoàn thiện"},
{"id":"M02","nhom":"M","khoa":"latwc","ten":"Lát nền WC","dvt":"m²","cach":"Diện tích từng WC","sot":"Gạch nhám, tạo dốc","dm":"AK.51240","ho":"FIN-041 Gạch lát ceramic","gd":"3. Hoàn thiện"},
{"id":"M03","nhom":"M","khoa":"latbc","ten":"Lát ban công, sân thượng, sân phơi","dvt":"m²","cach":"Diện tích từng khu","sot":"Sân thượng hay để trống trên bản vẽ","cao":true,"dm":"AK.51250","ho":"FIN-041 Gạch lát ceramic","gd":"3. Hoàn thiện"},
{"id":"M04","nhom":"M","khoa":"op","ten":"Ốp tường WC","dvt":"m²","cach":"Chu vi nhân chiều cao ốp trừ cửa","sot":"Hộp gen, má cửa sổ","dm":"AK.31150","ho":"FIN-044 Ốp tường","gd":"3. Hoàn thiện"},
{"id":"M05","nhom":"M","ten":"Ốp tường bếp","dvt":"m²","cach":"Chiều dài bếp nhân chiều cao ốp","sot":"Ai làm nếu ốp kính bếp","cao":true,"dm":"AK.31150","ho":"FIN-044 Ốp tường","gd":"3. Hoàn thiện"},
{"id":"M06","nhom":"M","khoa":"len","ten":"Len chân tường","dvt":"m","cach":"Chu vi phòng trừ cửa","sot":"Len cầu thang, hành lang","cao":true,"ho":"FIN-044 Ốp tường","gd":"3. Hoàn thiện"},
{"id":"M07","nhom":"M","ten":"Lát mặt bậc, cổ bậc cầu thang","dvt":"m²","cach":"Số bậc nhân (mặt + cổ) nhân chiều rộng","sot":"Chiếu nghỉ, cắt mũi, rãnh chống trượt","dk":"lau","dm":"AK.56220","ho":"FIN-043 Lát đá tự nhiên","gd":"3. Hoàn thiện"},
{"id":"M08","nhom":"M","ten":"Lát bậc tam cấp","dvt":"m²","cach":"Số bậc nhân (mặt + cổ) nhân chiều rộng","cao":true,"dm":"AK.56210","ho":"FIN-043 Lát đá tự nhiên","gd":"3. Hoàn thiện"},
{"id":"M09","nhom":"M","ten":"Đá ngạch cửa, đá bậu cửa sổ","dvt":"m","cach":"Chiều dài từng cửa","sot":"Đếm theo bảng cửa","cao":true,"dm":"AK.56230","ho":"FIN-043 Lát đá tự nhiên","gd":"3. Hoàn thiện"},
{"id":"M10","nhom":"M","ten":"Đá mặt bếp, mặt lavabo","dvt":"m","cach":"Chiều dài mặt đá","sot":"Khoét lỗ chậu, bếp; ranh giới với tủ bếp","cao":true,"dm":"AK.56230","ho":"FIN-043 Lát đá tự nhiên","gd":"3. Hoàn thiện"},
{"id":"M11","nhom":"M","ten":"Nẹp góc, nẹp kết thúc, ron, keo chà","dvt":"m","cach":"Theo góc ngoài và mép ốp","sot":"Giá gạch thường không gồm nẹp","cao":true,"gd":"3. Hoàn thiện"},
{"id":"M12","nhom":"M","ten":"Ốp mặt tiền đá, gạch","dvt":"m²","cach":"Diện tích ốp trừ cửa","sot":"Bát neo, khung treo khi ốp cao","cao":true,"dk":"opngoai","dm":"AK.32120","ho":"FIN-043 Lát đá tự nhiên","gd":"3. Hoàn thiện"},
{"id":"M13","nhom":"M","ten":"Lam trang trí, lam chắn nắng","dvt":"m²","cach":"Theo mặt đứng","sot":"Khung đỡ, sơn ngoài trời","cao":true,"dk":"opngoai","ho":"ARC-040 Lam chắn nắng","gd":"3. Hoàn thiện"},
{"id":"M14","nhom":"M","ten":"Sàn gỗ, sàn nhựa","dvt":"m²","cach":"Diện tích phòng","sot":"Xốp lót, nẹp, len, nền phải phẳng","cao":true,"dk":"sango","gd":"3. Hoàn thiện"},
{"id":"N01","nhom":"N","khoa":"tranphang","ten":"Trần thạch cao phẳng","dvt":"m²","cach":"Diện tích từng phòng","sot":"Tấm chống ẩm cho WC","dk":"thachcao","dm":"AK.66110","ho":"FIN-049 Trần hoàn thiện","gd":"3. Hoàn thiện"},
{"id":"N02","nhom":"N","khoa":"trangiat","ten":"Trần thạch cao giật cấp, hộp rèm, khe đèn","dvt":"m²","cach":"Diện tích triển khai cả thành đứng","sot":"Thành đứng giật cấp","cao":true,"dk":"thachcao","dm":"AK.66210","ho":"FIN-049 Trần hoàn thiện","gd":"3. Hoàn thiện"},
{"id":"N03","nhom":"N","ten":"Nắp thăm trần","dvt":"cái","cach":"Đếm theo vị trí van, máy lạnh, quạt","sot":"Không có trong bản vẽ kiến trúc","cao":true,"dk":"thachcao","gd":"3. Hoàn thiện"},
{"id":"N04","nhom":"N","ten":"Khoét lỗ đèn, miệng gió, gia cường treo quạt","dvt":"vị trí","cach":"Đếm theo mặt bằng trần","sot":"Quạt trần phải treo vào sàn bê tông","dk":"thachcao","gd":"3. Hoàn thiện"},
{"id":"N05","nhom":"N","ten":"Trần nhôm, nhựa, trần ngoài trời","dvt":"m²","cach":"Diện tích","sot":"Trần sảnh, trần ban công","dm":"AK.64320","ho":"FIN-049 Trần hoàn thiện","gd":"3. Hoàn thiện"},
{"id":"N06","nhom":"N","ten":"Vách thạch cao, hộp che ống","dvt":"m²","cach":"Diện tích mặt vách","sot":"Hộp che ống trong WC và bếp","ho":"ARC-034 Vách thạch cao","gd":"3. Hoàn thiện"},
{"id":"N07","nhom":"N","ten":"Bả tường, bả trần trong nhà","dvt":"m²","cach":"Bằng diện tích sơn trong","sot":"Trần thạch cao cũng phải bả","dm":"AK.82510","ho":"FIN-046 Sơn phủ","gd":"3. Hoàn thiện"},
{"id":"N08","nhom":"N","khoa":"sontrong","ten":"Sơn tường trong nhà","dvt":"m²","cach":"Trát trong trừ ốp","sot":"Số lớp lót và phủ","dm":"AK.84112","ho":"FIN-046 Sơn phủ","gd":"3. Hoàn thiện"},
{"id":"N09","nhom":"N","ten":"Sơn trần","dvt":"m²","cach":"Trần bê tông cộng trần thạch cao","sot":"Tách với tường để không sót","cao":true,"dm":"AK.84112","ho":"FIN-046 Sơn phủ","gd":"3. Hoàn thiện"},
{"id":"N10","nhom":"N","khoa":"sonngoai","ten":"Sơn tường ngoài","dvt":"m²","cach":"Trát ngoài trừ ốp","sot":"Bả ngoài trời, mặt trong tường chắn mái","dm":"AK.84114","ho":"FIN-046 Sơn phủ","gd":"3. Hoàn thiện"},
{"id":"N11","nhom":"N","ten":"Sơn gờ chỉ, ô văng, trần ban công","dvt":"m²","cach":"Diện tích triển khai","sot":"Dùng sơn ngoài trời","cao":true,"dm":"AK.84114","ho":"FIN-046 Sơn phủ","gd":"3. Hoàn thiện"},
{"id":"N12","nhom":"N","ten":"Sơn dầu kim loại, lan can, cửa sắt","dvt":"m²","cach":"Diện tích mặt sơn","sot":"Sơn tĩnh điện hay sơn tại chỗ","dm":"AK.83520","ho":"FIN-046 Sơn phủ","gd":"3. Hoàn thiện"},
{"id":"N13","nhom":"N","ten":"Sơn dặm, sửa vết sau khi lắp thiết bị","dvt":"trọn gói","cach":"Theo tổng diện tích sơn","sot":"Luôn xảy ra, ít ai tính","cao":true,"gd":"3. Hoàn thiện"},
{"id":"N14","nhom":"N","ten":"Che phủ bảo vệ gạch, cửa, thiết bị","dvt":"m²","cach":"Diện tích sàn","sot":"Tấm lót sàn khi sơn và lắp đặt","cao":true,"gd":"3. Hoàn thiện"},
{"id":"O01","nhom":"O","ten":"Cửa đi chính","dvt":"m²","cach":"Theo bảng cửa","sot":"Ô thoáng, phào nẹp","dm":"AI.63121","ho":"ARC-037 Cửa đi","gd":"3. Hoàn thiện"},
{"id":"O02","nhom":"O","khoa":"cuaphong","ten":"Cửa phòng","dvt":"bộ","cach":"Đếm theo bảng cửa, đối chiếu mặt bằng","sot":"Bảng cửa hay thiếu so với mặt bằng","cao":true,"ho":"ARC-037 Cửa đi","gd":"3. Hoàn thiện"},
{"id":"O03","nhom":"O","khoa":"cuawc","ten":"Cửa WC","dvt":"bộ","cach":"Bằng số WC","sot":"Vật liệu chịu nước","ho":"ARC-037 Cửa đi","gd":"3. Hoàn thiện"},
{"id":"O04","nhom":"O","ten":"Cửa sổ","dvt":"m²","cach":"Theo bảng cửa","sot":"Ô thoáng cầu thang, cửa WC","dm":"AI.63121","ho":"ARC-038 Cửa sổ","gd":"3. Hoàn thiện"},
{"id":"O05","nhom":"O","khoa":"khoa","ten":"Khóa, tay nắm, bản lề, chặn cửa","dvt":"bộ","cach":"Bằng số cửa đi","sot":"Khóa điện tử tính riêng","cao":true,"ho":"ARC-037 Cửa đi","gd":"3. Hoàn thiện"},
{"id":"O06","nhom":"O","ten":"Lưới chống muỗi","dvt":"m²","cach":"Theo cửa sổ","sot":"Chủ nhà hay hỏi thêm","gd":"3. Hoàn thiện"},
{"id":"O07","nhom":"O","ten":"Khung bảo vệ, song sắt","dvt":"m²","cach":"Theo cửa sổ","sot":"Giếng trời, ô thoáng","cao":true,"gd":"3. Hoàn thiện"},
{"id":"O08","nhom":"O","ten":"Keo chèn khung cửa","dvt":"m","cach":"Chu vi cửa","sot":"Mặt ngoài dễ thấm","gd":"3. Hoàn thiện"},
{"id":"O09","nhom":"O","ten":"Cửa cuốn, cửa gara, mô tơ","dvt":"bộ","cach":"Theo bảng cửa","sot":"Bộ lưu điện, nguồn điện chờ","cao":true,"ho":"ARC-037 Cửa đi","gd":"3. Hoàn thiện"},
{"id":"O10","nhom":"O","ten":"Vách kính, mặt dựng","dvt":"m²","cach":"Diện tích trên mặt đứng","sot":"Khung thép gia cường, keo kết cấu","dk":"matdung","dm":"AI.63231","ho":"ARC-036 Vách kính","gd":"3. Hoàn thiện"},
{"id":"O11","nhom":"O","ten":"Vách tắm kính","dvt":"m²","cach":"Đếm theo WC","sot":"Phụ kiện inox","cao":true,"dm":"AI.63232","ho":"ARC-036 Vách kính","gd":"3. Hoàn thiện"},
{"id":"O12","nhom":"O","ten":"Lan can, tay vịn cầu thang","dvt":"m","cach":"Chiều dài theo độ dốc","sot":"Đoạn chiếu nghỉ và mép sàn ô thang","cao":true,"dk":"lau","dm":"AI.63211","ho":"ARC-039 Lan can","gd":"3. Hoàn thiện"},
{"id":"O13","nhom":"O","ten":"Lan can ban công","dvt":"m","cach":"Chiều dài cạnh hở","sot":"Chân bát, khoan neo","dk":"bancong","dm":"AI.63211","ho":"ARC-039 Lan can","gd":"3. Hoàn thiện"},
{"id":"O14","nhom":"O","ten":"Lan can sân thượng","dvt":"m","cach":"Chiều dài cạnh hở","dk":"maibang","dm":"AI.63211","ho":"ARC-039 Lan can","gd":"3. Hoàn thiện"},
{"id":"O15","nhom":"O","ten":"Thang và nắp thăm mái","dvt":"bộ","cach":"Theo mặt bằng mái","sot":"Lối lên bồn nước","cao":true,"gd":"3. Hoàn thiện"},
{"id":"O16","nhom":"O","ten":"Mái che sảnh, mái kính cường lực","dvt":"m²","cach":"Theo mặt đứng","sot":"Thanh treo, bản mã neo sẵn","gd":"3. Hoàn thiện"},
{"id":"P01","nhom":"P","khoa":"day","ten":"Dây điện chiếu sáng, ổ cắm","dvt":"m","cach":"Chiều dài tuyến nhân số sợi","sot":"Nhân số sợi và dây tiếp địa","cao":true,"dm":"BA.16103","ho":"ELE-053 Cáp điện lõi đồng","gd":"3. Hoàn thiện"},
{"id":"P02","nhom":"P","ten":"Dây trục, cáp nguồn chính","dvt":"m","cach":"Từ đồng hồ đến tủ tổng, tủ tầng","sot":"Đoạn ngoài nhà","cao":true,"dm":"BA.16105","ho":"ELE-054 Cáp điện động lực","gd":"3. Hoàn thiện"},
{"id":"P03","nhom":"P","ten":"Cáp nguồn 3 pha","dvt":"m","cach":"Từ điểm đấu nối đến tủ","dk":"bapha","dm":"BA.16404","ho":"ELE-054 Cáp điện động lực","gd":"3. Hoàn thiện"},
{"id":"P04","nhom":"P","ten":"Dây cấp riêng máy lạnh, bếp từ, máy nước nóng","dvt":"m","cach":"Mỗi thiết bị một tuyến về tủ","sot":"Tuyến công suất lớn không chung ổ cắm","cao":true,"dm":"BA.16104","ho":"ELE-053 Cáp điện lõi đồng","gd":"3. Hoàn thiện"},
{"id":"P05","nhom":"P","ten":"Tủ điện tổng, tủ tầng","dvt":"tủ","cach":"Đếm theo sơ đồ nguyên lý","sot":"Tủ tầng","dm":"BA.15404","ho":"ELE-058 Tủ điện","gd":"3. Hoàn thiện"},
{"id":"P06","nhom":"P","ten":"Aptomat","dvt":"cái","cach":"Đếm theo sơ đồ nguyên lý","sot":"Số nhánh dự phòng","dm":"BA.18202","ho":"ELE-059 Thiết bị đóng cắt","gd":"3. Hoàn thiện"},
{"id":"P07","nhom":"P","ten":"Chống giật, chống sét lan truyền","dvt":"bộ","cach":"Theo sơ đồ nguyên lý","sot":"Nhánh WC, bếp, ngoài trời","cao":true,"dm":"BA.18404","ho":"ELE-059 Thiết bị đóng cắt","gd":"3. Hoàn thiện"},
{"id":"P08","nhom":"P","khoa":"ct","ten":"Công tắc (cả mặt)","dvt":"bộ","cach":"Đếm theo mặt bằng","sot":"Công tắc đảo chiều cầu thang","dm":"BA.17102","ho":"ELE-051 Công tắc","gd":"3. Hoàn thiện"},
{"id":"P09","nhom":"P","khoa":"oc","ten":"Ổ cắm (cả mặt)","dvt":"bộ","cach":"Đếm theo mặt bằng","sot":"Ổ cắm máy giặt, tủ lạnh, hút mùi, bồn cầu điện tử","cao":true,"dm":"BA.17202","ho":"ELE-052 Ổ cắm","gd":"3. Hoàn thiện"},
{"id":"P10","nhom":"P","ten":"Đèn âm trần, ốp trần","dvt":"bộ","cach":"Đếm theo mặt bằng đèn","sot":"Ghi rõ giá đèn hay chỉ công lắp","dm":"BA.13605","ho":"ELE-057 Đèn chiếu sáng","gd":"3. Hoàn thiện"},
{"id":"P11","nhom":"P","ten":"Đèn led dây, nguồn led","dvt":"m","cach":"Theo khe hắt trần","sot":"Bộ nguồn","cao":true,"ho":"ELE-057 Đèn chiếu sáng","gd":"3. Hoàn thiện"},
{"id":"P12","nhom":"P","ten":"Đèn ngoài trời, ban công, cổng, cầu thang","dvt":"bộ","cach":"Đếm theo mặt bằng","sot":"Loại chống nước","cao":true,"dm":"BA.13601","ho":"ELE-057 Đèn chiếu sáng","gd":"3. Hoàn thiện"},
{"id":"P13","nhom":"P","ten":"Quạt hút WC, bếp","dvt":"cái","cach":"Bằng số WC cần hút","sot":"WC không cửa sổ","cao":true,"dm":"BA.11140","ho":"MEP-076 Quạt thông gió","gd":"3. Hoàn thiện"},
{"id":"P14","nhom":"P","ten":"Quạt trần, quạt tường","dvt":"cái","cach":"Đếm theo mặt bằng","dm":"BA.11130","ho":"MEP-076 Quạt thông gió","gd":"3. Hoàn thiện"},
{"id":"P15","nhom":"P","ten":"Đo kiểm, đánh số nhánh, vẽ sơ đồ tủ","dvt":"hệ","cach":"Một lần khi bàn giao","gd":"3. Hoàn thiện"},
{"id":"P16","nhom":"P","ten":"Hệ thống chống sét","dvt":"hệ","cach":"Theo thiết kế","sot":"Kim, dây thoát, cọc, đo điện trở","dk":"set","gd":"3. Hoàn thiện"},
{"id":"P17","nhom":"P","ten":"Máy phát, điện mặt trời","dvt":"hệ","cach":"Theo báo giá nhà cung cấp","sot":"Bộ chuyển nguồn, thủ tục với điện lực","dk":"dudien","gd":"3. Hoàn thiện"},
{"id":"Q01","nhom":"Q","ten":"Dây và ổ mạng, truyền hình","dvt":"điểm","cach":"Đếm theo mặt bằng","sot":"Tủ mạng, bộ phát wifi từng tầng","cao":true,"dk":"diennhe","ho":"ELE-060 Thiết bị điện nhẹ","gd":"3. Hoàn thiện"},
{"id":"Q02","nhom":"Q","ten":"Camera và đầu ghi","dvt":"bộ","cach":"Đếm theo mặt bằng","sot":"Công lắp hay cả thiết bị","dk":"diennhe","dm":"BD.42101","ho":"ELE-060 Thiết bị điện nhẹ","gd":"3. Hoàn thiện"},
{"id":"Q03","nhom":"Q","ten":"Chuông cửa, nhà thông minh","dvt":"bộ","cach":"Theo yêu cầu","sot":"Dây trung tính tại công tắc","dk":"diennhe","ho":"ELE-060 Thiết bị điện nhẹ","gd":"3. Hoàn thiện"},
{"id":"Q04","nhom":"Q","ten":"Báo cháy","dvt":"hệ","cach":"Theo thiết kế","sot":"Đầu báo gas ở bếp","dk":"pccc","dm":"BD.41111","ho":"MEP-079 Thiết bị báo cháy","gd":"3. Hoàn thiện"},
{"id":"Q05","nhom":"Q","ten":"Chữa cháy, bình chữa cháy","dvt":"hệ","cach":"Theo thiết kế","sot":"Bơm, bể, thẩm duyệt và nghiệm thu","cao":true,"dk":"pccc","ho":"MEP-080 Thiết bị chữa cháy","gd":"3. Hoàn thiện"},
{"id":"Q06","nhom":"Q","ten":"Đèn sự cố, đèn thoát hiểm","dvt":"bộ","cach":"Theo thiết kế","dk":"pccc","ho":"ELE-057 Đèn chiếu sáng","gd":"3. Hoàn thiện"},
{"id":"Q07","nhom":"Q","ten":"Thang máy và lắp đặt","dvt":"bộ","cach":"Báo giá nhà cung cấp","sot":"Kiểm định, bảo trì","dk":"thangmay","gd":"3. Hoàn thiện"},
{"id":"Q08","nhom":"Q","ten":"Phần xây dựng cho thang máy","dvt":"trọn gói","cach":"Theo bản vẽ hố thang của hãng","sot":"Hố pit, móc treo, dầm bát ray, ốp cửa tầng, nguồn điện riêng","cao":true,"dk":"thangmay","gd":"3. Hoàn thiện"},
{"id":"R01","nhom":"R","khoa":"xi","ten":"Bồn cầu","dvt":"bộ","cach":"Bằng số WC","sot":"Van góc, dây cấp, vòi xịt","dm":"BB.91201","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R02","nhom":"R","khoa":"lavabo","ten":"Lavabo, vòi, xi phông","dvt":"bộ","cach":"Đếm theo WC","sot":"Lavabo ngoài phòng ăn","dm":"BB.91101","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R03","nhom":"R","ten":"Sen tắm","dvt":"bộ","cach":"Đếm theo WC","sot":"Sen âm tường phải đặt thân trước khi trát","cao":true,"dm":"BB.91401","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R04","nhom":"R","ten":"Bồn tắm","dvt":"bộ","cach":"Theo thiết kế","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R05","nhom":"R","ten":"Chậu, vòi rửa chén","dvt":"bộ","cach":"Đếm theo bếp","sot":"Ranh giới với tủ bếp","cao":true,"dm":"BB.91102","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R06","nhom":"R","khoa":"phieu","ten":"Phễu thu sàn","dvt":"cái","cach":"Đếm WC, ban công, sân phơi, chỗ máy giặt","sot":"Phễu ban công, máy giặt","cao":true,"dm":"BB.91701","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R07","nhom":"R","ten":"Phụ kiện WC: gương, kệ, móc, hộp giấy","dvt":"bộ","cach":"Theo số WC","sot":"Ghi rõ ai cấp","cao":true,"dm":"BB.91901","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R08","nhom":"R","ten":"Vòi sân, vòi máy giặt, vòi sân thượng","dvt":"cái","cach":"Đếm theo mặt bằng","cao":true,"dm":"BB.92001","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R09","nhom":"R","ten":"Van khóa từng tầng, từng WC","dvt":"cái","cach":"Đếm theo sơ đồ","sot":"Van tổng và van một chiều","cao":true,"dm":"BB.86601","ho":"PLB-067 Van nước","gd":"3. Hoàn thiện"},
{"id":"R10","nhom":"R","ten":"Bồn nước mái, chân bồn","dvt":"bộ","cach":"Theo thiết kế","sot":"Phao điện, ống xả tràn","dm":"BB.92102","ho":"PLB-070 Bồn chứa","gd":"3. Hoàn thiện"},
{"id":"R11","nhom":"R","ten":"Bơm cấp nước, bơm tăng áp","dvt":"bộ","cach":"Theo thiết kế","sot":"Tầng trên cùng thường yếu nước","cao":true,"ho":"PLB-069 Bơm cấp thoát","gd":"3. Hoàn thiện"},
{"id":"R12","nhom":"R","ten":"Máy nước nóng","dvt":"bộ","cach":"Đếm theo WC","sot":"Nguồn điện riêng, van an toàn","dk":"nuocnong","dm":"BB.91601","ho":"PLB-068 Thiết bị vệ sinh","gd":"3. Hoàn thiện"},
{"id":"R13","nhom":"R","ten":"Lọc nước tổng","dvt":"bộ","cach":"Theo yêu cầu","sot":"Chừa chỗ và đầu chờ","gd":"3. Hoàn thiện"},
{"id":"R14","nhom":"R","ten":"Máy lạnh và công lắp","dvt":"bộ","cach":"Đếm theo mặt bằng","sot":"Chủ nhà mua máy thì vẫn còn công lắp, giá đỡ, vật tư","cao":true,"dk":"lanh","dm":"BA.12110","ho":"MEP-075 Thiết bị điều hòa","gd":"3. Hoàn thiện"},
{"id":"R15","nhom":"R","ten":"Thiết bị hồ bơi, hồ cảnh","dvt":"hệ","cach":"Báo giá nhà cung cấp","sot":"Phòng máy, đèn, ốp lát hồ","dk":"hoboi","gd":"3. Hoàn thiện"},
{"id":"S01","nhom":"S","ten":"Móng, trụ, giằng tường rào","dvt":"m","cach":"Chiều dài rào","sot":"Rào vẫn cần móng, tính từ đào đất","cao":true,"dk":"rao","gd":"2. Thô"},
{"id":"S02","nhom":"S","ten":"Xây, trát tường rào","dvt":"m²","cach":"Hai mặt","sot":"Mặt ngoài rào","cao":true,"dk":"rao","gd":"2. Thô"},
{"id":"S03","nhom":"S","ten":"Khung sắt, song rào","dvt":"m²","cach":"Diện tích mặt rào","sot":"Sơn sắt","dk":"rao","dm":"AI.11531","ho":"INF-088 Hàng rào","gd":"3. Hoàn thiện"},
{"id":"S04","nhom":"S","ten":"Cổng chính, cổng phụ","dvt":"bộ","cach":"Theo thiết kế","sot":"Ray, mô tơ, khóa","dk":"rao","dm":"AI.11710","ho":"INF-089 Cổng ngoài nhà","gd":"3. Hoàn thiện"},
{"id":"S05","nhom":"S","ten":"Sơn, ốp trụ cổng, tường rào","dvt":"m²","cach":"Diện tích mặt","cao":true,"dk":"rao","dm":"AK.84114","ho":"FIN-046 Sơn phủ","gd":"3. Hoàn thiện"},
{"id":"S06","nhom":"S","ten":"Nền sân, dốc xe lên nhà","dvt":"m²","cach":"Diện tích sân","sot":"Dốc lên vỉa hè, hoàn trả vỉa hè","cao":true,"dk":"san","dm":"AF.11310","ho":"INF-083 Gạch lát sân tự chèn","gd":"2. Thô"},
{"id":"S07","nhom":"S","ten":"Lát sân, lối đi","dvt":"m²","cach":"Diện tích sân","dk":"san","dm":"AK.55310","ho":"INF-083 Gạch lát sân tự chèn","gd":"3. Hoàn thiện"},
{"id":"S08","nhom":"S","ten":"Rãnh, hố thu nước sân","dvt":"m","cach":"Chiều dài rãnh","sot":"Nắp rãnh inox hoặc gang","cao":true,"dk":"san","ho":"INF-085 Rãnh thoát nước","gd":"2. Thô"},
{"id":"S09","nhom":"S","ten":"Đất trồng, cây, cỏ, tưới","dvt":"m²","cach":"Diện tích cây xanh","sot":"Vòi, hệ tưới, chăm sóc ban đầu","dk":"san","ho":"INF-090 Cây cảnh","gd":"3. Hoàn thiện"},
{"id":"S10","nhom":"S","ten":"Đấu nối thoát nước ra cống chung","dvt":"điểm","cach":"Số điểm đấu nối","sot":"Đào đường, xin phép, hoàn trả mặt đường","cao":true,"gd":"2. Thô"},
{"id":"T01","nhom":"T","ten":"Vệ sinh công nghiệp trước bàn giao","dvt":"m²","cach":"Diện tích sàn","sot":"Kính mặt ngoài, bồn nước","cao":true,"gd":"Chung"},
{"id":"T02","nhom":"T","ten":"Tháo dỡ công trình tạm, hoàn trả vỉa hè","dvt":"trọn gói","cach":"Một lần","cao":true,"gd":"Chung"},
{"id":"T03","nhom":"T","ten":"Sửa chữa nhà liền kề do thi công","dvt":"trọn gói","cach":"Khoản dự trù","sot":"Lấy theo biên bản khảo sát ban đầu","cao":true,"dk":"lienke","gd":"Chung"},
{"id":"T04","nhom":"T","ten":"Chạy thử, hướng dẫn sử dụng","dvt":"hệ","cach":"Theo hệ thống","gd":"Chung"},
{"id":"T05","nhom":"T","ten":"Hồ sơ chất lượng, bản vẽ hoàn công","dvt":"bộ","cach":"Một bộ","sot":"Bản vẽ tuyến ống âm","gd":"Chung"},
{"id":"T06","nhom":"T","ten":"Chi phí bảo hành","dvt":"trọn gói","cach":"Theo thời hạn bảo hành","sot":"Trám nứt, sơn dặm, chỉnh cửa","cao":true,"gd":"Chung"},
{"id":"U01","nhom":"U","ten":"Giấy phép xây dựng, hoàn công, lệ phí","dvt":"trọn gói","cach":"Theo địa phương","sot":"Chủ nhà thường nghĩ là đã gồm","cao":true,"gd":"Chung"},
{"id":"U02","nhom":"U","ten":"Đồng hồ điện, nước chính thức","dvt":"bộ","cach":"Theo nhà cung cấp","sot":"Nâng công suất, lên 3 pha","cao":true,"gd":"Chung"},
{"id":"U03","nhom":"U","ten":"Tủ bếp, thiết bị bếp","dvt":"bộ","cach":"Theo thiết kế nội thất","sot":"Gia Phú không làm nội thất, cần ghi loại trừ","cao":true,"ho":"INT-091 Tủ bếp","gd":"Chung"},
{"id":"U04","nhom":"U","ten":"Nội thất rời, tủ áo, rèm","dvt":"bộ","cach":"Theo thiết kế nội thất","sot":"Hộp rèm trần vẫn thuộc phần trần","cao":true,"ho":"INT-092 Tủ áo","gd":"Chung"},
{"id":"U05","nhom":"U","ten":"Đèn trang trí, đèn chùm","dvt":"bộ","cach":"Theo thiết kế","sot":"Công lắp và móc treo chịu lực","cao":true,"ho":"ELE-057 Đèn chiếu sáng","gd":"Chung"},
{"id":"U06","nhom":"U","ten":"Vật tư chủ nhà tự cấp: công lắp, hao hụt, bảo hành","dvt":"trọn gói","cach":"Theo danh mục","sot":"Ai chịu hao hụt và trễ hàng","cao":true,"gd":"Chung"},
{"id":"U07","nhom":"U","ten":"Thuế VAT","dvt":"trọn gói","cach":"Theo phần tổng hợp giá","sot":"Đơn giá vật tư nhập vào đã gồm thuế hay chưa","cao":true,"gd":"Chung"}
];
const CAUHOI=[
{"k":"phado","ma":"Đ01","ten":"Có nhà cũ, công trình cũ phải tháo dỡ?","doc":"Khảo sát hiện trạng"},
{"k":"lienke","ma":"Đ02","ten":"Có nhà liền kề sát ranh?","doc":"Khảo sát, mặt bằng tổng thể"},
{"k":"hem","ma":"Đ03","ten":"Đường hẹp, xe tải hoặc xe bồn không vào tận nơi?","doc":"Khảo sát"},
{"k":"tonnen","ma":"Đ04","ten":"Nền thấp, phải tôn nền?","doc":"Khảo sát, mặt cắt"},
{"k":"coc","ma":"Đ05","ten":"Móng cọc bê tông (ép hoặc khoan nhồi)?","doc":"Kết cấu móng"},
{"k":"ep","ma":"Đ06","ten":"Cọc ép (vuông hoặc ly tâm)?","doc":"Kết cấu móng"},
{"k":"nhoi","ma":"Đ07","ten":"Cọc khoan nhồi?","doc":"Kết cấu móng"},
{"k":"cutram","ma":"Đ08","ten":"Gia cố cừ tràm?","doc":"Kết cấu móng"},
{"k":"ham","ma":"Đ09","ten":"Có tầng hầm hoặc bán hầm?","doc":"Mặt cắt, kết cấu"},
{"k":"lau","ma":"Đ10","ten":"Có từ 2 tầng trở lên (có cầu thang bộ)?","doc":"Kiến trúc"},
{"k":"thangmay","ma":"Đ11","ten":"Có thang máy (kể cả chừa hố chờ)?","doc":"Kiến trúc, kết cấu"},
{"k":"vach","ma":"Đ12","ten":"Có vách BTCT?","doc":"Kết cấu"},
{"k":"thep","ma":"Đ13","ten":"Có kết cấu thép (cột, dầm, sàn thép)?","doc":"Kết cấu"},
{"k":"maibang","ma":"Đ14","ten":"Có mái bằng hoặc sân thượng BTCT?","doc":"Mặt bằng mái"},
{"k":"maiton","ma":"Đ15","ten":"Có mái tôn?","doc":"Mặt bằng mái"},
{"k":"maingoi","ma":"Đ16","ten":"Có mái ngói?","doc":"Mặt bằng mái"},
{"k":"bancong","ma":"Đ17","ten":"Có ban công hoặc lô gia?","doc":"Kiến trúc"},
{"k":"sankhau","ma":"Đ18","ten":"Có giếng trời hoặc mái kính lấy sáng?","doc":"Kiến trúc"},
{"k":"matdung","ma":"Đ19","ten":"Có vách kính lớn hoặc mặt dựng kính?","doc":"Mặt đứng, bảng cửa"},
{"k":"opngoai","ma":"Đ20","ten":"Mặt tiền có ốp đá, gạch hoặc lam trang trí?","doc":"Mặt đứng"},
{"k":"thachcao","ma":"Đ21","ten":"Có trần thạch cao?","doc":"Mặt bằng trần"},
{"k":"sango","ma":"Đ22","ten":"Có sàn gỗ hoặc sàn nhựa?","doc":"Mặt bằng lát sàn"},
{"k":"bengam","ma":"Đ23","ten":"Có bể nước ngầm?","doc":"Cấp nước"},
{"k":"tuhoai","ma":"Đ24","ten":"Làm bể tự hoại mới?","doc":"Thoát nước"},
{"k":"hoboi","ma":"Đ25","ten":"Có hồ bơi hoặc hồ cảnh?","doc":"Kiến trúc"},
{"k":"rao","ma":"Đ26","ten":"Có tường rào, cổng?","doc":"Mặt bằng tổng thể"},
{"k":"san","ma":"Đ27","ten":"Có sân, lối đi, cây xanh?","doc":"Mặt bằng tổng thể"},
{"k":"bapha","ma":"Đ28","ten":"Dùng điện 3 pha?","doc":"Điện"},
{"k":"dudien","ma":"Đ29","ten":"Có máy phát hoặc điện mặt trời?","doc":"Điện, yêu cầu của chủ nhà"},
{"k":"lanh","ma":"Đ30","ten":"Có máy lạnh (kể cả chỉ đi ống chờ)?","doc":"Điều hòa"},
{"k":"nuocnong","ma":"Đ31","ten":"Có hệ thống nước nóng?","doc":"Cấp nước"},
{"k":"diennhe","ma":"Đ32","ten":"Có camera, mạng, chuông cửa, nhà thông minh?","doc":"Điện nhẹ"},
{"k":"pccc","ma":"Đ33","ten":"Có yêu cầu PCCC?","doc":"Phòng cháy, công năng"},
{"k":"set","ma":"Đ34","ten":"Có hệ thống chống sét?","doc":"Điện"},
{"k":"moi","ma":"Đ35","ten":"Có xử lý chống mối?","doc":"Yêu cầu của chủ nhà"}
];
const SOLIEU=[
{"k":"gfa","ten":"Tổng diện tích sàn xây dựng (không tính mái)","dv":"m²"},
{"k":"tang","ten":"Số tầng","dv":"tầng"},
{"k":"wc","ten":"Số phòng vệ sinh","dv":"phòng"},
{"k":"tim","ten":"Số tim cọc ép","dv":"tim"},
{"k":"ldai","ten":"Chiều dài thiết kế một tim cọc","dv":"m"},
{"k":"ml","ten":"Số máy lạnh","dv":"bộ"}
];
const HOSO=[
{"k":"h1","ten":"Phối cảnh, mặt bằng, mặt đứng, mặt cắt","nhom":"G, H, M, N, O, S"},
{"k":"h2","ten":"Bảng thống kê cửa","nhom":"E, H, M, O"},
{"k":"h3","ten":"Mặt bằng lát sàn, chi tiết WC","nhom":"I, M, R"},
{"k":"h4","ten":"Mặt bằng trần, đèn","nhom":"N, P"},
{"k":"h5","ten":"Mặt bằng mái, chi tiết sê nô, thoát mái","nhom":"E, F, I, L"},
{"k":"h6","ten":"Bảng vật liệu hoàn thiện (hãng, mã, quy cách)","nhom":"M, N, O, P, R"},
{"k":"h7","ten":"Kết cấu móng, cọc","nhom":"B, C"},
{"k":"h8","ten":"Kết cấu cột, dầm, sàn, thang và thống kê thép","nhom":"E"},
{"k":"h9","ten":"Chi tiết điển hình: lanh tô, bổ trụ, giằng tường","nhom":"E, G"},
{"k":"h10","ten":"Điện: mặt bằng, sơ đồ nguyên lý","nhom":"K, P"},
{"k":"h11","ten":"Cấp thoát nước: mặt bằng, sơ đồ không gian","nhom":"D, L, R"},
{"k":"h12","ten":"Điều hòa, thông gió","nhom":"L, R"},
{"k":"h13","ten":"Điện nhẹ, PCCC","nhom":"K, Q"},
{"k":"h14","ten":"Mặt bằng tổng thể, tường rào, sân, đấu nối","nhom":"D, S"},
{"k":"h15","ten":"Báo cáo địa chất","nhom":"B, C, D"},
{"k":"h16","ten":"Biên bản khảo sát hiện trạng, ảnh đường vào","nhom":"A, T"},
{"k":"h17","ten":"Yêu cầu của chủ nhà và danh mục chủ nhà tự cấp","nhom":"U"}
];
const SOAT=[
{"k":"c1","ten":"Ván khuôn / bê tông cột (m²/m³)","tren":"vkcot","duoi":"btcot","lo":10,"hi":20,"y":"Cột 200x200 cho 20; cột 300x300 cho 13,3; cột to hơn thì thấp hơn"},
{"k":"c2","ten":"Ván khuôn / bê tông dầm (m²/m³)","tren":"vkdam","duoi":"btdam","lo":8,"hi":16,"y":"Dầm 200x400, sàn 100 cho 13,3"},
{"k":"c3","ten":"Ván khuôn / bê tông sàn (m²/m³)","tren":"vksan","duoi":"btsan","lo":6,"hi":11,"y":"Bằng 1 chia chiều dày: sàn 100 cho 10; sàn 150 cho 6,7"},
{"k":"c4","ten":"Thép / bê tông móng (kg/m³)","tren":"tmong","duoi":"btmong","lo":50,"hi":140,"y":"Thấp: thiếu thép chờ. Cao: thiếu bê tông"},
{"k":"c5","ten":"Thép / bê tông giằng móng (kg/m³)","tren":"tgiang","duoi":"btgiang","lo":90,"hi":220,"y":"Thấp: thiếu đai hoặc thép nối"},
{"k":"c6","ten":"Thép / bê tông cột (kg/m³)","tren":"tcot","duoi":"btcot","lo":130,"hi":320,"y":"Thấp: thiếu đai, nối chồng, thép chờ"},
{"k":"c7","ten":"Thép / bê tông dầm (kg/m³)","tren":"tdam","duoi":"btdam","lo":110,"hi":260,"y":"Thấp: thiếu đai, thép gối"},
{"k":"c8","ten":"Thép / bê tông sàn (kg/m³)","tren":"tsan","duoi":"btsan","lo":60,"hi":140,"y":"Thấp: thiếu thép mũ hoặc lớp trên"},
{"k":"c9","ten":"Thép / bê tông cầu thang (kg/m³)","tren":"tthang","duoi":"btthang","lo":70,"hi":180,"y":"Thấp: thiếu chiếu nghỉ hoặc dầm thang"},
{"k":"c10","ten":"Tổng bê tông khung, móng / diện tích sàn (m³/m²)","tren":"btmong+btgiang+btcot+btdam+btsan+btthang","duoi":"@gfa","lo":0.22,"hi":0.55,"y":"Chưa gồm sàn mái, vách, hầm"},
{"k":"c11","ten":"Tổng thép khung, móng / diện tích sàn (kg/m²)","tren":"tmong+tgiang+tcot+tdam+tsan+tthang","duoi":"@gfa","lo":22,"hi":70,"y":"Chưa gồm sàn mái, vách, hầm"},
{"k":"c12","ten":"Đắp trả + chở đi / đào","tren":"dap+chodat","duoi":"dao","lo":0.9,"hi":1.2,"y":"Đất đào phải đi đâu đó: lấp lại hoặc chở đi (cùng đo nguyên thổ)"},
{"k":"c13","ten":"Ép cọc / (số tim x chiều dài)","tren":"ep","duoi":"@coc","lo":0.95,"hi":1.05,"y":"Lệch là đếm sót tim hoặc sai chiều dài"},
{"k":"c14","ten":"Trát tường / hai mặt tường xây","tren":"totrong+tongoai","duoi":"x100*20+x200*10","lo":0.85,"hi":1.15,"y":"Quy đổi: tường 100 là 20 m² mặt cho 1 m³, tường 200 là 10 m²"},
{"k":"c15","ten":"Sơn trong / (trát trong - ốp WC)","tren":"sontrong","duoi":"totrong-op","lo":0.85,"hi":1.2,"y":"Cao hơn khi có sơn cột dầm; thấp là sót mặt tường"},
{"k":"c16","ten":"Sơn ngoài / trát ngoài","tren":"sonngoai","duoi":"tongoai","lo":0.7,"hi":1.1,"y":"Thấp hơn khi có ốp mặt tiền"},
{"k":"c17","ten":"Dàn giáo ngoài / trát ngoài","tren":"giao","duoi":"tongoai","lo":0.9,"hi":1.5,"y":"Dàn giáo không trừ cửa nên thường lớn hơn"},
{"k":"c18","ten":"Lát nền trong nhà / diện tích sàn","tren":"lat+latwc","duoi":"@gfa","lo":0.6,"hi":0.92,"y":"Phần còn lại là tường, cột, ô thang; thấp hơn nếu có sàn gỗ"},
{"k":"c19","ten":"Cán nền / tổng lát","tren":"can","duoi":"lat+latwc+latbc","lo":0.85,"hi":1.1,"y":"Chỗ nào lát thường phải cán"},
{"k":"c20","ten":"Len chân tường / lát nền phòng (m/m²)","tren":"len","duoi":"lat","lo":0.4,"hi":1.3,"y":"Phòng nhỏ thì cao"},
{"k":"c21","ten":"Chống thấm WC / lát WC","tren":"ctwc","duoi":"latwc","lo":1.2,"hi":3,"y":"Dưới 1,2 là chưa tính vén chân tường"},
{"k":"c22","ten":"Ốp WC / lát WC","tren":"op","duoi":"latwc","lo":3.5,"hi":9,"y":"WC 1,5 x 2,5 m ốp cao 2,4 m cho khoảng 4,7"},
{"k":"c23","ten":"Trần thạch cao / diện tích sàn","tren":"tranphang+trangiat","duoi":"@gfa","lo":0.3,"hi":1,"y":"Thấp hơn nếu chỉ đóng vài phòng"},
{"k":"c24","ten":"Đế âm / (công tắc + ổ cắm)","tren":"de","duoi":"ct+oc","lo":1,"hi":1.5,"y":"Phần dư là đế điện nhẹ và hộp nối"},
{"k":"c25","ten":"Dây điện / ống luồn","tren":"day","duoi":"ong","lo":2,"hi":4.5,"y":"Dưới 2 là quên nhân số sợi"},
{"k":"c26","ten":"Bồn cầu / số WC","tren":"xi","duoi":"@wc","lo":1,"hi":1,"y":"WC nào cũng có"},
{"k":"c27","ten":"Lavabo / số WC","tren":"lavabo","duoi":"@wc","lo":1,"hi":1.5,"y":"Có thể thêm lavabo ngoài"},
{"k":"c28","ten":"Phễu thu / số WC","tren":"phieu","duoi":"@wc","lo":1,"hi":4,"y":"Cộng ban công, sân phơi, máy giặt"},
{"k":"c29","ten":"Cửa WC / số WC","tren":"cuawc","duoi":"@wc","lo":1,"hi":1,"y":"Phòng tắm và vệ sinh tách riêng thì cao hơn"},
{"k":"c30","ten":"Khóa / (cửa phòng + cửa WC)","tren":"khoa","duoi":"cuaphong+cuawc","lo":1,"hi":1.4,"y":"Cửa chính, cửa phụ có thêm khóa"},
{"k":"c31","ten":"Ống đồng / số máy lạnh (m/bộ)","tren":"ongdong","duoi":"@ml","lo":3,"hi":18,"y":"Quá thấp là thiếu đoạn lên mái"}
];
const GIAIDOAN=[
"Chung",
"1. Cọc",
"2. Thô",
"3. Hoàn thiện"
];
const XULY=[
"Gộp mã khác",
"Chủ nhà tự làm",
"Ngoài báo giá",
"Không có ở nhà này"
];
// Phần tính, không đụng tới giao diện. Luật giống hệt file Excel mẫu.
const CAN_XU_LY=['SÓT','THIẾU GIÁ','THIẾU LÝ DO','KIỂM LẠI'];
const so=v=>typeof v==='number'&&isFinite(v)?v:null;

// Đọc số kiểu Việt Nam và phép tính: "1.200,5", "3,5*4,2+2x1,1"
function docSo(s){
  s=String(s??'').replace(/\s/g,'').replace(/^=/,'').replace(/[x×X]/g,'*').replace(/[÷:]/g,'/').replace(/[−–]/g,'-');
  if(!s) return {v:null};
  const tk=s.match(/\d[\d.,]*|[-+*/()]/g)||[];
  if(tk.join('')!==s) return {loi:true};
  let i=0,hong=false;
  const num=t=>{
    if(t.includes(',')){ if(!/^(\d+|\d{1,3}(\.\d{3})+),\d+$/.test(t)) hong=true; return +t.replace(/\./g,'').replace(',','.'); }
    if(/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) return +t.replace(/\./g,'');
    if(!/^\d+(\.\d+)?$/.test(t)) hong=true;
    return +t;
  };
  const nt=()=>{ const t=tk[i++];
    if(t==='-') return -nt();
    if(t==='('){ const v=cong(); if(tk[i++]!==')') hong=true; return v; }
    if(t===undefined||!/^\d/.test(t)){ hong=true; return 0; }
    return num(t); };
  const nhan=()=>{ let v=nt(); while(tk[i]==='*'||tk[i]==='/') v=tk[i++]==='*'?v*nt():v/nt(); return v; };
  const cong=()=>{ let v=nhan(); while(tk[i]==='+'||tk[i]==='-') v=tk[i++]==='+'?v+nhan():v-nhan(); return v; };
  const v=cong();
  if(hong||i<tk.length||!isFinite(v)) return {loi:true};
  return {v:Math.round(v*1e6)/1e6,bt:tk.length>1?s:''};
}
const canBoc=(d,ct)=>!(d.dk&&(ct.kb||{})[d.dk]==='Không');
function trangThai(d,r,ct){
  r=r||{}; const kl=so(r.kl);
  if(r.xl) return kl!==null?'KIỂM LẠI':(r.gc||'').trim()?'Đã xử lý':'THIẾU LÝ DO';
  if(!canBoc(d,ct)) return kl===null?'Không áp dụng':'KIỂM LẠI';
  if(kl===null) return 'SÓT';
  if(kl<=0) return 'KIỂM LẠI';
  return ct.kiemgia&&so(r.dg)===null?'THIẾU GIÁ':'Đủ';
}
const thanhTien=r=>r&&so(r.kl)!==null&&so(r.dg)!==null?r.kl*r.dg:0;
function tinhSoat(ds,rec,ct,ng){
  const kh={}; ds.forEach(d=>{ if(d.khoa) kh[d.khoa]=so((rec(d.id)||{}).kl)||0; });
  const sl=k=>so((ct.so||{})[k])||0;
  // biểu thức chỉ gồm + - và nhân hệ số, ví dụ "x100*20+x200*10"
  const tinh=e=>e==='@coc'?sl('tim')*sl('ldai'):e[0]==='@'?sl(e.slice(1)):
    (e.match(/[+-]?[^+-]+/g)||[]).reduce((t,p)=>{ const am=p[0]==='-'; const [k,h]=p.replace(/^[+-]/,'').split('*'); return t+(am?-1:1)*(kh[k]||0)*(h?+h:1); },0);
  return SOAT.map(c=>{
    const n=(ng||{})[c.k]||{},lo=so(n.lo)??c.lo,hi=so(n.hi)??c.hi,a=tinh(c.tren),b=tinh(c.duoi),tl=b>0?a/b:null;
    const x=tl===null?0:Math.round(tl*1000)/1000;
    const kq=a===0&&b===0?'Chưa có số liệu':a<=0||b<=0?'SÓT MỘT VẾ':x>=lo&&x<=hi?'Hợp lý':'NGOÀI NGƯỠNG';
    const ld=((ct.sc||{})[c.k]||'').trim();
    return {...c,lo,hi,a,b,tl,kq,ld,ton:!ld&&(kq==='SÓT MỘT VẾ'||kq==='NGOÀI NGƯỠNG')};
  });
}
function tongHop(ds,rec,ct,ng){
  const o={nhom:{},gd:{},ton:0,sotCao:0,tien:0,bo:[],dsTon:[]};
  const moi=()=>({can:0,xong:0,ton:0,tien:0,tt:{}});
  NHOM.forEach(n=>o.nhom[n.ma]=moi()); GIAIDOAN.forEach(g=>o.gd[g]=moi());
  ds.forEach(d=>{ const r=rec(d.id),t=trangThai(d,r,ct),tien=thanhTien(r),ton=CAN_XU_LY.includes(t);
    for(const x of [o.nhom[d.nhom],o.gd[d.gd]]){ x.can+=canBoc(d,ct); x.ton+=ton; x.xong+=t==='Đủ'||t==='Đã xử lý'; x.tien+=tien; x.tt[t]=(x.tt[t]||0)+1; }
    o.tien+=tien; if(ton){ o.ton++; o.dsTon.push({d,t}); } if(t==='SÓT'&&d.cao) o.sotCao++;
    if(r&&r.xl) o.bo.push({d,r}); });
  o.kbTrong=CAUHOI.filter(q=>!(ct.kb||{})[q.k]).length;
  o.hsThieu=HOSO.filter(h=>!['Đủ','Không cần'].includes(((ct.hs||{})[h.k]||{}).tt)).length;
  o.soat=tinhSoat(ds,rec,ct,ng); o.scTon=o.soat.filter(x=>x.ton).length;
  o.viec=o.ton+o.kbTrong+o.hsThieu+o.scTon;
  return o;
}

// Ghép gói khối lượng của webapp Bóc khối lượng vào dòng BoQ. Không đụng tới giao diện.
// Đích: 'C06' = cộng khối lượng và tiền; '+F05' = chỉ cộng tiền (khối lượng đã tính ở công tác khác cùng dòng).
const CHUNG=[
 ['AB.(11|25)','C02'],['AB.65','C14'],['AB.66','C15'],['AB.41','C16'],['AC.(25|26)|X.EP','B04'],['X.COC','B03'],['AC.293','B06'],['AC.122','B15'],['AA.224','C01'],
 ['AF.111','C05'],['AF.(112|311)','C06'],['AF.(113|312)','C19'],['AF.811[12]','C07'],['AF.611','C08'],
 ['AF.(122|322)','E01'],['AF.(8113|8914)','E02'],['AF.614','E03'],['AF.(121|321)','E04'],['AF.(813|8912)','E05'],['AF.613','E06'],
 ['AF.123','E07'],['AF.(8114|8913)','E08'],['AF.615','E09'],['AF.124','E10'],['AF.(81151|8911)','E11'],['AF.617','E12'],
 ['AF.126','E16'],['AF.81161','E17'],['AF.618','E18'],['AF.125','E19'],['AF.81152','E20'],['AF.616','E21'],
 ['AE.51','C12'],['AE.(63|521)','G01'],['AE.64','G02'],['AK.212','H01'],['AK.211','H02'],['AK.(221|231)','H04'],['AK.232','H05'],['AK.251','H06'],['AK.411','H08'],['AK.421','H10'],
 ['AI.112','F05'],['AI.61131','+F05'],['AK.122','F06'],['AL.611','A10'],
 ['AK.512[89]','M01'],['AK.5124','M02'],['AK.5125','M03'],['AK.3123','M06'],['AK.5621','M08'],['AK.5622','M07'],['AK.661','N01'],['AK.662','N02'],['AK.825','N07'],['AK.84(112|222)','N08'],['AK.84(114|224)','N10'],
 ['BA.144','K01'],['BA.15402','K02'],['BA.161','P01'],['BA.15404','P05'],['BA.182','P06'],['BA.171','P08'],['BA.172','P09'],['BA.136','P10'],['BA.111','P13'],['BA.121','R14'],
 ['BB.42','L01'],['BB.801','L03'],['BB.866','R09'],['BB.41','L04'],['BB.75','L07'],['X.ONGDONG','L11'],
 ['BB.912','R01'],['BB.920','+R01'],['BB.91101','R02'],['BB.91102','R05'],['BB.919','R07'],['BB.914','R03'],['BB.917','R06'],['BB.916','R12'],['BB.921','R10'],['X.BOM','R11']];
// Riêng từng cấu kiện, xét trước bảng chung. '*' = cả cấu kiện vào một dòng. Đích có thể là hàm (tên dòng, có ở mái).
const RIENG={
 'be-btct':[['*',t=>/hoại|phốt/i.test(t)?'D09':/nước/i.test(t)?'D10':null]], 'ho-ga':[['*','D11']],
 'nen-tret':[['AF.611','C20']], 'da-kieng':[['AF.(123|323)','C09'],['AF.(8114|8913)','C10'],['AF.615','C11']],
 'dam':[['AF.323','E07']],
 'san':[['AF.(323|124)',(t,m)=>m?'E13':'E10'],['AF.(81151|8911)',(t,m)=>m?'E14':'E11'],['AF.617',(t,m)=>m?'E15':'E12']],
 'se-no':[['AF.125','E22'],['AF.','+E22'],['AK.921','I04']], 'cau-thang':[['AE.54','G04']], 'tam-cap':[['AE.54','G05']],
 'nen-wc':[['AK.921','I01']], 'lat-san':[['AK.921',(t,m)=>m?'I03':'I02']], 'mai-btct':[['AK.921','I03'],['AK.411','H10']],
 'op-tuong':[['AK.311',t=>/bếp/i.test(t)?'M05':'M04']], 'son-ngoai':[['AK.825','+N10']], 'son-tran':[['AK.84','N09']], 'tran-tc':[['AK.84','N09']],
 'mat-bep':[['*','M10']], 'cua-phong':[['*','O02']], 'cua-wc':[['*','O03']], 'cua-cuon':[['*','O09']],
 'cua-nhom':[['*',t=>/sổ/i.test(t)?'O04':/đi|chính/i.test(t)?'O01':null]],
 'lan-can':[['*',(t,m)=>m?'O14':'O13']], 'tay-vin':[['*','O12']], 'mai-kinh':[['*','F11']],
 'diem-ml':[['BA.161','P04']], 'diem-nl':[['BA.161','P04']], 'truc-dien':[['BA.161','P02']],
 'cap-nuoc':[['BB.42',t=>/nóng/i.test(t)?'L02':'L01']], 'thoat-nuoc':[['BB.41',t=>/mưa/i.test(t)?'L06':/hơi/i.test(t)?'L05':'L04']]};
const _rx=new Map(),khop=(p,ma)=>{ let r=_rx.get(p); if(!r) _rx.set(p,r=new RegExp('^('+p.replace(/\./g,'\\.')+')')); return r.test(ma); };
const DEM=['bộ','cái','bể'];

function dichCua(x,ma){ for(const [p,d] of RIENG[x.k]||[]) if(p==='*'||khop(p,ma)) return {d:typeof d==='function'?d(x.n||x.t,x.m):d,ca:p==='*'};
  for(const [p,d] of CHUNG) if(khop(p,ma)) return {d,ca:false}; return {d:null,ca:false}; }
// Khối lượng theo đơn vị của dòng đích: đúng đơn vị công tác, rồi đơn vị cấu kiện, rồi đếm số cấu kiện
const klTheo=(dvt,x,q,dv)=>dvt===dv?q:dvt===x.dv?x.kl:DEM.includes(dvt)?x.sl:null;

return {NHOM,DONG,CAUHOI,SOLIEU,HOSO,SOAT,GIAIDOAN,XULY,CAN_XU_LY,docSo,canBoc,trangThai,tongHop,dichCua,klTheo};
})();
