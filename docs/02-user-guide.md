# MAISON VERA — Hướng Dẫn Sử Dụng / Interactive User Guide

> **Step-by-Step Operational Walkthrough (VI / EN)** · Làm chủ Sân khấu 3D Via Montenapoleone, Phiên Đo Kính Maître Lunetier, Phòng Quang Phổ Malus, Fit & Rx CAD và Kho Đặt Số Giới Hạn

---

## 1. Thanh Điều Hướng Đầu Trang / Top Masthead Controls

Thanh tiêu đề gọn `52 px` (`AtelierMasthead`) luôn cố định ở cạnh trên để nhường toàn bộ không gian cho sân khấu 3D:

- **Wordmark & Trạng Thái Kết Nối:** Hiển thị nhãn **MAISON VERA · MILANO · SABAE** và huy hiệu chế độ API (`DETERMINISTIC TWIN` khi chạy static/GitHub Pages hoặc `LIVE API` khi kết nối `.NET 10` qua `?api=live` / Docker Nginx).
- **5 Lối Tắt Bàn Chế Tác (Desktop `>= 1280px`):** `Configurator` (Chế Tác), `Fit & Rx CAD` (CAD & Rx), `Spectral Lab` (Quang Phổ), `Compare (3)` (So Sánh 3 phiên bản), và `Reserve Vault` (Đặt Phiên Bản).
- **Nhóm Điều Khiển Phải:**
  1. **Chuyển đổi tiền tệ (`EUR €` / `USD $` / `VND ₫` / `GBP £`):** Nhấn để xoay vòng 4 đơn vị tiền tệ quy đổi tức thời trên toàn bộ BOM, bảng so sánh và chứng nhận A4.
  2. **Song ngữ (`EN` / `VI`):** Chuyển đổi tức thì tiếng Anh và tiếng Việt trên toàn bộ giao diện, nhãn 3D và chú thích nghệ nhân.
  3. **Tài Liệu Dự Án (`Docs & Tech`):** Mở trình đọc tài liệu kỹ thuật tích hợp gồm 4 hồ sơ độc lập (tự động tạm dừng WebGL nền về 0% GPU trong lúc đọc).
  4. **Chứng Nhận A4 (`A4 Cert`):** Mở hộp thoại Chứng nhận Chính hãng A4 sẵn sàng in PDF, xuất JSON Dossier hoặc Markdown Spec.
  5. **Ẩn/Hiện Bảng Điều Khiển (`Inspector`):** Mở rộng sân khấu 3D toàn màn hình hoặc mở thanh công cụ chế tác `396 px` bên phải.

---

## 2. Tương Tác Sân Khấu 3D Flagship Vitrine / 3D Stage Controls

### Điều Khiển Trực Tiếp Trên Canvas 3D
- **Xoay quỹ đạo (Orbit):** Giữ chuột trái và kéo trên vùng 3D để xoay góc nhìn quanh gọng kính và nghệ nhân (chuyển động giảm chấn hàm mũ mượt mà, không giật khung).
- **Thu phóng (Zoom):** Cuộn con lăn chuột để lại gần soi bản lề CNC hoặc lùi xa quan sát toàn cảnh tủ trưng bày travertine.
- **Chọn chi tiết trực tiếp bằng 3D Raycast:** Rê chuột lên từng bộ phận của kính để xem thẻ chú thích nổi (hover-only callout pin, không che tầm nhìn) và **nhấn trực tiếp** vào 1 trong 6 bộ phận (`Sculpted Front Frame`, `Left Lens OS`, `Right Lens OD`, `5-Barrel Titanium Hinges`, `Arch Bridge & Aero Nosepads`, `Contoured Temples & Monogram`) để tự động mở tab `3D Parts` kiểm tra dung sai chế tác.
- **Nút `Reset` (góc trên bên phải):** Đưa góc máy về `Hero 3/4`, ánh sáng về `Milan Daylight` và thu gọn trạng thái tách lớp về `0%`.

### 6 Chế Độ Camera Studio (Thanh Dock Dưới Cùng)
| Nút Camera | Mã Mode | Mục Đích Quan Sát |
| :--- | :--- | :--- |
| **Hero 3/4** | `hero` | Góc trưng bày flagship chuẩn tại Via Montenapoleone cùng Maître Lunetier và khay da bê khâu tay. |
| **Macro Hinge** | `macro-hinge` | Cận cảnh (`FOV 27 deg`) bản lề 5 khớp Titan CNC (`+/- 0.008 mm`) và dòng khắc laser mặt trong càng kính. |
| **Exploded** | `exploded` | Tự động kéo tách toàn bộ 6 cụm chi tiết lên `100%` kèm đường dẫn kỹ thuật (leader lines) lộ lõi dây Beta-Titan. |
| **Polarizer Rig** | `polarization-rig` | Kích hoạt bảng hiệu chuẩn phân cực góc Brewster phía sau kính để quan sát sóng lóa ngang tắt dần theo góc Malus. |
| **Evening** | `evening-spotlight` | Chuyển sang chế độ ánh đèn đêm salon (`#0A0908`) làm nổi bật đèn chiếu điểm vàng ấm và caustics trên khay da. |
| **Side Profile** | `temple-profile` | Góc chiếu cạnh nghiên cứu đường cong công thái học của càng kính và phần đuôi càng đối trọng. |

### 3 Bối Cảnh Ánh Sáng & Thanh Trượt Tách Lớp (`Explode`)
- **Daylight (`milan-daylight`):** Ánh sáng ban ngày Milan cân bằng trung tính (`exposure 1.08`).
- **Golden (`golden-atelier`):** Nắng chiều hoàng hôn ấm áp tôn sắc hổ phách và vàng 18K (`exposure 1.12`).
- **Night (`evening-spotlight`):** Chế độ đèn đêm cao cấp độ tương phản cao (`eveningFactor 1.0`).
- **Thanh trượt `Explode (0% -> 100%)`:** Kéo tự do ở bất kỳ góc máy nào để tách hoặc lắp ráp các cụm chi tiết kính (tròng trái/phải, cầu mũi, bản lề, ốc vi mô, càng kính và lõi dây Beta-Titan).

---

## 3. Phiên Đo Kính Maître Lunetier / Living World Salon Fitting Choreography

Ngay phía trên thanh Camera Dock là thanh **SALON FITTING (`PHIÊN ĐO KÍNH`)** điều khiển trực tiếp nghệ nhân 3D **Maître Lunetier** theo 4 pha vật lý tuần tự:

| Pha | Nút Chọn | Thời Lượng | Diễn Biến 3D & Tín Hiệu Quang Học Thực Tế |
| :--- | :--- | :---: | :--- |
| **Phase 01** | **PD Fitting (`pd-fitting`)** | `9.0 s` | Nghệ nhân nâng **thước kẹp PD Vernier đồng thau mạ vàng Champagne** cân bằng ngang trong không gian; ngàm trượt quét quanh đúng giá trị **PD (`54–74 mm`)** bạn đã chọn trong tab `Fit & Rx`, xác nhận dung sai cầu kính `+/- 0.1 mm`. |
| **Phase 02** | **UV Photochromic (`uv-photochromic`)** | `9.0 s` | Nghệ nhân thu thước kẹp và chiếu **đèn UV Riviera `385 nm`** tự động nhắm trục (`lookAt`) quét chùm tia cực tím hai tầng ngang qua hai tròng kính; tròng kính tối màu quang điện tức thì về ngưỡng **`CAT 3` (`99.9% UV400`)** và vòng Fitting Halo chuyển sắc tím UV. |
| **Phase 03** | **Malus Glare (`malus-glare`)** | `9.0 s` | Màn sóng phân cực GLSL **Malus Wave Curtain** xuất hiện phía sau gọng kính, mô phỏng các dải sóng lóa ngang góc Brewster đi vào từ hai biên và bị **triệt tiêu `-99.4%` tại góc vuông `cos^2(90 deg)`** qua vùng tròng kính trung tâm. |
| **Phase 04** | **Maison Sign-Off (`maison-signoff`)** | `9.5 s` | Nghệ nhân nâng **khay nhung đỏ Paris** lên cao; **Vòng Dấu Vàng Champagne (`Maison Seal Ring`)** xoay và tỏa sáng phía trên khay, đồng thời cường độ tia khúc xạ caustics dưới tròng kính tăng lên `1.28x` báo hiệu hoàn tất kiểm định Bespoke. |

- **Chế độ Thủ Công vs Tự Động (`Auto-Cycle`):**
  - Mặc định `Auto-Cycle` đang bật (chấm xanh ngọc `#6EDBB5`), tự động chuyển lần lượt qua cả 4 pha (`36.5 s` một vòng trọn vẹn).
  - Nhấn trực tiếp vào bất kỳ pha nào (`PD Fitting`, `UV Photochromic`, `Malus Glare`, `Maison Sign-Off`) để giữ nghệ nhân ở đúng pha đó cho mục đích trình diễn hoặc kiểm tra kỹ; nhấn `Auto-Cycle` lần nữa để tiếp tục luân chuyển tự động.

---

## 4. Quy Trình 6 Tab Bàn Chế Tác / Inspector Rail Workflows

### Tab 1 — Bespoke (`Chế Tác`)
1. **Chọn Vật Liệu Gọng (4 tùy chọn):**
   - `Japanese Beta-Titanium` (`TI-G5-SABAE`, `11.2 g` khung, `$580`)
   - `Mazzucchelli Tortoiseshell` (`AC-MAZZ-1849`, `16.4 g`, `$620` — acetate ủ 18 tuần lộ lõi dây Beta-Ti)
   - `Smoked Water Buffalo Horn` (`HRN-MIL-NAT`, `14.8 g`, `$840`)
   - `Brushed Champagne Gold` (`AU-18K-PVD`, `12.6 g`, `$720`)
2. **Chọn Hệ Tròng Quang Học Zeiss (4 tùy chọn):**
   - `Zeiss Polarized Amber Drive` (`+$110`, VLT `24.0%`, cắt chói `-99.4%`)
   - `Photochromic UV Adaptive` (`+$135` — mở thêm thanh trượt **UV Sunlight Index `0 -> 11`** chuyển mượt từ `91.5% CAT 0` sang `13.5% CAT 3`)
   - `Blue-Cut DuraVision AR` (`+$80`, VLT `89.4%`, lọc `92.5%` tia HEV `415–455 nm`, phản xạ bề mặt `0.35%`)
   - `Gradient Amber Milano` (`+$95`, VLT `31.5%`, nhuộm chuyển sắc thủ công)
3. **Khắc Laser Mặt Trong Càng Kính (`Inner-Temple Laser Monogram`):** Chọn `None`, `Micro-Laser (+$45)` hoặc `18K Gold Inlay (+$95)`, nhập tối đa 12 ký tự (ví dụ `T.V.T`), rồi nhấn `View Macro` để camera phóng thẳng vào mặt trong càng kính xem dòng khắc cập nhật trực tiếp.
4. **Kiểm tra BOM & Trọng Lượng Thực Tế (`Itemized BOM & Mass`):** Theo dõi tổng trọng lượng tính bằng gram (`g`) và tổng giá trị chế tác cập nhật tức thời theo kích cỡ CAD và tiền tệ đang chọn.

### Tab 2 — 3D Parts (`Chi Tiết`)
- Chọn 1 trong 6 mã chi tiết (`PART 01` đến `PART 06`) để xem xuất xứ (Sabae / Đức / Milan), dung sai cơ khí/quang học (`+/- 0.02 mm`, `+/- 0.01 D`, `+/- 0.008 mm`, `0.12 mm Laser Kerf`), tỷ trọng khối lượng (`%`), nhấn `Focus 3D Camera` để xoay cận cảnh hoặc `Configure Spec` để nhảy sang tab tinh chỉnh tương ứng.

### Tab 3 — Fit & Rx CAD (`CAD & Rx`)
1. Quan sát **Bản vẽ Kỹ Thuật SVG 2D (`AtelierCadBlueprintSvg`)** cập nhật trực tiếp theo kích thước khung.
2. Điều chỉnh 5 thanh trượt công thái học:
   - `LENS W` (`46–56 mm`), `BRIDGE` (`17–24 mm`), `TEMPLE` (`138–152 mm`), `PD` (`54–74 mm`, bước `0.5 mm`), và **`VERTEX DISTANCE` (`10–16 mm` so với chuẩn `12 mm`)** để xem công suất hữu hiệu `F_eff` bù khoảng cách đỉnh mắt.
3. Kéo độ cầu mắt phải/trái (`OD SPH`, `OS SPH` từ `-8.00 D` đến `+4.00 D`, bước chuẩn nhãn khoa `0.25 D`) và bấm chọn 1 trong 4 chiết suất (`n=1.50`, `n=1.59`, `n=1.67`, `n=1.74`).
4. Đối chiếu ngay 3 chỉ số sống còn: **EDGE MM** (so với vành titan `4.0 mm`), **PRISM Delta** (đối chiếu chuẩn ANSI Z80.1 `<= 0.67 Delta`), và **FIT SCORE (`%`)**.

### Tab 4 — Spectrum (`Quang Phổ`)
1. Xem biểu đồ **Quang Phổ Truyền Sáng `380–780 nm` (`AtelierSpectralSvg`)** so sánh tròng đang chọn với chuẩn Baseline AR.
2. Kéo thanh trượt **Malus Polarizer Angle (`0 deg -> 90 deg`, bước `5 deg`)** để quan sát hệ số `cos^2(theta)` giảm từ `1.00` về `0.00` và tỷ lệ cắt chói đạt đỉnh `-99.4%` tại `90 deg`.
3. Chuyển đổi 3 môi trường góc Brewster (`Ocean Sun 53.1 deg`, `Night Highway 53.7 deg`, `Alpine Snow 52.6 deg`) và nhấn **`Inspect in 3D Polarization Rig`** để kiểm chứng trực tiếp hiệu ứng triệt chói trên tròng 3D.

### Tab 5 — Compare (`So Sánh`)
- Quản lý 3 khe lưu cấu hình (`3 / 3`). Nhấn `Save Current -> #1/#2/#3` để lưu cấu hình hiện tại vào khe bất kỳ, đối chiếu nhanh `MASS / VLT / GLARE / EDGE`, và nhấn `Load in 3D` để nạp ngược lên sân khấu 3D trong tích tắc.

### Tab 6 — Reserve (`Đặt Số` — Reserve Vault)
1. Chọn tiền tệ thanh toán (`EUR / USD / VND / GBP`).
2. Trên ma trận **50 số sê-ri giới hạn (`10 x 5`, `MV-MIL-01/50 .. MV-MIL-50/50`)**:
   - Ô màu đỏ sẫm là 8 số lưu trữ đã bị khóa trước (`#01, #02, #03, #07, #12, #18, #24, #33`).
   - Chọn một ô đang mở (ví dụ `#08`), nhập `Collector Full Name` và `Email`, sau đó nhấn **`Lock MV-MIL-08/50`**.
3. Quan sát thanh phản hồi giao thức chuẩn REST:
   - Lần nhấn đầu: **`HTTP 201 · CREATED`** kèm mã chứng nhận `CERT-...` và khóa vĩnh viễn ô số đó.
   - Nhấn lại lần hai cùng người mua / cùng `Idempotency-Key`: **`HTTP 200 · IDEMPOTENT_REPLAY`** (an toàn trước lỗi nhấn đúp mạng, không tạo đơn trùng).
   - Nhấn nút **`409 Test`** (mô phỏng người mua thứ hai tranh chấp số `#07` đã khóa): **`HTTP 409 · CONFLICT_409`** minh chứng khả năng chống bán trùng (zero double-booking).
4. Xuất hồ sơ bằng 3 nút bên dưới: **`A4 Certificate & Bespoke Order PDF`** (mở bản in A4 chuẩn có nút `Print / A4 PDF`), **`JSON Dossier`** (tải tệp `.json`), và **`Markdown Spec`** (tải tệp `.md`).

---

## 5. Vùng Phân Tích Chuyên Sâu Dưới Nếp Gấp / Below-Fold Engineering Dossier Band

Cuộn xuống phía dưới sân khấu 3D (`AtelierDeepLabsBand`), người dùng có toàn cảnh khổ rộng 2 cột đồng bộ trực tiếp 1:1 với kính 3D ở trên:
- **Cột trái:** Bản vẽ **Sabae Millimeter CAD** khổ lớn kèm 4 thẻ thông số `VERTEX F_EFF`, `EDGE THINNING (%)`, `PRENTICE PRISM`, `TOTAL MASS`.
- **Cột phải:** Biểu đồ **Zeiss Spectrophotometry `380–780 nm`** khổ lớn kèm `VLT CATEGORY`, `GLARE CUT`, `BREWSTER theta_B`, `AR REFL` và nút `3D Polarizer Rig` tự cuộn mượt lên đỉnh trang.
- **Bảng dưới cùng:** So sánh đầy đủ 3 phiên bản Bespoke kèm huy hiệu tự động đánh dấu cấu hình tốt nhất (`LIGHTEST`, `MAX GLARE CUT`, `THINNEST EDGE`).
