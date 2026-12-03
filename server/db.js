import mysql from 'mysql2/promise'

// 连接池：唯一数据库入口，环境变量可覆盖 Docker Compose 默认值
export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'todo_user',
  password: process.env.DB_PASSWORD || 'todo_pass',
  database: process.env.DB_NAME || 'todo_app',
  connectionLimit: 10,
  waitForConnections: true,
  namedPlaceholders: true,
  dateStrings: true,
  charset: 'utf8mb4',
  // 本地回环连接、无 TLS；MySQL 8 默认 caching_sha2_password 需要该选项
  allowPublicKeyRetrieval: true
})
