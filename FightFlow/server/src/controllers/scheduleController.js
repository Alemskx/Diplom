const pool = require('../config/db');

const ALLOWED_CHECK_IN_METHODS = new Set(['qr', 'manual', 'trainer_mark']);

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

async function getSchedules(req, res) {
  try {
    const query = `
      SELECT
        s.schedule_id,
        s.day_of_week,
        s.start_time,
        s.duration_minutes,
        s.group_name,
        ma.title AS martial_art,
        h.name AS hall_name,
        h.capacity AS hall_capacity,
        CONCAT(t.last_name, ' ', t.first_name) AS trainer_name,
        COUNT(ts.session_id) AS booked_count
      FROM schedules s
      LEFT JOIN martial_arts ma ON s.martial_art_id = ma.martial_art_id
      LEFT JOIN halls h ON s.hall_id = h.hall_id
      LEFT JOIN users t ON s.trainer_id = t.user_id
      LEFT JOIN training_sessions ts ON ts.schedule_id = s.schedule_id
      GROUP BY
        s.schedule_id, s.day_of_week, s.start_time, s.duration_minutes,
        s.group_name, ma.title, h.name, h.capacity, t.last_name, t.first_name
      ORDER BY s.day_of_week ASC, s.start_time ASC
    `;
    const result = await pool.query(query);
    res.json({ schedules: result.rows });
  } catch (err) {
    console.error('GetSchedules error:', err);
    res.status(500).json({ error: 'Ошибка загрузки расписания' });
  }
}

async function getMySessions(req, res) {
  try {
    const studentId = await resolveStudentId(req.user);
    const query = `
      SELECT
        ts.session_id,
        ts.schedule_id,
        ts.membership_id,
        ts.session_date,
        ts.duration_minutes,
        ts.check_in_method,
        ts.trainer_grade,
        ts.trainer_comment,
        s.start_time,
        s.group_name,
        ma.title AS martial_art,
        h.name AS hall_name
      FROM training_sessions ts
      JOIN schedules s ON ts.schedule_id = s.schedule_id
      LEFT JOIN martial_arts ma ON s.martial_art_id = ma.martial_art_id
      LEFT JOIN halls h ON s.hall_id = h.hall_id
      WHERE ts.student_id = $1
      ORDER BY ts.session_date DESC, s.start_time DESC
    `;
    const result = await pool.query(query, [studentId]);
    res.json({ sessions: result.rows });
  } catch (err) {
    console.error('GetMySessions error:', err);
    res.status(500).json({ error: 'Ошибка загрузки записей' });
  }
}

async function bookSession(req, res) {
  const { schedule_id, session_date, check_in_method } = req.body;
  const studentId = await resolveStudentId(req.user);

  if (!schedule_id) {
    return res.status(400).json({ error: 'Не указан schedule_id' });
  }

  try {
    const schedRes = await pool.query(
      'SELECT schedule_id, trainer_id, duration_minutes FROM schedules WHERE schedule_id = $1',
      [schedule_id]
    );
    if (schedRes.rows.length === 0) {
      return res.status(404).json({ error: 'Занятие не найдено' });
    }

    const schedule = schedRes.rows[0];
    const targetDate = session_date || new Date().toISOString().slice(0, 10);

    const existing = await pool.query(
      `SELECT session_id FROM training_sessions
       WHERE student_id = $1 AND schedule_id = $2 AND session_date = $3`,
      [studentId, schedule_id, targetDate]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Вы уже записаны на это занятие на выбранную дату' });
    }

    const membershipRes = await pool.query(
      `SELECT membership_id
       FROM memberships
       WHERE student_id = $1
         AND status = 'active'
         AND (end_date IS NULL OR end_date >= CURRENT_DATE)
         AND (remaining_sessions IS NULL OR remaining_sessions > 0)
       ORDER BY end_date ASC NULLS LAST
       LIMIT 1`,
      [studentId]
    );

    if (membershipRes.rows.length === 0) {
      return res.status(400).json({ error: 'Нет активного абонемента с доступными занятиями' });
    }

    const method = ALLOWED_CHECK_IN_METHODS.has(check_in_method)
      ? check_in_method
      : 'qr';

    await pool.query(
      `CALL sp_register_training($1, $2, $3, $4, $5, $6, $7)`,
      [
        Number(schedule_id),
        studentId,
        schedule.trainer_id,
        membershipRes.rows[0].membership_id,
        targetDate,
        Number(schedule.duration_minutes) || 60,
        method,
      ]
    );

    res.status(201).json({ ok: true, message: 'Запись оформлена через sp_register_training' });
  } catch (err) {
    console.error('BookSession error:', err);
    res.status(400).json({ error: err.message || 'Ошибка записи на тренировку' });
  }
}

async function cancelBooking(req, res) {
  const client = await pool.connect();

  try {
    const sessionId = Number(req.params.sessionId);
    if (!sessionId) {
      return res.status(400).json({ message: 'Некорректный ID записи' });
    }

    const studentId = await resolveStudentId(req.user);

    await client.query('BEGIN');

    const sessionRes = await client.query(
      `SELECT session_id, membership_id, trainer_grade
       FROM training_sessions
       WHERE session_id = $1 AND student_id = $2
       FOR UPDATE`,
      [sessionId, studentId]
    );

    if (!sessionRes.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Запись не найдена' });
    }

    const session = sessionRes.rows[0];

    if (session.trainer_grade !== null && session.trainer_grade !== undefined) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Нельзя отменить уже оценённую тренировку' });
    }

    await client.query(
      `DELETE FROM training_sessions
       WHERE session_id = $1 AND student_id = $2`,
      [sessionId, studentId]
    );

    let refunded = null;

    if (session.membership_id) {
      const refundedRes = await client.query(
        `UPDATE memberships
         SET remaining_sessions = remaining_sessions + 1,
             status = CASE
               WHEN LOWER(COALESCE(status, '')) IN ('depleted', 'exhausted') THEN 'active'
               ELSE status
             END
         WHERE membership_id = $1
           AND student_id = $2
           AND remaining_sessions IS NOT NULL
         RETURNING membership_id, remaining_sessions, status`,
        [session.membership_id, studentId]
      );
      refunded = refundedRes.rows[0] || null;
    }

    await client.query('COMMIT');

    return res.json({
      message: refunded
        ? 'Запись отменена, занятие возвращено в абонемент'
        : 'Запись на тренировку отменена',
      refunded,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('CancelBooking error:', err);
    return res.status(500).json({ message: 'Ошибка отмены записи', detail: err.message });
  } finally {
    client.release();
  }
}

module.exports = {
  getSchedules,
  getMySessions,
  bookSession,
  cancelBooking,
};