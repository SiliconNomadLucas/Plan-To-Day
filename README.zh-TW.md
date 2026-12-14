[简体中文](README.zh-CN.md) / [繁體中文](README.zh-TW.md) / [English](README.md) / [Español](README.es.md) / [日本語](README.ja.md) / [Français](README.fr.md)

<h1 align="center">Plan to Day</h1>

<p align="center">
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/releases"><img src="https://img.shields.io/github/v/release/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Release"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/blob/main/LICENSE"><img src="https://img.shields.io/github/license/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="License"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/stargazers"><img src="https://img.shields.io/github/stars/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Stars"></a>
</p>

<p align="center">
  <strong>一款本機優先的 Obsidian 任務與目標規劃外掛</strong><br />
  <em>把長期目標拆解為年度、季度、月度與週計畫，再把本週目標變成今天的待辦事項。</em>
</p>

## 簡介

Plan to Day 讓規劃與執行留在同一個地方。你可以先寫下不同年齡層想達成的人生目標，再逐層拆分為年度目標、季度目標、月度目標，最終落成一周裡的普通任務。新的一周開始時，真正重要的事情會被收進「我的一天」，在那裡按小時安排、在時間軸上一目了然，並逐項勾選完成。

外掛完全執行在你的儲存庫內。任務、清單、標籤、分組和備份都以本機檔案儲存，「我的一天」中的任務建議由內建規則產生，不依賴遠端 AI 服務，也不需要帳號、API Key 或網路連線。

## 功能

### 從人生目標到週任務

所有規劃檢視共用同一套層級：人生目標 → 年度目標 → 季度目標 → 月度目標 → 週任務。每一層都可以單獨編輯，目標移動時關聯關係會保留。

<p align="center"><img src="docs/images/readme/zh/plan-life-goals-by-age.png" alt="為每個年齡層設定人生目標" width="424"></p>

在人生計畫檢視裡，你可以為每個年齡層設定人生目標。這些人生目標是年度計畫的起點，也可以直接拖曳到某個年份上。

<p align="center"><img src="docs/images/readme/zh/plan-year-list-quarter-goals.png" alt="年度計畫檢視的清單模式" width="424"></p>

年度計畫檢視支援卡片與清單兩種版面。清單模式下每一列對應一個季度，整個年度可以一眼看完。

<p align="center"><img src="docs/images/readme/zh/plan-year-split-goal-into-quarters.png" alt="把年度目標拆分為季度目標" width="424"></p>

年度目標可以直接拆分為季度目標，不必重新輸入。季度目標會繼承父層目標，進度也會向上彙總到年度。

<p align="center"><img src="docs/images/readme/zh/plan-year-drag-life-goal.png" alt="拖曳人生目標建立年度目標" width="424"></p>

把人生目標拖曳到某個年份，即可建立年度目標；若該年度目標已經存在，則會建立關聯而不是重複建立。

<p align="center"><img src="docs/images/readme/zh/plan-month-list-weekly-tasks.png" alt="月度計畫檢視的清單模式" width="424"></p>

月度計畫檢視同樣支援清單模式：按週列出當月每一週以及計畫完成的任務。

<p align="center"><img src="docs/images/readme/zh/plan-month-split-goal-into-weeks.png" alt="把月度目標拆分為每週任務" width="424"></p>

月度目標可以拆分為每週任務。這些週任務正是新的一周開始時「我的一天」推薦的候選。

<p align="center"><img src="docs/images/readme/zh/plan-month-drag-quarter-goal.png" alt="拖曳季度目標建立月度目標" width="424"></p>

把季度目標拖曳到某個月份，即可建立或關聯該月的月度目標，讓人從人生目標到週的鏈條始終連貫。

### 我的一天

「我的一天」是今天的工作台。它展示當天安排的任務，並允許你不離開檢視就加入更多待辦。

<p align="center"><img src="docs/images/readme/zh/my-day-hourly-tasks.png" alt="按小時查看當天的待辦事項" width="424"></p>

任務按小時分組，一天的安排讀起來像行事曆而不是雜亂的清單。未完成的任務可以順延、改期或就地完成。

<p align="center"><img src="docs/images/readme/zh/my-day-add-weekly-tasks.png" alt="把週任務加入我的一天" width="424"></p>

推薦按鈕會依據本週目標、未完成任務與本機規則給出建議。建議只是預覽：在你加入之前不會建立任何內容，加入後的每一條都會成為關聯到週目標的普通任務。

### 我的行程

行程檢視以時間軸展示某一天、本週或本月的任務。

<p align="center"><img src="docs/images/readme/zh/schedule-day-timeline.png" alt="當天的時間軸" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/schedule-week-timeline.png" alt="本週的時間軸" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/schedule-month-timeline.png" alt="本月的時間軸" width="424"></p>

時間軸上的色塊可以拖到別的時間，也可以拉伸來改變時長。兩種操作都會修改任務本身的時間，而不是複製一份新的任務。

<p align="center"><img src="docs/images/readme/zh/schedule-drag-time-blocks.png" alt="拖曳色塊調整任務時間" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/schedule-resize-time-blocks.png" alt="拉伸色塊調整任務時長" width="424"></p>

當重複任務在時間軸上產生大量重複色塊時，可以在設定中隱藏重複執行個體，讓行程保持清爽易讀。

<p align="center"><img src="docs/images/readme/zh/schedule-hide-duplicate-tasks.png" alt="隱藏重複任務" width="424"></p>

### 統計檢視

回顧涵蓋日、週、月、年四個維度。每個檢視都會組合完成數量、趨勢與標籤分布。

<p align="center"><img src="docs/images/readme/zh/statistics-day.png" alt="日檢視統計" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/statistics-week.png" alt="週檢視統計" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/statistics-month.png" alt="月檢視統計" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/statistics-year.png" alt="年檢視統計" width="424"></p>

同一份資料可以用熱力圖、折線圖或標籤明細來閱讀，方便判斷這一週是否真的按計畫推進。

### 自訂清單與標籤

任務存放在自訂清單中。清單可以改名、更換圖示並設定標籤，在其中建立的任務會自動繼承這些標籤。

<p align="center"><img src="docs/images/readme/zh/custom-list-edit-name-icon-tags.png" alt="編輯清單的名稱、圖示和標籤" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/custom-list-inherit-tags.png" alt="清單中的任務會繼承清單的標籤" width="424"></p>

標籤也可以在任務上自由編輯，因此同一個任務可以同時屬於某個專案、某個情境與某個優先順序。

<p align="center"><img src="docs/images/readme/zh/tags-edit-task-tags.png" alt="編輯任務的標籤" width="424"></p>

### 快速操作與垃圾桶

右鍵點擊任務即可開啟最常用的操作：安排時間、調整優先順序、複製、移動，或在不開啟任務的情況下直接完成。

<p align="center"><img src="docs/images/readme/zh/context-menu-quick-actions.png" alt="右鍵功能表中的快速操作" width="424"></p>

刪除的任務會先進入垃圾桶。需要時可以還原，確認不再需要後再徹底刪除。

<p align="center"><img src="docs/images/readme/zh/trash-restore-or-delete-tasks.png" alt="在垃圾桶還原或徹底刪除任務" width="424"></p>

## 安裝

當 **Plan to Day** 在 Obsidian 官方社群外掛目錄上架後，可以直接在「社群外掛」中搜尋安裝；也可以手動安裝：

1. 在 GitHub Release 中下載 `main.js`、`manifest.json` 與 `styles.css`，其中 Release 的標籤必須與 `manifest.json` 中的版本號完全一致（不帶 `v` 前綴）。
2. 把這三個檔案放入儲存庫的 `.obsidian/plugins/plan-to-day/` 目錄。
3. 在「社群外掛」中啟用 **Plan to Day**。

如果先前以 `obsidian-todo` 安裝過舊版，請先停用舊外掛再啟用 Plan to Day。首次啟動時，新外掛只會在自身沒有設定的情況下複製舊外掛的設定，並且不會刪除舊外掛的任何檔案。移除舊外掛目錄之前，請先確認任務與設定是否已經完整移轉。

## 快速上手

首次啟動會顯示一段簡短引導。之後外掛會建立自己的資料夾，預設為儲存庫內的 `todo/`。資料夾可以在設定中修改，修改後會立即移轉資料。

一個典型的用法如下：

1. 開啟「我的計畫」，設定若干人生目標及其對應的年齡層。
2. 為當前年度加入年度目標，再按需拆分為季度目標與月度目標。
3. 每天早晨開啟「我的一天」，加入由本週目標推薦的任務。
4. 用「我的行程」把當天的工作排到時間軸上，週末再用「統計檢視」回顧。

介面會自動適應桌面端與行動端。在行動端，任務與目標的詳細資料會從側邊欄開啟，而不是獨立視窗。

## 隱私與資料

所有內容都保存在儲存庫本機。備份最多保留 30 天，並與資料存放在同一個資料夾。外掛不需要帳號、API Key 或網路連線，「我的一天」中的推薦完全由本機規則產生。

任務、清單、標籤、群組和重複系列都以 Markdown 筆記儲存在資料資料夾。每個任務各有一份筆記，YAML 屬性儲存排程、狀態和關聯，正文保留可編輯的 Markdown 備註；其他資料類型也各自儲存為筆記。Obsidian 搜尋和 Agent 可以直接讀取這些檔案。外部修改會同步；發生寫入衝突時，外部磁碟版本會保留。檔名由標題和穩定 ID 組成，重新命名標題或移動筆記不會改變 ID。編輯已知欄位時，外掛會保留未知屬性和正文。偏好設定仍由 Obsidian 標準設定儲存。舊版 JSON 檔案會保留原樣，外掛不會讀取、轉換或刪除。任務快照保留於 `backups/`，最長 30 天。

## 相容性

- 最低 Obsidian 版本：**1.7.2**。
- 支援桌面端與行動端；介面支援簡體中文、繁體中文、英文、西班牙文、日文與法文；支援淺色與深色主題。
- 部分複雜的行動端互動仍需在實機上驗證，目前沒有自動化的端對端 UI 測試。

## 從原始碼建置

```bash
npm install
npm run release:check
```

`npm run release:check` 會依序執行 TypeScript 編譯、生產建置、測試、提交前程式碼檢查與發佈中繼資料驗證。建置產物 `main.js` 位於儲存庫根目錄。開發時可使用 `npm run dev` 進行監聽建置。

原始碼結構：`src/models/` 存放資料模型，`src/services/` 存放持久化與領域操作，`src/views/` 存放檢視，`src/ui/` 存放對話框，`src/utils/` 存放工具函式，`src/i18n/` 存放介面翻譯。

## 致謝

- 西班牙文介面：由 [@jabreto](https://github.com/jabreto) 在 [#2](https://github.com/SiliconNomadLucas/Plan-To-Day/pull/2) 中貢獻，感謝細緻的在地化工作。
- 感謝所有透過 [issues](https://github.com/SiliconNomadLucas/Plan-To-Day/issues) 回報問題、提出建議的使用者。

## 授權

[MIT](LICENSE)。由 [SiliconNomadLucas](https://github.com/SiliconNomadLucas) 維護。
