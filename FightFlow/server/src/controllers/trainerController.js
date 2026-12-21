const pool = require('../config/db');

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

async function getTrainerSessions(req, res) {
  try {
    const { date, scheduleId, q } = req.query;
    const params = [];
    const conditions = [];

    if (date) {
      params.push(date);
      conditions.push(`ts.session_date::date = $${params.length}::date`);
    }

    const parsedScheduleId = scheduleId ? parsePositiveInt(scheduleId) : null;
    if (scheduleId && !parsedScheduleId) {
      return res.status(400).json({ error: 'Invalid scheduleId' });
    }
    if (parsedScheduleId) {
      params.push(parsedScheduleId);
      conditions.push(`ts.schedule_id = $${params.length}`);
    }

    if (q && String(q).trim()) {
      params.push(`%${String(q).trim()}%`);
      conditions.push(`(u.email ILIKE $${params.length} OR CAST(ts.student_id AS TEXT) ILIKE $${params.length})`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT
        ts.session_id,
        ts.schedule_id,
        ts.student_id,
        ts.membership_id,
        ts.session_date,
        ts.check_in_method,
        ts.trainer_grade,
        ts.trainer_comment,
        s.group_name,
        s.martial_art_id,
        s.start_time,
        u.email AS student_email
      FROM training_sessions ts
      LEFT JOIN schedules s ON s.schedule_id = ts.schedule_id
      LEFT JOIN users u ON u.user_id = ts.student_id
      ${whereClause}
      ORDER BY ts.session_date DESC, ts.session_id DESC
    `;

    const result = await pool.query(sql, params);
    return res.json({ sessions: result.rows });
  } catch (err) {
    console.error('getTrainerSessions error:', err);
    return res.status(500).json({ error: 'Failed to load trainer sessions' });
  }
}

async function gradeSession(req, res) {
  const sessionId = parsePositiveInt(req.params.sessionId);
  if (!sessionId) {
    return res.status(400).json({ error: 'Invalid sessionId' });
  }

  const rawGrade = req.body.trainer_grade;
  let trainerGrade = null;
  if (rawGrade !== undefined && rawGrade !== null && rawGrade !== '') {
    const num = Number(rawGrade);
    if (!Number.isFinite(num) || num < 1 || num > 10) {
      return res.status(400).json({ error: 'trainer_grade must be between 1 and 10' });
    }
    trainerGrade = Math.round(num);
  }

  const trainerComment =
    req.body.trainer_comment === undefined || req.body.trainer_comment === null
      ? null
      : String(req.body.trainer_comment).trim() || null;

  const attended = Boolean(req.body.attended ?? req.body.mark_attended);

  try {
    const sql = `
      UPDATE training_sessions
      SET
        trainer_grade = $1,
        trainer_comment = $2,
        check_in_method = CASE
          WHEN $3 = true THEN 'trainer_mark'
          ELSE check_in_method
        END
      WHERE session_id = $4
      RETURNING
        session_id,
        schedule_id,
        student_id,
        membership_id,
        session_date,
        check_in_method,
        trainer_grade,
        trainer_comment
    `;

    const result = await pool.query(sql, [trainerGrade, trainerComment, attended, sessionId]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    return res.json({ session: result.rows[0] });
  } catch (err) {
    console.error('gradeSession error:', err);
    return res.status(500).json({ error: 'Failed to save grade' });
  }
}

module.exports = {
  getTrainerSessions,
  gradeSession,
};