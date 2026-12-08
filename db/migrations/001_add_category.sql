-- 为已存在的 todo_app 库补充 category 列与索引（幂等，可重复执行）
USE todo_app;

SET @has_column = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'todo_app' AND TABLE_NAME = 'todos' AND COLUMN_NAME = 'category'
);
SET @add_column = IF(
  @has_column = 0,
  'ALTER TABLE todos ADD COLUMN category VARCHAR(30) NOT NULL DEFAULT '''' COMMENT ''类别或自定义标签'' AFTER notes',
  'SELECT ''category 列已存在'' AS info'
);
PREPARE stmt FROM @add_column;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_index = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = 'todo_app' AND TABLE_NAME = 'todos' AND INDEX_NAME = 'idx_todos_category'
);
SET @add_index = IF(
  @has_index = 0,
  'ALTER TABLE todos ADD KEY idx_todos_category (category)',
  'SELECT ''idx_todos_category 索引已存在'' AS info'
);
PREPARE stmt2 FROM @add_index;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;
