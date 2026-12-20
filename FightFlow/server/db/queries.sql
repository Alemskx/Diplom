SELECT
    ts.session_id,
    ts.session_date,
    CONCAT(s.last_name, ' ', s.first_name) AS student_name,
    CONCAT(t.last_name, ' ', t.first_name) AS trainer_name,
    ma.title AS martial_art,
    h.name AS hall_name,
    ts.duration_minutes,
    ts.check_in_method,
    ts.trainer_grade
FROM training_sessions ts
JOIN users s ON ts.student_id = s.user_id
JOIN users t ON ts.trainer_id = t.user_id
JOIN schedules sch ON ts.schedule_id = sch.schedule_id
JOIN martial_arts ma ON sch.martial_art_id = ma.martial_art_id
JOIN halls h ON sch.hall_id = h.hall_id
ORDER BY ts.session_date DESC, ts.session_id DESC;

SELECT
    u.user_id,
    CONCAT(u.last_name, ' ', u.first_name) AS student_name,
    u.current_rank,
    mp.title AS plan_title,
    m.status,
    m.remaining_sessions,
    m.end_date
FROM users u
LEFT JOIN memberships m ON u.user_id = m.student_id
LEFT JOIN membership_plans mp ON m.plan_id = mp.plan_id
JOIN roles r ON u.role_id = r.role_id
WHERE r.code = 'student'
  AND (u.last_name ILIKE '%ов%' OR u.first_name ILIKE '%ов%')
  AND (m.status IS NULL OR m.status IN ('active', 'exhausted'));

SELECT
    mp.title AS plan_title,
    COUNT(m.membership_id) AS issued_count,
    COALESCE(SUM(mp.price), 0) AS total_revenue
FROM membership_plans mp
LEFT JOIN memberships m ON mp.plan_id = m.plan_id
GROUP BY mp.plan_id, mp.title
ORDER BY total_revenue DESC;

SELECT
    ma.title AS martial_art,
    COUNT(DISTINCT ts.session_id) AS total_sessions,
    COUNT(DISTINCT ts.student_id) AS unique_students,
    ROUND(AVG(ts.trainer_grade), 2) AS avg_grade
FROM martial_arts ma
LEFT JOIN schedules sch ON ma.martial_art_id = sch.martial_art_id
LEFT JOIN training_sessions ts ON sch.schedule_id = ts.schedule_id
GROUP BY ma.martial_art_id, ma.title
ORDER BY total_sessions DESC;

SELECT
    CONCAT(t.last_name, ' ', t.first_name) AS trainer_name,
    COUNT(ts.session_id) AS conducted_marks,
    SUM(ts.duration_minutes) AS total_minutes
FROM users t
JOIN roles r ON t.role_id = r.role_id
LEFT JOIN training_sessions ts
    ON t.user_id = ts.trainer_id
   AND ts.session_date BETWEEN CURRENT_DATE - 30 AND CURRENT_DATE
WHERE r.code = 'trainer'
GROUP BY t.user_id, t.last_name, t.first_name
ORDER BY conducted_marks DESC;

SELECT
    user_id,
    CONCAT(last_name, ' ', first_name) AS student_name,
    current_rank,
    xp_points
FROM users
WHERE xp_points > (
    SELECT AVG(xp_points)
    FROM users u2
    JOIN roles r2 ON u2.role_id = r2.role_id
    WHERE r2.code = 'student'
)
ORDER BY xp_points DESC;

CALL sp_register_training(1, 6, 3, 1, CURRENT_DATE, 90, 'qr');
SELECT fn_student_sessions_count(6, CURRENT_DATE - 30, CURRENT_DATE) AS sessions_last_30_days;
UPDATE users SET xp_points = xp_points + 10 WHERE user_id = 7;
DELETE FROM support_tickets WHERE ticket_id = 999999;