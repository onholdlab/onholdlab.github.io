# 開發規則（Claude Code 與 Codex 共用）

## 規格先行（SDD）

規格＝本檔的規則、README，加上測試（`tests`、`scripts/build-works.test.mjs`、`i18n/check.mjs`）。改行為一律照這個順序：

1. 先把要的行為寫成一句規格（寫進 PR 描述，長期規則寫進本檔）。
2. 再寫測試：新增測試檔（邏輯用 `tests/<主題>.test.mjs`，畫面與操作用 `tests/<主題>.spec.cjs`），或在既有測試檔裡「只新增」。先跑一次，確認新測試失敗。
3. 最後改程式，直到 `node --test && node i18n/check.mjs && npx playwright test` 全部通過。

例外：純視覺的小調整不用另寫新測試（onholdlab 本人 2026-11-19 決定，理由是這類問題本人一眼就看得出來，寫測試的時間不划算）。

- 算純視覺：動畫的速度、時長、弧度、緩動，顏色、字級、粗細、間距、位置、大小。
- 不算純視覺（照上面 1→2→3 走）：會改到資料、計數、儲存、連結或跳轉、能不能點、文字內容或翻譯、版面在手機上會不會壞掉的改動。
- 純視覺調整仍要：既有測試全部通過，並實際截圖看過改動後的畫面；PR 描述註明「純視覺調整，未加新測試」。

## 測試只能新增

- 既有測試不能改寫或刪除。測試沒過要修的是程式碼，不是測試。
- 如果認為測試本身寫錯了，停下來說明是哪一條、為什麼錯、規格該怎麼改，由使用者決定。
- CI 的 test-guard 會擋：PR 改寫、刪除或搬移既有測試，或新增、修改 harness 檔案（`.claude/hooks/`、`.claude/settings.json`、`.github/workflows/`、`.github/scripts/`、`playwright.config.cjs`、`tests/server.cjs`），都要使用者在 PR 加上 `harness-reviewed` 標籤才會通過。
- 要檢查的頁面清單與 inapp-lock 規則在 `.claude/hooks/config.json` 的 `site`（harness 檔案）。新增頁面時請使用者加進去。

## 自動檢查（harness）

- 每個 PR 都會在 GitHub Actions 跑 `test`：harness 自我測試 → 靜態規則（`tests/site-rules.test.mjs`：本機檔案不 404、不用 100vh、og:image 絕對網址、inapp-lock）→ 既有測試 → Playwright 煙霧測試（每頁手機與桌面寬度都能開、沒有 JS 錯誤）。
- `test-guard` 要等它合併進 `main` 之後，才會檢查之後送往 `main` 的 PR。有紅叉就不要合併；要讓紅叉真的擋住合併，需在 GitHub 另設分支保護。
- `test-guard` 由 `guard-trigger`（`pull_request`，空工作、無權限）跑完後以 `workflow_run` 啟動，程式與設定一律來自 `main`（2026-12-22 起；之前的 `pull_request_target` 自 2026-12-02 被 GitHub 在公開 repo 預設封鎖，12-19 起每次 startup_failure）。改 `test-guard.yml` 的 PR 本身不會被新版檢查到，要合併後才生效。
- 本機第一次跑：在專案資料夾執行 `npm i --no-save @playwright/test@1.56.1`，之後 `node --test && node i18n/check.mjs && npx playwright test`。需要電腦上有 Google Chrome。

## 部署（onholdlab.com）

- 合併到 `main` 就由 `.github/workflows/deploy.yml` 自動部署到 Cloudflare Pages（專案 `onholdlab`）。不要再從本機資料夾手動 `wrangler pages deploy`，本機資料夾會夾帶 `.wrangler` 等私人檔案。
- 只上線 git 追蹤、且通過 `scripts/package-site.mjs` 公開規則的檔案（`scripts/build-dist.mjs`）。`REQUIRED` 列的頁面少一個就不部署；新增網站區塊時要加進去。
- `/lab-notes/` 不手動寫文章：部署時 `scripts/build-dist.mjs` 下載公開 repo onholdlab/lab-notes 的 main，由 `scripts/lab-notes.mjs` 產生列表、每篇中英文頁與 `site/` 互動頁（規格：`tests/lab-notes.test.mjs`）。部署之間新增的實驗資料夾，列表頁會在瀏覽器向 GitHub 查到後補上，連到 `/lab-notes/read/?n=<資料夾>` 即時閱讀。下載失敗只發警告、照常部署其他頁面。
- 已經上官網的作品，這個 repo 的資料夾就是唯一的線上版本，只在這裡改（2026-12-23 定案）。各遊戲自己的 repo 只留程式碼當紀錄；它們的 github.io 網址打開會轉到 onholdlab.com 的同一個路徑，`?` 和 `#` 照帶。工具雙胞胎例外：程式碼公開讓人看，改完要把同一份 `index.html` 也放回 onholdlab/tool-twins。
- 還沒上官網的作品（果凍貓、垃圾圖鑑、黴菌裝潢）暫時只有 github.io 網址。要上官網時，資料夾搬進這裡，並在同一天讓舊網址轉過來。
- 十字路口的成績只寫進 `ohl-api`（D1）；2026-11-16 到 12-23 之間寫進舊 Supabase 的成績，讀排行榜時合併進來（規格：`tests/one-address.test.mjs`）。

- 存貨作品分階段發：做好的頁面先放在自己的網址上線，不列首頁、加 `noindex`；發佈那天才加進 `works.json` 並拿掉 `noindex`（規格：`tests/stock.test.mjs`）。

- 同一個作品改版，網址不變：直接換掉原網址的頁面，已經發出去的貼文連結打開就是最新版。真的要換網址時，舊網址要在同一個 PR 接到新版（規格：`tests/same-link.spec.cjs`）。使用者 2026-12-23：「之前的所有贴文或者在所有平台放的链接，点进去应该都会是新的」。
- 全螢幕、要用手指拖的作品，往下拖不能把 App（Threads 等）的網頁面板拉掉：貼上 `dodge-dog/index.html` 的整段 `inapp-lock`（樣式加程式）。關鍵是頁面比畫面高 2px、停在 1px，少了那 2px 就等於沒做。新作品把自己那一頁加進 `tests/ring-touch.spec.cjs` 的同一組檢查（使用者 2026-12-25 用 iPad 發現「敲」漏了）。
- 發英文貼文（X 等）用 `/<作品>/en/`，中文貼文用 `/<作品>/`：社群卡片只讀網頁裡寫死的那一份標題和圖，不會跟著看的人換語言。要發英文貼文的作品先做好 `/en/`，卡片圖上也不能有中文（規格：`tests/share-en.test.mjs`）。

## 設計規則（onholdlab 本人定的）

- 不要有框：不用底色色塊、螢光筆底色、邊線、陰影、圓角面板，鍵盤焦點也不用外框。
- 不要有底線：連結、焦點、強調都不用底線（少數情況底線好看，但大部分很醜，所以一律不用）。
- 要區分可點或強調的文字，用文字顏色或粗細；鍵盤焦點用變色表示。
- 適用新做和改動的頁面；既有頁面還沒全面檢查，改到哪頁就順手照這兩條修。

## 語言鍵（onholdlab 本人 2026-12-23 看過錄影後定的）

每個網頁作品用同一個語言鍵，正本是 `js/lang-key.js`。作品是單檔，所以整段貼進頁面的 `<script id="lang-key">`，一字不改；規則要改就改正本，再放回每一頁。

- 樣子：左下角一個圖示（44×44），旁邊不寫「中文／English」。兩種語言點一下就換；三種以上打開清單。不多一個開場畫面。
- 短作品（一局大約一分鐘內，例：戒指、煙火、差一碼、珍珠、捲尺、USB、再五分鐘）：開頭出現，沒點、去碰畫面就消失；玩的時候不出現；一局結束的畫面再出現；重來又沒點過，之後就不再出現。頁面呼叫 `LK.end()`、`LK.again()`。
- 長作品和工具（例：視覺小說、小綠人、講到哪指到哪）：`OhlLang([...], { stay: true })`，一直在左下角，不會消失又出現。
- 全螢幕沒有空位、又幾乎沒有字的作品（例：閃身犬）：不放鍵，但要讀首頁選過的語言。
- 換語言不重新載入：頁面用 `LK.onchange` 把已經出現的字換掉，做到一半的東西留著。畫面上的字存成「怎麼拿到這句」（`say(() => T.h)`），不要存成字串，換語言時才換得掉。
- 語言順序：網址 `?lang=` → 親手選過的（`ohl_lang`，全站共用）→ 瀏覽器 → 英文。貼文用的 `/en/` 頁也要讓親手選過的語言優先。
- 按鈕和說明文字要讓出左下角，320px 寬也不能疊到；背景會變色的頁面用 `--lang-ink`、`--lang-lift` 讓鍵看得見。
- 新作品：放好鍵，在 `tests/lang-key-pages.*` 加上自己那一頁（規格：`tests/lang-key.*`、`tests/lang-key-pages.*`）。

## 封面、分享資料、分頁圖示（onholdlab 本人 2026-12-23 同意）

封面以後一定會換、平台規格也會改，所以值不寫死：每個作品只寫「怎麼得到那張圖」，圖和標籤都用程式產生。

- 每個作品的定義放在 `<作品>/cover.mjs`：`moments` 是候選的時刻（怎麼擺、主體在哪、為什麼選它），`use` 是現在用哪一個，`share` 是標題和說明。主體位置要用頁面自己的變數或元素量，不要寫固定座標，版面改了裁切才會跟著走。
- 平台尺寸和規則只放在 `scripts/covers/specs.json`，附來源和核對日期。平台改規定只改這一份，全部重拍。
- 指令：`node scripts/covers.mjs [作品]` 重拍；`--compare 作品` 把候選時刻排在一起比，想換就改 `use`；`--upload 作品` 出上架遊戲平台要的各種比例；`--tags` 只更新文字。
- 頁面裡 `<!-- share -->` 到 `<!-- /share -->` 和 `/en/` 頁都是產生的，不要手改。
- 改了作品畫面，`tests/covers.spec.cjs` 會重拍一次比對，差太多就擋下來：重拍、看過新圖再送出。
- 選圖：拍最能說明好玩在哪的一刻，不拍開場；圖上不放說明字、分數、按鈕（字是遊戲的一部分才留，並設 `text: true`，每種語言各拍一張）；主體在正中的方形裡，讓開左下角。
- 貼連結的卡片和上架用的圖共用同一個時刻，差別只在比例。週報列表的封面在部署時自動用最新一期。
- 戒指是 3D，重拍太慢，圖用手動放的（`keep`）；改了戒指的樣子要記得換。
- 舊連結 `/strike/` 保留自己的封面（敲痕中間一個「敲」字），不要統一成 `/ring/` 那張：使用者 2026-12-23 11:58「现在的结果我还更喜欢，两个不一样，因为其实两个都挺好看的」。
- 煙火封面不用工整的圖案，要像人隨手畫的（使用者 2026-12-23 11:47）。
- 「看別的作品」用 `js/more-key.js`，整段照抄；右下角，只在一局結束的畫面出現，被嵌在別人網站裡時不出現。

## 長任務的 context

- 進度寫在 PR 描述的待辦清單：做了什麼、下一步、卡在哪。
- 換新對話時先讀 PR 描述，再跑一次測試看現況，不靠對話記憶接續。
