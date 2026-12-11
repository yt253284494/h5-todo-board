# 更新日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。完整提交历史见 [GitHub](https://github.com/yt253284494/h5-todo-board/commits/main)。

## v1.1.1 (2026-12-11)

### 新功能

- **中英文界面切换**：右上角一键切换语言，选择会记在本地，下次打开保持上次的设置。预设标签、优先级、颜色名、日期与各类提示都会跟着切换；你自己创建的项目、待办和标签名称不会被改动。

### 改进

- **英文排版适配**：修复了「回到当前」按钮在英文下被挤成两行、统计日历格子里的标签仍显示中文的问题；桌面和手机端逐页检查，没有横向溢出。
- **提示信息本地化**：表单校验、导入错误和操作反馈同步支持中英文。

### 工程

- 代码全量迁移到 TypeScript，开启严格模式，消除了全部隐式 `any` 与空值错误。
- 固化测试体系，并新增英文态界面溢出专项检查。
- 声明 Node.js 与 pnpm 的版本要求，修复构建配置的类型错误。

## v1.1.0 (2026-12-10)

### 新功能

- **周期明细可下钻**：总览页的「完成待办 / 剩余待办」数字现在可以点击，弹出当前周期内按项目分组的待办明细，可直接编辑其中一条。项目内支持在「优先级 / 标签」之间切换聚合方式，默认按优先级。
- **项目详情两级分组**：项目详情里的待办先按时间（周 / 月）分组，再在每个时间组内按标签（默认）或优先级细分。优先级用信号格、标签用圆点标记，层级关系一目了然。

### 改进

- **导入更干净**：导入备份时自动跳过已删除的项目与待办（包括所属项目已删除的待办），预览数量只统计实际会导入的记录。
- **界面文案精简**：统一将「类别」改称「标签」；移除各页面重复副标题和回收站刷新按钮；项目卡片徽标放大，并在剩余数后补回「剩余」标签，避免与「已完成」混淆。
- **文档更直观**：中英文 README 新增 6 张功能截图与上手说明，并补充了浏览器兼容性说明。

### 工程

- 迁移到 pnpm 12，清理失效的 `.npmrc` 与 `pnpm-workspace.yaml`，补齐 `lightningcss` 依赖声明。

## v1.0.0 (2026-12-09)

首个公开版本，提供单文件离线待办看板：项目与待办管理、优先级与标签、时间规划、周/月统计、甘特图、回收站、导入导出、暗黑模式与手机端适配。

<!-- 英文说明见下方 / English notes below -->

## v1.1.1 (2026-12-11) — English

### New features

- **Bilingual interface**: Switch between Chinese and English from the top-right corner. Your choice is remembered locally, so it stays put the next time you open the file. Built-in tag names, priorities, color labels, dates, and prompts follow the selected language; projects, todos, and tags you created yourself are never rewritten.

### Improvements

- **English layout polish**: Fixed the "Back to current" button wrapping onto two lines and Chinese tag names lingering in the stats calendar. Every screen was checked on desktop and mobile with no horizontal overflow.
- **Localized messages**: Form validation, import errors, and action feedback now support both languages.

### Maintenance

- Migrated the codebase to TypeScript with strict mode enabled, eliminating all implicit `any` and null-safety errors.
- Consolidated the test suite and added a dedicated check for English-mode layout overflow.
- Declared Node.js and pnpm version requirements and fixed type errors in the build configuration.

## v1.1.0 (2026-12-10) — English

### New features

- **Drill down into period counts**: The "Completed / Remaining" numbers on the overview are now clickable and open the current period's todos grouped by project, with inline editing. Inside each project, toggle aggregation between priority (default) and tag.
- **Two-level grouping in project details**: Todos are first grouped by time (week/month), then split by tag (default) or priority within each group. Signal bars mark priority, dots mark tags, so the hierarchy is easy to read.

### Improvements

- **Cleaner imports**: Backups now skip deleted projects and todos (including todos whose project was deleted); the preview counts only what will actually be imported.
- **Tighter UI copy**: "Category" is now consistently called "tag"; redundant subtitles and the recycle bin refresh button were removed; project card badges are larger and the remaining count is labeled "remaining" to avoid confusion with "completed".
- **Clearer docs**: Both READMEs gained six annotated screenshots and a compatibility section.

### Maintenance

- Migrated to pnpm 12, removed obsolete `.npmrc` and `pnpm-workspace.yaml`, and declared the missing `lightningcss` dependency.
