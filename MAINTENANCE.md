# 維護與版本更新紀錄

## 發布版本規則

- 網站發布使用全站版本號 `vN`；目前版本為 `v157`，下一次發布遞增為 `v158`。
- `index.html`、`sw.js`、本地 CSS、JavaScript、城市資料、景點 JSON、manifest 與圖示的快取查詢參數維持一致。
- Service Worker 快取名稱使用 `journey-atlas-shell-vN`，並與預快取清單、資源參數和發布提交中的版本一致。
- 外部 CDN／API 使用供應商版本或 API URL；`index.html` 與 `sw.js` 自身不加查詢參數，以免影響導覽快取與 Service Worker 更新檢查。
- 發布前依 [`QA_CHECKLIST.md`](./QA_CHECKLIST.md) 驗證；每次檢查結果與部署狀態記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。


## 更新摘要

### v157 移除 Firebase AI Logic 網站整合

- 移除 Firebase AI Logic／Gemini 用戶端初始化、App Check 網站金鑰載入及 AI 回應服務；行程頁維持手動安排功能。
- Firebase Authentication、Firestore、Analytics 初始化保留；本次只修改網站程式，沒有停用或部署 Firebase Console 服務。
- 更新品質檢查，確認 AI SDK／生成流程已從網站載入清單移除，Auth 與 Firestore 仍正常初始化。
- 網站 HTML 與 Service Worker 版本升至 v157。

### v156 移除 AI 行程入口，保留 Firebase AI Logic

- 城市行程規劃改為手動安排；網站不再顯示 AI 產生按鈕，也不會從行程頁呼叫模型。
- Firebase AI Logic 與 App Check 程式碼、Console 啟用狀態及公開設定皆保留，未修改 Firebase 專案服務。
- 更新 AI response recovery smoke，確認行程頁不再暴露生成入口，同時確認 Firebase AI Logic 整合仍在。
- 網站與 Service Worker 資源版本升至 v156；合併前以 GitHub Actions 執行專案品質檢查。

### 品質檢查與無障礙驗收

- GitHub Actions `project-quality` 會在 `main` 推送、PR 及手動觸發時，以 Node.js 24 執行語法、HTML／PWA 版本與資源、靜態可存取名稱、AI smoke、城市資料、圖片署名及 Firestore allowlist 檢查；不安裝專案套件或新增執行期依賴。
- 2026-12-05：`project-quality` 與 `deployed-site-smoke` 的 `actions/checkout`、`actions/setup-node` 升至 v7；Node.js 工作執行環境維持 24，避免沿用 Node 20 Action 執行環境。
- 無障礙手動項目已加入 [`QA_CHECKLIST.md`](./QA_CHECKLIST.md)。GitHub `Protect main branch` ruleset 已啟用：`main` 必須經 PR、`project-quality / quality` 通過並保持最新；必要核准為 0，無繞過名單，且禁止強推與刪除。
- deployed-site-smoke 會在 main 推送後啟動，等待正式站發布與該提交相同的首頁資源版本，再檢查首頁、Service Worker 版本及 HTML／預快取的本機資源 HTTP 狀態；不會呼叫 Google 登入或 Gemini API。

### v155 地圖景點標記與城市名稱顯示

- 行程路線站點與城市景點標記重合時，隱藏重複的景點 pin，保留行程站號；清除路線後恢復景點 pin。
- 世界地圖城市標記與名稱提早顯示，透過較大的間距與短標籤控制密度；城市景點名稱優先顯示精選景點，再於較低縮放層級顯示其他名稱。
- `index.html` 與 Service Worker 本地資源查詢版號及快取名稱升至 v155。

### v154 無障礙標題與主內容語意

- 世界、大洲、城市與名錄詳情視圖各有具名的 main 地標及單一 H1；城市資訊與景點標題層級已整理，地圖標籤不再搶先出現在 H1 前。
- 版本升至 v154，更新首頁資源查詢與 Service Worker 快取名稱，讓已安裝 PWA 取得新標記。
- Playwright／Chrome 驗收涵蓋主視圖標題層級、焦點移動、320／375／430 CSS px 與減少動態偏好；NVDA／VoiceOver、色彩對比和 200% 放大仍需人工檢查。

### v153 地圖標記依介面尺寸調整

- 世界城市圖標顯示門檻依地圖容器寬度在 zoom 3.7–4.4 間連續調整；小螢幕先顯示圓點，名稱到 zoom 4.2 後再顯示，並同步調整群集切換與次要城市門檻。
- 城市景點標記的重疊避讓距離依地圖可視面積縮放，小畫面最低使用原距離的 85%；地圖容器尺寸改變後重新計算標記可見狀態。
- `index.html` 與 Service Worker 的本地資源查詢版號及快取名稱升至 v153。
- 2026-12-04：提交 `2ca3386` 推送成功；GitHub Pages 工作流程 [#47253943150](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47253943150) 成功。正式首頁、v153 地圖模組、CSS、manifest 與 Service Worker 均 HTTP 200。

### v152 城市分頁 DOM 注入防護

- 城市分頁不再把城市 ID 和名稱串入 HTML／inline `onclick`；改用 DOM 屬性、`textContent` 與事件監聽器，避免受污染的城市中繼資料跳脫 JavaScript 字串執行程式。
- AI planning smoke 加入城市分頁注入防回歸檢查；本機 Playwright 使用惡意城市 ID 驗證沒有 inline handler 或程式執行。
- `index.html` 與 Service Worker 本地資源參照、快取名稱升至 v152；提交 `0c38465` 已推送，GitHub Pages 工作流程 [#47127304123](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47127304123) 成功。正式首頁、CSS、城市模組、主程式、Firebase 模組與 Service Worker 均 HTTP 200，首頁載入 v152。


### v151 手機導覽選單狀態修正

- 手機功能選單的 `aria-controls` 只控制導覽列自身，不再被通用抽屜處理器誤認為側邊抽屜；展開、Escape 收合及開啟城市目錄後，遮罩與選單按鈕狀態保持一致。 Firebase SDK 載入失敗時移除過時的 readiness helper 呼叫，避免降級流程出現未捕捉錯誤，並以 smoke 檢查涵蓋。
- `index.html` 與 Service Worker 本地資源參照、快取名稱統一升至 v151；本機 Playwright、資料品質與 Firestore Emulator 檢查結果記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)；此修改與 v152 一併推送發布。


### v150 氣候參考版面與 Wiki 語系

- 每月氣候參考卡片限制最大寬度並縮小圖表及內距；保留手機水平捲動與可讀圖表寬度。
- 中文 Wikipedia／Wikivoyage 摘要採用 `zh-tw` 變體；仍保留英文 Wikipedia 與 Wikidata 備援，維持資料覆蓋。
- 城市目錄與附近地點快取版本更新，HTML 與 Service Worker 全站資源升至 v150。

### v149 城市旅行儀表板整合

- 城市名稱、介紹與天氣／空品摘要移到航班及物價卡片之前，讓目的地資訊先形成完整入口；航班與花費資訊採等寬雙欄卡片，手機改為單欄。
- 精簡卡片資訊層級，將航程、航空公司、預算項目與提醒排成一致欄位；城市氣候、行前資訊、完整度與景點資料集中在下一區。
- `index.html`、Service Worker 資源參照與快取名稱升至 v149；檢查結果記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

### v148 手機氣候圖表操作提示

- 保留圖表在窄螢幕的可讀寬度，增加左右滑動提示；圖表捲動區可聚焦並以鍵盤水平捲動。
- `index.html`、Service Worker 預快取資源與快取名稱統一升至 v148；視覺驗收狀態記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

### v147 氣候資料缺值處理

- Open-Meteo 的 null、未提供或空字串數值不再轉成零；雨量月累積只納入每日數值完整的年度月份，缺值不會形成虛假的 0 mm；氣候快取鍵升至 v2，舊版可能含錯誤零值的快取不會被重用。
- `index.html`、Service Worker 預快取資源與快取名稱統一升至 v147；本機驗證及發布狀態記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

### v146 城市氣候趨勢圖與資料檢視

- 城市資訊區前移近十年每月氣候參考，以氣溫與雨量雙折線呈現；兩組資料採各自垂直刻度，附來源、歷史參考提醒與逐月數值檢視。
- 圖表以原生 SVG 繪製，保留小螢幕橫向瀏覽與讀屏標題／描述，沒有新增圖表套件。
- AI 行程使用的 `gemini-3.8-flash` 目前列於 [Firebase AI Logic 支援模型](https://firebase.google.com/docs/ai-logic/models)；Firebase AI Logic 已啟用於網站使用的 Web App，使用者已回報 Google 登入與行程生成實測成功。
- 網站與 Service Worker 快取版號升至 v146；檢查結果記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

### v145 AI 行程產生可靠性

- Firebase AI 與 Auth readiness promise 都在外部 SDK 載入前建立；Firebase 初始化和登入狀態還原成功或失敗都會完成，避免過早點擊時誤判服務未就緒或把已登入帳戶當成未登入。
- 將結構化回應解析與索引驗證獨立成服務；格式、天數或景點索引不合規時只自動重試一次，網路、登入、配額與 App Check 錯誤不重送。
- 新增 AI response recovery smoke，並將服務列入首頁與 Service Worker 預快取；網站與快取版號升至 v145。
- 端對端 Firebase AI Logic 仍需登入帳戶和已啟用的 Firebase／App Check 設定確認；本機 smoke 不代表已向 Gemini 成功送出請求。

### v144 手機頂欄世界地圖入口空間

- 手機頂欄改為三欄配置，固定保留帳戶按鈕 40px 與世界地圖入口 70–92px，搜尋欄使用剩餘寬度。
- Edge headless 的 390px 輸出實際以 492–504 CSS px 排版，無法驗證真正 390px 裝置畫面；相關限制記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。
- `index.html` 與 Service Worker 網站資源快取版號升至 v144。
- 桌面畫面與自動資料檢查記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

### v143 導覽列排序與登入選單樣式

- 頂部搜尋移至左側，登入帳戶與世界地圖位置依序排列在右側。
- 桌面登入控制加大並鎖定單行；頂部與登入選單使用實色背景，不套用霧面模糊。
- `index.html` 與 Service Worker 網站資源快取版號升至 v143。
- 檢查結果與正式發布狀態記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

### v142 README 精簡與頂部導覽列整理

- 精簡 README，集中呈現功能、架構、資料原則與文件索引；詳細維運步驟保留於各專門文件。
- 導覽列改為左側所在位置、中央搜尋、右側帳戶三欄配置；搜尋框加入清晰圖示與焦點樣式，手機版維持可用搜尋寬度及觸控尺寸。
- `index.html` 與 Service Worker 網站資源快取版號升至 v142。
- 檢查結果與正式發布狀態記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

### v141 導覽列帳戶入口與維護文件整理

- 將帳戶選單移至頂部導覽列右上方，與全球搜尋分開，保留原有登入互動、DOM 識別及無障礙屬性。
- 將 README 內發布版本規則與舊版更新摘要集中於本維護文件；README 僅保留專案說明及維護／QA 文件連結。
- 此版本的檢查結果與發布狀態記錄於 [`QA_RUN_LOG.md`](./QA_RUN_LOG.md)。

## 歷史更新摘要

### v121 城市中心與 AI 候選完整度

- 修正南京城市中心誤指福建南靖縣的座標，改用 GeoNames 南京條目，並以有來源、座標、介紹及圖片的玄武湖、雞鳴寺、明孝陵取代錯配景點。
- 城市景點稽核改用獨立城市中心座標，並對照預建資料中心點，避免預建景點資料用錯誤中心自行通過 50 公里檢查；讀取 Firestore 時也先用獨立地名資料校正中心，避免舊雲端座標把錯城景點帶回畫面。缺少介紹另與短介紹分開統計。
- 景點品質分類會排除一般車站與服務機構頁，保留有明確景點依據的宗教及文化地點。
- AI 行程排除缺少來源、座標、分類、40 字介紹或搜尋建議；合格候選不足以安排每一天時會顯示資料不足，不呼叫模型。

### v122 景點真實性與城市座標校正

- 修正仰光城市中心至 GeoNames 座標，並同步校正預建城市資料，避免錯誤中心影響景點篩選與 AI 候選。
- 移除一般車站與非觀光醫療機構條目，為喀土穆、阿格拉與仰光整理有來源、座標及完整介紹的景點資料；補入新景點圖片並補強短介紹。
- `node scripts/audit-city-spots.mjs` 現以 AI 候選門檻計數。v122 當時為 874 筆資料、200 座城市均至少 3 筆可用候選；缺來源、缺介紹、少於 40 字介紹、座標錯誤、非景點及重複資料均為 0。
- 仍有 76 筆景點缺少可核實圖片，介面使用分類替代圖；不以未核實照片填補。可執行 `node scripts/smoke-ai-planning.mjs` 重現跨城市候選及雲端座標回歸檢查。

### v123 AI 景點資料完整度與分類回歸

- 依離線資料重建 200 座城市的景點 JSON；移除行政區、教育機構、非觀光設施、事件及未落成計畫等不適合作為行程候選的條目，並補齊東北亞、東南亞、南亞、中東及非洲等城市的可追溯景點資料。
- `node scripts/audit-city-spots.mjs` 通過：839 筆合格 AI 景點，200 城每城至少 3 筆；缺來源、缺座標、缺介紹、少於 40 字介紹、超距、非景點與重複名稱均為 0。54 筆沒有可核實圖片，顯示分類替代圖。
- `node scripts/smoke-ai-planning.mjs` 增加歷史景點名稱與機構、事件、行政區、規劃中設施的回歸案例，確保歷史敘述不會誤排除真景點，也不會把非景點頁面送入 AI。
- 藍廟縮圖網址已修復 UTF-8 編碼；AI 候選仍須具備來源網址、座標、分類及至少 40 字介紹。

### v124 長天數 AI 行程候選補充

- 離線目錄目前每城 3–5 筆完整 AI 候選；行程規劃原本提供 3、5、7 天選項，長行程遇到候選不足時會直接失敗。
- AI 候選不足以安排所選天數時，先強制更新城市景點資料，再重新使用來源、座標、分類、40 字介紹及真實景點條件篩選；資料仍不足時保留原行程並顯示明確提示。
- `node scripts/smoke-ai-planning.mjs` 驗證 7 天規劃可透過補充資料取得足額候選，且無來源資料仍不會進入 AI 候選。

### v125 Wikimedia 圖片授權與歸屬

- 從 47 筆缺圖 Wikipedia 景點條目中找到 4 張可用的 Wikimedia Commons 主圖；核對作者與 CC BY／CC BY-SA 授權，補上 Commons 檔案頁、作者與授權字串。圖片來源連結會在景點卡直接顯示作者與授權。
- 城市雲端資料與離線資料合併時，若雲端舊資料缺少圖片歸屬，保留離線精選資料中的 Commons 圖片與授權資訊；Firestore 讀取與匯入欄位也保留圖片歸屬資料。
- 圖片 URL 與 Commons 檔案頁皆回應 HTTP 200；離線稽核缺圖數由 54 筆降至 50 筆，其餘未找到可核實圖片者保留分類替代圖。

### v126 AI 候選完整性共用守門

- 規劃頁與 Firebase AI 呼叫共用景點資格驗證：必須有名稱、分類、HTTP(S) 來源、有效座標、至少 40 字介紹，且不得是搜尋建議或非觀光景點。
- Firebase AI 服務收到不完整候選時會在產生提示與呼叫模型前拒絕整批輸入；不會移除項目後重排索引，避免 AI 回傳索引指向錯誤景點。
- `node scripts/smoke-ai-planning.mjs` 覆蓋有效景點及缺來源、無效座標、短介紹、搜尋建議與一般車站等拒絕案例；離線資料維持 839 筆完整候選、200 城每城至少 3 筆。

### v127 已保存行程景點對應

- 行程保存穩定的景點名稱鍵，重新載入城市目錄或候選排序改變後會重新對應景點，避免舊數字索引靜默指向另一個名稱與來源。
- 舊版 AI 行程缺少穩定鍵時不再信任舊索引；被移除的景點也不會以其他清單項目替代。畫面提示重新產生行程，複製／列印同樣會說明資料需要更新。
- `node scripts/smoke-ai-planning.mjs` 覆蓋清單重排後恢復正確景點、舊版 AI 行程安全停用及消失景點提示。

### v128 舊版手動行程索引保護

- 同一個索引錯配風險也存在於 v127 之前儲存的手動行程；舊版記錄沒有景點身份鍵，無法確認索引仍指向原景點。
- 舊版手動行程現在會安全停用不確定的已選景點並提示重新安排；新保存的手動行程會持續保存景點身份鍵，清單排序變動後仍能正確對應。
- `node scripts/smoke-ai-planning.mjs` 覆蓋舊版手動行程拒絕錯誤索引、提示重新安排與行程文字匯出警告。

### v101 城市資料可用性呈現

- 城市資料面板保留原有 10 項欄位覆蓋算法，並額外列出有來源座標、圖片、介紹、可核實評分及營業時間的景點筆數；這些統計不計入分數，避免把資料量誤作旅遊品質。
- 資料來源沒有一致的更新時間欄位，因此介面明確標示更新日期未完整提供；不對缺值評分、營業時間或資料新鮮度做推估。


### v102 景點內容品質守門

- 新增 `node scripts/audit-city-spots.mjs` 離線稽核命令，統計缺圖片、短介紹、無效座標、缺來源，並列出疑似事件條目與行政區／教育機構名稱供人工複核。
- 已從離線城市精選資料移除金沙薩空難、奈洛比商場恐攻、泗水軍事行動及聖托里尼火山爆發事件條目；前端也會在景點卡、地圖和 AI 行程入口排除明確事件型百科條目。
- 開羅塔介紹改為景點資訊並引用開羅市政府來源；開放時間與票價仍不做推測。
- 最新離線稽核：596 筆景點；44 筆無圖片、4 筆介紹少於 40 字、座標與來源缺漏均為 0；7 筆行政區或教育機構項目列人工複核。


### v103 AI 精選行程與城市景點快取

- AI 由每一天數量乘以 2 的小清單改為從品質排序後的候選池挑選，最多 24 筆；每天 1–3 個景點，允許保留未安排候選，並驗證索引、重複景點及每日數量。
- 相同城市、日期、偏好、交通方式與候選資料的 AI 結果在此裝置快取 7 天；介面會說明候選與已安排數量，未採用的景點仍可從手動新增清單挑選。
- 城市景點資料改用 IndexedDB 保存，最多保留最近使用的 40 座城市；以 14 天作為新鮮門檻，180 天內的較舊資料仍可離線呈現並標示日期／來源，再背景查詢更新。舊 localStorage 快取會在 IndexedDB 可用後遷移並移除。
- 精選 JSON 請求版本改由 cityCatalogService.js 的載入版本自動取得，避免 Service Worker 預快取與前端載入版本脫節。
