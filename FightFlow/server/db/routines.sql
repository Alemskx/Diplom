CREATE OR REPLACE FUNCTION fn_is_membership_valid(p_membership_id INT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_count INT;
BEGIN
    SELECT COUNT(*)
    INTO v_count
    FROM memberships
    WHERE membership_id = p_membership_id
      AND status = 'active'
      AND remaining_sessions > 0
      AND CURRENT_DATE BETWEEN start_date AND end_date;

    RETURN v_count > 0;
END;
$$;

CREATE OR REPLACE FUNCTION fn_student_sessions_count(
    p_student_id INT,
    p_date_from DATE,
    p_date_to DATE
)
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
    v_total INT;
BEGIN
    SELECT COUNT(*)
    INTO v_total
    FROM training_sessions
    WHERE student_id = p_student_id
      AND session_date BETWEEN p_date_from AND p_date_to;

    RETURN COALESCE(v_total, 0);
END;
$$;

CREATE OR REPLACE PROCEDURE sp_register_training(
    p_schedule_id INT,
    p_student_id INT,
    p_trainer_id INT,
    p_membership_id INT,
    p_session_date DATE,
    p_duration_minutes INT,
    p_check_in_method VARCHAR DEFAULT 'qr'
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT fn_is_membership_valid(p_membership_id) THEN
        RAISE EXCEPTION 'Абонемент #% неактивен, просрочен или исчерпан', p_membership_id;
    END IF;

    INSERT INTO training_sessions (
        schedule_id, student_id, trainer_id, membership_id,
        session_date, duration_minutes, check_in_method
    )
    VALUES (
        p_schedule_id, p_student_id, p_trainer_id, p_membership_id,
        p_session_date, p_duration_minutes, p_check_in_method
    );

    UPDATE memberships
    SET remaining_sessions = remaining_sessions - 1,
        status = CASE WHEN remaining_sessions - 1 = 0 THEN 'exhausted' ELSE status END
    WHERE membership_id = p_membership_id;

    UPDATE users
    SET xp_points = xp_points + 25
    WHERE user_id = p_student_id;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_issue_membership(
    p_student_id INT,
    p_plan_id INT,
    p_payment_method VARCHAR,
    p_start_date DATE DEFAULT CURRENT_DATE
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_sessions INT;
    v_days INT;
BEGIN
    SELECT sessions_count, validity_days
    INTO v_sessions, v_days
    FROM membership_plans
    WHERE plan_id = p_plan_id;

    IF v_sessions IS NULL THEN
        RAISE EXCEPTION 'Тариф абонемента #% не найден', p_plan_id;
    END IF;

    INSERT INTO memberships (
        student_id, plan_id, payment_method,
        start_date, end_date, remaining_sessions, status
    )
    VALUES (
        p_student_id, p_plan_id, p_payment_method,
        p_start_date, p_start_date + v_days, v_sessions, 'active'
    );
END;
$$;

CREATE OR REPLACE PROCEDURE sp_expire_outdated_memberships()
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE memberships
    SET status = 'expired'
    WHERE status = 'active'
      AND end_date < CURRENT_DATE;
END;
$$;