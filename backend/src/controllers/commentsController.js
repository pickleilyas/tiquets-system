const pool = require('../config/db');

const addComment = async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const ticket = await pool.query('SELECT status FROM tickets WHERE id = $1', [req.params.id]);
    if (!ticket.rows[0]) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (ticket.rows[0].status === 'closed') {
      return res.status(400).json({ error: 'Cannot add comments to a closed ticket' });
    }

    const result = await pool.query(
      `INSERT INTO ticket_comments (ticket_id, author_id, message)
       VALUES ($1, $2, $3) RETURNING *`,
      [req.params.id, req.user.id, message.trim()]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const getComments = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT tc.*, u.name AS author_name
       FROM ticket_comments tc
       JOIN users u ON tc.author_id = u.id
       WHERE tc.ticket_id = $1
       ORDER BY tc.created_at ASC`,
      [req.params.id]
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

module.exports = { addComment, getComments };
