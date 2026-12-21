const pool = require('../config/db');

// берем все тарифы
async function getPlans(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         plan_id AS id,
         plan_id,
         title AS name,
         title,
         sessions_count,
         validity_days,
         validity_days AS duration_days,
         price
       FROM membership_plans
       ORDER BY price ASC, plan_id ASC`
    );

    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Ошибка загрузки тарифов', detail: err.message });
  }
}

// абонемент текущего пользователя и история
async function getMyMembership(req, res) {
  try {
    const userId = req.user.id ?? req.user.userId ?? req.user.student_id;

    // ищем student_id если в базе отдельно
    const studentResult = await pool.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'students'`
    );
    const studentCols = new Set(studentResult.rows.map((r) => r.column_name));

    let studentId = userId;
    if (studentCols.has('user_id')) {
      const sRes = await pool.query(
        'SELECT student_id FROM students WHERE user_id = $1 LIMIT 1',
        [userId]
      );
      if (sRes.rows.length) {
        studentId = sRes.rows[0].student_id;
      }
    } else if (studentCols.has('email') && req.user.email) {
      const sRes = await pool.query(
        'SELECT student_id FROM students WHERE email = $1 LIMIT 1',
        [req.user.email]
      );
      if (sRes.rows.length) {
        studentId = sRes.rows[0].student_id;
      }
    }

    const result = await pool.query(
      `SELECT
         m.membership_id AS id,
         m.membership_id,
         m.student_id,
         m.plan_id,
         m.payment_method,
         m.start_date,
         m.end_date,
         m.remaining_sessions,
         m.remaining_sessions AS sessions_left,
         m.status,
         p.title AS plan_name,
         p.title AS plan_title,
         p.price AS plan_price,
         p.validity_days,
         p.sessions_count
       FROM memberships m
       JOIN membership_plans p ON p.plan_id = m.plan_id
       WHERE m.student_id = $1
       ORDER BY
         CASE WHEN LOWER(COALESCE(m.status, '')) = 'active' THEN 0 ELSE 1 END,
         m.end_date DESC NULLS LAST,
         m.membership_id DESC`,
      [studentId]
    );

    const history = result.rows;
    const active =
      history.find((m) => String(m.status || '').toLowerCase() === 'active') ||
      history[0] ||
      null;

    return res.json({ active, history });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Ошибка загрузки абонемента', detail: err.message });
  }
}

module.exports = {
  getPlans,
  getMyMembership
};