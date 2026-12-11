# Todo Board

[简体中文](./README.zh-CN.md)

[![Download todo-board.html](https://img.shields.io/badge/download-todo--board.html-blue?style=for-the-badge)](https://github.com/yt253284494/h5-todo-board/releases/latest/download/todo-board.html)

**A work todo list you open only while at work — one file, offline, and entirely yours.**

Todo Board is a lightweight personal task manager built for people stuck behind a corporate intranet. There is no server, no account, and no network call. Everything lives in a single HTML file that runs straight from your local disk, and all of your data stays in your own browser.

## Why it exists

Three small frustrations led to it:

- **The tools you want are blocked.** SaaS todo apps need a login and a public network. On a locked-down office network, they are simply out of reach.
- **Work should stay at work.** A single file you open at the start of the day and close when you leave — no cloud sync following you home.
- **Setup should be trivial.** No installers, no dependencies, no IT ticket. Copy one file and double-click it.

## What it is

One web page with everything baked in. No installation, no internet, nothing to sign up for. You can drop `todo-board.html` onto a USB stick, open it on any machine, and it just works. Your tasks are saved locally in the browser and never leave the device.

## Features

- **Projects and todos** — create, edit, and organize work into projects; drag to reorder them.
- **Tags** — pick from built-in tags or add your own, each with a color you choose. Custom tags are remembered between sessions.
- **Priorities** — four levels shown as simple signal bars, so urgency reads at a glance.
- **Time-aware planning** — planned start and end dates, plus a recorded completion time for finished tasks.
- **Periodic statistics** — switch between weekly and monthly views, flip through any week or month, and jump back to today.
- **Calendar and Gantt chart** — see tasks laid out on a monthly calendar or as a timeline.
- **Recycle bin** — deleted items go to a bin first, so a stray click is not permanent.
- **Backup and restore** — export everything to a JSON file and import it back, with clear, field-level error messages if a file is malformed.
- **Dark mode** — a high-contrast theme for late sessions.
- **Bilingual UI** — switch between Chinese and English from the top-right corner; your choice is remembered, while the project, todo, and tag names you wrote stay untouched.
- **Built-in guide** — a short in-app walkthrough, so you never need to hunt for documentation.
- **Fully responsive** — works on a phone as well as a desktop, including touch-and-drag sorting.

## A quick visual tour

The screenshots below use sample data so you can see what each screen looks like before opening the file. They show the Chinese interface; click **EN** in the top-right corner to see the same screens in English.

**Overview** — This is where you start. Switch between weeks and months at the top, flip to any period, and click the completed / remaining counts to see the tasks behind them. Each card is a project.

![Overview: project cards and completed / remaining counts](docs/images/overview.png)

**Period details** — Clicking a count opens the actual tasks for that period, grouped by project. Inside each project, switch between priority and tag aggregation (priority by default). Each entry can be edited on the spot.

![Period tasks grouped by project and priority](docs/images/period-detail.png)

**Stats** — See completions day by day for the month, along with tag and priority breakdowns. Click a day on the calendar to read what was finished then.

![Completion stats: tags, priority, and calendar](docs/images/stats.png)

**Gantt** — Tasks sit on a timeline grouped by project. Each bar runs from planned start to planned end, or stops at the completion time for finished work.

![Gantt chart: task timeline grouped by project](docs/images/gantt.png)

**Dark mode** — One click in the top-right corner turns every screen dark.

![Overview in dark mode](docs/images/dark-overview.png)

**On a phone** — The same file works in a mobile browser. The layout tightens up, the period switch stays readable, and cards still support touch-and-drag sorting.

![Overview on a phone](docs/images/mobile-overview.png)

## The four views

The top bar has four tabs, each doing one job:

| View | What it is for |
| --- | --- |
| **Overview** | Your projects at a glance, plus completed / remaining counts for the selected period. |
| **Stats** | A monthly calendar and completion trend chart. |
| **Gantt** | Tasks plotted on a timeline, grouped consistently with the rest of the app. |
| **Recycle bin** | Recover or permanently delete what you removed. |

## How labels stay readable

Projects, tags, and priorities used to be distinguished by color alone, which made crowded screens hard to parse. Now each dimension has its own shape, and color is only used *within* a dimension:

- **Priority** — a small bar gauge (three filled bars for urgent, down to none for low).
- **Tag** — a colored dot inside a pill.
- **Project** — a solid square with its first letter.

Different shapes tell you which kind of label you are looking at; colors tell you which item within that kind.

## How the numbers are counted

The completed and remaining figures on the overview follow one consistent timeline: finished tasks are counted by their **completion time**, unfinished ones by their **planned end date**, and both fall into the same selected week or month. That keeps the two numbers from drifting into different periods. Project cards use the same period, and the completed list inside a project can be grouped on its own schedule without disturbing the overview.

By default, the completed list shows the most recent three months, with a button to load older batches.

## Your data, your machine

Everything is stored locally in [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) in your browser — no account, no cloud, no telemetry. Exports are plain JSON you can read, copy, and archive yourself. Imports merge into what you already have rather than wiping it, and the app reports exactly which field is wrong if a file does not validate.

## Getting started

**Just use it:** open `dist-single/todo-board.html` in a modern browser. That is the whole setup.

**To build it yourself:**

```bash
pnpm install
pnpm build          # regular build into dist/
pnpm build:single   # single self-contained file into dist-single/
```

The single-file build inlines all JavaScript and CSS, so the resulting `todo-board.html` has no external dependencies and can be opened offline.

## Compatibility

**To run the app** — any modern browser. The build targets Chrome 100 (and Chromium-based browsers such as Edge), with CSS downleveled for that baseline. It also works in current Firefox and Safari. Because data lives in IndexedDB, private/incognito windows may not keep your tasks between sessions.

**To build from source** — Node.js `^20.19.0 || >=22.12.0` (required by Vite 8 and declared via `engines.node` in `package.json`) and pnpm `>=12`. The single file itself has no runtime dependencies once built.

## Tech stack

Vue 3 (Composition API) · Vite · Tailwind CSS 4 · IndexedDB · pnpm

There is no backend and no runtime service. The state layer is a small hand-written reactive store built on Vue's own `ref` and `computed`.

## Who it is for

Anyone who needs a dependable work list on a network that blocks the usual tools, wants their tasks to disappear when the workday ends, and would rather own a single file than rent an account in the cloud.
