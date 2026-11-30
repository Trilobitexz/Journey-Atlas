# Journey Atlas｜旅途指南

本專案是「設計思考與行動 APP 程式設計應用」課程的旅遊探索原型，依使用者訪談回饋持續調整。版本與更新摘要見 [`MAINTENANCE.md`](./MAINTENANCE.md)，發布檢查見 [`QA_CHECKLIST.md`](./QA_CHECKLIST.md) 與 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

## 專案概覽

Journey Atlas 是以 GitHub Pages 發布的旅遊探索與行程規劃網站，採用原生 HTML、CSS、JavaScript、MapLibre 與 Firebase。使用者可從世界地圖探索城市，查看有來源的景點資料，並整理預算、比較與行程。

## 主要功能

- **地圖探索**：以 2D 地圖或 3D 地球瀏覽城市，支援搜尋、洲別篩選與城市目錄。
- **目的地資訊**：整合城市資料、景點來源、圖片、氣候參考及可用的即時服務；航班與費用資訊供規劃參考。
- **行程規劃**：建立手動或 AI 行程、比較最多四座城市、記錄個人預算並列印行程。
- **世界之最**：瀏覽附有來源的主題景點清單，並可收藏或定位地圖。
- **帳戶與同步**：Google 登入後，可將收藏、比較、預算與行程同步至個人 Firestore 資料。
- **PWA**：可安裝網站並快取已下載的網站殼層；地圖底圖和即時外部資料仍需網路。

## 系統架構

網站沒有自建 API 伺服器。前端使用內建資料啟動，再依需要讀取 Firebase 與公開資料服務；城市目錄的管理匯入由管理者在本機執行。

```mermaid
flowchart LR
  Pages[GitHub Pages] --> Browser[瀏覽器]
  Browser --> UI[HTML／CSS／JavaScript]
  UI --> Data[內建城市與景點資料]
  UI --> Services[Firebase 與公開資料服務]
  UI --> Maps[MapLibre 地圖]
  Services --> External[OSM／Wikipedia／天氣／匯率]
  UI <--> Auth[Firebase Authentication]
  UI <--> DB[Cloud Firestore]
  UI --> AI[Firebase AI Logic]
  Admin[管理者本機匯入腳本] --> DB
```

### 主要程式位置

| 路徑 | 職責 |
| --- | --- |
| `index.html`、`src/css/style.css` | 頁面結構、導覽與響應式版面。 |
| `src/js/app.js`、`src/js/modules/` | 應用啟動、頁面切換、地圖互動及各功能畫面。 |
| `src/js/map/` | MapLibre 地圖、投影、圖層與標記。 |
| `src/js/services/`、`src/data/` | 外部資料服務、快取、備援與內建城市資料。 |
| `src/js/firebase.js`、`src/js/firebase-ai-config.js` | Firebase 登入、資料同步、AI Logic 與公開 App Check 設定。 |
| `scripts/`、`firestore.rules` | 管理者資料整理、匯入驗證及 Firestore 規則。 |
| `sw.js`、`manifest.json`、`src/js/pwa.js` | PWA 安裝與 Service Worker 快取。 |

## 資料原則與限制

- AI 行程只使用具備來源網址、有效座標、分類及完整介紹的景點；資料不足時會提示，不會補造景點。
- 不推測景點評分、營業時間、票價或交通時間。來源未提供時會保留未提供狀態或提示核實。
- 歷史氣候資料不等同天氣預報；空氣品質可能是模型估值，畫面會標示資料性質。
- 航班、物價及部分城市資訊屬規劃參考，並非即時報價或官方簽證結果。外部服務可能限流或無法使用，網站會保留可用資料並提供備援。
- 景點圖片會保留可核實的作者、授權與來源；無法確認授權時使用分類替代圖。景點和來源的更新時間可能不同。
- 世界之最是策展清單，不代表完整名錄或官方排名；細節與來源請以各項目提供的連結為準。

## Firebase、安全與發布

- Google 登入使用 Firebase Authentication。個人資料儲存在 `users/{uid}/appData/{dataId}`，Firestore 規則依 UID 限制存取；公開城市目錄由瀏覽器讀取，不允許一般前端寫入。
- 城市資料匯入使用 Firebase Admin SDK，只能由管理者在本機執行；服務帳戶憑證、reCAPTCHA secret 與 debug token 不得放入前端或版本控制。
- GitHub Pages 負責網站發布；Firebase Authentication、Firestore 規則與 App Check 另依維運文件設定。雲端實際狀態須在 Firebase Console 核實。
- 專案前端不使用打包器；Node.js 套件僅供本機資料維護與 Firebase 管理腳本使用。

## 相關文件

| 文件 | 內容 |
| --- | --- |
| [`DESIGN_SPEC.md`](./DESIGN_SPEC.md) | 資訊架構與 UI/UX 規劃。 |
| [`FIREBASE_OPERATIONS.md`](./FIREBASE_OPERATIONS.md) | Firebase、App Check、資料匯入與發布維運步驟。 |
| [`QA_CHECKLIST.md`](./QA_CHECKLIST.md) | 發布前檢查清單。 |
| [`QA_RUN_LOG.md`](./QA_RUN_LOG.md) | 已執行的品質檢查與發布結果。 |
| [`MAINTENANCE.md`](./MAINTENANCE.md) | 版本規則與更新摘要。 |
