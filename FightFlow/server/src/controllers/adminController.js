const pool = require('../config/db');

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

async function getSummary(req, res) {
  try {
    const [usersByRole, activeMemberships, sessionsStats, hallsLoad] = await Promise.all([
      pool.query(`
        SELECT LOWER(COALESCE(r.code, r.name, 'unknown')) AS role, COUNT(*)::int AS count
        FROM users u
        LEFT JOIN roles r ON r.role_id = u.role_id
        GROUP BY LOWER(COALESCE(r.code, r.name, 'unknown'))
        ORDER BY role
      `),
      pool.query(`
        SELECT COUNT(*)::int AS active_count
        FROM memberships
        WHERE status = 'active'
      `),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_sessions,
          COUNT(*) FILTER (WHERE session_date >= CURRENT_DATE - INTERVAL '7 days')::int AS last_7_days
        FROM training_sessions
      `),
      pool.query(`
        SELECT
          s.schedule_id,
          s.group_name,
          COALESCE(ma.title, '—') AS martial_art,
          h.name AS hall_name,
          h.capacity AS hall_capacity,
          COUNT(ts.session_id)::int AS booked_count
        FROM schedules s
        LEFT JOIN martial_arts ma ON ma.martial_art_id = s.martial_art_id
        LEFT JOIN halls h ON h.hall_id = s.hall_id
        LEFT JOIN training_sessions ts ON ts.schedule_id = s.schedule_id
        GROUP BY s.schedule_id, s.group_name, ma.title, h.name, h.capacity
        ORDER BY s.schedule_id
      `),
    ]);

    return res.json({
      usersByRole: usersByRole.rows,
      activeMemberships: activeMemberships.rows[0]?.active_count ?? 0,
      totalSessions: sessionsStats.rows[0]?.total_sessions ?? 0,
      last7DaysSessions: sessionsStats.rows[0]?.last_7_days ?? 0,
      hallsLoad: hallsLoad.rows,
    });
  } catch (err) {
    console.error('Admin summary error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить сводку администратора' });
  }
}

async function getTickets(req, res) {
  try {
    const status = String(req.query.status || '').trim().toLowerCase();
    const params = [];
    let where = '';

    if (['open', 'in_progress', 'closed'].includes(status)) {
      params.push(status);
      where = 'WHERE t.status = $1';
    }

    const result = await pool.query(
      `
        SELECT
          t.ticket_id,
          t.user_id,
          t.subject,
          t.message,
          t.status,
          t.created_at,
          u.email AS user_email,
          CONCAT_WS(' ', u.last_name, u.first_name) AS user_name
        FROM support_tickets t
        LEFT JOIN users u ON u.user_id = t.user_id
        ${where}
        ORDER BY t.created_at DESC, t.ticket_id DESC
      `,
      params
    );

    return res.json({ tickets: result.rows });
  } catch (err) {
    console.error('Admin tickets error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить обращения' });
  }
}

async function updateTicketStatus(req, res) {
  const ticketId = parsePositiveInt(req.params.ticketId);
  if (!ticketId) {
    return res.status(400).json({ error: 'Некорректный ID обращения' });
  }

  const nextStatus = String(req.body?.status || '').trim().toLowerCase();
  if (!['open', 'in_progress', 'closed'].includes(nextStatus)) {
    return res.status(400).json({ error: 'Недопустимый статус обращения' });
  }

  try {
    const result = await pool.query(
      `
        UPDATE support_tickets
        SET status = $1
        WHERE ticket_id = $2
        RETURNING ticket_id, user_id, subject, message, status, created_at
      `,
      [nextStatus, ticketId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Обращение не найдено' });
    }

    return res.json({ ticket: result.rows[0] });
  } catch (err) {
    console.error('Admin update ticket error:', err);
    return res.status(500).json({ error: 'Не удалось обновить статус обращения' });
  }
}

module.exports = {
  getSummary,
  getTickets,
  updateTicketStatus,
};