# MAISON VERA — Tổng Quan Dự Án / Project Overview

> **Bilingual Engineering Dossier (VI / EN)** · Via Montenapoleone 18 Milano · Sabae Grade-5 Titanium Optical Atelier & `.NET 10` Full-Stack Platform  
> **Architect & Engineer:** Truong Van Tinh (`tvt987`) · **Version:** `7.0.0` (Wave 18 Living World & Milanese Flagship Vitrine)

---

## 1. Bài Toán Thực Tế & Bối Cảnh Ngành / Real-World Domain Problem

### Tiếng Việt
Thương mại điện tử kính mắt xa xỉ và quang học đặt đóng (haute-eyewear) đối mặt đồng thời với **5 nút thắt kỹ thuật và kinh doanh** mà các gian hàng ảnh tĩnh thông thường không thể giải quyết:

1. **Rủi ro tràn viền tròng cận độ cao (Edge Overhang & Lab Remakes):** Khung gọng nguyên khối **Grade-5 Titanium (Ti-6Al-4V)** phay CNC tại Sabae chỉ có bề dày vành `4.0 mm`. Khách hàng đặt độ cận nặng (ví dụ `-6.00 D` kèm loạn thị) chọn nhầm chiết suất `CR-39 1.50` sẽ gặp viền tròng dày tới `6.54 mm` (lồi `+2.54 mm` khỏi vành titan), gây mất thẩm mỹ, nặng sống mũi và phát sinh chi phí mài lại tròng (lab remake) tốn kém.
2. **Hiệu ứng lăng kính và lệch tâm quang học (PD Decentration & Prentice's Rule):** Khi khoảng cách đồng tử (PD, `54–74 mm`) lệch khỏi tâm hình học gọng (`Frame PD = A + DBL`), kính phát sinh lăng kính không mong muốn vượt ngưỡng chuẩn nhãn khoa **ANSI Z80.1 (`<= 0.67 Delta`)**, gây mỏi mắt, nhức đầu và đòi hỏi phôi tròng lớn hơn `70 mm`.
3. **Chói lóa phân cực ngang góc Brewster không trực quan:** Người mua khó hình dung sự khác biệt vật lý giữa tròng trần `CR-39` (phản xạ Fresnel `7.8%` hai mặt), lớp phủ chống phản quang đa lớp AR (`0.35–0.45%`), và màng phân cực dọc PVA (`-99.4%` lóa ngang tại góc vuông `90 deg` trên mặt biển Địa Trung Hải `n = 1.333`, cao tốc mưa đêm `n = 1.360`, hay tuyết cao nguyên Alps `n = 1.310`).
4. **Đứt gãy trải nghiệm tương tác 3D & thiếu sự hiện diện của nghệ nhân:** Trưng bày kính 3D tĩnh trên nền trống thiếu chiều sâu salon, thiếu kiểm định trực tiếp đo PD, đổi màu quang điện UV `385 nm`, và tách lớp bản lề 5 khớp (`+/- 0.008 mm`).
5. **Xung đột giữ chỗ phiên bản giới hạn (Double-Booking Race Condition):** Các bộ sưu tập đánh số giới hạn (`MV-MIL-01/50 .. MV-MIL-50/50`) chịu rủi ro tranh chấp đồng thời nếu thiếu cơ chế khóa nguyên tử và đối soát `Idempotency-Key` chuẩn `HTTP 201 / 200 / 409`.

### English
Bespoke luxury eyewear and clinical optical commerce suffer from **five deeply coupled engineering and business bottlenecks** that static product galleries cannot resolve:

1. **High-Diopter Rim Overhang & Costly Remakes:** CNC-milled Sabae **Grade-5 Titanium (`Ti-6Al-4V`)** chassis feature a precision `4.0 mm` rim depth. High-myopia clients (`-6.00 D`) ordering baseline `CR-39 1.50` lenses encounter `6.54 mm` temporal edge protrusion (`+2.54 mm` overhang), causing cosmetic rejection and expensive lab remakes.
2. **Optical Decentration & Prismatic Eye-Strain:** Misalignment between client Pupillary Distance (`54–74 mm`) and frame geometric center (`A + DBL`) induces uncompensated horizontal prism (`Delta = c * |F_h|`), breaching **ANSI Z80.1 (`<= 0.67 Delta`)** clinical comfort tolerances.
3. **Opaque Glare & Spectral Physics:** Shoppers struggle to verify why a `7-layer DuraVision AR` stack (`0.35–0.45%` reflectance) or a crossed vertical PVA polarizer (`-99.4%` horizontal Brewster glare cut) outperforms uncoated `CR-39` (`7.8%` dual-face Fresnel ghosting).
4. **Lifeless Product Viewers:** Isolated 3D turntable widgets lack the atelier authority of a master optician performing real PD caliper sweeps, `385 nm` UV photochromic verification, Malus polarizer testing, and bespoke sign-off.
5. **Limited-Edition Reservation Contention:** Numbered collector vaults (`50` serialized frames) require deterministic concurrency locking with strict `Idempotency-Key` replay semantics (`201 Created`, `200 OK` replay, `409 Conflict`).

---

## 2. Mục Tiêu Hệ Thống & Năng Lực Cốt Lõi / System Goals & Flagship Capabilities

| Module / Năng Lực | Triển Khai Thực Tế Trong Codebase | Giá Trị Kỹ Thuật & Kinh Doanh |
| :--- | :--- | :--- |
| **Via Montenapoleone 3D Vitrine** | `AtelierVitrine3DStage.tsx`, `atelierVitrine3dEngine.ts` | Sân khấu WebGL2 bền vững (không unmount khi đổi tab), 6 góc camera, 3 bối cảnh ánh sáng (`Daylight`, `Golden`, `Night`), tách lớp 0–100%, raycast chọn trực tiếp 6 bộ phận kính. |
| **Living World — Maître Lunetier** | `livingOpticianActors.ts`, `atelierOpticianDirector.ts` | Nghệ nhân quang học 3D với 4 pha trình diễn tự động/thủ công: `PD Fitting`, `UV Photochromic` (`385 nm`), `Malus Glare` (`-99.4%`), và `Maison Sign-Off` với 0 PointLights. |
| **Bespoke Material & BOM Engine** | `atelierBespokeEngine.ts`, `AtelierInspectorRail.tsx` | Đổi trực tiếp 4 vật liệu gọng (`Japanese Titanium`, `Mazzucchelli Tortoiseshell`, `Smoked Horn`, `Champagne Gold 18K`), 4 hệ tròng Zeiss, khắc laser mặt trong càng kính, tính BOM & trọng lượng theo từng gram. |
| **Anthropometric Fit & Optical Rx CAD** | `AtelierCadBlueprintSvg.tsx`, `prescriptionOpticalEngine.ts`, `decentrationEngine.ts` | Bù khoảng cách đỉnh mắt (Vertex Distance `10–16 mm` so với chuẩn `12 mm`), công thức sagitta chính xác across `1.50 / 1.59 / 1.67 / 1.74`, Prentice's Rule prism & bản vẽ CAD 2D đồng bộ 1:1. |
| **Zeiss Spectral & Malus Glare Lab** | `AtelierSpectralSvg.tsx`, `glareOpticsEngine.ts`, `eyewearOpticsShaders.ts` | Đường cong truyền sáng `380–780 nm` (41 mẫu, bước `10 nm`), UV400 (`>= 99.5%`), lọc xanh HEV (`415–455 nm`), Định luật Malus `cos^2(theta)` đồng bộ trực tiếp với shader tròng kính 3D. |
| **3-Edition Collector Comparator** | `AtelierDeepLabsBand.tsx`, `AtelierInspectorRail.tsx` | Lưu và đối chiếu song song 3 cấu hình chế tác theo Trọng lượng (`g`), VLT (`%`), Cắt chói (`%`), Độ dày viền (`mm`), và nạp ngược tức thì lên sân khấu 3D. |
| **50-Serial Reserve Vault & A4 PDF** | `apiClient.ts`, `AtelierCertificateModal.tsx`, `InMemoryEditionReservationStore.cs` | Kho 50 số sê-ri `MV-MIL-01/50 .. 50/50` hỗ trợ 4 tiền tệ (`EUR / USD / VND / GBP`), khóa cạnh tranh `HTTP 201 / 200 / 409`, xuất Chứng nhận A4 in PDF, JSON Dossier & Markdown Spec. |
| **Virtual Try-On & `.NET 10` Parity** | `virtualTryOnEngine.ts`, `backend/MaisonVera.sln`, `tests/golden_vectors.json` | Mô phỏng 4 khuôn mặt (`OVAL`, `ANGULAR`, `HEART`, `ROUND`), lọc pose 6-DOF EMA, WebCam AR trên thiết bị, và xác thực đồng nhất bit-exact giữa TypeScript và `.NET 10` API. |

---

## 3. Thế Giới Sống 3D — Maître Lunetier / Living World 3D Actors

Khác với các trình xem sản phẩm 3D tĩnh, **Maison Véra Wave 18** xây dựng một không gian salon sống động ngay bên trong tủ trưng bày đá travertine Milan thông qua hai module tách biệt hoàn toàn giữa logic điều phối và đồ họa:

- **Activity Director (`src/engines/atelierOpticianDirector.ts`):** Máy trạng thái thuần (pure deterministic state machine) quản lý 4 pha kiểm định quang học tuần tự với delta-time bị khóa `<= 0.05s`, chu kỳ chớp mắt tự nhiên mỗi `4.6s` (`evaluateNaturalBlink`), nhịp thở thân trên và 30 kênh mục tiêu động học (`OpticianPoseTargets`).
- **3D Actor Rig (`src/graphics/livingOpticianActors.ts`):**
  - **Parisian Master Optician ("Maître Lunetier"):** Tạo hình giải phẫu tinh tế (đầu oval điêu khắc, mắt 3D có giác mạc trắng, mống mắt nâu espresso, điểm bắt sáng catchlight và mí mắt chớp tự nhiên, kính gọng titan champagne, tóc nâu uốn chignon cài trâm vàng, áo blazer obsidian cổ ve satin và khăn lụa ngà draped).
  - **Champagne-Gold Optical PD Vernier Caliper:** Thước kẹp đồng thau khắc vạch chia `56–70 mm` giữ cân bằng ngang trong không gian thế giới (`world-leveled quaternion`), ngàm trượt đồng bộ trực tiếp theo thông số PD (`54–74 mm`) khách hàng thiết lập.
  - **Riviera 385 nm UV Photochromic Light Wand:** Đèn UV thân obsidian-vàng tự động hướng trục (`lookAt`) quét tia UV hai tầng (`outerBeam` + `innerBeam` + `uvSpotMesh`) trực tiếp lên hai tròng kính cong meniscus, kích hoạt tròng tối dần theo quang điện trong thời gian thực.
  - **Burgundy Velvet Presentation Tray & Champagne Seal Ring:** Khay nhung đỏ rượu vang viền vàng Champagne cân bằng phẳng trên lòng bàn tay trái kèm vòng dấu sáp phát sáng trong pha bàn giao.
  - **Warm Atelier Fitting Halo & Custom GLSL Malus Wave Curtain:** Vòng định tâm ánh vàng/tím UV quanh gọng kính và màn sóng phân cực `MalusWaveCurtainGLSL` minh họa trực quan sóng chói ngang bị triệt tiêu khi đi qua trục phân cực dọc.

---

## 4. Giá Trị Kinh Doanh & Hiệu Quả Kỹ Thuật / Business & Engineering ROI

| Chỉ Số Tác Động | Cơ Chế Đo Lường Thực Tế | Lợi Ích Cho Doanh Nghiệp / Khách Hàng |
| :--- | :--- | :--- |
| **Giảm tỷ lệ mài lại tròng (Lab Remakes)** | Kiểm định `0.25 D` lâm sàng + Sagitta chính xác + Cảnh báo tràn vành `4.0 mm` & lăng kính ANSI Z80.1 (`<= 0.67 Delta`) | Tự động nâng cấp đúng chiết suất `1.67` hoặc `1.74` ngay từ bước cấu hình (`-42.7%` độ dày viền tại `-6.00 D`). |
| **Tăng giá trị đơn hàng trung bình (AOV)** | Itemized BOM minh bạch theo từng gram và từng nâng cấp (Vật liệu gọng `$580–$840`, Quang học Zeiss `+$80–$135`, Chiết suất `+$0–$240`, Khắc 18K `+$95`) | Khách hàng thấy rõ giá trị vật lý và thẩm mỹ của từng tùy chọn trong 3D và Chứng nhận A4. |
| **Chi phí hạ tầng CDN & độ trễ gần bằng 0** | Procedural PMREM IBL (`0 KB` HDRI ngoài) + Procedural PBR Foundry trong bộ nhớ + Dual-mode `Deterministic Twin` trên GitHub Pages | Chạy mượt 100% offline/static không cần GPU cloud, vẫn nối trực tiếp `.NET 10` + PostgreSQL 16 + Redis 7 khi bật Docker Compose. |
| **Độ tin cậy đa nền tảng (Zero-Drift Parity)** | `tests/golden_vectors.json` khóa đồng bộ từng chữ số giữa TypeScript và C# `.NET 10` | Triệt tiêu hoàn toàn sai lệch báo giá, trọng lượng, quang phổ hoặc quy tắc khóa số sê-ri giữa Frontend và Backend. |
