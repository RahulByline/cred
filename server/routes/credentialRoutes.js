const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  getCredentials,
  getCredential,
  getPassword,
  createCredential,
  updateCredential,
  addCredentialUser,
  updateCredentialUser,
  deleteCredentialUser,
  deleteCredential,
  toggleFavorite,
  uploadIcon,
  deleteIcon,
  importFromExcel,
  downloadTemplate,
} = require('../controllers/credentialController');
const { authenticate } = require('../middleware/auth');
const { sensitiveOpLimiter } = require('../middleware/rateLimiter');
const { upload, handleUploadError } = require('../middleware/upload');

// Configure multer for Excel file uploads (memory storage)
const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'text/csv', // .csv
    ];
    const allowedExtensions = /xlsx|xls|csv/;
    const extname = allowedExtensions.test(file.originalname.toLowerCase().split('.').pop());
    
    if (allowedTypes.includes(file.mimetype) || extname) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files (.xlsx, .xls) and CSV files are allowed!'), false);
    }
  },
});

// All routes require authentication
router.use(authenticate);

// Excel import/export routes (must be before /:id routes)
router.get('/template', downloadTemplate);
router.post('/import', excelUpload.single('file'), importFromExcel);

router.route('/')
  .get(getCredentials)
  .post(createCredential);

router.route('/:id')
  .get(getCredential)
  .put(updateCredential)
  .delete(deleteCredential);

router.patch('/:id/favorite', toggleFavorite);

// Icon upload route
router.post('/:id/icon', upload.single('icon'), handleUploadError, uploadIcon);
router.delete('/:id/icon', deleteIcon);

// Credential user management routes
router.route('/:id/users')
  .post(addCredentialUser);

router.route('/:id/users/:userId')
  .put(updateCredentialUser)
  .delete(deleteCredentialUser);

router.get('/:id/users/:userId/password', sensitiveOpLimiter, getPassword);

module.exports = router;
