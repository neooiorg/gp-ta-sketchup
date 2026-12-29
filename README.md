# GP–TA · SketchUp

Ứng dụng chạy cục bộ trên Windows để xem mô hình SketchUp, đo bóc cấu kiện AISu, tính theo thư viện GP–TA và xuất Excel. Bạn cũng có thể chọn mẫu trong thư viện và nhập khối lượng thủ công.

## Chạy trên Windows

Cần Python 3 bản 64 bit và Python Launcher (`py`). Để đọc tệp SKP, máy cần cài SketchUp có `SketchUpAPI.dll` trong thư mục cài đặt mặc định. Môi trường đã dùng là Python 3.13 và SketchUp 2027.

Mở PowerShell trong thư mục dự án và chạy

```powershell
py -3 -m pip install -r requirements.txt
.\start.cmd
```

Mở [Bóc khối lượng](http://127.0.0.1:8768/#boc-khoi-luong) nếu trình duyệt chưa tự mở. Để xem log khi khởi động, chạy `py -3 server.py` thay cho `start.cmd`.

## Bản web dùng chung trên Dokploy

Compose chạy dịch vụ web cổng 8000 và PostgreSQL 17 qua Unix socket riêng, không mở cổng TCP. Gắn HTTPS cho bkl.giaphucorp.vn vào web. Web chỉ khởi động khi tạo hoặc kiểm tra bảng thành công. Kiểm tra kết nối thật qua /api/health. Các volume data và credentials cần được giữ khi triển khai lại. Sao lưu ngoài máy chủ bằng pg_dump -U bkl -d bkl -Fc trong dịch vụ database và kiểm tra khôi phục trên cơ sở dữ liệu riêng.

Bất kỳ ai truy cập được trang đều có thể xem, sửa và xóa dữ liệu chung. Chỉ nhập dữ liệu được phép công khai. Mọi thay đổi công trình, giá và định mức ghi vào documents. Bảng history giữ tối đa 30 phiên bản trước cho mỗi đường dẫn. Khi có xung đột, tải lại trang trước khi cập nhật. Cơ sở dữ liệu web độc lập với SQLite cục bộ.

Để đọc SKP, tải /reader.zip từ trang Mô hình 3D, giải nén trên máy Windows có SketchUp và Python 3, chạy Doc-SKP.cmd và cho phép trình duyệt kết nối cục bộ. Trình đọc chỉ lắng nghe tại 127.0.0.1 cổng 8769, chỉ nhận yêu cầu đọc tệp từ tên miền đã cấu hình. Giữ cửa sổ này mở khi nhập SKP. Tệp gốc và hình học 3D nằm trên máy người dùng. Mở lại tệp khi cần xem 3D ở phiên mới.

## Dùng lần đầu

1. Tạo công trình. Có thể để khu vực mặc định khi nhập mô hình AISu nhiều tầng.
2. Vào **Mô hình 3D** và chọn tệp SKP, tối đa 200 MB. Bóc tự động cần các thuộc tính AISu mà trình đọc hỗ trợ. Nút **Mở lầu 1 AISu** chỉ hoạt động khi có tệp riêng `Lau-1-AISu.skp` trong thư mục cha của repo.
3. Kiểm tra các dòng ở **Bóc khối lượng**, đặc biệt là tầng, quy cách, kích thước, ô mở và mẫu cần xác nhận. App tự thêm tầng có cấu kiện theo nhãn AISu. Các cửa thiếu nhãn được xếp theo cao độ nếu có. Kiểm tra các dòng ghi “Tầng theo cao độ” và “Tầng dự phòng”. Chọn tầng và giai đoạn để lọc số tiền và xuất Excel. Bộ lọc hiển thị 3D độc lập với bảng bóc.
4. Mở một dòng để xem công thức và nguồn lực thiếu giá. Tổng tạm tính loại trừ các dòng thiếu giá hoặc chưa xác nhận mẫu. Xem thêm [hướng dẫn sử dụng](HUONG-DAN.txt).

## Dữ liệu

- `master/` chứa thư viện gốc, định mức, công thức và giá GP–TA. Các đơn giá có thể là giá tham khảo.
- `vendor/` chứa các thư viện giao diện và phông chữ dùng cục bộ.
- Ứng dụng tạo `du-lieu/gp-ta.sqlite3` khi chạy. Tệp này lưu công trình và các chỉnh sửa thư viện trên từng máy. Sao lưu riêng nếu cần chuyển máy.
- Git bỏ qua dữ liệu công trình, bản vẽ, tệp SKP và bảng xuất. Không đưa máy chủ cục bộ ra Internet.
