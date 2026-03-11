const mysql = require('mysql2/promise');

let pool;

async function getPool() {
  if (pool) {
    return pool;
  }

  pool = mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'duy',
    password: process.env.MYSQL_PASSWORD || '123',
    database: process.env.MYSQL_DB || 'NNPTUD-C4',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  await initSchema(pool);
  return pool;
}

async function initSchema(conn) {
  await conn.execute(`
    CREATE TABLE IF NOT EXISTS roles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      is_deleted BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      full_name VARCHAR(255) DEFAULT '',
      avatar_url TEXT DEFAULT 'https://i.sstatic.net/l60Hf.png',
      status BOOLEAN DEFAULT FALSE,
      role_id INT NOT NULL,
      login_count INT DEFAULT 0,
      is_deleted BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
    )
  `);
}

module.exports = {
  getPool
};
