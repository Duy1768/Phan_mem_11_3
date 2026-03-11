var express = require('express');
var router = express.Router();
let mysql = require('../utils/mysql');

router.get('/', async function (req, res, next) {
  try {
    let pool = await mysql.getPool();
    let [roles] = await pool.execute(
      `
        SELECT
          id,
          name,
          description,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM roles
        WHERE is_deleted = FALSE
        ORDER BY id DESC
      `
    );
    res.send(roles);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

router.get('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let pool = await mysql.getPool();
    let [roles] = await pool.execute(
      `
        SELECT
          id,
          name,
          description,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM roles
        WHERE id = ? AND is_deleted = FALSE
        LIMIT 1
      `,
      [id]
    );
    if (!roles.length) {
      return res.status(404).send({
        message: "ID NOT FOUND"
      });
    }
    res.send(roles[0]);
  } catch (error) {
    res.status(404).send({
      message: "ID NOT FOUND"
    });
  }
});

router.get('/:id/users', async function (req, res, next) {
  try {
    let id = req.params.id;
    let pool = await mysql.getPool();
    let [roles] = await pool.execute(
      `SELECT id FROM roles WHERE id = ? AND is_deleted = FALSE LIMIT 1`,
      [id]
    );
    if (!roles.length) {
      return res.status(404).send({
        message: "ROLE NOT FOUND"
      });
    }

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
        WHERE u.role_id = ? AND u.is_deleted = FALSE
      `,
      [id]
    );

    res.send(users);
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
        INSERT INTO roles (name, description)
        VALUES (?, ?)
      `,
      [req.body.name, req.body.description || ""]
    );
    let [roles] = await pool.execute(
      `
        SELECT
          id,
          name,
          description,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM roles
        WHERE id = ?
        LIMIT 1
      `,
      [result.insertId]
    );
    res.send(roles[0]);
  } catch (error) {
    res.status(400).send(error);
  }
});

router.put('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let pool = await mysql.getPool();
    let [checkRows] = await pool.execute(
      `SELECT id FROM roles WHERE id = ? AND is_deleted = FALSE LIMIT 1`,
      [id]
    );
    if (!checkRows.length) {
      return res.status(404).send({
        message: "ID NOT FOUND"
      });
    }

    await pool.execute(
      `
        UPDATE roles
        SET
          name = COALESCE(?, name),
          description = COALESCE(?, description)
        WHERE id = ? AND is_deleted = FALSE
      `,
      [req.body.name ?? null, req.body.description ?? null, id]
    );

    let [roles] = await pool.execute(
      `
        SELECT
          id,
          name,
          description,
          created_at AS createdAt,
          updated_at AS updatedAt
        FROM roles
        WHERE id = ? AND is_deleted = FALSE
        LIMIT 1
      `,
      [id]
    );
    res.send(roles[0]);
  } catch (error) {
    res.status(400).send(error);
  }
});

router.delete('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let pool = await mysql.getPool();
    let [checkRows] = await pool.execute(
      `SELECT id FROM roles WHERE id = ? AND is_deleted = FALSE LIMIT 1`,
      [id]
    );
    if (!checkRows.length) {
      return res.status(404).send({
        message: "ID NOT FOUND"
      });
    }
    await pool.execute(
      `UPDATE roles SET is_deleted = TRUE WHERE id = ?`,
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
