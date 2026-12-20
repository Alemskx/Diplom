CREATE TABLE roles (
    role_id SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    role_id INT NOT NULL REFERENCES roles(role_id) ON DELETE RESTRICT,
    last_name VARCHAR(80) NOT NULL,
    first_name VARCHAR(80) NOT NULL,
    middle_name VARCHAR(80),
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(30),
    password_hash VARCHAR(255) NOT NULL,
    current_rank VARCHAR(60) DEFAULT 'Новичок',
    xp_points INT NOT NULL DEFAULT 0 CHECK (xp_points >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE martial_arts (
    martial_art_id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    rank_system VARCHAR(120)
);

CREATE TABLE student_martial_arts (
    student_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    martial_art_id INT NOT NULL REFERENCES martial_arts(martial_art_id) ON DELETE CASCADE,
    art_rank VARCHAR(60) NOT NULL DEFAULT 'Белый пояс / Уровень 1',
    enrolled_at DATE NOT NULL DEFAULT CURRENT_DATE,
    PRIMARY KEY (student_id, martial_art_id)
);

CREATE TABLE halls (
    hall_id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    capacity INT NOT NULL CHECK (capacity > 0),
    area_sqm NUMERIC(6,2) CHECK (area_sqm > 0),
    equipment_notes TEXT
);

CREATE TABLE schedules (
    schedule_id SERIAL PRIMARY KEY,
    martial_art_id INT NOT NULL REFERENCES martial_arts(martial_art_id) ON DELETE RESTRICT,
    hall_id INT NOT NULL REFERENCES halls(hall_id) ON DELETE RESTRICT,
    trainer_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    start_time TIME NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 90 CHECK (duration_minutes > 0),
    group_name VARCHAR(80) NOT NULL
);

CREATE TABLE membership_plans (
    plan_id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE,
    sessions_count INT NOT NULL CHECK (sessions_count > 0),
    validity_days INT NOT NULL CHECK (validity_days > 0),
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE memberships (
    membership_id SERIAL PRIMARY KEY,
    student_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    plan_id INT NOT NULL REFERENCES membership_plans(plan_id) ON DELETE RESTRICT,
    payment_method VARCHAR(30) NOT NULL CHECK (payment_method IN ('card', 'cash', 'erip', 'online_gateway')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    remaining_sessions INT NOT NULL CHECK (remaining_sessions >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'exhausted', 'frozen')),
    CHECK (end_date >= start_date)
);

CREATE TABLE training_sessions (
    session_id SERIAL PRIMARY KEY,
    schedule_id INT NOT NULL REFERENCES schedules(schedule_id) ON DELETE RESTRICT,
    student_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    trainer_id INT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    membership_id INT REFERENCES memberships(membership_id) ON DELETE SET NULL,
    session_date DATE NOT NULL DEFAULT CURRENT_DATE,
    duration_minutes INT NOT NULL DEFAULT 90 CHECK (duration_minutes > 0),
    check_in_method VARCHAR(20) NOT NULL DEFAULT 'qr' CHECK (check_in_method IN ('qr', 'manual', 'trainer_mark')),
    trainer_grade SMALLINT CHECK (trainer_grade BETWEEN 1 AND 10),
    trainer_comment TEXT
);

CREATE TABLE techniques (
    technique_id SERIAL PRIMARY KEY,
    martial_art_id INT NOT NULL REFERENCES martial_arts(martial_art_id) ON DELETE CASCADE,
    title VARCHAR(120) NOT NULL,
    required_rank VARCHAR(60),
    video_url TEXT,
    description TEXT
);

CREATE TABLE nutrition_logs (
    nutrition_id SERIAL PRIMARY KEY,
    student_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    calories INT NOT NULL CHECK (calories > 0),
    proteins_g NUMERIC(6,1) NOT NULL DEFAULT 0,
    fats_g NUMERIC(6,1) NOT NULL DEFAULT 0,
    carbs_g NUMERIC(6,1) NOT NULL DEFAULT 0,
    goal VARCHAR(60)
);

CREATE TABLE support_tickets (
    ticket_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    subject VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);