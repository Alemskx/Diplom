const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const ALLOWED_ROLES_MANAGE = new Set(['trainer', 'admin']);
const TECHNIQUES_UPLOAD_DIR = path.resolve(__dirname, '../../../uploads/techniques');

function normalizeMediaUrl(raw) {
  if (!raw) return null;
  const val = String(raw).trim();
  if (!val) return null;

  if (/^\/uploads\/[A-Za-z0-9._/-]+$/.test(val) && !val.includes('..')) {
    return val;
  }
  if (/^https?:\/\//i.test(val)) {
    return val;
  }
  return null;
}

function cleanupFiles(filesObj) {
  if (!filesObj) return;
  const all = [...(filesObj.video || []), ...(filesObj.image || [])];
  for (const file of all) {
    if (!file?.filename) continue;
    const fullPath = path.resolve(TECHNIQUES_UPLOAD_DIR, path.basename(file.filename));
    if (!fullPath.startsWith(TECHNIQUES_UPLOAD_DIR + path.sep)) continue;
    fs.unlink(fullPath, (err) => {
      if (err && err.code !== 'ENOENT') {
        console.warn('Не удалось удалить временный файл:', err.message);
      }
    });
  }
}

exports.listTechniques = async (req, res) => {
  try {
    const { martial_art_id, required_rank, q } = req.query;
    const conditions = [];
    const params = [];

    if (martial_art_id && String(martial_art_id).trim()) {
      const artId = Number(martial_art_id);
      if (!Number.isInteger(artId) || artId <= 0) {
        return res.status(400).json({ error: 'Некорректный martial_art_id' });
      }
      params.push(artId);
      conditions.push(`t.martial_art_id = $${params.length}`);
    }

    if (required_rank && String(required_rank).trim()) {
      params.push(String(required_rank).trim());
      conditions.push(`t.required_rank = $${params.length}`);
    }

    if (q && String(q).trim()) {
      params.push(`%${String(q).trim()}%`);
      conditions.push(`(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT
         t.technique_id,
         t.martial_art_id,
         ma.title AS martial_art_name,
         ma.rank_system,
         t.title,
         t.required_rank,
         t.video_url,
         t.image_url,
         t.description
       FROM techniques t
       LEFT JOIN martial_arts ma ON ma.martial_art_id = t.martial_art_id
       ${whereSql}
       ORDER BY ma.title ASC NULLS LAST, t.technique_id DESC`,
      params
    );

    let martialArts = [];
    try {
      const artsRes = await pool.query(
        'SELECT martial_art_id, title, rank_system FROM martial_arts ORDER BY title ASC'
      );
      martialArts = artsRes.rows.map((row) => ({
        martial_art_id: row.martial_art_id,
        name: row.title,
        title: row.title,
        rank_system: row.rank_system
      }));
    } catch (artErr) {
      console.warn('martial_arts lookup fallback:', artErr.message);
    }

    res.json({
      techniques: result.rows,
      martialArts
    });
  } catch (err) {
    console.error('listTechniques error:', err);
    res.status(500).json({ error: 'Не удалось загрузить базу техник' });
  }
};

exports.createTechnique = async (req, res) => {
  try {
    const role = String(req.user?.role || '').toLowerCase();
    if (!ALLOWED_ROLES_MANAGE.has(role)) {
      cleanupFiles(req.files);
      return res.status(403).json({ error: 'Недостаточно прав для добавления техник' });
    }

    const martialArtId = Number(req.body?.martial_art_id);
    const title = String(req.body?.title || '').trim();
    const requiredRank = String(req.body?.required_rank || 'Базовый').trim();
    const description = String(req.body?.description || '').trim();

    const videoFile = req.files?.video?.[0] || null;
    const imageFile = req.files?.image?.[0] || null;

    let videoUrl = null;
    if (videoFile) {
      videoUrl = `/uploads/techniques/${videoFile.filename}`;
    } else {
      const rawVideo = req.body?.video_url;
      videoUrl = normalizeMediaUrl(rawVideo);
      if (rawVideo && String(rawVideo).trim() && !videoUrl) {
        cleanupFiles(req.files);
        return res.status(400).json({
          error: 'Укажите корректный путь /uploads/... или ссылку http(s):// для видео'
        });
      }
    }

    let imageUrl = null;
    if (imageFile) {
      imageUrl = `/uploads/techniques/${imageFile.filename}`;
    } else {
      const rawImage = req.body?.image_url;
      imageUrl = normalizeMediaUrl(rawImage);
      if (rawImage && String(rawImage).trim() && !imageUrl) {
        cleanupFiles(req.files);
        return res.status(400).json({
          error: 'Укажите корректный путь /uploads/... или ссылку http(s):// для фото'
        });
      }
    }

    if (!Number.isInteger(martialArtId) || martialArtId <= 0 || !title || !description) {
      cleanupFiles(req.files);
      return res.status(400).json({ error: 'Укажите направление, название и описание' });
    }

    const result = await pool.query(
      `INSERT INTO techniques (martial_art_id, title, required_rank, video_url, image_url, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING technique_id, martial_art_id, title, required_rank, video_url, image_url, description`,
      [martialArtId, title, requiredRank, videoUrl, imageUrl, description]
    );

    res.status(201).json({ technique: result.rows[0] });
  } catch (err) {
    cleanupFiles(req.files);
    console.error('createTechnique error:', err);
    res.status(500).json({ error: 'Не удалось сохранить технику' });
  }
};

exports.deleteTechnique = async (req, res) => {
  try {
    const role = String(req.user?.role || '').toLowerCase();
    if (!ALLOWED_ROLES_MANAGE.has(role)) {
      return res.status(403).json({ error: 'Недостаточно прав для удаления техник' });
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Некорректный ID техники' });
    }

    const result = await pool.query(
      'DELETE FROM techniques WHERE technique_id = $1 RETURNING technique_id, video_url, image_url',
      [id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: 'Техника не найдена' });
    }
    res.json({ deleted: true, technique_id: id });
  } catch (err) {
    console.error('deleteTechnique error:', err);
    res.status(500).json({ error: 'Не удалось удалить технику' });
  }
};