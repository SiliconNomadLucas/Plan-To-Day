[简体中文](README.zh-CN.md) / [繁體中文](README.zh-TW.md) / [English](README.md) / [Español](README.es.md) / [日本語](README.ja.md) / [Français](README.fr.md)

<h1 align="center">Plan to Day</h1>

<p align="center">
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/releases"><img src="https://img.shields.io/github/v/release/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Release"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/blob/main/LICENSE"><img src="https://img.shields.io/github/license/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="License"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/stargazers"><img src="https://img.shields.io/github/stars/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Stars"></a>
</p>

<p align="center">
  <strong>一款本地优先的 Obsidian 任务与目标规划插件</strong><br />
  <em>把长期目标拆解为年度、季度、月度与周计划，再把本周目标变成今天的待办事项。</em>
</p>

## 简介

Plan to Day 让规划与执行留在同一个地方。你可以先写下不同年龄段想要达成的人生目标，再逐层拆分为年度目标、季度目标、月度目标，最终落成一周里的普通任务。新的一周开始时，真正重要的事情会被收进「我的一天」，在那里按小时安排、在时间轴上一目了然，并逐项勾选完成。

插件完全运行在你的仓库内。任务、列表、标签、分组和备份都以本地文件保存，「我的一天」中的任务建议由内置规则生成，不依赖远程 AI 服务，也不需要账号、API Key 或网络连接。

## 功能

### 从人生目标到周任务

所有规划视图共用同一套层级：人生目标 → 年度目标 → 季度目标 → 月度目标 → 周任务。每一层都可以单独编辑，目标移动时关联关系会保留。

<p align="center"><img src="docs/images/readme/zh/plan-life-goals-by-age.png" alt="为每个年龄段设置人生目标" width="424"></p>

在人生计划视图里，你可以为每个年龄段设置人生目标。这些人生目标是年度计划的起点，也可以直接拖拽到某个年份上。

<p align="center"><img src="docs/images/readme/zh/plan-year-list-quarter-goals.png" alt="年度计划视图的列表模式" width="424"></p>

年度计划视图支持卡片与列表两种布局。列表模式下每一行对应一个季度，整个年度可以一眼看完。

<p align="center"><img src="docs/images/readme/zh/plan-year-split-goal-into-quarters.png" alt="把年度目标拆分为季度目标" width="424"></p>

年度目标可以直接拆分为季度目标，不必重新输入。季度目标会继承父级目标，进度也会向上汇总到年度。

<p align="center"><img src="docs/images/readme/zh/plan-year-drag-life-goal.png" alt="拖拽人生目标创建年度目标" width="424"></p>

把人生目标拖拽到某个年份，即可创建年度目标；若该年度目标已经存在，则会建立关联而不是重复创建。

<p align="center"><img src="docs/images/readme/zh/plan-month-list-weekly-tasks.png" alt="月度计划视图的列表模式" width="424"></p>

月度计划视图同样支持列表模式：按周列出当月每一周以及计划完成的任务。

<p align="center"><img src="docs/images/readme/zh/plan-month-split-goal-into-weeks.png" alt="把月度目标拆分为每周任务" width="424"></p>

月度目标可以拆分为每周任务。这些周任务正是新的一周开始时「我的一天」推荐的候选。

<p align="center"><img src="docs/images/readme/zh/plan-month-drag-quarter-goal.png" alt="拖拽季度目标创建月度目标" width="424"></p>

把季度目标拖拽到某个月份，即可创建或关联该月的月度目标，让人生目标到周的链条始终连贯。

### 我的一天

「我的一天」是今天的工作台。它展示当天安排的任务，并允许你不离开视图就添加更多待办。

<p align="center"><img src="docs/images/readme/zh/my-day-hourly-tasks.png" alt="按小时查看当天的待办事项" width="424"></p>

任务按小时分组，一天的安排读起来像日程表而不是杂乱的清单。未完成的任务可以顺延、改期或就地完成。

<p align="center"><img src="docs/images/readme/zh/my-day-add-weekly-tasks.png" alt="把周任务加入我的一天" width="424"></p>

推荐按钮会依据本周目标、未完成任务与本地规则给出建议。建议只是预览：在你加入之前不会创建任何内容，加入后的每一条都会成为关联到周目标的普通任务。

### 我的日程

日程视图以时间轴展示某一天、本周或本月的任务。

<p align="center"><img src="docs/images/readme/zh/schedule-day-timeline.png" alt="当天的时间轴" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/schedule-week-timeline.png" alt="本周的时间轴" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/schedule-month-timeline.png" alt="本月的时间轴" width="424"></p>

时间轴上的色块可以拖到别的时间，也可以拉伸来改变时长。两种操作都会修改任务本身的时间，而不是复制一份新的任务。

<p align="center"><img src="docs/images/readme/zh/schedule-drag-time-blocks.png" alt="拖拽色块调整任务时间" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/schedule-resize-time-blocks.png" alt="拉伸色块调整任务时长" width="424"></p>

当重复任务在时间轴上产生大量重复色块时，可以在设置中隐藏重复实例，让日程保持清爽易读。

<p align="center"><img src="docs/images/readme/zh/schedule-hide-duplicate-tasks.png" alt="隐藏重复任务" width="424"></p>

### 统计视图

复盘覆盖日、周、月、年四个维度。每个视图都会组合完成数量、趋势与标签分布。

<p align="center"><img src="docs/images/readme/zh/statistics-day.png" alt="日视图统计" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/statistics-week.png" alt="周视图统计" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/statistics-month.png" alt="月视图统计" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/statistics-year.png" alt="年视图统计" width="424"></p>

同一份数据可以用热力图、折线图或标签明细来阅读，方便判断这一周是否真的按计划推进。

### 自定义列表与标签

任务存放在自定义列表中。列表可以改名、更换图标并设置标签，在其中创建的任务会自动继承这些标签。

<p align="center"><img src="docs/images/readme/zh/custom-list-edit-name-icon-tags.png" alt="编辑列表的名称、图标和标签" width="424"></p>

<p align="center"><img src="docs/images/readme/zh/custom-list-inherit-tags.png" alt="列表中的任务会继承列表的标签" width="424"></p>

标签也可以在任务上自由编辑，因此同一个任务可以同时属于某个项目、某个场景与某个优先级。

<p align="center"><img src="docs/images/readme/zh/tags-edit-task-tags.png" alt="编辑任务的标签" width="424"></p>

### 快捷操作与回收站

右键点击任务即可打开最常用的操作：安排时间、调整优先级、复制、移动，或在不打开任务的情况下直接完成。

<p align="center"><img src="docs/images/readme/zh/context-menu-quick-actions.png" alt="右键菜单中的快捷操作" width="424"></p>

删除的任务会先进入回收站。需要时可以恢复，确认不再需要后再彻底删除。

<p align="center"><img src="docs/images/readme/zh/trash-restore-or-delete-tasks.png" alt="在回收站恢复或彻底删除任务" width="424"></p>

## 安装

当 **Plan to Day** 在 Obsidian 官方社区插件目录上架后，可以直接在「社区插件」中搜索安装；也可以手动安装：

1. 在 GitHub Release 中下载 `main.js`、`manifest.json` 与 `styles.css`，其中 Release 的标签必须与 `manifest.json` 中的版本号完全一致（不带 `v` 前缀）。
2. 把这三个文件放入仓库的 `.obsidian/plugins/plan-to-day/` 目录。
3. 在「社区插件」中启用 **Plan to Day**。

如果此前以 `obsidian-todo` 安装过旧版，请先停用旧插件再启用 Plan to Day。首次启动时，新插件只会在自身没有设置的情况下复制旧插件的设置，并且不会删除旧插件的任何文件。移除旧插件目录之前，请先确认任务与设置是否已经完整迁移。

## 快速上手

第一次打开主界面时会显示一段图文引导，带你过一遍主要功能。之后插件会创建自己的数据文件夹，默认为仓库内的 `todo/`。数据文件夹可以在设置中修改，修改后会立即迁移数据。

一个典型的用法如下：

1. 打开「我的计划」，设置若干人生目标及其对应的年龄段。
2. 为当前年度添加年度目标，再按需拆分为季度目标与月度目标。
3. 每天早晨打开「我的一天」，加入由本周目标推荐的任务。
4. 用「我的日程」把当天的工作排到时间轴上，周末再用「统计视图」复盘。

界面会自适应桌面端与移动端。在移动端，任务与目标的详情会从侧边栏打开，而不是独立窗口。

## 隐私与数据

所有内容都保存在仓库本地。备份最多保留 30 天，并与数据存放在同一文件夹。插件不需要账号、API Key 或网络连接，「我的一天」中的推荐完全由本地规则产生。

任务、列表、标签、分组和重复规则保存在数据文件夹的 Markdown 笔记中。每个任务对应一份 `tasks/*.md` 笔记，YAML 属性保存日期、状态和关联，正文保存可编辑的 Markdown 备注；列表、标签、分组和重复规则也分别存成独立笔记。Obsidian 编辑器、搜索和 Agent 都可以直接读取这些文件。插件会监听受管笔记的外部修改，并在外部内容与本地编辑冲突时保留磁盘内容。

任务笔记示例：

```markdown
---
type: plan-to-day/task
id: "task-7f3a2d1c"
title: "准备季度复盘"
isCompleted: false
isImportant: true
myDayGroup: afternoon
startDate: "2026-12-15T13:00:00"
dueDate: "2026-12-15T17:00:00"
list: "[[lists/收件箱--default-list|收件箱]]"
domainTags:
  - "[[tags/重要紧急--default-tag-0|重要紧急]]"
relatedPaths:
  - "Projects/季度复盘.md"
relatedFolders: []
createdAt: "2026-12-01T09:00:00.000Z"
updatedAt: "2026-12-14T08:30:00.000Z"
completedAt: null
status: active
isDeleted: false
deletedAt: null
recurrenceSeries: null
isRecurrenceTemplate: false
isRecurrenceSource: false
recurrenceEndDate: null
---

整理本季度完成情况，并列出下季度的重点。
```

文件名由标题短名和稳定 ID 组成；改标题或移动文件不会改变实体 ID。其他 Plan to Day 文件统一使用 `type`、`id` 属性，实体关系以别名可读的内部链接保存。未知属性和任务正文会在插件更新已知字段时保留。旧版 JSON 文件不会被读取、转换或删除；已有 JSON 数据需在开始使用新版前自行备份处理。偏好设置仍使用 Obsidian 插件标准设置存储。任务快照保存在 `backups/`，最多保留 30 天。

## 兼容性

- 最低 Obsidian 版本：**1.7.2**。
- 支持桌面端与移动端；界面支持简体中文、繁体中文、英文、西班牙文、日文与法文；支持浅色与深色主题。
- 部分复杂的移动端交互仍需在真机上验证，目前没有自动化的端到端 UI 测试。

## 从源码构建

```bash
npm install
npm run release:check
```

`npm run release:check` 会依次执行 TypeScript 编译、生产构建、测试、提交前代码检查与发布元数据校验。构建产物 `main.js` 位于仓库根目录。开发时可使用 `npm run dev` 进行监听构建。

源码结构：`src/models/` 存放数据模型，`src/services/` 存放持久化与领域操作，`src/views/` 存放视图，`src/ui/` 存放对话框，`src/utils/` 存放工具函数，`src/i18n/` 存放界面翻译。

## 致谢

- 西班牙语界面：由 [@jabreto](https://github.com/jabreto) 在 [#2](https://github.com/SiliconNomadLucas/Plan-To-Day/pull/2) 中贡献，感谢细致的本地化工作。
- 感谢所有通过 [issues](https://github.com/SiliconNomadLucas/Plan-To-Day/issues) 反馈问题、提出建议的用户。

## 许可证

[MIT](LICENSE)。由 [SiliconNomadLucas](https://github.com/SiliconNomadLucas) 维护。
