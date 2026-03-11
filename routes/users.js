var express = require('express');
var router = express.Router();
let mysql = require('../utils/mysql');

router.get('/', async function (req, res, next) {
  try {
    let pool = await mysql.getPool();
    let [users] = await pool.execute(`
      SELECT
        u.id,
        u.username,
        u.password,
        u.email,
        u.full_name AS fullName,
        u.avatar_url AS avatarUrl,
        u.status,
        u.login_count AS loginCount,
        u.created_at AS createdAt,
        u.updated_at AS updatedAt,
        r.id AS roleId,
        r.name AS roleName,
        r.description AS roleDescription
      FROM users u
      JOIN roles r ON r.id = u.role_id AND r.is_deleted = FALSE
      WHERE u.is_deleted = FALSE
      ORDER BY u.id DESC
    `);
    res.send(users);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

router.post('/enable', async function (req, res, next) {
  try {
    let email = req.body.email;
    let username = req.body.username;
    let pool = await mysql.getPool();
    let [result] = await pool.execute(
      `
        UPDATE users
        SET status = TRUE
        WHERE email = ? AND username = ? AND is_deleted = FALSE
      `,
      [email, username]
    );
    if (!result.affectedRows) {
      return res.status(404).send({
        message: "USER NOT FOUND"
      });
    }
    let [users] = await pool.execute(
      `
        SELECT
          id,
          username,
          password,
          email,
          full_name AS fullName,
          avatar_url AS avatarUrl,
          status,
          role_id AS role,
          login_count AS loginCount,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM users
        WHERE email = ? AND username = ? AND is_deleted = FALSE
        LIMIT 1
      `,
      [email, username]
    );
    res.send(users[0]);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

router.post('/disable', async function (req, res, next) {
  try {
    let email = req.body.email;
    let username = req.body.username;
    let pool = await mysql.getPool();
    let [result] = await pool.execute(
      `
        UPDATE users
        SET status = FALSE
        WHERE email = ? AND username = ? AND is_deleted = FALSE
      `,
      [email, username]
    );
    if (!result.affectedRows) {
      return res.status(404).send({
        message: "USER NOT FOUND"
      });
    }
    let [users] = await pool.execute(
      `
        SELECT
          id,
          username,
          password,
          email,
          full_name AS fullName,
          avatar_url AS avatarUrl,
          status,
          role_id AS role,
          login_count AS loginCount,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM users
        WHERE email = ? AND username = ? AND is_deleted = FALSE
        LIMIT 1
      `,
      [email, username]
    );
    res.send(users[0]);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

router.get('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let pool = await mysql.getPool();
    let [users] = await pool.execute(
      `
        SELECT
          u.id,
          u.username,
          u.password,
          u.email,
          u.full_name AS fullName,
          u.avatar_url AS avatarUrl,
          u.status,
          u.login_count AS loginCount,
          u.created_at AS createdAt,
          u.updated_at AS updatedAt,
          r.id AS roleId,
          r.name AS roleName,
          r.description AS roleDescription
        FROM users u
        JOIN roles r ON r.id = u.role_id AND r.is_deleted = FALSE
        WHERE u.id = ? AND u.is_deleted = FALSE
        LIMIT 1
      `,
      [id]
    );
    if (!users.length) {
      return res.status(404).send({
        message: "ID NOT FOUND"
      });
    }
    res.send(users[0]);
  } catch (error) {
    res.status(404).send({
      message: "ID NOT FOUND"
    });
  }
});

router.post('/', async function (req, res, next) {
  try {
    let pool = await mysql.getPool();
    let [result] = await pool.execute(
      `
        INSERT INTO users (
          username,
          password,
          email,
          full_name,
          avatar_url,
          status,
          role_id,
          login_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        req.body.username,
        req.body.password,
        req.body.email,
        req.body.fullName || "",
        req.body.avatarUrl || "https://i.sstatic.net/l60Hf.png",
        req.body.status === undefined ? false : req.body.status,
        req.body.role,
        req.body.loginCount === undefined ? 0 : req.body.loginCount
      ]
    );

    let [users] = await pool.execute(
      `
        SELECT
          id,
          username,
          password,
          email,
          full_name AS fullName,
          avatar_url AS avatarUrl,
          status,
          role_id AS role,
          login_count AS loginCount,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM users
        WHERE id = ?
        LIMIT 1
      `,
      [result.insertId]
    );
    res.send(users[0]);
  } catch (error) {
    res.status(400).send(error);
  }
});

router.put('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let pool = await mysql.getPool();
    let [checkRows] = await pool.execute(
      `SELECT id FROM users WHERE id = ? AND is_deleted = FALSE LIMIT 1`,
      [id]
    );
    if (!checkRows.length) {
      return res.status(404).send({
        message: "ID NOT FOUND"
      });
    }

    await pool.execute(
      `
        UPDATE users
        SET
          username = COALESCE(?, username),
          password = COALESCE(?, password),
          email = COALESCE(?, email),
          full_name = COALESCE(?, full_name),
          avatar_url = COALESCE(?, avatar_url),
          status = COALESCE(?, status),
          role_id = COALESCE(?, role_id),
          login_count = COALESCE(?, login_count)
        WHERE id = ? AND is_deleted = FALSE
      `,
      [
        req.body.username ?? null,
        req.body.password ?? null,
        req.body.email ?? null,
        req.body.fullName ?? null,
        req.body.avatarUrl ?? null,
        req.body.status ?? null,
        req.body.role ?? null,
        req.body.loginCount ?? null,
        id
      ]
    );

    let [users] = await pool.execute(
      `
        SELECT
          id,
          username,
          password,
          email,
          full_name AS fullName,
          avatar_url AS avatarUrl,
          status,
          role_id AS role,
          login_count AS loginCount,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM users
        WHERE id = ? AND is_deleted = FALSE
        LIMIT 1
      `,
      [id]
    );
    res.send(users[0]);
  } catch (error) {
    res.status(400).send(error);
  }
});

router.delete('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let pool = await mysql.getPool();
    let [checkRows] = await pool.execute(
      `SELECT id FROM users WHERE id = ? AND is_deleted = FALSE LIMIT 1`,
      [id]
    );
    if (!checkRows.length) {
      return res.status(404).send({
        message: "ID NOT FOUND"
      });
    }

    await pool.execute(
      `UPDATE users SET is_deleted = TRUE WHERE id = ?`,
      [id]
    );

    res.send({
      message: "SOFT DELETED"
    });
  } catch (error) {
    res.status(404).send({
      message: "ID NOT FOUND"
    });
  }
});

module.exports = router;
