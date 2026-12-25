# prism-letter 素材與授權

起始程式、通用翻譯框架與工具來自本機 `webapp-kit`，保留原有 MIT 授權聲明。所有視覺素材與互動程式皆為本專案自行創作，零外部執行期 CDN。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `app.js`、`style.css`、`index.html`、`locales.js` | TaiOne / MIT License | 可依 MIT 條款修改與再散布，須保留著作權聲明 | `LICENSE`、`offline.html`（2026-12-25） |
| `icons/app-{180,192,512}.png`（由 `tools/icons.mjs` 幾何程式繪製） | TaiOne / MIT License | 自製幾何稜鏡圖示，無外部素材 | `tools/icons.mjs`（2026-12-25） |
| 棉紙纖維與色散光斑（Canvas2D 程序生成） | TaiOne / MIT License | 執行期即席繪製，不含外部點陣圖或字型檔 | `app.js`（2026-12-25） |
| 系統字型堆疊（`system-ui` / 系統襯線字體） | 作業系統內建字型 | 僅透過 CSS `font-family` 引用，未隨站散布字型檔 | `style.css`（2026-12-25） |

TaiOne 僅作個人筆名，商標已依共用規範查核過，不再重複查核。

## 瀏覽統計（2026-12-25）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽，固定路徑 `/prism-letter/`，排除網址參數、`#m=` 暗信片段、操作與輸入。本機預覽、離線啟動與下載單檔不啟用。

## 歷史版本

每次正式發布自動封存前版單檔，確認無外連、無統計、完整 MIT 聲明且 `localStorage` 鍵位隔離。
