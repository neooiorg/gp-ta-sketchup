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
