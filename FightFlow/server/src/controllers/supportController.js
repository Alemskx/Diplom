const pool = require('../config/db');

async function createTicket(req, res) {
  const userId = req.user?.userId || req.user?.user_id || req.user?.id;
  if (!userId) {
    return res.status(401).json({ error: 'Не удалось определить пользователя' });
  }

  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();

  if (subject.length < 3) {
    return res.status(400).json({ error: 'Укажите тему обращения (минимум 3 символа)' });
  }
  if (message.length < 5) {
    return res.status(400).json({ error: 'Опишите вопрос подробнее (минимум 5 символов)' });
  }

  try {
    const result = await pool.query(
      `
        INSERT INTO support_tickets (user_id, subject, message, status)
        VALUES ($1, $2, $3, 'open')
        RETURNING ticket_id, user_id, subject, message, status, created_at
      `,
      [userId, subject, message]
    );

    return res.status(201).json({ ticket: result.rows[0] });
  } catch (err) {
    console.error('Create ticket error:', err);
    return res.status(500).json({ error: 'Не удалось отправить обращение' });
  }
}

async function getMyTickets(req, res) {
  const userId = req.user?.userId || req.user?.user_id || req.user?.id;
  if (!userId) {
    return res.status(401).json({ error: 'Не удалось определить пользователя' });
  }

  try {
    const result = await pool.query(
      `
        SELECT ticket_id, user_id, subject, message, status, created_at
        FROM support_tickets
        WHERE user_id = $1
        ORDER BY created_at DESC, ticket_id DESC
      `,
      [userId]
    );

    return res.json({ tickets: result.rows });
  } catch (err) {
    console.error('Get my tickets error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить обращения' });
  }
}

module.exports = {
  createTicket,
  getMyTickets,
};