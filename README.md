# onholdlab.github.io

onholdlab 等候空間：一個人用 AI 把想法做成遊戲、工具與實驗作品的地方。作品集部署在 Cloudflare 的 https://onholdlab.com/，首頁支援繁體中文、English、日本語、한국어、Español、Deutsch、Français、Tiếng Việt。

首頁舞台的廣告包含透明點擊區都須在各自欄位內，橫直切換時也不得蓋住鄰格的按鈕。

回饋的來源網址不含查詢參數和片段。接力定時更新等待上次完成，手動切卷仍立即讀取。對方正在輸入在無 WebGL 的第一輪，完整顯示文字、保留搶答機會，跳過多餘的特效等待。差一碼在 320×568 的中英文結算頁，按鈕須完整留在說明上方。

可以按服務鈴看最新作品，點舞台上的仿廣告讓貓打掉，留下的線條會成為一幅作品。舞台廣告是互動遊戲內容。

| 檔案 | 內容 |
|---|---|
| `index.html` | 整個首頁：窗口與鈴、打廣告舞台、最新資訊列表、提問與回饋表單、線條展示框。樣式和程式都在這一頁裡。 |
| `works.json` | 手動維護已部署的作品、順序、網址與語言限制；首頁直接讀取。 |
| `works-i18n.json` | 依 repo 名設定日、韓、西、德、法、越語的作品名稱與介紹；手動更新工作流程時會帶入 `works.json`。 |
| `js/feedback.js` | 所有作品共用的玩家回饋，寫進 Cloudflare Worker `ohl-api` 的 D1 資料庫（`feedback` 表，程式在 onholdlab/ohl-api）。其他遊戲也可以載入 `https://onholdlab.com/js/feedback.js`，用 `OHLFeedback.send({source, kind, message, contact})` 送出。 |

## 新增與更新作品

先把作品部署到 onholdlab.com，再手動加入 `works.json`；陣列第一件會顯示在「最新完成」。移除作品也直接編輯這份清單，是否開啟 GitHub Pages 不影響本站是否收錄。

GitHub Action（`.github/workflows/works.yml`）只保留手動 Run workflow，沒有排程或 push 觸發。它只更新既有清單作品的 GitHub 名稱、介紹、類型與翻譯，保留清單順序、部署網址與 `lang_only`；不會加入其他 repo，也不會因 GitHub 查不到作品而把它移除。

- **類型**：在 repo 頁面右側 About 加 topic。`game` → 遊戲，`tool` → 工具，都沒有 → 作品。
- **名稱與介紹**：到各作品 repo 的 About → Edit，description 寫成 `中文名稱｜中文介紹｜English name｜English blurb`，例如 `十字路口｜去撞人來被撞｜Crossroad｜Bump into people, or get bumped.`。仍相容舊格式 `中文名稱｜一句話介紹`；沒有 `｜` 的話，名稱用 repo 名。GitHub description 本身是一段文字，切換首頁語言不會改變 GitHub 上顯示的內容。
- **其他六語**：編輯本站 `works-i18n.json`，以 repo 名為鍵，每語填 `title` 和 `blurb`。例如 `"crossroad": {"ja": {"title": "交差点", "blurb": "ぶつけるか、ぶつけられるか。"}}`，其餘語言代碼是 `ko`、`es`、`de`、`fr`、`vi`。編輯後手動執行工作流程，或同步修改 `works.json` 的 `translations`。
- **顯示規則**：優先使用所選語言的翻譯；未翻譯的新作品暫用英文，沒有英文才用中文。
- **連結與語言限制**：在 `works.json` 填已部署的 `https://onholdlab.com/<repo>/`；只有中文的作品加 `"lang_only": "zh"`。

`works.json` 讀不到時，首頁會改用 `index.html` 裡 `const NEWS=[` 的備用清單；新增或調整最新作品時也要同步更新備用清單及 `i18n/` 的作品文字。

執行 `node --test scripts/build-works.test.mjs` 與 `node i18n/check.mjs` 可檢查清單更新與語言邏輯。

## 語言與手機版面

首次開啟依瀏覽器語言選擇；手動選擇會儲存在目前瀏覽器，下次開啟沿用。舊 `?lang=ja` 連結仍可指定語言，切換後會移除 `lang` 參數，保留其他參數與錨點。

語言選單使用站內的薄荷綠、深綠框線與硬陰影，支援鍵盤、Escape 及點外部關閉。遊戲提示和計數放在舞台外，文字換行不會蓋住廣告；廣告會隨翻譯長度增高並重新排位。

## 回饋

送出的內容在 Cloudflare 後台 → Storage & Databases → D1 → `ohl-db` → `feedback` 表查看。`feedback.js` 只寫了 Worker 網址，沒有任何金鑰；Worker 只開放新增回饋，網頁讀不到別人的回饋。

舊版表單收到的回饋仍留在 Supabase 的 `feedback` 表；各部署版本切換時間不同，不以單一日期推定資料已搬遷。

`DESIGN.md` 是舊版等候室頁面的設計紀錄，目前首頁不再使用。

## 可審查的發布輸出

`node scripts/package-site.mjs <來源目錄> <清單.json> <新的輸出目錄>` 只複製清單 `files` 明列的相對檔案，清單不得用 glob 或資料夾。每筆為 `{path, sha256}`；先完整驗證路徑、雜湊與檔案類型才建立輸出。禁止隱藏目錄、路徑跳脫、符號連結、工作檔、Windows 特殊路徑與重複路徑。輸出必須不存在且在來源之外；不刪除、不覆寫來源或既有輸出，不呼叫部署。新增檔案必須重新審查清單；清單與報告放在輸出目錄外。發布前另比對線上資源與本次輸出，合併 PR 不代表已部署。

共用 `OHLFeedback.send` 對去除前後空白後超過 2,000 個 UTF-16 code units 的留言回傳 `{ok:false, reason:'invalid'}`，不呼叫網路；2,000 以內完整送至 Worker `/feedback`，不默默截斷。呼叫端保留輸入，讓使用者縮短後重送。

發布步驟與架構選擇見 [docs/deployment-plan.md](docs/deployment-plan.md)。

隱私規格：八種語言都說明新版回饋存於 Cloudflare、舊版所收回饋仍保留 Supabase；部署版本不一致，不能用統一日期宣稱已完成遷移。
