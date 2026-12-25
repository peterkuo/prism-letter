# prism-letter 專案交接

## 目標與使用情境
- **產品名稱**：借一道光（Prism Letter / `prism-letter`）
- **目前版本**：`v001 · Beta`（`version.js` 維持 `'v001'`）
- **核心體驗**：純靜態光學稜鏡暗信。文字極低對比隱藏於程序生成厚磅棉紙，透過手機陀螺儀微傾或單指／滑鼠滑動操控柔和稜鏡色散光斑顯影。寫信端輸入 1–3 句話產生 `#m=v1.<c|w|m>.<base64url>` 連結，零伺服器上傳。
- **裝置優先**：全裝置可用，行動裝置優先（單手拇指操作列，主按鈕 ≥ 44×44px）；電腦支援滑鼠滑過、方向鍵微移與 `Lit` 全亮選字複製。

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
- 待推送發布後以 `publish-app.mjs prism-letter --publish --auto-queue` 同步／投遞。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 預計儲存庫：`https://github.com/peterkuo/prism-letter`（`main` 分支，公開，GitHub Pages 來源 `main` `/`）。
- 預計正式網址：`https://peterkuo.github.io/prism-letter/`。

## 統計、搜尋驗證及索引狀態
- GoatCounter 端點：`https://taione.goatcounter.com/count`，固定路徑 `/prism-letter/`（僅正式站連線觸發，不帶 `#m=` 與參數）。
- 尚未進行 Google Search Console 額外驗證。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：20/20 通過（含 UTF-8/XSS/紙質 `#m=` codec 單元測試）。
- `node ../webapp-kit/tools/stability-lint.mjs prism-letter`：0 error, 0 warn。
- `node ../webapp-kit/tools/stability-smoke.mjs prism-letter`：5/5 gates 通過。
- 實機待測：iPhone Safari 陀螺儀 `requestPermission()`、Android Chrome 傾斜感測、Safari 主畫面安裝圖示與實機觸控舒適度、轉正式版前 5 角色黑盒假人驗貨（Persona QA）。

## 已知限制與下一步
- 視覺低對比為詩意閱讀效果，非密碼學加密。
- 手機陀螺儀於現代行動瀏覽器需 HTTPS 正式站才能啟用。
- 待確認 `task-80` 截圖驗收後，執行本機 `git init`、commit、節流建倉推送、啟用 Pages、送入公開目錄投遞箱並釋鎖收尾。
