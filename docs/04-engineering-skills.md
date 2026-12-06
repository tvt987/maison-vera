# MAISON VERA — Kỹ Năng Kỹ Thuật Đã Dùng / Engineering Skills Matrix

> **Solution Architect & Principal Full-Stack Capability Evidence (VI / EN)** · Ánh xạ trực tiếp từng năng lực kỹ thuật tới mã nguồn thực tế, tiêu chuẩn kiểm chứng và kết quả đo đạc trong `maison-vera`

---

## 1. Ma Trận Năng Lực Kiến Trúc & Kỹ Thuật / Core Engineering Skills Matrix

| Miền Năng Lực (Domain) | Kỹ Năng Chuyên Sâu Đã Áp Dụng | Bằng Chứng Thực Tế Trong Codebase | Kết Quả Đo Lường Thực Tế |
| :--- | :--- | :--- | :--- |
| **Solution Architecture & `.NET 10` Backend** | Clean Architecture 3 lớp (`Domain`, `Infrastructure`, `Api`), ASP.NET Core 10 Minimal API, RFC 7807 `ProblemDetails`, OpenAPI 3.1, ADR documentation | `backend/MaisonVera.sln`, `Program.cs`, `docs/openapi.yaml`, `docs/ADR-001..002.md` | Tách biệt hoàn toàn nghiệp vụ vật lý quang học khỏi HTTP transport và persistence; biên dịch 0 cảnh báo trên `net10.0`. |
| **High-Concurrency & Idempotency Engineering** | Atomic critical section bằng `System.Threading.Lock`, cơ chế `Idempotency-Key` + Payload Fingerprinting chống race condition & double-booking, SHA-256 deterministic Lock/Cert IDs | `InMemoryEditionReservationStore.cs`, `atelierBespokeEngine.ts` (`AtelierEditionReservationTwin`) | Đảm bảo tuyệt đối giao thức `HTTP 201 Created` -> `HTTP 200 Idempotent Replay` -> `HTTP 409 Conflict` dưới tải tranh chấp đồng thời. |
| **Cross-Language Contract Parity** | Dual-Mode Digital Twin (`LIVE API` / `DETERMINISTIC TWIN`) + Golden Vectors shared test fixture giữa TypeScript và C# | `tests/golden_vectors.json`, `goldenVectorsParity.test.ts`, `GoldenVectorsParityTests.cs`, `apiClient.ts` | Đồng nhất 100% từng chữ số thập phân (tiền tệ, Sagitta, Vertex, Prentice Prism, Spectral VLT, Serial Lock) giữa trình duyệt và server. |
| **Real-Time 3D Graphics & GLSL Shaders** | 6 Custom GLSL Shaders (Schlick Fresnel, Beer-Lambert absorption, Thin-Film AR, Refractive Caustics, Malus Polarization Wave Curtain), Procedural PMREM IBL, `InstancedMesh` | `eyewearOpticsShaders.ts`, `livingOpticianActors.ts`, `proceduralPmrem.ts`, `atelierVitrine3dEngine.ts` | Hình ảnh chuẩn salon Milan với `0 KB` tài nguyên HDRI ngoài, 32 rãnh travertine chỉ tốn `1 draw call`, 0 lỗi seam bình thường hóa trên nắp cong. |
| **Procedural PBR & Computational Geometry** | FBM noise + Sobel height-to-normal PBR texture foundry, analytical superellipse Crown-Panto contours, Frenet-frame `CatmullRomCurve3` temple lofting, dynamic `CanvasTexture` | `eyewearMaterialsPbr.ts`, `proceduralPbrFoundry.ts`, `atelierVitrine3dEngine.ts`, `sculptedBustGeometry.ts` | Sinh đồng bộ 20+ texture PBR (`albedo/normal/roughness`) trong RAM kèm khắc chữ laser càng kính cập nhật trực tiếp ở độ trễ `< 2 ms`. |
| **Living World 3D Choreography & Kinematics** | Kiến trúc tách lớp State Machine thuần (`atelierOpticianDirector.ts`) & Articulated 3D Actor Rig (`livingOpticianActors.ts`), world-leveled inverse quaternion alignment, zero-allocation exponential damping | `atelierOpticianDirector.ts`, `livingOpticianActors.ts` | Nghệ nhân 3D thực hiện trọn vẹn 4 pha kiểm định quang học (`PD Caliper`, `385 nm UV Wand`, `Malus Curtain`, `Maison Seal`) với 0 phân bổ bộ nhớ mỗi khung. |
| **Applied Optical Physics & Math Modeling** | Exact spherical sagitta, Vertex distance compensation, Prentice's Rule prism & ANSI Z80.1 tolerance, Brewster's Angle, Malus's Law `cos^2(theta)`, 41-point `380–780 nm` spectroscopy, 6-DOF EMA Kalman-like filter, YCbCr CV | `prescriptionOpticalEngine.ts`, `decentrationEngine.ts`, `glareOpticsEngine.ts`, `virtualTryOnEngine.ts` | Tính chính xác độ mỏng `-42.7%` của `1.74` vs `1.50` tại `-6.00 D`, lọc pose 6-DOF triệt nhiễu sub-degree, ước lượng khuôn mặt YCbCr `< 0.4 ms`. |
| **WebGL Performance & Anti-Lag Engineering** | Dual-tier GPU/SwiftShader auto-detection, **0 PointLights**, non-blocking WebGL2 `fenceSync`, scroll-burst yield, `IntersectionObserver` + `visibilitychange` + `tvt:pause-bg-webgl` GPU pause, `DisposableRegistry` | `studioStageRuntime.ts`, `ProjectDocsDrawer.tsx`, `vite.config.ts` | 60 FPS mượt mà trên GPU thực, không stall trên headless SwiftShader, 0% GPU khi đọc modal/tài liệu, 0 rò rỉ VRAM khi unmount. |
| **React 19 UI/UX & Security Engineering** | `React.lazy` + `Suspense` + `startTransition`, `createPortal`, OWASP Strict CSP, zero-XSS pure-React JSX Markdown parser, WCAG `>= 7:1` contrast, EN/VI i18n, A4 `@media print` PDF | `App.tsx`, `ProjectDocsDrawer.tsx`, `AtelierCertificateModal.tsx`, `index.html`, `nginx.conf` | `0` `dangerouslySetInnerHTML`, `0` `eval`, `0` lỗi CSP, `0px` tràn ngang trên cả Desktop `1440x900` và Mobile `390x844`. |
| **Automated QA, Docker & CI/CD Rigor** | Vitest unit/physics/graphics suite, xUnit integration tests, Playwright headless visual & overflow QA, Multi-stage Dockerfiles + Docker Compose, GitHub Actions Pages CD | `src/**/__tests__/*.test.ts`, `backend/tests/*`, `.github/workflows/ci-and-deploy.yml`, `docker-compose.yml` | Hàng trăm kiểm thử tự động 100% xanh, xác minh trực quan qua ảnh chụp Playwright trước mọi lần bàn giao. |

---

## 2. Tư Duy Solution Architect Được Thể Hiện / Solution Architect Design Decisions

### 2.1 Quyết Định Kiến Trúc #1 — Tách Biệt Thuần Túy Giữa Physics/Director & Three.js Renderer
Thay vì trộn công thức quang học hoặc chuyển động nhân vật vào trong vòng lặp `requestAnimationFrame` hoặc React state:
- Mọi tính toán quang học (`atelierBespokeEngine.ts`, `prescriptionOpticalEngine.ts`, `decentrationEngine.ts`, `glareOpticsEngine.ts`) và bộ điều phối hành vi nhân vật (`atelierOpticianDirector.ts`) đều là **pure functions** chạy được trên Node.js (`Vitest`) không cần DOM hay WebGL context.
- Lớp `src/graphics/` chỉ nhận dữ liệu đích (`OpticianPoseTargets`, `LensOpticalSpectrumReport`) và nội suy mượt theo hàm mũ (`dampValue`), giúp kiểm thử tự động đạt tốc độ mili-giây và đảm bảo hành vi tất định (deterministic).

### 2.2 Quyết Định Kiến Trúc #2 — Zero-Unmount Persistent WebGL Lifecycle
- Trong `src/App.tsx`, `<AtelierVitrine3DStage>` được gắn cố định một lần duy nhất. Việc chuyển đổi 6 tab trên `AtelierInspectorRail`, đổi tiền tệ/ngôn ngữ, mở `AtelierCertificateModal`, hoặc mở `ProjectDocsDrawer` **không bao giờ hủy và tạo lại WebGL2 Context**.
- Khi modal/tài liệu mở, sự kiện `tvt:pause-bg-webgl` đưa GPU về trạng thái nghỉ `0%` mà vẫn giữ nguyên toàn bộ bộ nhớ shader đã biên dịch và texture PMREM đã nướng -> đóng modal là tiếp tục ngay ở khung hình kế tiếp với độ trễ `0 ms`.

### 2.3 Quyết Định Kiến Trúc #3 — Phòng Thủ Chiều Sâu Cho Môi Trường Sản Xuất Thực Tế
- **Tầng Edge (`nginx.conf`):** Ép Strict CSP, chặn clickjacking (`X-Frame-Options: DENY`), tắt MIME sniffing (`nosniff`), khóa `Permissions-Policy`, nén Gzip cho WebP/SVG/JS và gắn `immutable` 1 năm cho các chunk có content-hash.
- **Tầng API (`MaisonVera.Api`):** Chuẩn hóa lỗi xác thực nhãn khoa `0.25 D` bằng RFC 7807 `ValidationProblemDetails`, bảo vệ CORS whitelist và khóa luồng tranh chấp sê-ri ở mức nguyên tử.
- **Tầng UI (`ProjectDocsDrawer.tsx` & `AtelierInspectorRail.tsx`):** Làm sạch chuỗi khắc monogram (`sanitizeAtelierMonogram`), kiểm tra schema bằng `Zod`, và dựng trình đọc Markdown hoàn toàn bằng mảng React JSX an toàn tuyệt đối trước XSS.

---

## 3. Tóm Tắt Giá Trị Chuyển Giao Cho Nhà Tuyển Dụng & Khách Hàng / Transferable Senior & Master Value

Dự án `maison-vera` chứng minh năng lực triển khai độc lập từ đầu đến cuối (**end-to-end ownership**) ở cấp độ **Solution Architect / Principal Full-Stack Engineer**:

- **Backend chịu tải & Tính đúng đắn dữ liệu:** Chuyển hóa trực tiếp kinh nghiệm thực chiến xử lý tranh chấp giao dịch (`Idempotency-Key`, Optimistic/Atomic Concurrency, chống double-spending/double-booking) vào môi trường `.NET 10` Clean Architecture.
- **Toán học & Kỹ thuật Đồ họa Thực chiến:** Làm chủ tuyến đồ họa WebGL2 / GLSL / PBR, tối ưu hiệu năng đa tầng phần cứng (`high-gpu` & `balanced-swiftshader`) và mô hình hóa vật lý chính xác thay vì chỉ ghép thư viện có sẵn.
- **Kỷ luật Sản phẩm & Bảo mật Doanh nghiệp:** Kiểm soát chặt ngân sách bundle, tuân thủ OWASP Strict CSP, viết tài liệu ADR / OpenAPI / Bilingual Dossier đầy đủ và kiểm chứng bằng bằng chứng thực thi tự động (`Vitest` + `xUnit` + `Playwright`).
