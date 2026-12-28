const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const { authMiddleware } = require('../middleware/authMiddleware');
const techniqueController = require('../controllers/techniqueController');

const router = express.Router();

const uploadDir = path.join(__dirname, '../../../uploads/techniques');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_VIDEO_TYPES = new Map([
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/ogg', '.ogg'],
  ['video/quicktime', '.mov']
]);

const ALLOWED_IMAGE_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif']
]);

const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200 МБ
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;  // 15 МБ

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const extFromName = path.extname(file.originalname || '').toLowerCase();
    let ext = '.bin';
    let prefix = 'tech-media';

    if (file.fieldname === 'video') {
      prefix = 'tech-video';
      ext = ALLOWED_VIDEO_TYPES.get(file.mimetype) ||
        (['.mp4', '.webm', '.ogg', '.mov'].includes(extFromName) ? extFromName : '.mp4');
    } else if (file.fieldname === 'image') {
      prefix = 'tech-photo';
      ext = ALLOWED_IMAGE_TYPES.get(file.mimetype) ||
        (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(extFromName) ? extFromName : '.jpg');
    }

    const uniqueName = `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_VIDEO_BYTES
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'video') {
      if (ALLOWED_VIDEO_TYPES.has(file.mimetype)) return cb(null, true);
      return cb(new Error('Разрешены только видеофайлы MP4, WebM, OGG или MOV'));
    }
    if (file.fieldname === 'image') {
      if (ALLOWED_IMAGE_TYPES.has(file.mimetype)) return cb(null, true);
      return cb(new Error('Разрешены только изображения JPG, PNG, WebP или GIF'));
    }
    cb(new Error('Недопустимое поле файла'));
  }
});

function uploadMediaMiddleware(req, res, next) {
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'image', maxCount: 1 }
  ])(req, res, (err) => {
    if (!err) {
      const imageFile = req.files?.image?.[0];
      if (imageFile && imageFile.size > MAX_IMAGE_BYTES) {
        fs.unlink(imageFile.path, () => {});
        return res.status(400).json({ error: 'Фото слишком большое (максимум 15 МБ)' });
      }
      return next();
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Файл слишком большой (видео до 200 МБ, фото до 15 МБ)' });
    }
    return res.status(400).json({ error: err.message || 'Ошибка загрузки файла' });
  });
}

router.get('/', authMiddleware, techniqueController.listTechniques);
router.post('/', authMiddleware, uploadMediaMiddleware, techniqueController.createTechnique);
router.delete('/:id', authMiddleware, techniqueController.deleteTechnique);

module.exports = router;