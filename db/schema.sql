-- Todo Board · MySQL 8 / InnoDB schema
CREATE DATABASE IF NOT EXISTS todo_app
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE todo_app;

CREATE TABLE IF NOT EXISTS projects (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '项目 ID',
  name        VARCHAR(100)    NOT NULL                COMMENT '项目名称',
  description VARCHAR(255)    NOT NULL DEFAULT ''     COMMENT '项目描述',
  color_key   VARCHAR(20)     NOT NULL DEFAULT 'blue' COMMENT '配色标识，由前端映射为 Tailwind 类',
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_projects_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='项目表';

CREATE TABLE IF NOT EXISTS todos (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '待办 ID',
  project_id   BIGINT UNSIGNED NOT NULL                COMMENT '所属项目 ID',
  title        VARCHAR(200)    NOT NULL                COMMENT '待办标题',
  notes        VARCHAR(500)    NOT NULL DEFAULT ''     COMMENT '备注',
  category     VARCHAR(30)     NOT NULL DEFAULT ''     COMMENT '类别或自定义标签',
  is_done      TINYINT(1)      NOT NULL DEFAULT 0      COMMENT '是否完成：0 否 / 1 是',
  completed_at DATETIME        DEFAULT NULL            COMMENT '完成时间，未完成时为 NULL',
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_todos_project (project_id),
  KEY idx_todos_completed_at (completed_at),
  KEY idx_todos_category (category),
  CONSTRAINT fk_todos_projects FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='待办表';
