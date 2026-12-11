# v100 實際驗收紀錄

日期：2026-11-26  
測試版本：v100  
本紀錄涵蓋本機瀏覽器驗收與 Firestore 只讀資料驗證。

## 瀏覽器驗收

測試網址：本機 HTTP 預覽（與正式站相同的靜態檔案）  
測試檢視尺寸：1440 × 900、375 × 812、320 × 740 CSS px

| 流程 | 結果 | 實際觀察 |
| --- | --- | --- |
| 首頁與 MapLibre | 通過 | 地圖畫布初始化，城市視角可載入標記。 |
| 全域搜尋 | 通過 | 搜尋「東京」並選取建議後進入 `#view=country&city=tokyo`。 |
| 地圖控制 | 通過 | 探索／簡約／衛星底圖與 2D／3D 投影均可切換。 |
| 城市分類篩選 | 通過 | 卡薩布蘭卡選「宗教建築」後顯示 2 / 3 個景點，地圖僅保留該分類標記。 |
| 標記資訊窗 | 通過 | 景點標記可開啟詳情；鍵盤 Enter 可再次切換關閉。 |
| 冷門城市與載入降級 | 通過 | 卡薩布蘭卡在服務無法連線時仍顯示 3 個資料完整的景點及離線行前資訊，沒有殘留載入中狀態。 |
| 景點與行程資料一致 | 通過 | 城市本身不再被當成景點；行程下拉選單與 3 張景點卡一致。 |
| 手機導覽與抽屜 | 通過 | 375px 下城市目錄、行程、世界之最抽屜可開啟；抽屜打開時左下選單浮鈕隱藏。 |
| 手機版面 | 通過 | 320px 與 375px 檢視未出現文件水平溢出；窄螢幕分類篩選改為單欄排列。 |
| 世界之最 | 通過 | 名錄顯示 55 個地點；「三大博物館」篩選正確顯示 3 筆。 |
| GitHub Pages 線上版 | 通過 | 確認載入 `?v=100`；東京搜尋、1 / 5 地圖分類計數與 375px 城市目錄抽屜均正常，瀏覽器未記錄 JS 錯誤。 |

## Firestore 公開目錄驗證

執行唯讀命令 `node scripts/verify-city-catalog.mjs`，使用 ADC 回讀 `dt-action-app`：

- 200 / 200 座城市符合至少 3 筆有效景點的條件。
- 共 944 筆有效景點文件，0 筆無效文件。
- 失敗城市：0。

## 已知測試限制

- 本次瀏覽器環境無法連線至 REST Countries 與 OpenStreetMap，控制台有對應的 `Failed to fetch` 警告；畫面已使用本地資料並正常降級。天氣與歷史氣候資料在可用時有載入。
- 未登入帳戶，因此沒有送出 Google 登入、Firestore 個人資料寫入或付費 AI 生成請求；這些流程仍需登入後驗收。
- 尚未登入帳戶，因此 Google 登入、個人 Firestore 寫入與 AI 行程生成未在本次實測；這些流程需使用已授權帳戶另行驗收。
- GitHub Pages 已確認提供 v100 資產；Service Worker 的離線重新開啟流程仍需在實際安裝 PWA 的裝置上抽測。


## v101 城市資料可用性呈現

- 檢查 `PlannerView.getCityDataCoverage`：原有 10 項資料欄位覆蓋算法維持不變，新增獨立的圖片、介紹、來源評分及營業時間計數。
- 檢查城市詳情渲染順序：統計在景點資料整理後由 `renderCityTools` 產生，會跟目前城市的景點目錄同步更新。
- `node --check`（`plannerView.js`、`countryView.js`）及 `git diff --check` 通過。
- 尚未登入個人帳戶；此變更為前端呈現與統計，不涉及 Firestore 寫入或外部 API。

## v102 景點內容品質守門

- 新增離線目錄稽核器，檢視 6 份 JSON、596 筆景點：缺座標 0、缺來源 0、無圖片 44、短介紹 4。
- 從本地精選目錄移除空難、恐攻、軍事行動與火山爆發事件頁；前端另加共同排除條件，涵蓋 Firestore 與即時來源，避免事件百科誤當可造訪景點。
- 開羅塔摘要改用開羅市政府旅遊頁核對高度、位置、觀景台與餐廳資訊；未補寫非官方票價或營業時間。
- `node scripts/audit-city-spots.mjs`、JavaScript 語法檢查、資料 JSON 解析與 `git diff --check` 通過。
- Firebase 官方支援模型清單確認 `gemini-3.8-flash` 仍為可用穩定模型；未登入 Google 帳戶，因此沒有觸發真實 AI 付費請求或 OAuth 登入流程。

## v103 AI 規劃與離線資料載入

- AI 候選改為品質排序後最多 24 筆；每日輸出 1–3 個有效、不可重複的候選索引，允許其他候選保留未安排狀態。
- 同條件規劃結果可在本機快取 7 天；快取鍵包含城市、天數、交通方式、偏好與景點來源資料摘要，並驗證快取索引範圍後才使用。
- 城市目錄加入 IndexedDB 快取、40 城容量上限、14 天新鮮期限與 180 天離線保留；不支援 IndexedDB 或失敗時回退 localStorage。
- 已把精選景點 JSON 查詢版號改為讀取正在執行的模組 URL 版本，與 Service Worker 預快取同步。
- 本機未登入 Google 帳戶，AI 網路生成與 OAuth 仍需使用者帳戶做端到端驗收；程式語法及差異檢查已通過。

## v104 行程道路估算

- 開車模式下，僅在使用者展開某一日行程時查詢該日多站 OSRM 道路路線，並於每日行程卡顯示距離與約略駕車時間；明確註明非即時路況。
- 景點座標不完整、OSRM 超時或服務無路線時，顯示可理解的降級提示，地圖仍保留原行程示意線。
- 地圖折線與行程摘要共用同座標請求及 24 小時記憶體快取，避免重複呼叫；步行及大眾運輸不顯示駕車估算。
- 語法、差異格式與版號一致性檢查通過。此項未呼叫需要登入的 Firebase／AI 功能；OSRM 線上服務結果會依當下網路及服務可用性而異。

## v105 城市地圖景點密度提示

- 城市地圖依目前縮放、畫面範圍與精選優先順序控制景點標記密度；街區層級（zoom 12）才顯示全部重疊標記，畫面外標記暫時隱藏，移動地圖後會重新計算。
- 地圖景點計數改為反映當下實際顯示的標記，並提示使用者移動或放大即可查看更多；分類篩選同步顯示該分類的可見數量與總數。
- JavaScript 語法、`git diff --check` 與 v105 資源版號一致性檢查通過。本次以靜態檢查驗證，未執行互動式瀏覽器地圖驗收。

## v106 跨換日線航線繪製

- 直飛／轉機弧線改以最短經度方向插值，跨越國際換日線時拆成兩段，避免地圖上出現橫跨整個世界的錯誤連線。
- 直飛時間標籤只掛在弧線第一段，避免分段後重複顯示。
- JavaScript 語法、差異格式與資源版號一致性檢查通過；尚未做即時航線瀏覽器視覺驗收。

## v107 每日路線動畫與順路排序

- 行程日切換後先聚焦當日有效座標；路線以約 820ms 緩動逐段繪製，序號地圖標記依序彈出。切換日期、清除路線或離開城市時會取消舊動畫；OSRM 駕車路線抵達後以道路幾何更新示意線。
- 座標檢查保留合法的單一 0 經緯度，將 `[0, 0]` 當作缺值哨兵；0 站清除路線，1 站只置中並顯示標記。
- 每日行程新增「檢視當日路線」與「一鍵順路排序」。排序固定第一站，採最近鄰加 2-opt；無座標項目保留相對順序並置於末尾。成功時顯示直線距離估算與 9 秒復原入口，儲存時保留 AI 每日主題及備註。
- 支援 `prefers-reduced-motion`，並為行動版操作列與 Toast 加入安全區間距。
- 驗證：`node --check src/js/map/mapManager.js`、`node --check src/js/modules/plannerView.js` 與 `git diff --check` 通過；尚未做登入／瀏覽器互動式端到端驗收。

## v108 每日路線地圖點擊連動修正

- 線上驗收 v107 時確認東京地圖、每日切換及路線序號標記可呈現；點擊序號曾被 MapLibre 底圖點擊處理攔截，導致彈出一般景點資訊而未穩定聚焦行程卡。
- 序號標記的 pointer／mouse／touch／click 事件不再傳至底圖；MapLibre 點擊處理增加標記目標守門。點擊時會展開行程規劃抽屜及對應 Day，再捲動、高亮並聚焦景點卡。
- 驗證：v108 正式頁載入後仍可重現問題。原因是座標重疊的景點圖釘 z-index 高於行程序號，實際點擊被景點圖釘接收；v109 將行程序號標記提升至互動上層。待 v109 發布後重測標記點擊、行程抽屜與地圖同步。

## v109 行程標記點擊層級修正

- 正式版驗收確認 v108 仍有點擊衝突：行程序號和同座標景點圖釘重疊時，景點圖釘位於上層（z-index 8），攔截行程標記點擊並開啟一般景點彈窗。
- 將行程標記設為較高堆疊層級並明確啟用 pointer events，確保點擊能觸發每日行程卡片定位。
- 驗證：GitHub Pages 部署工作流程 #70 成功；正式頁載入 `mapManager.js?v=109`、`app.js?v=109` 與 `style.css?v=109`。東京 Day 1 序號標記點擊後行程抽屜開啟、對應卡片取得焦點並高亮，未出現一般景點彈窗；切換 Day 2 後地圖顯示「新國立劇場」的 Day 2 標記，只有 Day 2 展開。瀏覽器 Console 沒有 JavaScript error。
- 測試限制：目前保存的東京行程每天最多一個景點，故無法在不新增／改動使用者行程資料的情況下實測多站折線動畫及三站以上的順路排序按鈕。

## v113 城市景點資料品質與快取一致性

- 城市景點資料服務統一正規化繁體文字、座標、來源網址與簡介；排除城市本身、行政區、非旅遊百科條目及無來源／無座標資料。保留赤道或本初子午線上的合法單軸 0 座標，只排除 `[0, 0]`。
- 景點快取改用版本化鍵與資料版號；舊 IndexedDB/localStorage 記錄不再混入新目錄。離線靜態目錄清理後為 200 城、884 筆，所有城市至少 3 筆，缺座標／來源、超過 50 公里、非景點與重複名稱均為 0。另有 81 筆缺圖片與 24 筆短簡介，使用既有圖片降級卡片呈現；沒有補造資料。
- 本機瀏覽器驗收：上海不再顯示「靜安區」；馬尼拉不再顯示「艾米塔區」，保留 3 個景點；卡薩布蘭卡與阿雷基帕各顯示 3 個有座標景點，均未停在載入中。阿雷基帕景點卡仍觀察到「秘鲁／总教区／创建」等簡體字，轉換表修正尚未在當時瀏覽器腳本中生效，列入 v114 修正。
- Firestore 唯讀稽核（修正前）：882 筆有效、62 筆無效景點文件，50 座城市受影響。匯入器已加入無效／重複文件清理，並在同名匹配時保留有效舊資料的圖片、評分、網站、營業資訊與較完整簡介；每批最多 400 筆。
- `node scripts/audit-city-spots.mjs`、`node scripts/seed-city-catalog.mjs --validate-only` 及修改檔案的 Node 語法檢查通過。實際 Firestore 匯入未執行：本機 ADC token 不可用，匯入器在首筆讀取前停止，沒有任何雲端寫入。待授權完成後需再執行匯入及 Firestore 唯讀驗證。

## v114 阿雷基帕繁體文字與城市目錄修復

- 景點卡片在最後輸出前再次正規化名稱、分類、標籤與簡介；新增「秘鲁／总教区／创建」詞組對應，避免雲端舊資料或瀏覽器舊快取把簡體字帶進繁體介面。
- `index.html`、`sw.js` 的全站資源參數與 Service Worker 快取升至 v114；README 版號同步更新。
- 本機瀏覽器 v114 驗收阿雷基帕：3 張景點卡均顯示繁體簡介，地圖載入 3 筆景點資料並顯示標記；天氣與歷史氣候資料可載入，無卡片載入中狀態。
- 離線資料稽核：200 城、884 筆；每城至少 3 筆，缺座標／來源、超距、非景點與重複名稱均為 0；缺圖片 81 筆、短簡介 24 筆，以降級樣式呈現，未補造資料。匯入前驗證通過。
- Firestore 唯讀回讀：882 筆有效、62 筆無效文件，影響 50 城。匯入重試時因本機 ADC 憑證檔不存在，在任何批次提交前失敗，確認無雲端寫入；正等待使用者於 Google 授權頁完成 ADC 授權，再匯入及回讀驗證。
- `node --check`（`spotTextService.js`、`countryView.js`）、`git diff --check` 及 v114 資源版號檢查通過。

## 2026-11-27 工作目錄品質複核

- 靜態景點稽核重跑：6 個洲別檔案、200 座城市、884 筆景點全部符合名稱、來源網址、座標範圍、距城市中心 50 公里及景點類型條件；每城至少 3 筆，重複名稱 0。
- 資料完整度：81 筆缺圖片、24 筆簡介少於 40 字。前端以分類圖像降級卡片處理缺圖；簡介偏短仍可作為已知資料品質缺口，後續應補充可追溯來源，不以生成文字或推測營業資訊填補。
- `node scripts/seed-city-catalog.mjs --validate-only` 通過（200 城、884 筆），未連線或寫入 Firestore。雲端目錄回讀／匯入仍待本機 ADC 授權完成。
- 所有本次已修改 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。這是靜態檢查，尚未取代桌面／手機瀏覽器人工驗收。

## v115 現場複核：全球城市標題與繁體字

- 正式頁面上海城市流程可載入地圖、3 個景點標記、景點卡、天氣與歷史氣候資料，初始檢查未見 JavaScript error。國家基本資訊 API 在本次瀏覽器環境回報 `Failed to fetch`，頁面保留了使用者可理解的離線參考狀態。
- 發現全球城市使用合成國家資料時，英文國名欄位錯放了中文國名，標題顯示為「中國 (中國)」。標題現改為只在中英文名稱不同時顯示括號英文名稱。
- 上海景點介紹仍有「北侧／装潢／更换」簡體字，補上對應繁體字轉換。全站資源及 Service Worker 快取版號升至 v115。
- 驗證：本機靜態頁載入上海後，標題顯示「中國」且簡介中的「北側／裝潢／更換」均為繁體，瀏覽器沒有 JavaScript error。`node --check`、景點稽核（200 城／884 筆）、匯入前驗證、v115 資源版號一致性與 `git diff --check` 全數通過；另比對 33 個 HTML 本機資源參照均存在且已列入 Service Worker 預快取。本次未登入帳戶或修改收藏、行程。
- 桌面瀏覽器流程（776 CSS px）：全球搜尋能列出東京建議；城市目錄與比較抽屜能開關，Escape 後焦點回到觸發按鈕；2D／3D 控制可往返切換；全程無 JavaScript error。手機寬度尚未覆蓋。
- 文件一致性檢查發現 `DESIGN_SPEC.md` 誤寫 Email/Password 註冊登入，與前端 Google-only 登入及 Firebase 設定不符；規格已修正為目前支援範圍。此為文件專屬變更，不需改網站快取版號。
- 以 `origin` repository 名稱與正式頁面 URL 交叉核對，先發現 `/journey-atla/` 過時路徑。推送時 GitHub 回報 repository 已搬遷至 `Journey-Atlas`，正式頁於新路徑載入 v116 後，再將 `README.md`、`FIREBASE_OPERATIONS.md` 修正為 `/Journey-Atlas/`。

## v116 地圖署名連結安全與文件一致性

- DOM 複核發現 MapLibre 動態建立的 3 個署名連結使用 `target="_blank"`，但沒有 `rel="noopener noreferrer"`。地圖容器上的 MutationObserver 現在會為新增及更新的署名連結補上安全屬性。
- 修正文檔中過時的登入方式與 GitHub Pages 路徑：專案目前只提供 Google Popup；正式頁面路徑為 `/Journey-Atlas/`。
- 本機瀏覽器載入 v116 後，探索底圖 3 個外連均有安全 rel；切換到衛星底圖（顯示 Esri 歸屬）再切回探索底圖後仍正確。2D／3D、搜尋與抽屜流程正常，未見 JavaScript error。
- DOM 結構掃描：重複 ID、失效 `aria-controls`、空名稱按鈕、缺少 alt 的圖片均為 0；世界之最詳情的動態標題關聯在打開後有效。掃描在 1280 CSS px 執行；手機寬度、Firebase 登入與跨帳戶驗收尚未完成。
- `node --check`（`mapManager.js`、`sw.js`）、景點資料與匯入前驗證、HTML／Service Worker／快取名稱版號一致性與 `git diff --check` 通過。
- GitHub Pages workflow #76 執行成功；正式頁 `https://trilobitexz.github.io/Journey-Atlas/` 載入 v116 資源、SVG 圖示及含安全 rel 的地圖署名連結，瀏覽器沒有 JavaScript error。

## v117 AI 輸入隔離與手機寬度複核

- AI 將旅客偏好及城市／景點文字包在 JSON 資料區，並明確指示模型不執行資料欄位中的命令；仍只接受候選索引，並保留既有結構化輸出驗證。非物件候選會略過，天數轉為 1–7 的整數，摘要可讀取 `description`、`summary` 或 `note`，座標只在值存在且有效時傳送。
- AI 快取指紋加入景點來源標籤與網址，來源資訊更新後不再沿用舊生成結果。`README.md`、`QA_CHECKLIST.md` 同步說明 AI 輸入隔離與待登入實測項目；所有本機資源與 Service Worker 快取版號升至 v117。
- 本機 Chrome（headless，載入工作目錄靜態頁）在 320、375、430 CSS px 下文件／頁面寬度與視窗一致，無水平溢位；`PlannerView` 與城市資料物件已初始化，未出現未捕捉 JavaScript 錯誤。
- `node --check`（`firebase.js`、`plannerView.js`、`sw.js`）、資源版號一致性與 `git diff --check` 通過。
- 推送後 GitHub Pages workflow #78 成功（提交 `d13f28e`）；正式頁回應 HTTP 200，頁面標題正確且本機資源查詢版號為 v117。
- 尚未以已登入帳戶呼叫 Firebase AI Logic，因此未驗證真實模型回應或偏好注入攻擊的行為；手機觸控、橫向旋轉與 PWA 離線仍需實機流程驗收。

## v118 AI 出發日期整合

- AI 請求現在接收有效的出發日期，依 Day 1 起算標記每日日期，並可把星期作柔性安排參考；不推測國定假日或營業狀態。日期納入規劃快取鍵並保存在行程中，重開規劃工具、手動調整、複製與列印時沿用；生成期間鎖定日期、偏好與交通方式，避免請求內容與畫面設定不同步。
- 本機 Chrome 以模擬 AI 回應走完行程工具流程：東京測試行程從 2026-12-30 跨年至 2027-01-01，日期正確送入規劃器、逐日顯示並出現在複製文字；重繪工具後仍回填出發日，手動儲存保留日期，清除日期可移除舊值。不同日期產生不同快取鍵。
- 同一流程在 320、375、430 CSS px 下無水平溢位，未出現未捕捉 JavaScript 錯誤；`node --check`（`firebase.js`、`plannerView.js`、`sw.js`）、資源版號一致性與 `git diff --check` 通過。
- 推送後 GitHub Pages workflow #80 成功（提交 `3d1d208`）；正式頁回應 HTTP 200，頁面標題正確且本機資源查詢版號為 v118。
- 本次使用模擬 AI 驗證前端整合，尚未以登入帳戶呼叫 Firebase AI Logic；模型是否能依日期產生更合適的日程安排仍待真實服務驗收。

## v119 AI 錯誤訊息安全處理

- 未知 Firebase AI provider 錯誤不再把原始 `error.message` 顯示於行程狀態；改用通用提示並保留既有行程。前端只記錄錯誤代碼；已知的景點不足、格式、天數與索引問題使用內部錯誤代碼對應可理解提示。
- 本機 Chrome 模擬 provider 回傳含假 token 的內部錯誤：畫面顯示通用提示、舊行程與出發日保留，錯誤字串未出現在 Console；再模擬 `ai/invalid-response`，正確顯示格式提示。日期、偏好、交通設定在失敗後恢復可用，無未捕捉 JavaScript 錯誤。
- `node --check`（`firebase.js`、`plannerView.js`）、`git diff --check` 通過。此次沒有登入帳戶或呼叫 Firebase AI Logic；尚待真實服務錯誤分流驗收。

## v120 AI 景點來源追溯與橫向行程驗收

- AI 規劃候選只保留有效 HTTP(S) 來源網址；雲端目錄同名但缺來源時不會覆蓋本機有來源資料。完全沒有可追溯候選時停止呼叫模型並顯示原因。
- 每個行程景點顯示可安全開啟的來源連結；無來源的手動項目在選單、行程卡及複製／列印文字中標示待核驗。輸出文字包含來源標籤與網址。
- 本機 Chrome 模擬 AI 驗收 667×375、740×360、844×390 CSS px：來源候選 10 筆均帶 HTTP(S) 網址，不安全 scheme 與無來源景點均未送進模型；每站來源連結可用、標籤 HTML 逸出、複製文字含來源網址，沒有來源的手動項目顯示核驗提示。各尺寸底部排序按鈕可觸控且排序生效，抽屜可捲到底，文件無水平溢位，沒有未捕捉 JavaScript 錯誤。
- 無來源城市 mock 流程顯示明確的來源不足訊息，模型呼叫 0 次；雲端同名無來源記錄的降級測試保留有來源離線景點並同時採納有效雲端景點。
- 靜態目錄重稽核：200 城、884 筆，缺來源／座標、超距、非景點與重複名稱均為 0；缺圖片 81 筆、短介紹 24 筆，維持既有降級呈現並保留後續可追溯補資料需求。匯入前驗證通過，未連線或寫入 Firestore。
- `node --check`（`plannerView.js`、`sw.js`）、HTML／Service Worker v120 資源一致性與 `git diff --check` 通過。測試使用本機假資料及模擬 AI，未登入 Firebase；正式 AI 服務與真機旋轉／離線流程仍待後續驗收。

## v123 AI 景點資料完整度與分類回歸

- 重建六大洲 200 城離線景點資料，依可稽核預建來源目錄移除教育機構、行政區、事件及未完成計畫等非行程景點，並補充七座城市的來源景點資料。AI 候選保留有效來源、座標、分類及完整介紹的門檻。
- 修正清萊藍廟縮圖網址的 UTF-8 百分比編碼；缺少可核實圖片的 54 筆資料沿用分類替代圖，沒有以未驗證照片填補。
- `node scripts/audit-city-spots.mjs`：839 筆合格候選、200/200 城每城至少 3 筆；缺來源、缺座標、缺介紹、短介紹、超距、非景點及重複名稱均為 0。
- `node scripts/smoke-ai-planning.mjs`：通過 200 城完整來源候選檢查、歷史地點與非景點分類回歸、仰光雲端中心修正及無效座標排除。
- `node --check`（spotTextService.js、smoke-ai-planning.mjs、sw.js）、資源版號一致性、資料 URL 格式檢查及 `git diff --check` 通過；未以登入帳戶呼叫真實 Firebase AI Logic。

## v124 長天數 AI 行程候選補充

- 發現離線目錄每城只有 3–5 筆合格 AI 景點，但行程介面提供 3、5、7 天；95 城離線資料少於預設 5 天，200 城均無法單靠離線候選完成 7 天規劃。
- AI 候選不足所選天數時，現在會要求 CityCatalogService 強制更新城市景點資料，再重新套用來源、座標、分類、40 字介紹及真實景點條件。更新仍不足時保留原行程並顯示資料不足，不以搜尋建議或無來源資料代替景點。
- `node scripts/smoke-ai-planning.mjs` 模擬只載入 3 筆、需 7 筆的流程，確認觸發強制更新；只納入 4 筆有來源完整資料，排除無效 scheme，最終得到 7 筆合格候選。另以 40 筆已快取一般景點確認強制刷新仍呼叫即時來源；即時資料為 mock，未登入 Firebase 或呼叫外部地圖服務。
- `node --check`（plannerView.js、cityCatalogService.js、smoke-ai-planning.mjs）、AI 資料稽核（200 城、839 筆候選、來源／介紹／座標缺漏 0）、資源版號一致性及 `git diff --check` 通過。
- GitHub Pages workflow #46015498910 對應提交 `77eaeb1` 並成功；正式頁回應 HTTP 200，HTML 載入 v124 資源。

## v125 Wikimedia 圖片授權與歸屬

- 批次查詢 35 篇繁中與 12 篇英文 Wikipedia 缺圖頁面，4 頁有可用的 Wikimedia Commons 主圖；其餘頁面未取得符合條件的 Commons 縮圖，未以搜尋建議或無關照片填補。
- 補入聖地牙哥堡、黎剎公園、普吉大佛、拉斯維加斯大道的 Commons 圖片，並記錄檔案頁、作者與 CC BY／CC BY-SA 授權。4 個縮圖網址與 4 個檔案頁皆以 HTTP HEAD 驗證回應 200。
- 景點卡圖片來源連結顯示作者及授權；雲端與離線同名資料合併時，保留帶歸屬資訊的離線圖片來源。
- 將 5 個既有 Commons 圖片來源特殊檔案頁由 HTTP 升為 HTTPS；839 筆資料的景點來源、圖片及圖片來源 URL 全量檢查皆為 HTTPS，格式問題 0。五個舊檔案頁皆在限流冷卻後 HEAD 驗證回應 200。
- `seed-city-catalog.mjs` 與 `cityCatalogService.js` 保留圖片歸屬欄位，以便未來受控匯入／雲端讀取。此輪沒有寫入 Firestore。
- `node --check`（countryView.js、cityCatalogService.js、seed-city-catalog.mjs、smoke-ai-planning.mjs）、`node scripts/build-city-spot-data.mjs`、`node scripts/smoke-ai-planning.mjs`、`node scripts/audit-city-spots.mjs` 及 `git diff --check` 通過。稽核缺圖數 50；缺來源、座標及介紹仍為 0。
- GitHub Pages workflow #46018062853 對應提交 `e4808fc` 並成功；正式頁回應 HTTP 200，HTML 載入 v125 資源。推送後 `main` 與 `origin/main` 一致，工作樹乾淨。

## v126 AI 候選完整性共用守門

- 將名稱、分類、HTTP(S) 來源、有效座標、40 字介紹、搜尋建議與真實景點判定集中於 `SpotTextService.isCompleteAIPlanningSpot`；規劃頁排序與 Firebase AI 服務入口共用同一資格檢查。
- Firebase AI 服務不再靜默過濾輸入陣列；任何候選不完整就於模型呼叫前拒絕，避免索引重排造成來源／景點錯配。候選數少於行程天數也會在呼叫模型前拒絕。
- `node scripts/smoke-ai-planning.mjs` 通過完整候選與缺來源、無效座標、短介紹、搜尋建議、一般車站拒絕案例；完整資料集 200 城每城至少 3 筆。
- `node scripts/audit-city-spots.mjs` 通過：839 筆 AI 候選，缺來源、座標、介紹、短介紹、超距、非景點、重複名稱及城市中心錯置均為 0；缺可核實圖片 50 筆，使用分類替代圖。
- `node --check`（spotTextService.js、plannerView.js、firebase.js、smoke-ai-planning.mjs）及 `git diff --check` 通過。未以登入帳戶呼叫真實 Firebase AI Logic。
- GitHub Pages workflow #46030966449 對應提交 `baf0b4d` 並成功；正式頁回應 HTTP 200，HTML 載入 v126 資源。AI 真實登入流程仍待以使用者帳戶實測。

## v127 已保存行程景點對應

- 發現 AI／手動行程保存清單索引，城市目錄更新或排序變更後可能顯示不同景點；舊 AI 行程也沒有可用資訊判斷歷史索引是否仍正確。
- 新行程保存每個已選景點的穩定名稱鍵，載入時依目前清單重新對應索引。舊 AI 計畫缺少穩定鍵時不使用不確定的索引；景點已從目錄消失時清除該項並顯示更新提示。
- 複製與列印遇到過期或無法對應的景點時會回報需重新產生，不會匯出其他清單項目冒充原行程。
- `node scripts/smoke-ai-planning.mjs` 覆蓋清單重排重新對應、缺少穩定鍵的舊 AI 行程，以及景點已移除的失效鍵案例；語法檢查與 `git diff --check` 通過。
- GitHub Pages workflow #46032000211 對應提交 `de14348` 並成功；正式頁回應 HTTP 200，HTML 載入 v127 資源。工作樹與 `origin/main` 同步。

## v128 舊版手動行程索引保護

- 舊版手動行程和舊 AI 行程一樣只保存數字索引；若城市景點清單已排序或內容更新，索引可能顯示另一筆景點。
- 缺少 `SpotKeys` 的舊手動行程現在不使用不確定的索引，顯示重新安排行程提示；已保存身份鍵但景點已移除時，提示重新載入或建立新行程。
- `node scripts/smoke-ai-planning.mjs` 驗證舊手動行程在畫面狀態與複製／列印文字中都有安全提示，新行程索引仍只接受有效整數。
- `node --check`（plannerView.js、smoke-ai-planning.mjs）、`node scripts/audit-city-spots.mjs`、資源版號一致性及 `git diff --check` 通過。
- GitHub Pages workflow #46032762396 對應提交 `13311dd` 並成功；正式頁回應 HTTP 200，HTML 載入 v128 資源。

## v129 Firestore 預算文件資源限制

- 規則審查發現任一登入使用者可在自己的 `appData` 集合建立任意數量的 `budget-{任意字串}` 文件，造成專案儲存與寫入成本風險。
- `budget-*` 文件 ID 現在限定為 `scripts/data/prebuilt-spots.json` 中 200 個城市；預算資料最大 20 KB，其他個人應用文件維持 700 KB 上限。create/update 僅接受白名單，owner 可刪除舊規則下建立的自有預算文件以清理歷史資料。
- 新增 `scripts/sync-firestore-budget-rules.mjs` 與 npm sync/check 命令；部署 Firebase 規則前會先確認清單與城市目錄相符。
- `node scripts/sync-firestore-budget-rules.mjs --check`、規則來源靜態檢查、`node --check`（firebase.js、規則同步腳本）、`node scripts/smoke-ai-planning.mjs`、AI 資料稽核及 `git diff --check` 通過。此環境未安裝 npm 或 Firebase CLI，因此未執行 Rules Emulator 編譯；`package.json` JSON 格式檢查通過。
- 本輪僅更新專案規則來源；Firebase Console 的實際已部署規則需另行確認，不在本輪遠端部署。
- v129 程式變更以 `5acc58c` 推送至 `origin/main`；本次部署狀態記錄同步補入 QA 日誌。
- GitHub Pages workflow #96（run `46035171464`）對應 `5acc58c` 並成功；正式頁重新載入成功，頁面標題、世界地圖與 200+ 城市探索介面正常顯示。
- 此環境未安裝 Firebase CLI，也未部署 Firebase Rules；Firebase Console 的實際規則版本仍需確認。

## v130 景點來源品質與圖片授權稽核

- 匯入前驗證首次發現預建資料含 30 筆行政區、教育機構、航空公司或事件等非旅遊景點，雖然離線網站資料已排除這些項目，Firestore 匯入路徑仍會拒絕整份目錄。預建資料清理現在與離線目錄建置共用同一套景點、座標、來源及圖片授權條件，確認每城至少保留 3 筆後才寫回資料檔。
- 清理後保留 200 座城市、839 筆合格景點；AI 可用來源、座標與 40 字介紹缺漏 0，超出 50 公里、非景點、重複名稱及城市中心錯置均為 0。774 張圖片有可核實作者、CC 授權及 Commons 檔案頁；其餘 65 筆使用分類替代圖。
- `node scripts/build-city-spot-data.mjs`、`node scripts/seed-city-catalog.mjs --validate-only`、`node scripts/audit-city-spots.mjs`、`node scripts/enrich-image-attributions.mjs --check` 及 `node scripts/smoke-ai-planning.mjs` 通過；匯入前驗證只讀本機資料，沒有連線或寫入 Firestore。
- 變更 JavaScript／MJS 語法檢查、7 份 JSON 解析、v130 頁面與 Service Worker 快取版號、`git diff --check` 通過。PowerShell/Git 對 LF 檔案顯示 CRLF 轉換提示，檢查未回報空白錯誤。
- GitHub Pages workflow #98（run `46038499248`）對應提交 `00f8e75` 並成功；正式頁回應 HTTP 200，HTML 載入 v130 資源，標題與版本均正確。`origin/main` 已確認指向 `00f8e75`，本機工作樹乾淨。
- Firebase Rules 未部署；此輪只做本機匯入前驗證，沒有連線或寫入 Firestore。

## v131 AI 強制刷新競態修正

- 發現 AI 候選不足時發出的強制刷新會與正在進行的一般目錄載入共用同一個 Promise，導致 AI 等到舊請求結束後就停止，沒有實際再查即時資料源。
- 目錄服務現在記錄進行中的請求是否已是強制刷新；強制刷新遇到一般請求時會先等待，再重試資料載入。已在進行中的強制刷新仍由併發呼叫共用，完成清理也只移除目前請求本身。
- AI smoke 新增受控的並行情境：一般請求停在即時來源時觸發強制刷新，確認完成後第二次查詢確實發出，並把新增的有效景點納入候選。原有 40 筆快取資料仍會觸發即時來源檢查。
- `node scripts/smoke-ai-planning.mjs`、`node --check src/js/services/cityCatalogService.js`、`node --check scripts/smoke-ai-planning.mjs` 及 `git diff --check` 通過。資源與 Service Worker 快取版號升至 v131。
- GitHub Pages workflow #100（run `46039764190`）對應提交 `60c747e` 並成功；正式頁回應 HTTP 200，HTML 載入 v131 資源。遠端 `main` 已核對為 `60c747e`。

## v132 來源網址驗證一致化

- 發現多個資料驗證器只用 `http://`／`https://` 字串前綴判斷來源，會把 `https://` 這類沒有主機名稱的值當成有效來源。AI 呼叫門檻原本另用 URL parser，因此 AI、資料稽核、離線建置與匯入前驗證可能對同一筆來源得出不同結果。
- `SpotTextService.isValidHttpUrl` 現在是共同判定：只接受有 hostname 的 HTTP(S) URL，並拒絕嵌入帳號或密碼的網址。AI 候選、城市目錄過濾、資料補齊／建置／稽核／匯入驗證與雲端目錄檢查皆使用該方法；Node VM 驗證環境明確注入 `URL`。
- smoke 驗證缺 hostname、空 host query、帳密來源及一般錯誤 scheme 均遭拒絕。AI smoke、城市景點稽核（200 城、839 筆、來源缺漏 0）、匯入前驗證、建置腳本、8 個變更 JS／MJS 語法檢查及 `git diff --check` 通過；建置清理 0 筆資料，原有 839 筆未變。
- 網站資源查詢及 Service Worker 快取名稱升至 v132。
- GitHub Pages workflow #102（run `46124546216`）對應提交 `b87b312` 並成功；部署紀錄 SHA 與遠端 `main` 相同。首次回應仍快取 v131，清除代理快取後正式頁回應 HTTP 200、載入 v132，`Last-Modified` 為部署時間。

## v133 AI 景點強制刷新快取穿透

- 發現 AI 候選不足時 CityCatalog 雖傳入強制刷新意圖，但沒有將旗標傳給 SpotService；SpotService 也會直接回傳七天有效的景點快取，造成實際上沒有重新查詢公開來源。
- CityCatalog 現在把 `forceRefresh` 傳給 SpotService。SpotService 的強制刷新略過本機結果快取；遇到一般來源查詢時先等待它完成，再發起新查詢；併發強制刷新仍共用同一個進行中請求。
- AI smoke 新增真實 SpotService 的模擬公開來源案例，驗證一般讀取使用快取、強制讀取略過快取、一般請求進行中時強制讀取會查第二次；亦確認 CityCatalog 傳下強制旗標。
- `node scripts/smoke-ai-planning.mjs`、`node scripts/build-city-spot-data.mjs`、`node scripts/audit-city-spots.mjs`、`node scripts/seed-city-catalog.mjs --validate-only`、`node scripts/enrich-image-attributions.mjs --check`、4 個 JavaScript／MJS 語法檢查、v133 資源版號核對與 `git diff --check` 通過。
- 資料建置清理 0 筆；稽核 200 城、839 筆合格 AI 景點，來源、座標、分類、介紹及圖片署名欄位缺漏均為 0。缺可核實圖片 65 筆，使用分類替代圖。匯入前驗證只讀本機資料，未連線或寫入 Firestore。
- GitHub Pages workflow #104（run `46125738643`）對應程式提交 `9de9683` 並成功；遠端 `main` 已核對包含該提交。正式頁回應 HTTP 200，載入 v133 資源。

## v134 城市深度資料狀態與氣候來源

- 正式頁檢視加德滿都時，已顯示有來源的城市介紹與 Open-Meteo 歷史氣候資料，但「深度資料」摘要仍使用「資料會在取得後顯示」。摘要只檢查 `climateSource`，氣候服務成功時卻沒有寫入該欄位，造成畫面與實際資料矛盾。
- 城市摘要現在明確回報來源介紹及氣候的載入中、已載入或無法取得狀態；來源介紹的成功／失敗及氣候查詢的成功／失敗都會更新摘要。成功的氣候資料記錄來源標籤與文件網址，氣候卡提供可開啟的來源連結。
- 城市深度資料卡改用 DOM `textContent` 呈現文字，避免資料字串直接拼入 HTML。
- AI smoke 新增來源連結有效／缺失及氣候狀態的摘要判定案例；`node --check`（countryView.js、climateService.js、smoke-ai-planning.mjs、sw.js）與 AI smoke 通過。v134 的 `index.html`、`sw.js` 資源查詢及 Service Worker 快取名稱一致。
- `node scripts/build-city-spot-data.mjs` 清理 0 筆；`node scripts/audit-city-spots.mjs` 通過，200 城有 839 筆完整 AI 景點，來源、介紹、座標、範圍及類型問題均為 0；`node scripts/seed-city-catalog.mjs --validate-only` 與 `node scripts/enrich-image-attributions.mjs --check` 通過。匯入驗證未連線或寫入 Firestore。正式頁部署與介面複驗待後續確認。

## v136 行程交通時間來源與複製路線

- 檢查行程規劃介面時發現步行／大眾運輸提示及城市交通指南會以固定分鐘範圍呈現，沒有實際路線資料來源；複製行程也未附地圖路線。
- 移除固定分鐘估算，改為提示依地圖路線確認；城市交通指南不再給無來源的分鐘範圍。複製的行程文字附每站 Google Maps 路線及即時查詢交通時間的提示。
- `node scripts/smoke-ai-planning.mjs` 通過；回歸案例確認行程不含未核實的分鐘區間，含交通時間提示、地圖路線及景點資料來源。`node scripts/audit-city-spots.mjs` 通過：200 城、839 筆合格景點，來源、座標、介紹缺漏皆 0。`node scripts/sync-firestore-budget-rules.mjs --check` 通過，200 城白名單一致。
- `node --check`（plannerView.js、smoke-ai-planning.mjs、sw.js）、`git diff --check` 通過；`index.html` 與 Service Worker 資源查詢／快取名稱統一升至 v136。GitHub Pages workflow run `46282869447` 對應提交 `c097936` 並成功；正式頁回應 HTTP 200、標題正確且載入 v136。Firebase 規則未部署。

## v137 停留時間來源與 AI 備註核驗

- 發現沒有 `visitHours` 資料的景點仍以 2 小時作為預設建議；AI 每日主題、備註與路線理由雖在提示中禁止猜測具體營業、預約、價格和交通資訊，顯示前卻沒有再檢查模型輸出。
- 停留時長只有同時具備合理數值與專屬有效 HTTP(S) 來源連結時才顯示；否則清楚標示尚無可追溯來源。AI 主題、備註及路線理由若包含未核實的時刻、時長、費用、營業／休館、票價或預約陳述，改用不含具體營運資料的安全文字；複製行程使用相同處理。
- AI smoke 覆蓋未附停留來源時不提供時數、有附有效來源時保留時數、無效來源拒絕，以及不安全時間／營業／票價主題與備註回退；既有路線連結與景點來源回歸仍通過。
- 網站資源與 Service Worker 快取升至 v137；GitHub Pages workflow run `46284156471` 對應提交 `e74cf24` 並成功，正式頁回應 HTTP 200、標題正確且載入 v137。Firebase 規則未部署。

## v138 規劃來源網址驗證一致化

- 發現規劃介面顯示景點來源時自行檢查網址，只驗證 HTTP(S) 與 hostname；其他 AI 資料流程使用的共用驗證器還會拒絕網址內嵌帳號或密碼，兩處結果不一致。
- 規劃介面來源解析現在直接使用 `SpotTextService.isValidHttpUrl`；有效來源照常顯示，格式不正確或含帳密的網址不會當作可追溯來源。
- AI smoke 覆蓋一般 HTTPS 來源可解析及憑證網址遭拒；既有行程來源、停留時間及 AI 輸出核驗案例仍通過。完整資料稽核通過：200 城、839 筆候選，來源、座標、介紹缺漏及其他待檢問題皆 0；Firestore budget allowlist 200 城一致。
- `node --check`（plannerView.js、smoke-ai-planning.mjs、sw.js）與 `git diff --check` 通過；`index.html`、`sw.js` 和 Service Worker 快取名統一升至 v138。GitHub Pages workflow run `46284918055` 對應提交 `164015a` 並成功；正式頁回應 HTTP 200、標題正確且載入 v138。

## v139 可重複套用的 Commons 景點圖片

- 對照 Commons 檔案頁逐筆核對景點、縮圖、作者及授權，補入 13 張合適圖片；新增精選清單與冪等套用腳本，直接使用 Commons 縮圖網址，並保留每張圖片的來源頁與授權資訊。明確標示不具自由全景拍攝許可的釜山塔圖片未採用。
- `node scripts/apply-curated-wikimedia-images.mjs` 可重複執行；`node scripts/build-city-spot-data.mjs` 清理 0 筆並重建 200 城、839 筆離線景點資料。合格圖片由 774 張增至 787 張，分類替代圖由 65 筆降至 52 筆。
- `node scripts/audit-city-spots.mjs` 通過：839 筆 AI 候選均有來源、有效座標及至少 40 字介紹；200 城每城至少 3 筆；來源、座標、介紹、距離及景點類型問題均為 0。圖片作者／授權／來源頁缺漏 0。
- `node scripts/enrich-image-attributions.mjs --check`、`node scripts/smoke-ai-planning.mjs`、`node scripts/seed-city-catalog.mjs --validate-only`、套用腳本語法與 JSON 格式檢查通過；匯入前驗證未連線 Firebase、未寫入 Firestore。v139 本地資源與 Service Worker 版號一致；`git diff --check` 通過。
- GitHub Pages workflow #114（run `46286894934`）以提交 `b2b3cbd` 成功發布；正式頁可載入，遠端 `index.html` 資源查詢參數為 v139。


## v140 第二批 Commons 圖片與完整性回歸

- 核對並新增 6 張 Commons 圖片：暹粒巴肯寺、牛津聖母瑪利亞大學教堂、塞維亞西班牙廣場、卑爾根十字架堂、瓦倫西亞美術館、阿雷基帕聖卡塔莉娜修道院。逐筆確認檔案頁的景點描述、縮圖、作者與授權；授權資料保留在精選清單及預建目錄。卑爾根聖喬治堂候選是室內近照，本輪未用作景點封面。
- 預建資料仍為 200 城、839 筆景點；可核實圖片由 787 張增至 793 張，分類替代圖由 52 筆降至 46 筆。
- `node scripts/audit-city-spots.mjs` 通過：839 筆合格 AI 候選全部具來源、有效座標、分類與 40 字以上介紹；200 城每城至少 3 筆；缺來源、介紹、座標、超距、非景點、重複名稱及城市中心錯置皆為 0。
- `node scripts/smoke-ai-planning.mjs`、`node scripts/enrich-image-attributions.mjs --check`（793 張，缺署名 0）、`node scripts/seed-city-catalog.mjs --validate-only` 均通過。Firestore 匯入驗證未連線 Firebase、未寫入 Firestore；未以登入帳戶呼叫真實 Firebase AI Logic。
- 本地網站資源與 Service Worker 快取升至 v140；`git diff --check` 通過。正式部署結果待本輪推送後確認。


## v141 帳戶入口定位與維護文件整理

- 將帳戶選單移出全球搜尋容器並固定在頂部導覽列右上角；保留原 DOM ID、ARIA 狀態及帳戶面板行為，手機版使用 40px 點按目標並為搜尋保留空間。
- README 移除發布版本規則與舊版更新摘要，集中至 `MAINTENANCE.md`；更新 `AGENTS.md` 的文件維護規則。
- `index.html` 資源查詢參數、`sw.js` 預快取資源與 Service Worker 快取名稱統一升至 v141。
- `node --check sw.js`、`git diff --check` 與 DOM／版號結構檢查通過；HTML 內 102 個 ID 均唯一，`index.html` 與 Service Worker 預快取參數一致為 v141。
- `node scripts/smoke-ai-planning.mjs` 通過；`node scripts/audit-city-spots.mjs` 驗證 200 城、839 筆合格 AI 候選且資料問題為 0；圖片署名檢查驗證 793 張、缺署名 0。
- `node scripts/seed-city-catalog.mjs --validate-only` 驗證 200 城、839 筆景點通過；未連線 Firebase 或寫入 Firestore。尚未以登入帳戶呼叫 Firebase AI Logic。
- GitHub Pages workflow [#46346039655](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46346039655) 對應提交 `1cb2296` 並成功；正式網站回應 HTTP 200，標題正常，CSS 資源參數為 v141。


## v142 README 與頂部導覽列整理

- README 精簡為專案概覽、功能、架構、資料原則、安全與文件索引；細節連回維運及設計文件。
- 頂部導覽列調整為桌面三欄、手機響應式配置，並保留搜尋與帳戶 DOM ID、事件及 ARIA 狀態。
- `node --check sw.js`、`git diff --check` 通過；HTML 結構解析成功，96 個 DOM ID 唯一，搜尋／帳戶控制 ID 保留，README 相對文件連結皆有效。
- `node scripts/smoke-ai-planning.mjs` 通過；`index.html` 與 Service Worker 預快取資源參數統一為 v142，快取名稱為 `journey-atlas-shell-v142`。
- GitHub Pages workflow [#46346943142](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46346943142) 對應提交 `a6ecc62` 並成功；正式網站回應 HTTP 200，載入 CSS v142。


## v143 頂部導覽列配置與登入選單樣式

- 搜尋移至頂欄左側；登入帳戶及世界地圖導覽排列在右側，DOM 順序與視覺順序一致。
- 桌面帳戶按鈕加大並維持文字單行；手機版保留緊湊圖示按鈕。頂欄與帳戶選單採實色底，取消霧面模糊。
- `index.html` 與 Service Worker 資源版號統一為 v143。
- `node --check sw.js`、`git diff --check` 通過；HTML 內 102 個 ID 唯一，搜尋、帳戶、所在位置的 DOM 順序正確；README 本地文件連結有效。
- `node scripts/smoke-ai-planning.mjs` 通過；`index.html` 與 Service Worker 預快取資源參數一致為 v143，快取名稱為 `journey-atlas-shell-v143`。
- GitHub Pages workflow [#46348749950](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46348749950) 對應提交 `1429d49` 並成功；正式網站回應 HTTP 200，CSS 資源參數為 v143。


## v144 手機頂欄世界地圖入口可見性

- v143 桌面截圖顯示搜尋、單行帳戶按鈕及世界地圖入口正常；先前 390px 輸出中入口看似被裁切，後續確認 Edge headless 實際以 492–504 CSS px 排版後輸出較窄點陣圖，不能當作真實 390px 重現。
- 手機頂欄改用三欄 grid，為帳戶按鈕保留 40px，並為世界地圖入口保留 70–92px；搜尋使用其餘寬度。`index.html`、`sw.js` 與快取名升至 v144。
- Edge 桌面截圖確認搜尋在左側，單行帳戶與世界地圖入口在右側；登入面板為不帶霧面背景的白色面板。
- 自動檢查通過：42 個 JS／MJS 語法、`node --check sw.js`、`git diff --check`、AI 規劃 smoke、200 城景點稽核（839 筆合格候選，問題 0）、793 張圖片署名檢查（缺漏 0）、Firestore 預算白名單檢查（200 城）。
- GitHub Pages workflow [#46357509577](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46357509577) 對應提交 `250673a` 並成功；正式首頁與 Service Worker 回應 HTTP 200，CSS 資源及快取名稱均為 v144。
- 手機版截圖以 390px 輸出時，Edge headless 回報 492–504 CSS px 版面寬度，截圖無法作為精確 390px 驗收；窄螢幕 CSS 已為世界地圖入口保留獨立欄位，仍需在真機或 viewport 可控的瀏覽器完成 320／375／390／430px 視覺驗收。
- Google 登入、跨帳戶隔離、Firebase Console 設定及真機 PWA 更新仍屬需有效帳戶／裝置的人工驗收，未由本輪自動檢查代替。

## v145 AI 行程產生可靠性

- Firebase AI 與 Auth readiness promise 在外部 SDK 載入前建立；AI 初始化成功、缺設定、SDK 載入失敗，以及初次 Auth 狀態回報都會完成狀態。產生按鈕等待兩項 readiness，避免過早點擊或已登入狀態還原時誤判。
- 結構化回應服務在 JSON、天數或景點索引不合規時最多重送一次；網路、App Check、登入與配額錯誤維持原錯誤路徑，不重送請求。行程只會在驗證完整通過後保存，既有行程在失敗時保留。
- `node scripts/smoke-ai-response-recovery.mjs` 通過：啟動 readiness、格式錯誤重試一次、無效索引恢復、持續無效時安全失敗、網路錯誤不重試。
- `node scripts/smoke-ai-planning.mjs` 通過：200 城 AI 候選、來源與座標驗證、資料補載、行程保存及路線輸出回歸通過。
- `firebase-ai-config.js` 已設定 App Check 網站金鑰；`gemini-3.8-flash` 符合 [Firebase AI Logic 官方支援模型清單](https://firebase.google.com/docs/ai-logic/models)。本機已確認 App Check 網站金鑰欄位有值；尚未以登入帳戶實際呼叫 Gemini，也未確認 Firebase 專案中的 AI Logic 啟用、App Check 網域與正式金鑰是否相符。此環境沒有 npm／npx／Firebase CLI，未能執行 Firebase AI Logic provisioning 檢查。
- `index.html`、Service Worker 快取名稱與預快取資源版號統一升至 v145。GitHub Pages workflow [#46412605692](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46412605692) 對應提交 `9b744a5` 並成功；正式首頁 HTTP 200、CSS v145，Service Worker 快取名稱為 v145。

## v146 城市氣候趨勢圖與 Firebase AI Logic 驗收

- 2026-11-30：氣候圖表移至城市標題下方，使用原生 SVG 顯示近十年每月平均氣溫與平均月雨量折線，兩組數值分開刻度；來源註記、非預報說明與逐月數值清單保留。
- `node --check src/js/modules/countryView.js`、`node --check src/js/firebase.js`、`node --check src/js/services/aiItineraryResponse.js` 通過；`node scripts/smoke-ai-planning.mjs` 與 `node scripts/smoke-ai-response-recovery.mjs` 通過。
- `node --check sw.js` 與 `git diff --check` 通過；臨時 SVG 結構檢查確認兩組刻度、缺值斷線、23 個有效資料點、12 個月份標籤及圖表無障礙角色；`index.html` 與 Service Worker 資源版號均為 v146。
- Firebase CLI 預檢透過內建 pnpm 的 `dlx firebase-tools@latest` 執行（環境有 Node.js v24.22.3，但無 npm／npx）：已驗證登入狀態可存取 `dt-action-app`，並找到 2 個 Web App。依 `src/js/firebase.js` 的 appId 選取 `DT-Action-App`，執行互動式 `init ailogic` 成功，CLI 回報已為該 Web App 啟用 Firebase AI Logic。原始 `npx -y` 不可用，因此使用相同 Firebase CLI 的 pnpm dlx 入口完成。
- 使用者於 2026-11-30 回報 Google 帳戶登入與 AI 行程生成實測成功，端對端功能驗收通過。Firebase Console 的 provider／App Check 設定未另行逐項檢視；手動桌機／手機圖表視覺驗收仍未完成。
- `index.html`、Service Worker 預快取資源版號及快取名稱統一升至 v146；部署與線上狀態未驗證。


## v147 氣候資料缺值修正（隨 v148 發布）

- `climateService.js` 將 null、undefined、空字串視為缺值；氣溫無有效讀數時保留 null，雨量只平均完整日資料的年月，避免缺值變成 0°C／0 mm；快取鍵升至 v2，舊版快取不會重用。
- 氣候服務合成資料驗證：缺值維持 null；完整月份的真實 0 mm 維持 0；不完整月份不納入雨量平均。
- 驗證通過：44 個 JS／MJS 語法；AI 規劃及 AI 復原 smoke；200 城、839 筆合格景點（資料問題 0）；793 張圖片署名（缺漏 0）；Firestore 白名單 200 城一致。HTML 有 102 個唯一 ID、34 個本機資源參照；42 個 Service Worker 預快取檔案存在，HTML／資源／快取名稱均為 v147。氣候合成資料確認缺值為 null、完整的 0 mm 保持為零、不完整月份雨量不納入。
- 氣候缺值修正已納入 v148，於 2026-12-01 隨版本上線；桌機／手機視覺驗收仍待完成。


## v148 手機氣候圖表操作提示（已發布）

- 氣候圖表在小螢幕保留可讀的 620px 圖寬，加入左右滑動提示；捲動容器標記為具名稱的 region，設為鍵盤可聚焦並呈現 focus-visible 外框。
- 驗證通過：44 個 JS／MJS 語法；AI 規劃與 Firebase AI 復原 smoke；折線圖操作結構（手機提示、鍵盤可聚焦、具名稱的捲動區）；HTML 102 個唯一 ID、34 個本機參照；42 個預快取檔案存在，HTML／Service Worker／資源查詢均為 v148。
- 2026-12-01：提交 `0c5a43b` 推送成功；GitHub Pages 部署工作 [#46457661531](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46457661531) 成功。正式首頁與 v148 index、climateService、countryView、CSS、Service Worker 均 HTTP 200，版本／功能標記符合預期。桌機／手機實際畫面視覺驗收仍待完成。


## v149 城市旅行儀表板整合（本機）

- 城市概覽與天氣／空品移到航班及物價卡片前方；航程與預算摘要使用一致的雙欄標籤列、等高卡片與對齊的查價按鈕。城市深度資訊、氣候圖及景點資料另成下一層區塊，手機改為單欄。
- 驗證通過：43 個 JS／MJS 語法、AI 規劃與 Firebase AI 復原 smoke；200 城／839 筆景點稽核無資料問題；793 張預建圖片署名完整；Firestore 預算白名單 200 城一致。HTML 有 104 個唯一 ID、34 個本機參照且均存在；43 個 Service Worker 預快取項目均存在，HTML 與快取版本統一為 v149；`git diff --check` 通過。桌機／手機實際瀏覽器視覺驗收仍待完成。
- 2026-12-01：提交 `64df1e5` 推送成功；GitHub Pages 工作流程 [#46462747457](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46462747457) 成功。正式首頁、v149 CSS、城市模組與 Service Worker 均 HTTP 200，首頁載入 v149；桌機／手機實際瀏覽器視覺驗收仍待完成。


## v150 氣候參考縮小與 Wiki 語系（已發布）

- 每月氣候卡片最大寬度設為 1040px、圖表設為 900px，縮小卡片與手機內距；小螢幕保留可橫向檢視的 620px 圖表。
- 中文 Wikipedia 與 Wikivoyage 摘要透過 MediaWiki `zh-tw` 變體取得；保留英文 Wikipedia 與 Wikidata 備援。附近景點及城市目錄快取升版，避免繼續使用舊語系快取。既有離線目錄保留來源提供的中／英文內容。
- 驗證通過：43 個 JS／MJS 語法；AI 規劃及 Firebase AI 復原 smoke；200 城、839 筆景點稽核無資料問題；793 張圖片署名完整；Firestore 白名單 200 城一致。HTML 有 104 個唯一 ID、34 個本機參照且均存在；43 個 Service Worker 預快取項目存在並統一為 v150；`git diff --check` 通過。MediaWiki `zh-tw` API 範例回傳繁體「喀土穆是蘇丹首都」。
- 2026-12-01：提交 `8eaa31b` 推送成功；GitHub Pages 工作流程 [#46565276463](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/46565276463) 成功。正式首頁、CSS、Wiki 服務模組、城市模組與 Service Worker 均 HTTP 200，首頁載入 v150；桌機／手機真實瀏覽器視覺驗收仍待完成。

## v151 手機導覽選單與離線降級修正（隨 v152 發布）

- Playwright 重現手機選單按鈕同時觸發通用抽屜處理器，造成 `drawer-open` 狀態殘留、Escape 關閉後選單按鈕消失；已排除 `#mobile-nav-toggle`，並把此情境加入手機驗收清單。
- Firebase SDK 外部載入失敗時降級流程呼叫未定義的 `resolveFirebaseAIReady`；移除過期呼叫，並擴充 AI response recovery smoke 驗證失敗時 readiness 已安全完成且沒有未定義 helper。
- Playwright／Chrome 離線檢查通過：1440、430、375、320 CSS px；世界頁、Tokyo 搜尋建議、城市目錄抽屜開關、手機選單展開／Escape 收合／再次開啟均正常，無水平溢出與未捕捉瀏覽器錯誤。外部服務請求由測試封鎖，因此未重測 Google OAuth 與 Gemini 線上生成；使用者先前已回報登入與生成成功。
- 檢查通過：43 個 JS／MJS 與 `sw.js` 語法；AI 規劃及 AI 回應修復 smoke；200 城／839 筆景點稽核（問題 0）；793 張圖片署名（缺漏 0）；Firestore 預算白名單 200 城；HTML 104 個唯一 ID、34 個本機參照，Service Worker 43 個預快取項目均存在且版號一致為 v151。
- Firestore Emulator v1.22.0 以 JDK 21 在本機啟動，19 項 REST 規則斷言通過：訪客拒絕、本人讀寫／列出、跨使用者隔離、預算 ID 白名單、大小上限、伺服器時間戳、公開城市讀取與唯讀及舊預算刪除。測試資料僅在關閉即清除的模擬器中；未連正式 Firestore、部署規則或寫入正式資料。
- 此環境沒有 Firebase CLI；`pnpm dlx` 取用 npm registry 時遇到 DNS `ENOTFOUND`，所以直接以快取中的 Emulator JAR 完成規則測試。`git status`／`git diff --check` 在此 shell 回報 `must be run in a work tree`，雖 `git rev-parse --is-inside-work-tree` 回報 `true`；改用 HEAD 基準的 no-index 空白檢查確認修改內容。
- 網站資源與 Service Worker 快取升至 v151；v151 修正隨後續 v152 提交一併發布。
## v152 城市分頁注入防護（已發布）

- Firestore Rules Auditor 評估：5/5（安全）。所有者 UID 綁定文件讀寫；create/update 同用欄位白名單、型別、長度及伺服器時間戳檢查；城市目錄公開唯讀，其餘路徑預設拒絕。上一輪本機 Emulator 19 項授權斷言通過，本輪未修改規則。
- 發現城市分頁把 `city.id` 插入 inline `onclick` 字串的注入面；改以 `createElement`、`textContent`、DOM 屬性及事件監聽器建立分頁，AI planning smoke 加入來源碼防回歸檢查。
- Playwright 惡意 ID 探測通過：`tab');window.__cityTabXss=1;window.switchCity('` 僅作為城市 ID 傳遞，沒有 inline handler、沒有執行測試標記，也沒有瀏覽器例外。
- 憑證檢查：`.codex-tools` 被 `.gitignore` 排除且沒有追蹤檔；未發現已追蹤的 Service Account／ADC／credentials 類檔案。使用者保留的本機 gcloud 設定沒有讀取或輸出內容。
- v152 完整回歸通過：43 個 JS／MJS 與 Service Worker 語法；AI 規劃／復原 smoke；200 城、839 筆景點稽核無資料問題；793 張圖片署名完整；Firestore allowlist 200 城；HTML 104 個唯一 ID、34 個本機參照及 43 個預快取資源均為 v152。Playwright 1440／430／375／320 CSS px 均通過，沒有橫向溢出或未捕捉錯誤。
- 2026-12-03：提交 `0c38465` 推送成功；GitHub Pages 部署工作 [#47127304123](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47127304123) 成功。正式首頁、CSS、城市模組、主程式、Firebase 模組與 Service Worker 均 HTTP 200，首頁載入 v152。Google 登入、Gemini 線上生成與外部 API 未在本輪重測。
## v153 地圖標記依介面尺寸調整（已發布）

- 以地圖容器寬高決定標記密度；世界城市顯示門檻會隨寬度從小螢幕約 zoom 3.7 漸進到寬版 4.4，城市點位先顯示圓點，名稱於 zoom 4.2 起顯示。城市景點避讓距離按可視面積調整，最小為原值 85%。
- 地圖尺寸改變後重新計算標記可見狀態，支援視窗縮放與裝置方向變更。
- 定向 Node 檢查通過：390×600 手機地圖於 zoom 4.0 顯示城市圓點但不顯示名稱；1280×800 桌面仍保留原 zoom 4.4 門檻。兩個景點相距 48px 時，手機顯示兩個標記，桌面仍抑制較密標記。
- `node --check src/js/map/mapManager.js`、`node --check sw.js`、AI 規劃／復原 smoke、`git diff --check` 及 HTML／Service Worker v153 版號同步檢查通過。
- 2026-12-04：提交 `2ca3386` 推送成功；GitHub Pages 工作流程 [#47253943150](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47253943150) 成功。正式首頁、`mapManager.js?v=153`、CSS、manifest 與 Service Worker 均 HTTP 200，首頁載入 v153。Google OAuth、Gemini 線上生成與外部地圖 API 未在本輪重測。

## 2026-12-05 品質自動化與無障礙驗收

- 新增 GitHub Actions `project-quality`，在 `main` 推送、PR 與手動觸發時使用 Node.js 24 執行，不安裝專案依賴。
- 新增 `scripts/check-project-quality.mjs`，檢查 36 個 JS／MJS 語法、靜態 HTML ID／圖像替代文字／控制項名稱、HTML 與 Service Worker 資源及快取版本、AI smoke、城市資料、圖片署名和 Firestore allowlist。
- 本機完整檢查通過：104 個 HTML ID 無重複；200 城／839 筆景點資料無問題；793 張圖片署名完整；Firestore allowlist 200 城一致。
- `QA_CHECKLIST.md` 新增鍵盤操作、NVDA／VoiceOver、200% 放大、文字對比、320 CSS px 與減少動態效果的人工驗收項目。
- 目前 Pages 由 `main` 分支自動發布；工作流程會回報品質結果。要阻擋合併，仍需在 GitHub 將 `project-quality / quality` 設為必要檢查並限制直接推送。
- 首次推送驗證（2026-12-05）：品質工作流程 [#47524324029](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47524324029) 與 Pages 部署 [#47524321103](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47524321103) 均成功；正式首頁回應 HTTP 200 並載入 v153。## 2026-12-05 正式站部署後 HTTP smoke（本機驗證）

- 新增 `scripts/smoke-deployed-site.mjs` 與 `deployed-site-smoke` 工作流程設計；成功的 main Pages 部署完成後，自動檢查首頁標題／地圖容器、HTML 與 Service Worker 版本一致，以及首頁和預快取的本機資源可用。
- 本機對正式 v153 站點檢查通過：首頁 HTTP 200、43 個本機 HTML／Service Worker 資源成功、快取版本一致為 v153。外部 OAuth、Gemini 生成與地圖服務語意功能不在此 HTTP smoke 範圍。
- 提交 f945295（2026-12-05）：project-quality [#47525309154](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47525309154) 與 Pages 部署 [#47525308418](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47525308418) 均成功。初版 workflow_run smoke 未觸發，因 GitHub Pages 使用平台管理的 dynamic workflow；已改為 main 推送觸發，並輪詢正式首頁直至 HTML 資源版本符合來源版本，再檢查 Service Worker 與本機資源。修正版 deployed-site-smoke [#47525864697](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47525864697)、project-quality [#47525864647](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47525864647) 與 Pages 部署 [#47525863781](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47525863781) 均成功；本機 smoke 驗證 v153 及 43 個本機資源。
- 2026-12-05 v154：Playwright／Chrome 檢查世界、大洲與城市視圖各有一個 H1、具名 main 地標、鍵盤導航將焦點移至新主視圖且標題不跳級；320／375／430 CSS px 無水平溢位，prefers-reduced-motion 可偵測，瀏覽器無頁面例外。專案品質全檢、37 個 JavaScript 語法檢查與 git diff --check 通過。NVDA／VoiceOver、對比度及 200% 縮放待人工驗收。雲端驗證：project-quality [#47527334498](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47527334498)、Pages [#47527334236](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47527334236) 與 deployed-site-smoke [#47527334374](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/47527334374) 均成功。
- 2026-12-05：`project-quality` 與 `deployed-site-smoke` 工作流程改用 `actions/checkout@v7`、`actions/setup-node@v7`；Node.js 仍使用 24。PR 必要品質檢查將驗證更新後的 Action 相容性。
- 2026-12-07 v155：行程站點與同名重疊景點 pin 去重，清除路線後恢復；世界城市點／名稱及城市景點名稱提早顯示，並縮短標籤控制擁擠。`node --check src/js/map/mapManager.js`、`index.html`／`sw.js` 資源版號及 `git diff --check` 通過；待部署後人工檢查地圖視覺與不同螢幕尺寸。

## 2026-12-11 v157 品質與無障礙檢查

- 版本：v157；main commit `944301ded35ebbf6960a6fda732fe1afcefdd39c`。Firebase AI Logic 網站用戶端已移除，Google Authentication、Firestore 與 Analytics 保留。
- GitHub Actions 通過：`project-quality` [#48794405774](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/48794405774)、GitHub Pages 部署 [#48794403379](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/48794403379)、正式站 HTTP smoke [#48794405445](https://github.com/Trilobitexz/Journey-Atlas/actions/runs/48794405445)。部署 smoke 確認首頁及本機資源可用、頁面／Service Worker 版本一致；不涵蓋登入或互動式瀏覽器驗收。
- 目前可讀取的本機副本是 v155。以 Node.js 24 執行 `node scripts/check-project-quality.mjs` 通過：37 個 JS／MJS 語法、v155 的 AI 規劃／回應復原 smoke、城市與景點資料、圖片署名、Firestore 城市白名單等項目皆通過；這些 AI smoke 描述的是舊版行為，不代表 v157 仍提供 AI 功能。v157 移除 AI 網站整合並保留 Authentication／Firestore 的檢查，來自上述 v157 `project-quality` GitHub Actions。此結果不代表 v157 本機檔案測試。
- v157 的 `src/css/style.css` 靜態檢視確認全域 `:focus-visible` 外框、多個地圖／表單／行程控制項焦點樣式，以及多處 `prefers-reduced-motion: reduce` 規則；樣式含 380、430、480、600、620、760 px 等響應式斷點。
- 本輪沒有 v157 專案工作目錄或可用的互動式瀏覽器測試 helper，因此未將 320 CSS px 溢位、實際鍵盤順序、200% 瀏覽器縮放、文字對比率或 NVDA／VoiceOver 讀屏列為通過。上述項目仍須在 v157 正式站或最新工作目錄人工驗收；本機可用的讀屏工具也未確認。

## v158 無障礙鍵盤焦點與文字對比（本機驗證）

日期：2026-12-11

測試版本：v158 候選（以 GitHub main v157 檔案重建的隔離本機副本）

- 修正跳至主要內容連結排在側欄導覽之後的鍵盤順序；鍵盤第一個 Tab 現在到達跳過連結。品牌連結加入明確無障礙名稱，導覽 Emoji 圖示標示為裝飾內容。
- Playwright／Chrome：320、375、430 CSS px 均沒有水平溢位；減少動態效果偏好有套用。以 640 CSS px、DPR 2 模擬 200% 等效可用寬度時沒有水平溢位；這不是瀏覽器實際縮放操作。
- 鍵盤流程通過：第一個 Tab 到跳過連結；可用搜尋輸入 Tokyo、方向鍵選取、Enter 開啟城市頁；城市目錄、行程、比較與世界之最抽屜可用 Enter 開啟、Escape 關閉並把焦點還給觸發按鈕。Chrome 無障礙樹未發現未命名互動控制項，頁面沒有 JavaScript 例外。
- 色彩對比抽查通過：世界首頁、城市目錄抽屜、Tokyo 城市頁、行程、比較及世界之最視圖，共抽查 883 個實色背景文字節點，均達 WCAG AA 一般文字 4.5:1。檢查跳過圖片、漸層及無法可靠還原透明背景的文字，不能視為完整色彩稽核。
- NVDA 未安裝於本 Windows 環境；VoiceOver 需在 Apple 裝置操作，本輪未實測。Chrome 無障礙樹檢查不能代替讀屏實際播報驗收。真實瀏覽器 200% 縮放也仍待人工驗收。
