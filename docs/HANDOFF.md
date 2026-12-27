# prism-letter 專案交接

## 目標與使用情境
- **產品名稱**：借一道光（Prism Letter / `prism-letter`）
- **目前版本**：`v002 · Beta`（`version.js` 維持 `'v002'`）
- **核心體驗**：純靜態光學稜鏡暗信。文字以極低對比隱藏於程序生成厚磅棉紙，透過手機陀螺儀微傾或單指／滑鼠滑動操控柔和稜鏡色散光斑顯影。寫信端輸入 1–3 句話產生 `#m=v1.<c|w|m>.<base64url>` 連結，零伺服器上傳。
- **裝置優先**：全裝置可用，行動裝置優先（單手拇指操作列，主按鈕 ≥ 44×44px）；電腦支援滑鼠滑過、方向鍵微移與 `Lit`（全亮）閱讀選字複製。

## 使用者已確認的偏好、專案例外及原因
- 由總控對話傳達全權授權自主完成設計、實作、驗收、本機提交、GitHub Pages 節流發布與送入公開目錄投遞箱。
- 嚴守 `TASTE.md`：低彩度手作棉紙質感、零 emoji、零說教、零外部 CDN、100% 零上傳。
- 首版採 `v001 · Beta`，`by TaiOne` 與版號同列純文字不可點擊（`dir="ltr"`）。
- 依 R053 屬帶參數創作分享型工具，「分享」置於主操作列；`?` 說明底部保留 `#feedback` 與 R042 `#moreApps`。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `locales.js`：主應用與 18 語系（`en`、`zh-TW` 完整打磨，18 語系全欄位齊備）。
- `site.js` / `sw.js` / `download.js` / `versions.js` / `version.js`：更新隔離（瀏覽器自動／主畫面手動）、離線單檔下載、歷史版本與 GoatCounter（`/prism-letter/`）。
- 資料保存：僅 `prism-letter.language` 與 `prism-letter.schema` 存於 `localStorage`（`try/catch`）；信件內容僅在記憶體與 URL hash `#m=`。

## 單檔離線版產生與驗收、授權和素材來源
- 以 `node tools/offline.mjs` 產生 `offline.html`（零外部執行期資源，僅白名單 `#feedback` 與 `#moreApps` 連結，附完整 MIT `LICENSE`）。
- 圖示由 `node tools/icons.mjs` 純 Node 幾何繪製 `icons/app-{180,192,512}.png`。詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 查核日期：2026-12-25。
- 基準：`webapp-kit` 最新 `AGENTS.md`、`TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`。
- 適配項：`site.js` 改以 `window.prismLetterBusy()` 與 `getElementById('helpDialog')` 取代範本計數器預設；`tools/verify.mjs` 與 `tools/history.mjs` 同步放行精確 R042 `#moreApps` 連結。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **GitHub 公開目錄投遞箱**：已透過 `publish-app.mjs prism-letter --sync --queue` 成功入隊（**`id: 50`**，`status: pending`，版號 `v001`，SHA `bdd644dc465b547099e103047306fc6107e18481`，網址 `https://peterkuo.github.io/prism-letter/`）。說明：因本機直連 `peterkuo.github.io` 逾時，故直接使用 `--sync --queue` 投遞佇列，待 `webApps` 公關窗口以 `directory-queue.mjs flush` 統一收錄（`Beta` 標籤）。
- **Local `catalog.local` 清單**：執行 `catalog.mjs --add prism-letter "借一道光"` 時遇 `@catalog` 鎖忙碌（`id: 1536` 佔用逾時），待空檔後補登與刷新。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- **儲存庫**：`https://github.com/peterkuo/prism-letter`（`main` 分支，公開，GitHub Pages 來源 `main` `/`）。
- **首版發布提交**：`bdd644dc465b547099e103047306fc6107e18481`（已與 `origin/main` 核對一致）。
- **Pages Build**：`builds/1503275421` → `status: "built"`、`error: null`、`https_enforced: true`。
- **正式網址**：`https://peterkuo.github.io/prism-letter/`。
- **節流紀錄**：建倉前遵守 `gh-throttle.mjs`，經排隊取得額度後才執行 `gh repo create`（零 secondary rate limit）。

## 如何查核線上版本與本機待發布內容
- 正式站 API：`gh api repos/peterkuo/prism-letter/pages` 與 `gh api repos/peterkuo/prism-letter/pages/builds/latest`。
- 本機環境註記：本次實測本機對 `peterkuo.github.io`（含 `/prism-letter/` 與 `/webApps/`）IPv4/Node `fetch` 皆逾時（`curl` exit 28），但 GitHub API 證實 Pages 已 `built`。待於可連 `github.io` 之裝置或瀏覽器複查線上畫面與 GoatCounter 入帳。

## 統計、搜尋驗證及索引狀態
- GoatCounter 端點：`https://taione.goatcounter.com/count`，固定路徑 `/prism-letter/`（僅正式站連線觸發，不帶 `#m=` 與參數；本次未於正式網域產生假流量）。
- 尚未進行 Google Search Console 額外驗證。

## 已測項目與結果、實機待測項目
- **v002 修繕（依 `docs/REVIEW.md` Top 3 與關鍵 Bug，2026-12-26）**：
  - 修復寫信彈窗內 Toast/Undo 被 `<dialog>` Top Layer 遮蔽：新增彈窗內嵌 `#dialogToast` 與主畫面 `#toast` `popover="manual"`（R098），並提升 Undo 按鈕至 44px 熱區（R100）。
  - 合併封裝與複製分享流：預設隱藏 `#linkBox`（僅自動複製失敗 fallback 時展開）；主鍵升級為「封入並複製連結」（`#applyBtn`）、次鍵為「封入紙面」（`#sealOnlyBtn`）；手機版 `<480px` 主鍵滿寬、次鍵與清除併排，不再將清除鍵拉成整行。
  - 區分 `sample`／`received`／`composed` 狀態：收信後底欄切換為「回寫」並開啟空白草稿（不預填對方原文）；範例態點分享改引導先寫信。
  - 修復 `.paper-stage` 長文裁切：將 `#letterInkLayer` 改為 normal flow 撐高（加上 `ResizeObserver` 重繪棉紙與光斑），兩層文字維持像素對齊；修復觸控／鍵盤與陀螺儀互搶、桌機傾斜按鈕先開後關假動作，以及全亮模式同步更新 `#stageHint`。
  - 18 語系 `locales.js` 補齊 5 個新鍵（`reply`、`stageHintDaylight`、`sealAndCopy`、`sealedCopiedToast`、`writeBeforeShare`），並以 `node tools/offline.mjs` 重建 `offline.html`。
- `node --test tools/verify.mjs`：20/20 通過（含 UTF-8 / 紙質 / XSS / 無效 hash codec 單元測試）。
- `node ../webapp-kit/tools/stability-lint.mjs prism-letter`：0 error, 0 warn。
- `node ../webapp-kit/tools/stability-smoke.mjs prism-letter`：5/5 gates 通過。
- 無頭 Edge CDP 實測：桌機 `1280×800` 與手機 `390×844`（`zh-TW`、`en`、`de`、`ar` RTL）皆零溢位、主按鈕 ≥ 44×44px、零 `console.error` / `pageerror`；`Write → Seal → #m= hash 重載` 完整往返；`file://` 開啟 `offline.html` 切換光束模式與開啟 `?` 說明正常；已人工目視檢視桌機、手機與寫信對話框截圖（並修正 `.version-line` flex 空白摺疊與 `.letter-ink-layer` radial mask 座標對齊）。
- 實機待測：iPhone Safari 陀螺儀 `requestPermission()`、Android Chrome 傾斜感測、Safari 主畫面安裝圖示與實機單手握持舒適度；轉正式版前須通過 5 角色黑盒假人驗貨（Persona QA）。

## 已知限制與下一步
- 視覺低對比為詩意閱讀效果，非密碼學加密。
- 手機陀螺儀於現代行動瀏覽器需 HTTPS 正式站才能啟用。
- 下一步：由 `webApps` 公關窗口 `flush` 投遞箱 `id: 50` 並補登 Local `catalog.local`；於可連線裝置實測正式站 `https://peterkuo.github.io/prism-letter/` 與 iOS/Android 傾斜控光。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
