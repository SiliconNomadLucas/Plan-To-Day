import type { TodoLanguage } from "../i18n";
import type { OnboardingImageId } from "./onboarding-images";

export interface OnboardingStep {
  id: string;
  title: string;
  body: string;
  image?: OnboardingImageId;
}

export interface OnboardingStrings {
  steps: OnboardingStep[];
  /** Title of the interactive "basics" step, rendered after the tour steps. */
  basicsTitle: string;
  basicsBody: string;
  folderDescription: string;
  birthdayDescription: string;
  autoOpenDescription: string;
  settingsHint: string;
}

const CONTENT: Record<TodoLanguage, OnboardingStrings> = {
  zh: {
    steps: [
      {
        id: "welcome",
        title: "欢迎使用 Plan to Day",
        body: "Plan to Day 把待办、计划、日程和复盘放进一个本地优先的工作台：任务以 Markdown 保存在你的 Vault 里，离线可用，不依赖任何云服务。接下来用两分钟带你走一遍主要功能。",
        image: "myDay",
      },
      {
        id: "my-day",
        title: "我的一天：今天先做什么",
        body: "没有安排时间的任务会停在“我的一天”。点“+”可以从列表、周目标或智能推荐里挑任务加入，再按小时排进当天时间轴。",
        image: "addTasks",
      },
      {
        id: "plans",
        title: "计划：从人生目标到每一周",
        body: "计划视图按“人生目标 → 年度 → 季度 → 月度 → 周”逐层展开。左侧的人生目标按当前年龄排布，拖动即可调整它的时间。",
        image: "lifeGoals",
      },
      {
        id: "breakdown",
        title: "拆解目标，层层落地",
        body: "把年度目标拆成季度目标，再拆成月度和周任务；子目标会自动继承父目标的归属。周任务完成后，上层进度会同步更新。",
        image: "splitGoal",
      },
      {
        id: "schedule",
        title: "日程：用时间块安排专注时间",
        body: "在日、周、月时间轴上拖入任务即可创建时间块，拖动边缘调整时长。重复任务可以隐藏多余的实例，只保留正在处理的那一条。",
        image: "schedule",
      },
      {
        id: "review",
        title: "复盘：看见投入与完成",
        body: "日、周、月、年四种复盘会自动统计任务的完成数量、状态分布和每日趋势；待办推荐会结合未完成任务和本周目标，帮你定下明天的重点。",
        image: "statistics",
      },
      {
        id: "lists",
        title: "列表、标签与右键操作",
        body: "用列表组织任务：给列表起名、挑图标、挂上标签，列表里的任务会自动继承这些标签。右键任务或列表还能快速改状态、改日期、复制、移动或删除，删掉的数据留在回收站，随时可以恢复。",
        image: "lists",
      },
    ],
    basicsTitle: "最后，完成基础设置",
    basicsBody: "选好任务数据的存放位置，填写生日（用于按年龄展示人生目标），再决定启动 Obsidian 时是否自动打开 Plan to Day。这些设置随时可以在插件设置里修改。",
    folderDescription: "任务数据保存在 Vault 里的哪个文件夹，修改后会立即迁移数据。",
    birthdayDescription: "用于在计划视图里按年龄排布人生目标，可以留空。",
    autoOpenDescription: "启动 Obsidian 后自动打开 Plan to Day 主界面。",
    settingsHint: "以上设置都可以在插件设置中随时修改。",
  },
  "zh-TW": {
    steps: [
      {
        id: "welcome",
        title: "歡迎使用 Plan to Day",
        body: "Plan to Day 把待辦、計畫、日程和回顧放進一個本機優先的工作台：任務以 Markdown 儲存在你的 Vault 裡，離線可用，不依賴任何雲端服務。接下來用兩分鐘帶你走一遍主要功能。",
        image: "myDay",
      },
      {
        id: "my-day",
        title: "我的一天：今天先做什麼",
        body: "沒有安排時間的任務會停在「我的一天」。點「+」可以從清單、週目標或智慧推薦裡挑任務加入，再按小時排進當天時間軸。",
        image: "addTasks",
      },
      {
        id: "plans",
        title: "計畫：從人生目標到每一週",
        body: "計畫檢視按「人生目標 → 年度 → 季度 → 月度 → 週」逐層展開。左側的人生目標依目前年齡排布，拖曳即可調整它的時間。",
        image: "lifeGoals",
      },
      {
        id: "breakdown",
        title: "拆解目標，層層落實",
        body: "把年度目標拆成季度目標，再拆成月度和週任務；子目標會自動繼承父目標的歸屬。週任務完成後，上層進度會同步更新。",
        image: "splitGoal",
      },
      {
        id: "schedule",
        title: "日程：用時間區塊安排專注時間",
        body: "在日、週、月時間軸上拖入任務即可建立時間區塊，拖曳邊緣調整時長。重複任務可以隱藏多餘的實例，只保留正在處理的那一筆。",
        image: "schedule",
      },
      {
        id: "review",
        title: "回顧：看見投入與完成",
        body: "日、週、月、年四種回顧會自動統計任務的完成數量、狀態分布和每日趨勢；待辦推薦會結合未完成任務和本週目標，幫你定下明天的重點。",
        image: "statistics",
      },
      {
        id: "lists",
        title: "清單、標籤與右鍵操作",
        body: "用清單組織任務：替清單命名、挑圖示、掛上標籤，清單裡的任務會自動繼承這些標籤。右鍵任務或清單還能快速改狀態、改日期、複製、移動或刪除，刪掉的資料留在垃圾桶，隨時可以還原。",
        image: "lists",
      },
    ],
    basicsTitle: "最後，完成基礎設定",
    basicsBody: "選好任務資料的存放位置，填寫生日（用於依年齡展示人生目標），再決定啟動 Obsidian 時是否自動開啟 Plan to Day。這些設定隨時可以在外掛設定裡修改。",
    folderDescription: "任務資料儲存在 Vault 裡的哪個資料夾，修改後會立即搬移資料。",
    birthdayDescription: "用於在計畫檢視裡依年齡排布人生目標，可以留空。",
    autoOpenDescription: "啟動 Obsidian 後自動開啟 Plan to Day 主介面。",
    settingsHint: "以上設定都可以在外掛設定中隨時修改。",
  },
  en: {
    steps: [
      {
        id: "welcome",
        title: "Welcome to Plan to Day",
        body: "Plan to Day keeps tasks, plans, schedule and reviews in one local-first workspace: your tasks are stored as Markdown in your vault, work offline, and never depend on a cloud service. This two-minute tour walks through the main features.",
        image: "myDay",
      },
      {
        id: "my-day",
        title: "My Day: what to do first",
        body: "Tasks without a scheduled time wait in My Day. Use the + button to pull in tasks from your lists, weekly goals or the suggestion panel, then line them up on the hourly timeline.",
        image: "addTasks",
      },
      {
        id: "plans",
        title: "Plans: from life goals to every week",
        body: "The plan view unfolds in layers — life goals, years, quarters, months and weeks. Life goals are laid out by your current age; drag one to change its timing.",
        image: "lifeGoals",
      },
      {
        id: "breakdown",
        title: "Break goals down, level by level",
        body: "Split a yearly goal into quarterly goals, then into monthly and weekly tasks. Child goals inherit their parent, and finishing weekly work updates progress up the chain.",
        image: "splitGoal",
      },
      {
        id: "schedule",
        title: "Schedule: plan focus with time blocks",
        body: "Drag tasks onto the day, week or month timeline to create time blocks, and drag an edge to resize one. Recurring tasks can hide their duplicate instances so only the one you are working on stays visible.",
        image: "schedule",
      },
      {
        id: "review",
        title: "Review: see effort and progress",
        body: "Daily, weekly, monthly and yearly reviews compute completed tasks, status breakdowns and daily trends automatically. Suggestions combine open tasks with this week's goals so tomorrow starts with a clear priority.",
        image: "statistics",
      },
      {
        id: "lists",
        title: "Lists, tags and quick actions",
        body: "Lists organise your tasks: name a list, pick an icon and attach tags, and its tasks inherit those tags. Right-click a task or list for quick status changes, date changes, copy, move and delete. Deleted items wait in the trash, ready to restore.",
        image: "lists",
      },
    ],
    basicsTitle: "Last step: a few basics",
    basicsBody: "Choose where task data lives, enter your birthday (used to lay out life goals by age), and decide whether Plan to Day opens automatically when Obsidian starts. All of it stays editable in the plugin settings.",
    folderDescription: "Folder inside your vault that stores the task data. Changing it migrates the data immediately.",
    birthdayDescription: "Used to lay out life goals by age in the plan view. You can leave it empty.",
    autoOpenDescription: "Open the Plan to Day view automatically after Obsidian starts.",
    settingsHint: "All of these stay editable later in the plugin settings.",
  },
  es: {
    steps: [
      {
        id: "welcome",
        title: "Bienvenido a Plan to Day",
        body: "Plan to Day reúne tareas, planes, agenda y revisiones en un espacio de trabajo local: tus tareas se guardan como Markdown en tu bóveda, funcionan sin conexión y no dependen de ningún servicio en la nube. Este recorrido de dos minutos repasa las funciones principales.",
        image: "myDay",
      },
      {
        id: "my-day",
        title: "Mi día: por dónde empezar",
        body: "Las tareas sin hora esperan en Mi día. Con el botón + puedes añadirlas desde las listas, los objetivos semanales o el panel de sugerencias, y luego ordenarlas en la línea de tiempo por horas.",
        image: "addTasks",
      },
      {
        id: "plans",
        title: "Planes: de los objetivos de vida a cada semana",
        body: "La vista de planes se despliega por capas: objetivos de vida, años, trimestres, meses y semanas. Los objetivos de vida se ordenan según tu edad actual; arrastra uno para cambiar su fecha.",
        image: "lifeGoals",
      },
      {
        id: "breakdown",
        title: "Divide los objetivos, nivel a nivel",
        body: "Divide un objetivo anual en objetivos trimestrales y, después, en tareas mensuales y semanales. Los objetivos hijos heredan a su padre y, al completar el trabajo semanal, el progreso sube por la cadena.",
        image: "splitGoal",
      },
      {
        id: "schedule",
        title: "Agenda: planifica con bloques de tiempo",
        body: "Arrastra tareas a la línea de tiempo diaria, semanal o mensual para crear bloques de tiempo, y arrastra un borde para ajustar su duración. Las tareas recurrentes pueden ocultar sus instancias duplicadas y dejar solo la que estás trabajando.",
        image: "schedule",
      },
      {
        id: "review",
        title: "Revisión: mira el esfuerzo y el avance",
        body: "Las revisiones diaria, semanal, mensual y anual calculan tareas completadas, distribución por estado y tendencias diarias. Las sugerencias combinan las tareas pendientes con los objetivos de la semana para que mañana empiece con una prioridad clara.",
        image: "statistics",
      },
      {
        id: "lists",
        title: "Listas, etiquetas y acciones rápidas",
        body: "Las listas organizan tus tareas: ponles nombre, icono y etiquetas, y sus tareas heredan esas etiquetas. Haz clic derecho en una tarea o lista para cambiar su estado o fecha, copiar, mover o eliminar. Lo eliminado espera en la papelera, listo para restaurar.",
        image: "lists",
      },
    ],
    basicsTitle: "Último paso: unos ajustes básicos",
    basicsBody: "Elige dónde viven los datos de tus tareas, indica tu cumpleaños (se usa para ordenar los objetivos de vida por edad) y decide si Plan to Day se abre al iniciar Obsidian. Todo esto se puede cambiar en los ajustes del complemento.",
    folderDescription: "Carpeta de la bóveda donde se guardan los datos de las tareas. Al cambiarla, los datos se migran de inmediato.",
    birthdayDescription: "Se usa para ordenar los objetivos de vida por edad. Puedes dejarlo vacío.",
    autoOpenDescription: "Abrir la vista de Plan to Day automáticamente al iniciar Obsidian.",
    settingsHint: "Todos estos ajustes se pueden modificar más tarde en los ajustes del complemento.",
  },
  ja: {
    steps: [
      {
        id: "welcome",
        title: "Plan to Day へようこそ",
        body: "Plan to Day はタスク・計画・スケジュール・振り返りをひとつのローカル優先のワークスペースにまとめます。タスクは Vault 内に Markdown で保存され、オフラインでも使え、クラウドサービスに依存しません。2 分ほどで主な機能を案内します。",
        image: "myDay",
      },
      {
        id: "my-day",
        title: "今日の予定：まず何をするか",
        body: "時間を決めていないタスクは「今日の予定」に待機します。+ ボタンからリスト・週目標・おすすめパネルのタスクを追加し、時間軸に並べられます。",
        image: "addTasks",
      },
      {
        id: "plans",
        title: "計画：人生の目標から毎週のタスクへ",
        body: "計画ビューは「人生の目標 → 年 → 四半期 → 月 → 週」の階層で展開します。人生の目標は現在の年齢に沿って並び、ドラッグすると時期を変更できます。",
        image: "lifeGoals",
      },
      {
        id: "breakdown",
        title: "目標を段階的に分解する",
        body: "年間目標を四半期目標に、さらに月次・週次のタスクに分解します。子目標は親の所属を引き継ぎ、週次の作業が完了すると上位の進捗も更新されます。",
        image: "splitGoal",
      },
      {
        id: "schedule",
        title: "スケジュール：時間ブロックで集中時間を確保",
        body: "日・週・月の時間軸にタスクをドラッグして時間ブロックを作成し、端をドラッグして長さを調整します。繰り返しタスクは重複するインスタンスを隠し、作業中の 1 件だけを残せます。",
        image: "schedule",
      },
      {
        id: "review",
        title: "振り返り：取り組みと達成を見る",
        body: "日・週・月・年の振り返りが、完了数・ステータス別の内訳・日ごとの推移を自動で集計します。タスクのおすすめは未完了のタスクと今週の目標を組み合わせ、明日の優先順位を決めやすくします。",
        image: "statistics",
      },
      {
        id: "lists",
        title: "リスト・タグ・右クリック操作",
        body: "リストでタスクを整理し、リストに名前・アイコン・タグを設定すると、その中のタスクにタグが引き継がれます。タスクやリストを右クリックすると、状態・日付の変更、コピー、移動、削除をすばやく行えます。削除したデータはゴミ箱に残り、いつでも復元できます。",
        image: "lists",
      },
    ],
    basicsTitle: "最後に、基本設定を済ませましょう",
    basicsBody: "タスクデータの保存場所を選び、誕生日（人生の目標を年齢順に並べるために使います）を入力し、Obsidian の起動時に Plan to Day を自動で開くかを決めます。これらの設定はプラグイン設定でいつでも変更できます。",
    folderDescription: "Vault 内でタスクデータを保存するフォルダーです。変更するとデータはすぐに移動します。",
    birthdayDescription: "計画ビューで人生の目標を年齢順に並べるために使います。空欄でも構いません。",
    autoOpenDescription: "Obsidian の起動時に Plan to Day のメインビューを自動で開きます。",
    settingsHint: "これらの設定はプラグイン設定でいつでも変更できます。",
  },
  fr: {
    steps: [
      {
        id: "welcome",
        title: "Bienvenue dans Plan to Day",
        body: "Plan to Day réunit tâches, plans, agenda et bilans dans un espace de travail local : vos tâches sont enregistrées en Markdown dans votre coffre, fonctionnent hors ligne et ne dépendent d'aucun service cloud. Cette visite de deux minutes présente les fonctions principales.",
        image: "myDay",
      },
      {
        id: "my-day",
        title: "Ma journée : par quoi commencer",
        body: "Les tâches sans horaire attendent dans Ma journée. Le bouton + permet d'ajouter des tâches depuis les listes, les objectifs hebdomadaires ou le panneau de suggestions, puis de les placer sur la chronologie horaire.",
        image: "addTasks",
      },
      {
        id: "plans",
        title: "Plans : des objectifs de vie à chaque semaine",
        body: "La vue des plans se déploie par niveaux : objectifs de vie, années, trimestres, mois et semaines. Les objectifs de vie sont disposés selon votre âge actuel ; faites glisser l'un d'eux pour changer sa période.",
        image: "lifeGoals",
      },
      {
        id: "breakdown",
        title: "Décomposer les objectifs, niveau par niveau",
        body: "Divisez un objectif annuel en objectifs trimestriels, puis en tâches mensuelles et hebdomadaires. Les objectifs enfants héritent de leur parent et terminer le travail hebdomadaire met à jour la progression jusqu'en haut.",
        image: "splitGoal",
      },
      {
        id: "schedule",
        title: "Agenda : réserver du temps avec des blocs",
        body: "Faites glisser des tâches sur la chronologie du jour, de la semaine ou du mois pour créer des blocs de temps, et tirez un bord pour ajuster leur durée. Les tâches récurrentes peuvent masquer leurs instances en double et ne garder que celle en cours.",
        image: "schedule",
      },
      {
        id: "review",
        title: "Bilan : voir l'effort et l'avancement",
        body: "Les bilans quotidien, hebdomadaire, mensuel et annuel calculent automatiquement les tâches terminées, la répartition par statut et les tendances quotidiennes. Les suggestions croisent les tâches ouvertes et les objectifs de la semaine pour donner une priorité claire à demain.",
        image: "statistics",
      },
      {
        id: "lists",
        title: "Listes, étiquettes et actions rapides",
        body: "Les listes organisent vos tâches : nommez une liste, choisissez une icône et ajoutez des étiquettes, que ses tâches héritent. Un clic droit sur une tâche ou une liste permet de changer son état ou sa date, de la copier, de la déplacer ou de la supprimer. Les éléments supprimés restent dans la corbeille, prêts à être restaurés.",
        image: "lists",
      },
    ],
    basicsTitle: "Dernière étape : quelques réglages de base",
    basicsBody: "Choisissez où vivent les données des tâches, indiquez votre anniversaire (il sert à disposer les objectifs de vie par âge) et décidez si Plan to Day s'ouvre au démarrage d'Obsidian. Tout reste modifiable dans les réglages du plugin.",
    folderDescription: "Dossier du coffre où sont stockées les données des tâches. Le changer migre immédiatement les données.",
    birthdayDescription: "Sert à disposer les objectifs de vie par âge dans la vue des plans. Vous pouvez laisser vide.",
    autoOpenDescription: "Ouvrir automatiquement la vue Plan to Day au démarrage d'Obsidian.",
    settingsHint: "Tous ces réglages restent modifiables dans les réglages du plugin.",
  },
};

export function getOnboardingContent(language: TodoLanguage): OnboardingStrings {
  return CONTENT[language];
}
