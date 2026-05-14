const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management
 */

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: List users (optionally filter by role)
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [admin, agent]
 *         description: Filter by role (e.g. ?role=agent)
 *     responses:
 *       200:
 *         description: List of users
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { role } = req.query;
    const params = [];
    let whereClause = '';

    if (role) {
      params.push(role);
      whereClause = `WHERE role = $1`;
    }

    const result = await pool.query(
      `SELECT id, name, email, role, created_at FROM users ${whereClause} ORDER BY name ASC`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
