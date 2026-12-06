# MAISON VERA — Công Nghệ Bên Trong / Tech Stack & Architecture

> **Deep Technical Architecture Reference (VI / EN)** · Verified directly from `package.json`, `vite.config.ts`, `src/graphics/*`, `src/engines/*`, `backend/MaisonVera.sln`, `nginx.conf`, and `docker-compose.yml`

---

## 1. Hệ Sinh Thái Công Nghệ Chính Xác / Verified Tech Stack

| Tầng Hệ Thống | Công Nghệ & Phiên Bản Thực Tế | Vai Trò Kiến Trúc |
| :--- | :--- | :--- |
| **UI Framework** | `React 19.0.0`, `ReactDOM 19.0.0`, `TypeScript ~5.7.2` (`strict: true`, `noUnusedLocals`, `noUnusedParameters`) | Giao diện phản hồi tức thì, sử dụng `React.lazy`, `Suspense`, `startTransition`, `createPortal`. |
| **Build & Styling** | `Vite 6.2.0`, `@vitejs/plugin-react 4.3.4`, `Tailwind CSS 4.0.9` (`@tailwindcss/vite`), `Lucide React 0.475.0` | Code-splitting thông minh qua Rollup `manualChunks`, CSS utility không phát sinh bloat. |
| **3D Graphics & Shaders** | `Three.js 0.173.0` (`WebGL2`, `PMREMGenerator`, `EffectComposer`, `UnrealBloomPass`, `InstancedMesh`, custom `GLSL`) | Sân khấu Flagship Vitrine Milanese bền vững, 6 shader GLSL tùy biến, PMREM IBL & PBR Foundry nội bộ. |
| **Validation & Testing** | `Zod 3.24.2`, `Vitest 3.0.7` (Frontend), `xUnit` + `WebApplicationFactory<Program>` (Backend `.NET 10`) | Xác thực đầu vào chặt chẽ, kiểm thử đơn vị, tích hợp và đối soát song ngữ `golden_vectors.json`. |
| **Backend API** | `.NET 10.0` (`net10.0`) ASP.NET Core Minimal API (`MaisonVera.Api`, `MaisonVera.Domain`, `MaisonVera.Infrastructure`) | Kiến trúc Clean Architecture 3 lớp, RFC 7807 `ProblemDetails`, khóa luồng an toàn với C# `Lock`. |
| **Edge & Infrastructure** | `Nginx 1.27 Alpine`, `PostgreSQL 16 Alpine`, `Redis 7 Alpine`, `Docker Compose`, GitHub Actions (`Node 22`) | Reverse proxy `/api/v1/*`, caching immutable 1 năm cho `/assets/`, Strict OWASP CSP headers, triển khai tự động. |

---

## 2. Kiến Trúc Modular Toàn Hệ Thống / Modular System Architecture

```text
maison-vera/
|-- index.html                             # Strict OWASP CSP meta + Nocturne editorial entry
|-- vite.config.ts                         # Deterministic Rollup manualChunks (react, three, graphics-aaa, workbench-deep)
|-- nginx.conf & docker-compose.yml        # Edge security proxy (:8080) -> .NET 10 API (:5080) + Postgres 16 + Redis 7
|-- tests/golden_vectors.json              # Cross-language truth contract (TypeScript <-> C# .NET 10)
|-- docs/
|   |-- 01-project-overview.md             # Executive & Domain Dossier (VI/EN)
|   |-- 02-user-guide.md                   # Interactive User Guide (VI/EN)
|   |-- 03-tech-architecture.md            # Tech Stack, Shaders, 60 FPS Anti-Lag & OWASP CSP
|   |-- 04-engineering-skills.md           # Principal / Solution Architect Skills Matrix
|   |-- openapi.yaml                       # OpenAPI 3.1 contract for .NET 10 endpoints
|   |-- ADR-001-Optical-Sagitta-Rx-Validation.md
|   `-- ADR-002-PMREM-3D-Asset-CodeSplitting.md
|-- src/
|   |-- App.tsx                            # Persistent 3D shell + lazy Inspector, DeepLabs, Certificate, DocsDrawer
|   |-- components/
|   |   |-- AtelierMasthead.tsx            # Sticky 52px masthead + Docs launcher slot
|   |   |-- AtelierVitrine3DStage.tsx      # Zero-unmount WebGL host, Salon Fitting Bar, 6-cam bottom dock
|   |   |-- AtelierInspectorRail.tsx       # 6-module frosted workbench rail (>= 7:1 contrast)
|   |   |-- AtelierDeepLabsBand.tsx        # Coupled CAD SVG, 380-780nm Spectral SVG & 3-edition comparator
|   |   |-- AtelierCertificateModal.tsx    # Printable A4 Certificate PDF + JSON/MD exporters
|   |   `-- ProjectDocsDrawer.tsx          # Lazy zero-XSS pure-React Markdown dossier reader
|   |-- engines/
|   |   |-- atelierVitrine3dEngine.ts      # Complete Milanese Vitrine 3D scene, geometry & raycast controller
|   |   |-- atelierOpticianDirector.ts     # Pure 4-phase Maître Lunetier choreography state machine
|   |   |-- atelierBespokeEngine.ts        # Material catalog, BOM, Vertex Rx physics, Spectral & Reservation Twin
|   |   |-- prescriptionOpticalEngine.ts   # Clinical 0.25 D validator & exact spherical sagitta calculator
|   |   |-- decentrationEngine.ts          # Per-eye PD decentration, Prentice's Rule prism & MBS blank calculator
|   |   |-- glareOpticsEngine.ts           # Brewster's Angle & Malus's Law glare physics across 3 environments
|   |   |-- virtualTryOnEngine.ts          # 4 Face Archetypes, 6-DOF EMA pose filter, YCbCr face estimator
|   |   `-- apiClient.ts                   # Zero-error LIVE API / DETERMINISTIC TWIN hybrid client
|   `-- graphics/
|       |-- studioStageRuntime.ts          # Dual-tier GPU/SwiftShader runtime, WebGL2 fenceSync, modal GPU pause
|       |-- livingOpticianActors.ts        # Sculpted 3D optician, PD caliper, 385nm UV wand, velvet tray, Malus curtain
|       |-- eyewearOpticsShaders.ts        # 5 custom GLSL shaders (Lens, Niche, Softbox, Caustics, Polarizer Rig)
|       |-- eyewearMaterialsPbr.ts         # Procedural Tortoise, Smoked Horn, Stitched Calfskin, Laser Monogram textures
|       |-- proceduralPbrFoundry.ts        # FBM + Sobel normal PBR foundry + DisposableRegistry
|       `-- proceduralPmrem.ts             # In-memory AtelierSoftboxPMREM & SkyDiurnalPMREM cubemap baker
`-- backend/
    |-- src/MaisonVera.Domain/             # Pure C# .NET 10 domain physics & reservation contracts
    |-- src/MaisonVera.Infrastructure/     # Thread-safe InMemoryEditionReservationStore (C# Lock + SHA-256)
    |-- src/MaisonVera.Api/Program.cs      # Hardened Minimal API (/health, /api/v1/optical/*, /editions/*, /fittings/*)
    `-- tests/MaisonVera.Api.Tests/        # xUnit WebApplicationFactory integration & golden vector parity suite
```

---

## 3. Động Cơ Đồ Họa 3D, GLSL & PBR Nội Bộ / 3D Rendering & Shader Pipeline

### 3.1 Hình Học Giải Phẫu & Tối Ưu Draw Calls
- **Crown-Panto Sculpted Chassis (`createFrontFrameExtrudeGeometry`):** Tạo từ đường cong Bezier mượt kết hợp superellipse (`64` phân đoạn) và phép uốn cong ôm mặt `6 deg` (`wrapZ = -0.058 * x^2`), tính toán lại pháp tuyến giải tích liên tục trên nắp phẳng để triệt tiêu lỗi gãy bóng ear-clipping.
- **6-Base Curved Meniscus Lenses (`createCurvedMeniscusLensGeometry`):** Lưới đồng tâm `60 x 16` vòng tạo độ phản xạ mềm mượt trên mặt cong meniscus.
- **Frenet-Frame Temple Loft (`createSculptedTempleLoftGeometry`):** Dựng càng kính qua `48` mặt cắt superellipse dọc đường cong `CatmullRomCurve3` kết hợp lõi dây Beta-Titan nội bộ (`TubeGeometry`).
- **InstancedMesh Kiến Trúc:** 32 rãnh trụ đá Travertine của bệ trưng bày Milan được gộp thành **1 draw call duy nhất** thông qua `THREE.InstancedMesh`.

### 3.2 6 Custom GLSL Shaders Chuyên Biệt
| Shader Tag (`userData.tvtCustomShader`) | Tệp Nguồn | Mô Hình Quang Học / Vật Lý Trong Fragment Shader |
| :--- | :--- | :--- |
| `OpticalLensSpectralGLSL` | `eyewearOpticsShaders.ts` | Phản xạ Schlick Fresnel (`F0 = 0.063`), hai dải softbox lụa, hấp thụ rìa Beer-Lambert, giao thoa màng mỏng AR, dải chói ngang triệt tiêu theo `uGlareCutRatio`. |
| `AtelierNicheGlowGLSL` | `eyewearOpticsShaders.ts` | Hốc tường vòm Milan với vi cấu trúc vữa vôi Venice, chùm đèn bảo tàng hình nón và nhịp thở cường độ tinh tế. |
| `AtelierSoftboxDiffuserGLSL` | `eyewearOpticsShaders.ts` | Tấm tán quang lụa trên trần tạo suy giảm Gaussian mềm giữ tối thiểu 4 custom shader luôn hoạt động. |
| `OpticalCausticProjectionGLSL` | `eyewearOpticsShaders.ts` | Hai thùy ánh sáng khúc xạ caustics (`AdditiveBlending`) chiếu xuống mặt khay da bê khâu tay theo màu tròng thực tế. |
| `PolarizedGlareRigGLSL` | `eyewearOpticsShaders.ts` | Bảng hiệu chuẩn phân cực đồng thu gọn được: phát sóng lóa chân trời góc Brewster và vòng tâm trục phân cực Malus. |
| `MalusWaveCurtainGLSL` | `livingOpticianActors.ts` | Màn sóng quang học 3 tầng dao động xuyên qua lưới phân cực dọc, tắt dần tại vùng tròng trung tâm tỷ lệ thuận với `uGlareCutRatio`. |

### 3.3 Procedural PMREM IBL & PBR Foundry (`0 KB` Tải Ảnh Ngoài)
- **`AtelierSoftboxPMREM`:** Tổng hợp phòng chụp softbox ảo trong bộ nhớ và nướng cubemap môi trường bằng `THREE.PMREMGenerator.fromScene()`, giúp kim loại Titan/Vàng 18K phản chiếu sắc nét mà không cần tải `.hdr`/`.exr` ngoài (tuân thủ 100% Strict CSP).
- **Procedural PBR Stacks (`eyewearMaterialsPbr.ts` & `proceduralPbrFoundry.ts`):** Sinh đồng bộ 3 kênh `albedo` (`SRGBColorSpace`), `normalMap` (bộ lọc Sobel từ heightfield), và `roughnessMap` cho đá Italian Travertine (`512px`), Fluted Bronze (`256px`), Walnut Slat (`512px`), Mazzucchelli Tortoiseshell (`256px`), Smoked Water Buffalo Horn (`256px`), và Stitched Calfskin Suede (`512px`).
- **Dynamic CanvasTextures:** Sinh trực tiếp kết cấu chữ khắc laser mặt trong càng kính (`512x96`), bảng đồng thau số sê-ri (`512x160`) và vạch chia mm trên thước kẹp PD (`256x64`).

---

## 4. Chiến Lược 60 FPS, 0 PointLights & Chống Lag SwiftShader / Performance Engineering

Hệ thống `StudioStageRuntime` (`src/graphics/studioStageRuntime.ts`) áp dụng chiến lược 2 tầng tự động phát hiện phần cứng GPU (`detectRenderTier`) để đạt **60 FPS trên GPU thật** đồng thời **không bao giờ nghẽn command buffer trên SwiftShader/CPU headless**:

1. **Tuyệt Đối `0 PointLights`:** Toàn bộ sân khấu kiến trúc và tổ hợp nhân vật 3D `livingOpticianActors.ts` sử dụng **0 `THREE.PointLight`** (được kiểm chứng tự động bằng unit test `expect(pointLightCount).toBe(0)`). Ánh sáng chỉ gồm `DirectionalLight` (Key + Rim + high-GPU Niche Fill), `HemisphereLight`, `SpotLight` (chỉ gắn trên `high-gpu`) và đĩa bóng tiếp đất (`contactShadowMat`) cho nghệ nhân với chi phí GPU bằng `0`.
2. **Dual-Tier Adaptive Profile:**
   - **`high-gpu` (Hardware GPU):** Không giới hạn nhịp khung hình (`60 FPS`), DPR tối đa `1.5` (`1.25` với iGPU tích hợp), shadow map `2048px` `PCFSoftShadowMap`, bật half-resolution (`0.5x`) `UnrealBloomPass` chỉ trên GPU rời; tự động hạ chất lượng (`stepDownHardwareQuality`) nếu EMA > `24 ms` trong `6` khung liên tiếp.
   - **`balanced-swiftshader` (Software Rasterizer / Headless CI):** DPR cố định `0.85`, shadow map `1024px` `PCFShadowMap`, tắt `shadowMap.autoUpdate` (chỉ re-bake khi gọi `invalidateShadows()`), tắt post-bloom, nhịp submit khung `260 ms` để tránh dồn hàng đợi GPU Chromium.
3. **WebGL2 Non-Blocking `fenceSync` & Scroll-Burst Yield:**
   - Gắn `gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)` sau mỗi lần render và kiểm tra không chặn bằng `gl.clientWaitSync(..., 0, 0)` (timeout an toàn `180 ms`), ngăn hàng đợi GPU bị dồn ứ.
   - Tạm nhường 100% băng thông compositor trong `240 ms` khi người dùng đang cuộn trang (`wheel` / `scroll`).
4. **Zero-Allocation Loop & Lifecycle GPU Yield:**
   - Mọi `Vector3`, `Quaternion`, `Matrix4`, `Color`, `Raycaster` được cấp phát 1 lần trong `StageScratchPool` và bảng `smooth` cục bộ (0 GC spikes mỗi khung).
   - Tự động dừng vòng lặp `requestAnimationFrame` khi tab bị ẩn (`visibilitychange`), khi canvas trượt khỏi viewport (`IntersectionObserver({ threshold: 0.05 })`), hoặc khi mở Docs Reader / Modal qua sự kiện chuẩn **`window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused } }))`** -> **0% GPU khi đọc tài liệu**.
5. **Quản Lý Bộ Nhớ GPU Tuyệt Đối (`DisposableRegistry`):** Toàn bộ `BufferGeometry`, `Material`, `Texture` và `WebGLRenderTarget` đều được đăng ký và giải phóng hoàn toàn trong `dispose()`, tránh rò rỉ VRAM.

---

## 5. Động Cơ Vật Lý Quang Học & Kiến Trúc Backend `.NET 10` / Physics & Concurrency Engines

### Các Phương Trình Vật Lý Xác Thực (Đồng Nhất Bit-Exact TS <-> C#)
```text
1. Exact Ophthalmic Sagitta:
   R = 1000 * (n - 1) / |F_dominant|
   s = (R - sqrt(R^2 - h_eff^2)) * k_asph

2. Vertex Distance Compensation (Reference d0 = 12 mm):
   F_eff = F / (1 - ((d_mm - 12) / 1000) * F)

3. Optical Decentration & Prentice's Rule Prism:
   Dec = ((A + DBL) - PD) / 2
   F_h = SPH + CYL * sin^2(axis)
   Delta = (|Dec| / 10) * |F_h|      (ANSI Z80.1 limit <= 0.67 Delta)
   MBS = ED + 2 * |Dec| + 2.0 mm

4. Brewster's Angle & Malus's Law Polarization:
   theta_B = arctan(n2 / n1)
   I(theta) = I_min + (I_max - I_min) * cos^2(theta)
```

### Dual-Mode Zero-Error API Client & Concurrency Locking
- **Client (`src/engines/apiClient.ts`):** Không bao giờ bắn `fetch('http://localhost:...')` mù trên GitHub Pages (đảm bảo `0 ERR_CONNECTION_REFUSED`, `0` lỗi CSP). Chỉ kích hoạt gọi same-origin `/api/v1/*` khi có `?api=live` hoặc biến môi trường `VITE_MAISON_API_LIVE=true`; mặc định chạy `AtelierEditionReservationTwin` với tính đồng nhất toán học 1:1.
- **Backend (`.NET 10` `Program.cs` & `InMemoryEditionReservationStore.cs`):**
  - Endpoints: `GET /health`, `POST /api/v1/optical/validate-rx`, `POST /api/v1/optical/decentration-glare`, `POST /api/v1/atelier/quote`, `GET /api/v1/editions`, `POST /api/v1/editions/reserve`, `POST /api/v1/fittings/reserve`, `GET /api/v1/fittings/{id}`, `GET /api/v1/fittings/boutiques/{id}`.
  - Sử dụng `System.Threading.Lock` (.NET 10) bao trọn vùng găng kiểm tra `Idempotency-Key`, đối chiếu vân tay payload (`SerialNumber|Email|Material|Optic`) và khóa trạng thái sê-ri, băm `SHA256` sinh `lockId` và `certificateId` xác định.

---

## 6. Bảo Mật OWASP, Strict CSP & Code-Splitting / Security & Bundle Strategy

- **Strict Content-Security-Policy** đồng bộ ở cả `index.html` và `nginx.conf`:
  ```text
  default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self';
  object-src 'none'; base-uri 'self';
  ```
- **Hardened HTTP Headers (`nginx.conf` & `Program.cs`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Zero-XSS Rendering Policy:** Tuyệt đối không sử dụng `dangerouslySetInnerHTML`, `innerHTML`, hay `eval` trên toàn bộ mã nguồn React (bao gồm cả bộ đọc tài liệu Markdown `ProjectDocsDrawer.tsx` chuyển đổi trực tiếp sang cây phần tử React JSX thuần túy).
- **Rollup Chunk Isolation (`vite.config.ts`):** Tách riêng `react`, `three`, `graphics-aaa`, `workbench-deep` và chunk lazy riêng cho `ProjectDocsDrawer`, kết hợp `Cache-Control: public, max-age=31536000, immutable` trên Nginx cho tài nguyên `/assets/*`.
