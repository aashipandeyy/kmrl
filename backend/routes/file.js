const express = require('express');
const router = express.Router();

const {uploadFile, getFileById, listFiles, deleteFile} = require('../controllers/file');

const { auth } = require('../middlewares/auth');

const File = require('../models/File');

router.post('/upload', auth, uploadFile);
router.get('/:id', auth, getFileById);
router.get('/list-files', auth, listFiles);
router.delete('/delete/:id', auth, deleteFile);

module.exports = router;