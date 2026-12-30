# GP–TA · SketchUp

Ứng dụng chạy cục bộ trên Windows để xem mô hình SketchUp, đo bóc cấu kiện AISu, tính theo thư viện GP–TA và xuất Excel. Bạn cũng có thể chọn mẫu trong thư viện và nhập khối lượng thủ công.

## KL Model → BoQ mẫu → KLCT → Báo giá

**KL Model** lưu số đo gốc và giá tham chiếu. Chọn **Rà soát BoQ** để mở toàn bộ 265 đầu việc, gồm cả những mục chưa có khối lượng. Để kiểm tra một cấu kiện, mở dòng rồi chọn mã BoQ. Bạn sẽ thấy phần đóng góp của dòng đó và tổng nguồn trên tất cả các tầng. Mở từng tầng để đối chiếu hoặc chọn **Về dòng KL Model**.

**Nguồn khối lượng** cho biết số liệu của mỗi mã đến từ đâu. Mã và tên đều lấy từ mẫu BoQ. **KL Model** gồm số đo từ mô hình và khối lượng tính theo định mức từ các số đo đó. **Chỉ có trong mẫu** là mục chưa có số liệu. **BoQ nhập** là dữ liệu từ tệp JSON. **Nhập tay** là dòng người dùng thêm thủ công. **Chốt tay** thay số dùng để tính nhưng vẫn giữ số gốc. Chọn bộ lọc nguồn hoặc mở một dòng **Nhiều nguồn** để xem các phần đóng góp.

**Bảng BoQ** ưu tiên các nhóm có số đo. Chọn **Đã có**, **Tạm tính**, **Chưa có**, **Bỏ qua** hoặc **Ngoài phạm vi** để lọc nhanh. **Bổ sung** mở biểu mẫu nhập khối lượng và đơn giá. Chỉ khi bấm **Ghi nhận vào KLCT** thì dữ liệu mới được lưu. **Chờ ghép** liệt kê từng công tác cần chọn mã. Một cấu kiện có thể gồm nhiều công tác và nhiều dòng có thể cùng góp vào một mã. Vào **Phát sinh & kiểm tra** để soát chéo, xem phạm vi, hồ sơ và tổng hợp.

**BoQ mẫu** giữ 265 mã thuộc 20 nhóm, 35 câu hỏi, 6 số liệu, 17 hồ sơ và 31 tỷ lệ của mẫu Gia Phú. Bắt đầu ở trạng thái **Chưa xử lý**. **Ghi nhận** đưa từng đầu việc vào KLCT. **Bỏ qua** loại mục đó khỏi KLCT và báo giá, vẫn giữ dữ liệu nguồn. Bấm lại **Ghi nhận** để khôi phục. Có thể thao tác hàng loạt theo nhóm trong bộ lọc hiện tại. Nút ghi nhận hàng loạt chỉ lấy các mục đã ghép, chưa xử lý và trong phạm vi đang hiển thị. Các tỷ lệ soát chéo vẫn dùng khối lượng chưa xử lý, bỏ qua phần đã loại.

**KLCT** hiển thị nguồn, điều chỉnh, khối lượng chốt, đơn giá bán trước VAT và thành tiền. Bấm vào dòng để nhập tổng khối lượng mới hoặc chỉnh đơn giá trực tiếp riêng. Để trống để theo nguồn. Các mục đã ghi nhận sẽ cập nhật khi thay đổi nguồn. KLCT lấy đơn giá trực tiếp bình quân theo khối lượng trước khi áp dụng quy tắc giá. Dòng thiếu khối lượng, thiếu giá hoặc ngoài phạm vi chưa được cộng tiền.

**Phát sinh** trong BoQ mẫu dùng giá bán trước VAT và cũng cần ghi nhận. Phát sinh cũ được giữ để người dùng chọn lại.

**Nhập JSON BoQ** đọc `du-lieu-cong-trinh.json` trong ZIP. Chọn công trình cần tạo bản sao mới, không ghi đè dự án đang mở. Bản sao không có cảnh 3D. Khi dùng trên web, dự án nhập sẽ được lưu chung. **Xuất Excel BoQ** tạo bảng rà soát kèm các nguồn và số liệu đối chiếu.

## Báo giá Gia Phú

Chọn công trình rồi mở **Báo giá** cạnh **KLCT**. Nhập số báo giá, thông tin khách hàng, phạm vi công việc. Quản lý khoản phát sinh trong **BoQ mẫu**. Mặc định giá chưa bao gồm VAT và tổng tiền được làm tròn đến nghìn đồng. Khi bật VAT, ứng dụng dùng tỷ lệ trong **Quy tắc giá**.

**Lưu báo giá** lưu thiết lập trong công trình. Khối lượng và đơn giá cập nhật theo KLCT. Chọn **In / Lưu PDF** để giữ bản A4 tại thời điểm gửi khách. Có thể bật hoặc tắt bảng đơn giá tổng hợp và phụ lục khối lượng trong phần **Điều khoản và phụ lục**.

Kiểm tra cảnh báo tạm tính trước khi gửi. Các đối tượng chưa ghi vào bảng bóc và các dòng chưa đủ điều kiện tính giá chưa được cộng vào báo giá.

## Chạy trên Windows

Dùng Python 3.13 bản 64 bit và Python Launcher (`py`). Khi có SketchUp, bản local ưu tiên SketchUpAPI.dll. Nếu không có, app dùng trình đọc SKP độc lập như bản web.

Mở PowerShell trong thư mục dự án và chạy

```powershell
py -3 -m pip install -r requirements.txt
.\start.cmd
```

Mở [Bóc khối lượng](http://127.0.0.1:8768/#boc-khoi-luong) nếu trình duyệt chưa tự mở. Để xem log khi khởi động, chạy `py -3 server.py` thay cho `start.cmd`.

## Bản web dùng chung trên Dokploy

Compose chạy dịch vụ web cổng 8000 và PostgreSQL 17 qua Unix socket riêng, không mở cổng TCP. Gắn HTTPS cho bkl.giaphucorp.vn vào web. Web chỉ khởi động khi tạo hoặc kiểm tra bảng thành công. Kiểm tra kết nối thật qua /api/health. Các volume data và credentials cần được giữ khi triển khai lại. Sao lưu ngoài máy chủ bằng pg_dump -U bkl -d bkl -Fc trong dịch vụ database và kiểm tra khôi phục trên cơ sở dữ liệu riêng.

Bất kỳ ai truy cập được trang đều có thể xem, sửa và xóa dữ liệu chung. Chỉ nhập dữ liệu được phép công khai. Mọi thay đổi công trình, giá và định mức ghi vào documents. Bảng history giữ tối đa 30 phiên bản trước cho mỗi đường dẫn. Khi có xung đột, tải lại trang trước khi cập nhật. Cơ sở dữ liệu web độc lập với SQLite cục bộ.

Chọn tệp SKP đời mới dạng ZIP (tối đa 64 MB) ở **Mô hình 3D**. Web gửi tệp tới dịch vụ reader qua Unix socket riêng, không cấp mạng cho trình đọc, chỉ xử lý một mô hình mỗi lần. Trình đọc dùng [skppy 0.10.0](https://pypi.org/project/skppy/0.10.0/) và mapbox-earcut. Tệp gốc nằm trong thư mục tạm và bị xóa sau khi đọc. Cảnh đã bóc được nén trong bảng model_scenes (tổng tối đa 2 GB). Cảnh chưa gắn với công trình sau 2 giờ được dọn ở lần nhập tiếp theo. Ai có địa chỉ web đều có thể xem cảnh đã gắn với công trình. Chọn lại tệp để đổi cảnh. Các dự án cũ chưa có cảnh lưu cần nhập lại để dùng trên nhiều máy.

Nên kiểm tra lại mô hình có đối tượng ẩn, thư mục thẻ, mặt cắt, vật liệu có họa tiết hoặc nhóm lồng nhau. Bộ đọc độc lập chưa hỗ trợ đầy đủ mọi phiên bản, cách hiển thị và thuộc tính của SketchUp. Chỉ tự bóc những cấu kiện có dữ liệu AISu phù hợp.

## Dùng lần đầu

1. Tạo công trình bằng tên. App tự nhận tầng khi nhập mô hình AISu.
2. Vào **Mô hình 3D** và chọn tệp SKP, tối đa 200 MB ở bản local hoặc 64 MB trên web. Bóc tự động cần các thuộc tính AISu mà trình đọc hỗ trợ. Nút **Mở lầu 1 AISu** chỉ hoạt động khi có tệp riêng `Lau-1-AISu.skp` trong thư mục cha của repo.
3. Kiểm tra các dòng ở **Bóc khối lượng**, đặc biệt là tầng, quy cách, kích thước, ô mở và mẫu cần xác nhận. App tự thêm tầng có cấu kiện theo nhãn AISu. Các cửa thiếu nhãn được xếp theo cao độ nếu có. Kiểm tra các dòng ghi “Tầng theo cao độ” và “Tầng dự phòng”. Chọn tầng và giai đoạn để lọc số tiền và xuất Excel. Bộ lọc hiển thị 3D độc lập với bảng bóc.
4. Mở một dòng để xem công thức và nguồn lực thiếu giá. Tổng tạm tính loại trừ các dòng thiếu giá hoặc chưa xác nhận mẫu. Xem thêm [hướng dẫn sử dụng](HUONG-DAN.txt).

## Xem vị trí khi xác nhận mẫu SKP

Trong **Bóc khối lượng**, chọn **Xem vị trí** ở dòng đang chờ xác nhận. Với dòng đã duyệt, mở chi tiết rồi chọn **Xem vị trí và sửa**. Màu cam đánh dấu các đối tượng gốc trong cảnh đã bóc. Bấm nhãn hoặc dùng mũi tên để xem từng đối tượng. Thay đổi và xác nhận áp dụng cho cả dòng. Các số kích thước bao X, Y, Z theo trục mô hình có thể khác kích thước tiết diện khi cấu kiện đặt xiên.

Chọn **Mặt bằng** hoặc **3D** rồi dùng **Toàn tầng**, **Phóng gần** hoặc **Tách riêng**. Máy thiếu WebGL 2 vẫn xem được mặt bằng. Đây là hình chiếu từ SketchUp. Các dòng thủ công, IFC và JSON chưa có khung đối chiếu này.

App giữ dữ liệu hình học của cảnh trong bộ nhớ trình duyệt (IndexedDB) khi có đủ dung lượng. Với tệp mới do người dùng chọn, app lưu mã SHA-256 của tệp trong công trình để đối chiếu khi mở lại. Nếu chưa có cảnh lưu trên web và không có bộ nhớ đệm, chọn lại đúng tệp SKP ngay trong hộp thoại. Việc này không thay bảng bóc. Bản local cũng có thể dùng dữ liệu đọc sẵn của dự án cũ ở `du-lieu/previews/<UUID>.bin` do `skp_reader.py` xuất từ đúng cảnh. Với các dự án cũ chưa lưu mã tệp, ứng dụng kiểm tra mã đối tượng, loại và thông số gốc.

## Xử lý đối tượng chưa có trong bảng bóc

Trong **Bóc khối lượng**, mở bảng **Đối tượng cần xử lý**. Lọc theo trạng thái hoặc tầng. Với dự án cũ chỉ còn tên cảnh báo, dùng **Ghép tệp SKP** và chọn đúng tệp gốc. Ứng dụng đối chiếu mã đối tượng và số đo gốc trước khi liên kết. Bản web chia sẻ cảnh đã ghép với người có địa chỉ web.

Chọn **Xem 3D** để kiểm tra vị trí và số đo. Diện tích mái theo mặt dốc, chiều dài lam theo mét và số viên ngói cần mua là các đại lượng khác nhau. Đổi đơn vị sẽ xóa số đo đang nhập để tránh lấy nhầm mét dài làm mét vuông. Thể tích ramp từ hình học chỉ là gợi ý đối với khối kín. Kiểm tra phần bê tông thực tế và loại trừ phần hoàn thiện. Tránh tính tiền ngói hai lần khi dùng giá lợp mái trọn gói.

Chọn mẫu GP–TA phù hợp hoặc nhập đơn giá trực tiếp riêng cho dòng. Giá riêng vẫn áp dụng các khoản cộng theo cấu hình công trình và không tự tạo hao phí định mức. Có thể xác nhận số đo và để trống giá. Dòng thiếu giá chưa cộng vào tổng. Xem lại ở **Đã xử lý** hoặc mở dòng tương ứng trong bảng bóc. Xóa dòng đã ghi sẽ đưa đối tượng về danh sách cần xử lý.

## Dữ liệu

- `master/` chứa thư viện gốc, định mức, công thức và giá GP–TA. Các đơn giá có thể là giá tham khảo.
- `vendor/` chứa các thư viện giao diện và phông chữ dùng cục bộ.
- Ứng dụng tạo `du-lieu/gp-ta.sqlite3` khi chạy. Tệp này lưu công trình và các chỉnh sửa thư viện trên từng máy. Sao lưu riêng nếu cần chuyển máy.
- Git bỏ qua dữ liệu công trình, bản vẽ, tệp SKP và bảng xuất. Không đưa máy chủ cục bộ ra Internet.
