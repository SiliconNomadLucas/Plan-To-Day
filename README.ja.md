[简体中文](README.zh-CN.md) / [繁體中文](README.zh-TW.md) / [English](README.md) / [Español](README.es.md) / [日本語](README.ja.md) / [Français](README.fr.md)

<h1 align="center">Plan to Day</h1>

<p align="center">
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/releases"><img src="https://img.shields.io/github/v/release/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Release"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/blob/main/LICENSE"><img src="https://img.shields.io/github/license/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="License"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/stargazers"><img src="https://img.shields.io/github/stars/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Stars"></a>
</p>

<p align="center">
  <strong>Obsidian のためのローカルファーストなタスク・目標プランナー</strong><br />
  <em>長期的な目標を年間・四半期・月間・週間の計画に落とし込み、今週の目標を今日のタスクに変えます。</em>
</p>

## 概要

Plan to Day は、計画と実行を同じ場所に保ちます。年齢ごとに達成したい人生の目標を書き、それを年目標・四半期目標・月目標へ、さらに通常の一週間のタスクへと分解します。週が始まると、重要なタスクが**今日**に集められ、時間単位で予定を組み、タイムラインで見直し、一つずつ完了できます。

プラグインはすべて Vault の中で動作します。タスク、リスト、タグ、グループ、バックアップはローカルファイルとして保存され、「今日」のタスク候補はリモートの AI サービスではなく組み込みのルールで生成されます。アカウントも API キーもネットワーク接続も不要です。

## 機能

### 人生の目標から週タスクへ

計画ビューは一つの階層を共有します。人生の目標 → 年目標 → 四半期目標 → 月目標 → 週タスクです。各レベルは個別に編集でき、目標を移動しても関連は保たれます。

<p align="center"><img src="docs/images/readme/en/plan-life-goals-by-age.png" alt="年齢層ごとに設定した人生の目標" width="424"></p>

人生計画ビューでは、年齢層ごとに人生の目標を設定します。これらの人生の目標は年間計画の出発点となり、年へ直接ドラッグできます。

<p align="center"><img src="docs/images/readme/en/plan-year-list-quarter-goals.png" alt="リスト表示の年ビュー" width="424"></p>

年ビューはカード表示とリスト表示を切り替えられます。リスト表示では各行が四半期なので、一年全体を一目で確認できます。

<p align="center"><img src="docs/images/readme/en/plan-year-split-goal-into-quarters.png" alt="年目標を四半期目標に分割" width="424"></p>

年目標は入力し直すことなく四半期目標に分割できます。四半期目標は親目標を引き継ぎ、進捗は年に集約されます。

<p align="center"><img src="docs/images/readme/en/plan-year-drag-life-goal.png" alt="人生の目標をドラッグして年目標を作成" width="424"></p>

人生の目標を年へドラッグすると年目標が作成されます。すでに同じ目標がある場合は、その年を既存の目標に関連付けます。

<p align="center"><img src="docs/images/readme/en/plan-month-list-weekly-tasks.png" alt="リスト表示の月ビュー" width="424"></p>

月ビューも同じ仕組みです。リスト表示では月の各週と、その週に計画されたタスクを表示します。

<p align="center"><img src="docs/images/readme/en/plan-month-split-goal-into-weeks.png" alt="月目標を週タスクに分割" width="424"></p>

月目標は週タスクに分割できます。週タスクは、週の始めに「今日」が提案する候補になります。

<p align="center"><img src="docs/images/readme/en/plan-month-drag-quarter-goal.png" alt="四半期目標をドラッグして月目標を作成" width="424"></p>

四半期目標を月へドラッグすると、その月の月目標を作成または関連付けます。これにより、人生の目標から週までのつながりが保たれます。

### 今日

「今日」は、その日の作業場所です。当日に予定されたタスクを表示し、ビューを離れることなく追加できます。

<p align="center"><img src="docs/images/readme/en/my-day-hourly-tasks.png" alt="時間枠ごとにタスクを並べた「今日」" width="424"></p>

タスクは時間ごとにまとめられるので、一日は整理されていないチェックリストではなく、アジェンダのように読めます。未完了のタスクは先送りしたり、予定を変更したり、その場で完了したりできます。

<p align="center"><img src="docs/images/readme/en/my-day-add-weekly-tasks.png" alt="今週のタスクを「今日」に追加" width="424"></p>

提案ボタンは、未完了の作業とローカルのルールに基づいて、今週の目標からタスクを提案します。提案はプレビューです。追加するまで何も作成されず、追加した提案は週目標に関連付いた通常のタスクになります。

### マイスケジュール

スケジュールビューでは、1日・今週・今月のタイムライン上にタスクを表示します。

<p align="center"><img src="docs/images/readme/en/schedule-day-timeline.png" alt="日のタイムライン" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-week-timeline.png" alt="週のタイムライン" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-month-timeline.png" alt="月のタイムライン" width="424"></p>

時間ブロックは別の時間へドラッグしたり、伸縮して所要時間を変更したりできます。どちらの操作もコピーを作成せず、タスクの時間を更新します。

<p align="center"><img src="docs/images/readme/en/schedule-drag-time-blocks.png" alt="時間ブロックをドラッグして予定を変更" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-resize-time-blocks.png" alt="時間ブロックを伸縮して所要時間を変更" width="424"></p>

繰り返しタスクの重複でタイムラインがいっぱいになる場合は、設定で繰り返しインスタンスを非表示にして、スケジュールを読みやすく保てます。

<p align="center"><img src="docs/images/readme/en/schedule-hide-duplicate-tasks.png" alt="重複した繰り返しタスクを非表示" width="424"></p>

### 統計

振り返りは日・週・月・年単位で利用できます。各ビューは完了数・推移・タグの分布を組み合わせて表示します。

<p align="center"><img src="docs/images/readme/en/statistics-day.png" alt="日別の統計" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-week.png" alt="週別の統計" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-month.png" alt="月別の統計" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-year.png" alt="年別の統計" width="424"></p>

同じデータをヒートマップ、折れ線グラフ、タグ別の内訳として読み取れるので、その週が計画どおりだったかを簡単に確認できます。

### カスタムリストとタグ

タスクはカスタムリストに保存されます。リストは名前の変更・アイコンの設定・タグ付けができ、その中で作成したタスクはタグを自動的に引き継ぎます。

<p align="center"><img src="docs/images/readme/en/custom-list-edit-name-icon-tags.png" alt="リストの名前・アイコン・タグを編集" width="424"></p>

<p align="center"><img src="docs/images/readme/en/custom-list-inherit-tags.png" alt="タスクがリストのタグを引き継ぐ" width="424"></p>

タグはタスク自体でも編集できるので、同じタスクをプロジェクト・状況・優先度に同時に所属させられます。

<p align="center"><img src="docs/images/readme/en/tags-edit-task-tags.png" alt="タスクのタグを編集" width="424"></p>

### クイック操作とゴミ箱

タスクを右クリックすると、よく使う操作が開きます。タスクを開かずに予定の設定・優先度の変更・複製・移動・完了ができます。

<p align="center"><img src="docs/images/readme/en/context-menu-quick-actions.png" alt="クイック操作を備えたコンテキストメニュー" width="424"></p>

削除したタスクはまずゴミ箱に入ります。復元することも、不要になったら完全に削除することもできます。

<p align="center"><img src="docs/images/readme/en/trash-restore-or-delete-tasks.png" alt="タスクを復元または完全削除するゴミ箱" width="424"></p>

## インストール

**Plan to Day** は、Obsidian のコミュニティプラグインディレクトリに掲載されている場合はそこからインストールできます。掲載されていない場合は、手動でインストールします。

1. `main.js`、`manifest.json`、`styles.css` を、`manifest.json` のバージョン（`v` 接頭辞なし）と完全に一致するタグの GitHub リリースからダウンロードします。
2. 3つのファイルを Vault の `.obsidian/plugins/plan-to-day/` フォルダに配置します。
3. コミュニティプラグインで **Plan to Day** を有効にします。

以前にプラグインを `obsidian-todo` としてインストールしていた場合は、Plan to Day を有効にする前に古いプラグインを無効にしてください。初回起動時、新しいプラグインは自身の設定がまだない場合に限り、古いプラグインの設定をコピーします。古いプラグインのファイルを削除することはありません。古いプラグインのディレクトリを削除する前に、タスクと設定を確認してください。

## はじめに

初回起動時には短いガイドが表示されます。その後、プラグインはデータフォルダを作成します。既定では Vault 内の `todo/` です。フォルダは設定で変更でき、変更するとデータは即座に移行されます。

一般的な設定手順は次のとおりです。

1. **マイ計画**を開き、年齢層とともに人生の目標をいくつか設定します。
2. 今年の年目標を追加し、必要に応じて四半期と月に分割します。
3. 毎朝**今日**を開き、今週の目標から提案されたタスクを追加します。
4. **マイスケジュール**でその日の作業をタイムラインに配置し、週の終わりに**統計**で振り返ります。

レイアウトはデスクトップとモバイルに適応します。モバイルでは、タスクと目標の詳細は別ウィンドウではなくサイドバーで開きます。

## プライバシーとデータ

すべては Vault 内にローカル保存されます。バックアップは最大30日間保持され、データと同じフォルダに保存されます。プラグインはアカウント、API キー、ネットワーク接続を必要としません。「今日」の提案はローカルのルールです。

タスク、リスト、タグ、グループ、繰り返しシリーズは、データフォルダー内の Markdown ノートとして保存されます。各タスクは個別のノートになり、YAML プロパティには予定、状態、関連情報を、本文には編集可能な Markdown メモを保存します。他のデータも 1 レコードにつき 1 ノートです。Obsidian の検索や Agent から直接読み取れます。外部での変更は同期され、書き込みが競合した場合はディスク上の内容を保持します。ファイル名には短いタイトルと安定した ID を使い、タイトル変更やノート移動でも ID は変わりません。管理対象フィールドを更新しても、未知のプロパティと本文は保持されます。設定は Obsidian 標準の保存方法を引き続き使用します。旧 JSON ファイルはそのまま残し、読み込みや変換はしません。タスクのスナップショットは `backups/` に最大 30 日間保存されます。

## 互換性

- 最小 Obsidian バージョン: **1.7.2**。
- デスクトップとモバイル、簡体字中国語・繁体字中国語・英語・スペイン語・日本語・フランス語のインターフェース、ライトテーマとダークテーマ。
- 一部の複雑なモバイル操作は実機でのテストがまだ必要です。自動化されたエンドツーエンドの UI テストスイートはまだありません。

## ソースからのビルド

```bash
npm install
npm run release:check
```

`npm run release:check` は TypeScript のコンパイル、本番ビルド、テスト、提出用のリント、リリースメタデータの検証を実行します。ビルドはリポジトリのルートに `main.js` を作成します。ウォッチビルドには `npm run dev` を使用します。

ソース構成: `src/models/` はデータモデル、`src/services/` は永続化とドメイン操作、`src/views/` はビュー、`src/ui/` はダイアログ、`src/utils/` はユーティリティ、`src/i18n/` はインターフェースの翻訳です。

## クレジット

- スペイン語インターフェース: [@jabreto](https://github.com/jabreto)（[#2](https://github.com/SiliconNomadLucas/Plan-To-Day/pull/2)）。丁寧なローカライズ作業に感謝します。
- バグの報告や機能の提案を [issues](https://github.com/SiliconNomadLucas/Plan-To-Day/issues) から行ってくださったすべての方に感謝します。

## ライセンス

[MIT](LICENSE)。メンテナンス: [SiliconNomadLucas](https://github.com/SiliconNomadLucas)。
