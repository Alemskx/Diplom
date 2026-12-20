INSERT INTO roles (code, name) VALUES
('admin', 'Администратор'),
('trainer', 'Тренер'),
('student', 'Ученик');

INSERT INTO users (role_id, last_name, first_name, middle_name, email, phone, password_hash, current_rank, xp_points) VALUES
(1, 'Соколов', 'Игорь', 'Петрович', 'admin1@fightflow.by', '+375291000001', 'hash_adm_1', 'Администратор', 0),
(1, 'Кравцова', 'Анна', 'Сергеевна', 'admin2@fightflow.by', '+375291000002', 'hash_adm_2', 'Администратор', 0),
(2, 'Волков', 'Артём', 'Николаевич', 'volkov@fightflow.by', '+375292000001', 'hash_trn_1', 'КМС / Чёрный пояс', 0),
(2, 'Морозов', 'Дмитрий', 'Олегович', 'morozov@fightflow.by', '+375292000002', 'hash_trn_2', 'Мастер спорта', 0),
(2, 'Лебедев', 'Павел', 'Андреевич', 'lebedev@fightflow.by', '+375292000003', 'hash_trn_3', 'Коричневый пояс', 0),
(3, 'Ковалёв', 'Максим', 'Денисович', 'kovalev@fightflow.by', '+375293000001', 'hash_std_1', 'Синий пояс', 450),
(3, 'Новиков', 'Егор', 'Александрович', 'novikov@fightflow.by', '+375293000002', 'hash_std_2', 'Белый пояс', 150),
(3, 'Зайцев', 'Илья', 'Максимович', 'zaitsev@fightflow.by', '+375293000003', 'hash_std_3', 'Жёлтый пояс', 275),
(3, 'Павлова', 'Дарья', 'Игоревна', 'pavlova@fightflow.by', '+375293000004', 'hash_std_4', 'Зелёный пояс', 350),
(3, 'Семёнов', 'Никита', 'Романович', 'semenov@fightflow.by', '+375293000005', 'hash_std_5', 'Белый пояс', 100),
(3, 'Голубев', 'Кирилл', 'Артёмович', 'golubev@fightflow.by', '+375293000006', 'hash_std_6', 'Синий пояс', 500),
(3, 'Орлова', 'Алина', 'Викторовна', 'orlova@fightflow.by', '+375293000007', 'hash_std_7', 'Белый пояс', 75),
(3, 'Макаров', 'Тимофей', 'Сергеевич', 'makarov@fightflow.by', '+375293000008', 'hash_std_8', 'Жёлтый пояс', 225),
(3, 'Андреев', 'Владислав', 'Павлович', 'andreev@fightflow.by', '+375293000009', 'hash_std_9', 'Белый пояс', 125),
(3, 'Фёдорова', 'Елизавета', 'Дмитриевна', 'fedorova@fightflow.by', '+375293000010', 'hash_std_10', 'Зелёный пояс', 375);

INSERT INTO martial_arts (title, description, rank_system) VALUES
('MMA', 'Смешанные единоборства: ударная и борцовская техника', 'Белый -> Синий -> Пурпурный -> Коричневый -> Чёрный'),
('Бразильское джиу-джитсу (BJJ)', 'Борьба в партере, удушающие и болевые приёмы', 'Белый -> Синий -> Пурпурный -> Коричневый -> Чёрный'),
('Кикбоксинг', 'Техника ударов руками и ногами в стойке', 'Новичок -> Жёлтый -> Зелёный -> Коричневый -> Чёрный'),
('Самбо', 'Самозащита без оружия и спортивная борьба', 'Юношеский -> 3-й -> 2-й -> 1-й -> КМС / МС');

INSERT INTO halls (name, capacity, area_sqm, equipment_notes) VALUES
('Октагон-зал', 24, 180.00, 'Клетка ММА, настенные маты, боксёрские мешки'),
('Татами №1', 30, 210.50, 'Борцовский ковёр, лапы, тай-пэды'),
('Ринг и ударный зал', 20, 150.00, 'Боксёрский ринг, груши на стойках, таймер раундов');

INSERT INTO schedules (martial_art_id, hall_id, trainer_id, day_of_week, start_time, duration_minutes, group_name) VALUES
(1, 1, 3, 1, '18:00:00', 90, 'MMA Основы (вечер)'),
(2, 2, 4, 1, '19:30:00', 90, 'BJJ Gi / No-Gi'),
(3, 3, 5, 2, '17:30:00', 90, 'Кикбоксинг Взрослые'),
(4, 2, 4, 3, '18:30:00', 90, 'Самбо Спортивное'),
(1, 1, 3, 3, '20:00:00', 90, 'MMA Спаринги'),
(3, 3, 5, 4, '17:30:00', 90, 'Кикбоксинг Техника');

INSERT INTO membership_plans (title, sessions_count, validity_days, price) VALUES
('8 тренировок / 30 дней', 8, 30, 110.00),
('12 тренировок / 30 дней', 12, 30, 145.00),
('Безлимит / 30 дней', 30, 30, 190.00),
('Разовое занятие', 1, 7, 20.00);

INSERT INTO memberships (student_id, plan_id, payment_method, start_date, end_date, remaining_sessions, status) VALUES
(6, 3, 'online_gateway', CURRENT_DATE - 10, CURRENT_DATE + 20, 22, 'active'),
(7, 1, 'card', CURRENT_DATE - 15, CURRENT_DATE + 15, 4, 'active'),
(8, 2, 'erip', CURRENT_DATE - 5, CURRENT_DATE + 25, 9, 'active'),
(9, 2, 'online_gateway', CURRENT_DATE - 20, CURRENT_DATE + 10, 5, 'active'),
(10, 1, 'cash', CURRENT_DATE - 40, CURRENT_DATE - 10, 0, 'expired'),
(11, 3, 'card', CURRENT_DATE - 12, CURRENT_DATE + 18, 18, 'active'),
(12, 4, 'cash', CURRENT_DATE - 2, CURRENT_DATE + 5, 1, 'active'),
(13, 1, 'erip', CURRENT_DATE - 25, CURRENT_DATE + 5, 0, 'exhausted'),
(14, 2, 'online_gateway', CURRENT_DATE - 7, CURRENT_DATE + 23, 8, 'active'),
(15, 3, 'card', CURRENT_DATE - 14, CURRENT_DATE + 16, 20, 'active'),
(6, 2, 'card', CURRENT_DATE - 45, CURRENT_DATE - 15, 0, 'expired'),
(8, 1, 'cash', CURRENT_DATE - 35, CURRENT_DATE - 5, 0, 'expired');

INSERT INTO training_sessions (schedule_id, student_id, trainer_id, membership_id, session_date, duration_minutes, check_in_method, trainer_grade, trainer_comment) VALUES
(1, 6, 3, 1, CURRENT_DATE - 9, 90, 'qr', 9, 'Отличная работа в стойке'),
(1, 7, 3, 2, CURRENT_DATE - 9, 90, 'qr', 7, 'Следить за защитой корпуса'),
(2, 8, 4, 3, CURRENT_DATE - 8, 90, 'qr', 8, 'Хороший контроль в партере'),
(2, 9, 4, 4, CURRENT_DATE - 8, 90, 'manual', 9, 'Чистый выход на болевой'),
(3, 11, 5, 6, CURRENT_DATE - 7, 90, 'qr', 9, 'Высокий темп работы на лапах'),
(3, 12, 5, 7, CURRENT_DATE - 7, 90, 'qr', 7, 'Первая тренировка, всё хорошо'),
(4, 14, 4, 9, CURRENT_DATE - 6, 90, 'qr', 8, 'Уверенная работа в захвате'),
(4, 15, 4, 10, CURRENT_DATE - 6, 90, 'trainer_mark', 9, 'Отличная выносливость'),
(5, 6, 3, 1, CURRENT_DATE - 5, 90, 'qr', 9, 'Хороший тайминг переводов'),
(5, 8, 3, 3, CURRENT_DATE - 5, 90, 'qr', 8, 'Стабильная работа в спарринге'),
(6, 9, 5, 4, CURRENT_DATE - 4, 90, 'qr', 8, 'Точные серии ударов'),
(6, 11, 5, 6, CURRENT_DATE - 4, 90, 'qr', 10, 'Лучший результат на отработке'),
(1, 6, 3, 1, CURRENT_DATE - 3, 90, 'qr', 8, 'Работа у сетки'),
(1, 7, 3, 2, CURRENT_DATE - 3, 90, 'qr', 8, 'Прогресс в защите от проходов'),
(2, 8, 4, 3, CURRENT_DATE - 2, 90, 'qr', 9, 'Отличная динамика'),
(2, 14, 4, 9, CURRENT_DATE - 2, 90, 'qr', 7, 'Доработать баланс'),
(3, 15, 5, 10, CURRENT_DATE - 1, 90, 'qr', 9, 'Чёткая работа ногами'),
(3, 6, 5, 1, CURRENT_DATE - 1, 90, 'qr', 9, 'Высокая концентрация'),
(4, 11, 4, 6, CURRENT_DATE, 90, 'qr', 9, 'Отличный спарринг-раунд'),
(4, 9, 4, 4, CURRENT_DATE, 90, 'qr', 8, 'Хорошая техника бросков'),
(5, 7, 3, 2, CURRENT_DATE, 90, 'manual', 8, 'Уверенная отработка связок'),
(5, 14, 3, 9, CURRENT_DATE, 90, 'qr', 8, 'Активная работа в партере'),
(6, 15, 5, 10, CURRENT_DATE, 90, 'qr', 9, 'Стабильный темп'),
(1, 8, 3, 3, CURRENT_DATE, 90, 'qr', 9, 'Отличная дисциплина'),
(2, 6, 4, 1, CURRENT_DATE, 90, 'qr', 10, 'Максимальная вовлечённость');

INSERT INTO student_martial_arts (student_id, martial_art_id, art_rank) VALUES
(6, 1, 'Синий пояс'), (6, 2, 'Синий пояс'), (6, 3, 'Зелёный пояс'),
(7, 1, 'Белый пояс'), (8, 2, 'Жёлтый пояс'), (8, 1, 'Белый пояс'),
(9, 2, 'Зелёный пояс'), (9, 3, 'Зелёный пояс'), (11, 3, 'Зелёный пояс'),
(14, 4, '3-й разряд'), (15, 4, '2-й разряд'), (15, 3, 'Зелёный пояс');