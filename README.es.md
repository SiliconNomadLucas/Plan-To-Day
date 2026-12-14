[简体中文](README.zh-CN.md) / [繁體中文](README.zh-TW.md) / [English](README.md) / [Español](README.es.md) / [日本語](README.ja.md) / [Français](README.fr.md)

<h1 align="center">Plan to Day</h1>

<p align="center">
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/releases"><img src="https://img.shields.io/github/v/release/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Release"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/blob/main/LICENSE"><img src="https://img.shields.io/github/license/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="License"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/stargazers"><img src="https://img.shields.io/github/stars/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Stars"></a>
</p>

<p align="center">
  <strong>Un planificador de tareas y objetivos que prioriza lo local para Obsidian</strong><br />
  <em>Convierte los objetivos a largo plazo en planes anuales, trimestrales, mensuales y semanales, y después transforma los objetivos de esta semana en las tareas de hoy.</em>
</p>

## Descripción general

Plan to Day mantiene la planificación y la ejecución en un mismo lugar. Describes los objetivos de vida que quieres alcanzar a distintas edades, los divides en objetivos anuales, trimestrales y mensuales, y por último en las tareas de una semana normal. Cuando empieza la semana, las tareas importantes se trasladan a **Mi día**, donde puedes programarlas por horas, revisarlas en una línea de tiempo y marcarlas una a una.

El plugin se ejecuta por completo dentro de tu bóveda. Las tareas, las listas, las etiquetas, los grupos y las copias de seguridad se guardan como archivos locales, y las sugerencias de tareas de Mi día se generan con reglas integradas, no con un servicio de IA remoto. No requiere cuenta, clave de API ni conexión de red.

## Funciones

### De los objetivos de vida a las tareas semanales

Todas las vistas de planificación comparten una misma jerarquía: objetivo de vida → objetivo anual → objetivo trimestral → objetivo mensual → tarea semanal. Cada nivel se puede editar por separado, y las relaciones se conservan cuando un objetivo se mueve.

<p align="center"><img src="docs/images/readme/en/plan-life-goals-by-age.png" alt="Objetivos de vida definidos para cada rango de edad" width="424"></p>

En la vista de Plan de vida defines un objetivo de vida para cada rango de edad. Esos objetivos de vida son el punto de partida del plan anual y se pueden arrastrar directamente sobre un año.

<p align="center"><img src="docs/images/readme/en/plan-year-list-quarter-goals.png" alt="Vista anual en modo de lista" width="424"></p>

La vista anual alterna entre un diseño de tarjetas y uno de lista. En el modo de lista, cada fila corresponde a un trimestre, así que el año entero se puede revisar de un vistazo.

<p align="center"><img src="docs/images/readme/en/plan-year-split-goal-into-quarters.png" alt="Dividir un objetivo anual en objetivos trimestrales" width="424"></p>

Un objetivo anual se puede dividir en objetivos trimestrales sin volver a escribirlo. Los objetivos trimestrales heredan el objetivo superior y el progreso se acumula hasta el año.

<p align="center"><img src="docs/images/readme/en/plan-year-drag-life-goal.png" alt="Arrastrar un objetivo de vida para crear un objetivo anual" width="424"></p>

Arrastrar un objetivo de vida sobre un año crea un objetivo anual o, si ya existe, vincula el año con ese objetivo.

<p align="center"><img src="docs/images/readme/en/plan-month-list-weekly-tasks.png" alt="Vista mensual en modo de lista" width="424"></p>

La vista mensual funciona del mismo modo: el modo de lista muestra cada semana del mes y las tareas planificadas para ella.

<p align="center"><img src="docs/images/readme/en/plan-month-split-goal-into-weeks.png" alt="Dividir un objetivo mensual en tareas semanales" width="424"></p>

Un objetivo mensual se puede dividir en tareas semanales. Esas tareas se convierten en las candidatas que Mi día sugiere al comenzar la semana.

<p align="center"><img src="docs/images/readme/en/plan-month-drag-quarter-goal.png" alt="Arrastrar un objetivo trimestral para crear un objetivo mensual" width="424"></p>

Arrastrar un objetivo trimestral sobre un mes crea o vincula el objetivo mensual de ese mes, de modo que la cadena desde el objetivo de vida hasta la semana permanece conectada.

### Mi día

Mi día es la superficie de trabajo para hoy. Muestra las tareas programadas para el día actual y te permite añadir más sin salir de la vista.

<p align="center"><img src="docs/images/readme/en/my-day-hourly-tasks.png" alt="Mi día con tareas en franjas horarias" width="424"></p>

Las tareas se agrupan por hora, de modo que el día se lee como una agenda y no como una lista sin ordenar. Las tareas pendientes se pueden posponer, reprogramar o completar en el mismo lugar.

<p align="center"><img src="docs/images/readme/en/my-day-add-weekly-tasks.png" alt="Añadir tareas semanales a Mi día" width="424"></p>

El botón de sugerencias propone tareas a partir de los objetivos de esta semana, según el trabajo pendiente y las reglas locales. Las sugerencias son una vista previa: no se crea nada hasta que las añades, y cada sugerencia añadida se convierte en una tarea normal vinculada a su objetivo semanal.

### Agenda

La vista de agenda muestra las tareas en una línea de tiempo para un solo día, la semana actual o el mes actual.

<p align="center"><img src="docs/images/readme/en/schedule-day-timeline.png" alt="Línea de tiempo del día" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-week-timeline.png" alt="Línea de tiempo de la semana" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-month-timeline.png" alt="Línea de tiempo del mes" width="424"></p>

Los bloques de tiempo se pueden arrastrar a otra hora o estirar para cambiar su duración. Ambas acciones actualizan la hora de la tarea en lugar de crear una copia.

<p align="center"><img src="docs/images/readme/en/schedule-drag-time-blocks.png" alt="Arrastrar un bloque de tiempo para reprogramarlo" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-resize-time-blocks.png" alt="Estirar un bloque de tiempo para cambiar su duración" width="424"></p>

Cuando una tarea recurrente llena la línea de tiempo con duplicados, un ajuste permite ocultar las repeticiones para que la agenda siga siendo legible.

<p align="center"><img src="docs/images/readme/en/schedule-hide-duplicate-tasks.png" alt="Ocultar las tareas recurrentes duplicadas" width="424"></p>

### Estadísticas

Las revisiones están disponibles para un día, una semana, un mes y un año. Cada vista combina recuentos de tareas completadas, tendencias y distribución de etiquetas.

<p align="center"><img src="docs/images/readme/en/statistics-day.png" alt="Estadísticas diarias" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-week.png" alt="Estadísticas semanales" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-month.png" alt="Estadísticas mensuales" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-year.png" alt="Estadísticas anuales" width="424"></p>

Los mismos datos se pueden leer como mapa de calor, gráfico de líneas o desglose por etiqueta, lo que facilita comprobar si la semana se ajustó al plan.

### Listas y etiquetas

Las tareas se organizan en listas personalizadas. Una lista se puede renombrar, recibir un icono y etiquetar; las tareas creadas dentro de ella heredan esas etiquetas automáticamente.

<p align="center"><img src="docs/images/readme/en/custom-list-edit-name-icon-tags.png" alt="Editar el nombre, el icono y las etiquetas de una lista" width="424"></p>

<p align="center"><img src="docs/images/readme/en/custom-list-inherit-tags.png" alt="Las tareas heredan las etiquetas de la lista" width="424"></p>

Las etiquetas también se pueden editar en la propia tarea, así que una misma tarea puede pertenecer a la vez a un proyecto, un contexto y una prioridad.

<p align="center"><img src="docs/images/readme/en/tags-edit-task-tags.png" alt="Editar las etiquetas de una tarea" width="424"></p>

### Acciones rápidas y papelera

Al hacer clic derecho en una tarea se abren las acciones más frecuentes: programarla, cambiar su prioridad, duplicarla, moverla o completarla sin abrirla.

<p align="center"><img src="docs/images/readme/en/context-menu-quick-actions.png" alt="Menú contextual con acciones rápidas" width="424"></p>

Las tareas eliminadas pasan primero a la papelera. Se pueden restaurar o eliminar de forma definitiva cuando ya no se necesitan.

<p align="center"><img src="docs/images/readme/en/trash-restore-or-delete-tasks.png" alt="Papelera para restaurar o eliminar tareas de forma definitiva" width="424"></p>

## Instalación

Instala **Plan to Day** desde el directorio de plugins de la comunidad de Obsidian cuando esté disponible allí, o instálalo manualmente:

1. Descarga `main.js`, `manifest.json` y `styles.css` desde un release de GitHub cuya etiqueta coincida exactamente con la versión indicada en `manifest.json` (sin el prefijo `v`).
2. Coloca los tres archivos en la carpeta `.obsidian/plugins/plan-to-day/` de tu bóveda.
3. Activa **Plan to Day** en los plugins de la comunidad.

Si el plugin se instaló antes como `obsidian-todo`, desactiva el plugin antiguo antes de activar Plan to Day. En el primer inicio, el nuevo plugin copia los ajustes del anterior solo si aún no tiene ajustes propios; nunca elimina los archivos del plugin antiguo. Comprueba tus tareas y ajustes antes de quitar la carpeta del plugin antiguo.

## Primeros pasos

El primer inicio muestra una guía breve. Después, el plugin crea su carpeta de datos, de forma predeterminada `todo/` dentro de la bóveda. La carpeta se puede cambiar en los ajustes y, cuando se cambia, los datos se migran de inmediato.

Una configuración típica es la siguiente:

1. Abre **Mis planes** y define algunos objetivos de vida con sus rangos de edad.
2. Añade objetivos anuales al año actual y divídelos en trimestres y meses según sea necesario.
3. Abre **Mi día** cada mañana y añade las tareas sugeridas a partir de los objetivos de esta semana.
4. Usa **Agenda** para situar el trabajo del día en la línea de tiempo, y **Estadísticas** al final de la semana para revisarlo.

La interfaz se adapta al escritorio y al móvil. En el móvil, los detalles de las tareas y los objetivos se abren en una barra lateral en lugar de en una ventana independiente.

## Privacidad y datos

Todo se guarda de forma local en la bóveda. Las copias de seguridad se conservan hasta 30 días y permanecen en la misma carpeta que los datos. El plugin no requiere cuenta, clave de API ni conexión de red; las recomendaciones de Mi día son reglas locales.

Las tareas, listas, etiquetas, grupos y series recurrentes se guardan como notas Markdown en la carpeta de datos. Cada tarea tiene su propia nota: las propiedades YAML guardan la programación, el estado y las relaciones; el cuerpo conserva notas Markdown editables. Los demás tipos también tienen una nota por registro. La búsqueda de Obsidian y los agentes pueden leer estos archivos directamente. El plugin sincroniza los cambios externos y conserva la versión del disco si hay un conflicto de escritura. Los nombres combinan un título breve y un ID estable; cambiar el título o mover una nota no cambia su ID. Al actualizar campos administrados, el plugin conserva las propiedades desconocidas y el cuerpo. Las preferencias siguen en el almacenamiento estándar de Obsidian. Los antiguos archivos JSON se dejan intactos y no se leen ni convierten. Las copias de seguridad de tareas se guardan en `backups/` durante un máximo de 30 días.

## Compatibilidad

- Versión mínima de Obsidian: **1.7.2**.
- Escritorio y móvil; interfaz en chino simplificado, chino tradicional, inglés, español, japonés y francés; temas claro y oscuro.
- Algunas interacciones complejas en móvil aún deben probarse en un dispositivo físico; todavía no hay una suite automatizada de pruebas de interfaz de extremo a extremo.

## Compilar desde el código fuente

```bash
npm install
npm run release:check
```

`npm run release:check` ejecuta la compilación de TypeScript, la compilación de producción, las pruebas, el lint de envío y la validación de los metadatos de la versión. La compilación genera `main.js` en la raíz del repositorio. Usa `npm run dev` para compilar en modo de vigilancia.

Estructura del código fuente: `src/models/` para los modelos de datos, `src/services/` para la persistencia y las operaciones de dominio, `src/views/` para las vistas, `src/ui/` para los diálogos, `src/utils/` para las utilidades y `src/i18n/` para las traducciones de la interfaz.

## Créditos

- Interfaz en español: [@jabreto](https://github.com/jabreto) en [#2](https://github.com/SiliconNomadLucas/Plan-To-Day/pull/2). Gracias por el minucioso trabajo de localización.
- Gracias a todas las personas que informaron de errores y sugirieron funciones a través de los [issues](https://github.com/SiliconNomadLucas/Plan-To-Day/issues).

## Licencia

[MIT](LICENSE). Mantenido por [SiliconNomadLucas](https://github.com/SiliconNomadLucas).
