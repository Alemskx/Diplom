const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function register(req, res) {
  const { last_name, first_name, middle_name, email, phone, password } = req.body;

  if (!last_name || !first_name || !email || !password) {
    return res.status(400).json({ error: 'Заполните обязательные поля' });
  }

  try {
    const existing = await pool.query('SELECT user_id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
    }

    const roleRes = await pool.query("SELECT role_id FROM roles WHERE code = 'student'");
    if (roleRes.rows.length === 0) {
      return res.status(500).json({ error: 'Роль student не найдена в БД' });
    }

    const roleId = roleRes.rows[0].role_id;
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (role_id, last_name, first_name, middle_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING user_id, last_name, first_name, email, current_rank, xp_points`,
      [roleId, last_name, first_name, middle_name || null, email, phone || null, passwordHash]
    );

    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Ошибка сервера при регистрации' });
  }
}

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Введите email и пароль' });
  }

  try {
    const query = `
      SELECT u.user_id, u.last_name, u.first_name, u.email, u.password_hash,
             u.current_rank, u.xp_points, u.is_active, r.code AS role
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE u.email = $1
    `;
    const result = await pool.query(query, [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: 'Аккаунт заблокирован' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const token = jwt.sign(
      { userId: user.user_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        user_id: user.user_id,
        last_name: user.last_name,
        first_name: user.first_name,
        email: user.email,
        role: user.role,
        current_rank: user.current_rank,
        xp_points: user.xp_points,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Ошибка сервера при входе' });
  }
}

async function getMe(req, res) {
  try {
    const query = `
      SELECT u.user_id, u.last_name, u.first_name, u.middle_name,
             u.email, u.phone, u.current_rank, u.xp_points, r.code AS role
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = $1
    `;
    const result = await pool.query(query, [req.user.userId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('GetMe error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
}

module.exports = { register, login, getMe };