# 更新日志

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。完整提交历史见 [GitHub](https://github.com/yt253284494/h5-todo-board/commits/main)。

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
