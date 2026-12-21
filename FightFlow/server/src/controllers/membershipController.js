const pool = require('../config/db');

const ALLOWED_PAYMENT_METHODS = new Set(['card', 'cash', 'erip', 'online_gateway']);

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

async function resolveStudentId(user) {
  const userId = user.id ?? user.userId ?? user.student_id;

  const studentResult = await pool.query(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'students'`
  );
  const studentCols = new Set(studentResult.rows.map((r) => r.column_name));

  if (studentCols.has('user_id')) {
    const sRes = await pool.query(
      'SELECT student_id FROM students WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    if (sRes.rows.length) return sRes.rows[0].student_id;
  } else if (studentCols.has('email') && user.email) {
    const sRes = await pool.query(
      'SELECT student_id FROM students WHERE email = $1 LIMIT 1',
      [user.email]
    );
    if (sRes.rows.length) return sRes.rows[0].student_id;
  }

  return userId;
}

async function getMyMembership(req, res) {
  try {
    const studentId = await resolveStudentId(req.user);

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

async function purchaseMembership(req, res) {
  try {
    const planId = Number(req.body.plan_id);
    const rawMethod = String(req.body.payment_method || 'card').toLowerCase();
    const paymentMethod = rawMethod === 'online' ? 'online_gateway' : rawMethod;

    if (!planId) {
      return res.status(400).json({ message: 'Не указан тариф' });
    }

    if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
      return res.status(400).json({ message: 'Недопустимый способ оплаты' });
    }

    const planRes = await pool.query(
      `SELECT plan_id, title, sessions_count, validity_days, price
       FROM membership_plans
       WHERE plan_id = $1`,
      [planId]
    );

    if (!planRes.rows.length) {
      return res.status(404).json({ message: 'Тариф не найден' });
    }

    const plan = planRes.rows[0];
    const studentId = await resolveStudentId(req.user);
    const days = Number(plan.validity_days || 30);

    const insertRes = await pool.query(
      `INSERT INTO memberships (
         student_id,
         plan_id,
         payment_method,
         start_date,
         end_date,
         remaining_sessions,
         status
       )
       VALUES (
         $1,
         $2,
         $3,
         CURRENT_DATE,
         CURRENT_DATE + ($4 || ' days')::interval,
         $5,
         'active'
       )
       RETURNING *`,
      [studentId, planId, paymentMethod, days, plan.sessions_count]
    );

    return res.status(201).json({
      message: `Абонемент «${plan.title}» оформлен`,
      membership: insertRes.rows[0]
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Ошибка оформления абонемента', detail: err.message });
  }
}

module.exports = {
  getPlans,
  getMyMembership,
  purchaseMembership
};