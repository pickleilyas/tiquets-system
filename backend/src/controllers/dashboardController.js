const pool = require('../config/db');

const getDashboard = async (req, res, next) => {
  try {
    const totals = await pool.query(`
      SELECT
        COUNT(*) AS total_tickets,
        COUNT(*) FILTER (WHERE status = 'open') AS open_tickets,
        COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress_tickets
      FROM tickets
    `);

    const topAgents = await pool.query(`
      SELECT u.id AS agent_id, u.name, COUNT(*) AS resolved_count
      FROM tickets t
      JOIN users u ON t.assigned_to = u.id
      WHERE t.status = 'resolved' AND t.assigned_to IS NOT NULL
      GROUP BY u.id, u.name
      ORDER BY resolved_count DESC
      LIMIT 5
    `);

    const { total_tickets, open_tickets, in_progress_tickets } = totals.rows[0];

    res.json({
      totalTickets: parseInt(total_tickets),
      openTickets: parseInt(open_tickets),
      inProgressTickets: parseInt(in_progress_tickets),
      topAgents: topAgents.rows.map(a => ({
        agentId: a.agent_id,
        name: a.name,
        resolvedCount: parseInt(a.resolved_count),
      })),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboard };
