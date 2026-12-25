# prism-letter 專案規則

此為獨立的 GitHub Pages 純靜態 Web App「借一道光」（Prism Letter）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節，再依序讀本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層與第二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 狀態。

## 本專案特有需求與定位

- **產品核心**：純靜態光學稜鏡暗信。文字以極低對比隱藏在程序生成的厚磅棉紙上，透過手機陀螺儀微傾（`DeviceOrientationEvent`）或單指／滑鼠滑動操控一道柔和稜鏡色散光斑掃過紙面顯影。
- **隱私底線**：信件內容只編碼在 URL hash（`#m=v1.<c|w|m>.<base64url>`），嚴禁上傳伺服器、嚴禁寫入 `localStorage`、嚴禁寫入 `document.title` 或統計請求。視覺低對比屬詩意體驗，非密碼學加密。
- **分享歸類（R053）**：屬「帶參數／創作分享型」工具，主操作列保留「分享」按鈕；「寫信／傾斜／光束切換／分享」為 80/20 四鍵核心配置，其餘收進 `?` 說明頁。
- **光學與選字兼顧**：`letterInk` 保持真實 DOM 文字（`textContent`，絕不用 `innerHTML`），透過 CSS radial `mask-image` 與 Canvas2D 色散光斑同步；提供 `Prism`（稜鏡）→ `Wide`（柔光）→ `Lit`（全亮）切換，確保無障礙與原生長按複製可用。
- **離線與儲存限制**：`style.css` 嚴禁 `@import` 與 `url()`（紙質纖維以 Canvas2D 程序繪製）；`app.js` 僅允許 `localStorage.getItem` / `setItem` / `removeItem`（包裹在 `try/catch` 中），確保 `tools/history.mjs` 封存隔離檢查通過。
- **Beta 標記**：`v001` 首版在 `version.js` 保持純 `'v001'`，頁首版號旁以純文字不可點擊顯示 ` · Beta by TaiOne`。轉正式版前須通過 5 角色黑盒假人驗貨（Persona QA）。
- **外部連結白名單**：`offline.html` 僅放行 `#feedback`（`https://peterkuo.github.io/webApps/feedback/?...`）與 R042 `#moreApps`（`https://peterkuo.github.io/webApps/`）。

## 常用指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
