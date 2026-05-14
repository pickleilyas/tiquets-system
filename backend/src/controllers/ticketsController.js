const pool = require('../config/db');
const { createTicketSchema, updateTicketSchema, statusSchema, assignSchema } = require('../validators/ticketValidator');

const createTicket = async (req, res, next) => {
  try {
    const { title, description, priority } = createTicketSchema.parse(req.body);

    const result = await pool.query(
      `INSERT INTO tickets (title, description, priority, created_by)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [title, description, priority, req.user.id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const getTickets = async (req, res, next) => {
  try {
    const { status, priority, assignedTo, search } = req.query;
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 8));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (status) {
      params.push(status);
      conditions.push(`t.status = $${params.length}`);
    }
    if (priority) {
      params.push(priority);
      conditions.push(`t.priority = $${params.length}`);
    }
    if (assignedTo) {
      params.push(assignedTo);
      conditions.push(`t.assigned_to = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(t.title ILIKE $${idx} OR t.description ILIKE $${idx})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM tickets t ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    params.push(limit);
    params.push(offset);

    const result = await pool.query(
      `SELECT t.*,
        cb.name AS created_by_name,
        ag.name AS assigned_to_name
       FROM tickets t
       LEFT JOIN users cb ON t.created_by = cb.id
       LEFT JOIN users ag ON t.assigned_to = ag.id
       ${whereClause}
       ORDER BY t.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      data: result.rows,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    });
  } catch (err) {
    next(err);
  }
};

const getTicket = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT t.*,
        cb.name AS created_by_name,
        ag.name AS assigned_to_name
       FROM tickets t
       LEFT JOIN users cb ON t.created_by = cb.id
       LEFT JOIN users ag ON t.assigned_to = ag.id
       WHERE t.id = $1`,
      [req.params.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const updateTicket = async (req, res, next) => {
  try {
    const data = updateTicketSchema.parse(req.body);
    const fields = [];
    const params = [];

    if (data.title !== undefined) {
      params.push(data.title);
      fields.push(`title = $${params.length}`);
    }
    if (data.description !== undefined) {
      params.push(data.description);
      fields.push(`description = $${params.length}`);
    }
    if (data.priority !== undefined) {
      params.push(data.priority);
      fields.push(`priority = $${params.length}`);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(new Date());
    fields.push(`updated_at = $${params.length}`);
    params.push(req.params.id);

    const result = await pool.query(
      `UPDATE tickets SET ${fields.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const { status } = statusSchema.parse(req.body);

    const current = await pool.query('SELECT status FROM tickets WHERE id = $1', [req.params.id]);
    if (!current.rows[0]) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (status === 'closed' && current.rows[0].status !== 'resolved') {
      return res.status(400).json({ error: 'Ticket can only be closed if its current status is resolved' });
    }

    const result = await pool.query(
      `UPDATE tickets SET status = $1, updated_at = $2 WHERE id = $3 RETURNING *`,
      [status, new Date(), req.params.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const assignTicket = async (req, res, next) => {
  try {
    const { assignedTo } = assignSchema.parse(req.body);

    const agentCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1 AND role = $2',
      [assignedTo, 'agent']
    );
    if (!agentCheck.rows[0]) {
      return res.status(400).json({ error: 'Invalid agent ID' });
    }

    const result = await pool.query(
      `UPDATE tickets SET assigned_to = $1, updated_at = $2 WHERE id = $3 RETURNING *`,
      [assignedTo, new Date(), req.params.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

module.exports = { createTicket, getTickets, getTicket, updateTicket, updateStatus, assignTicket };
