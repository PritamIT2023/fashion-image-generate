const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');

const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

/**
 * GET /api/download/:year/:month/:day/:filename
 * Streams the generated PNG for download.
 */
router.get('/:year/:month/:day/:filename', async (req, res, next) => {
  try {
    const { year, month, day, filename } = req.params;

    // Sanitize — only allow safe filenames (no path traversal)
    if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month) || !/^\d{2}$/.test(day)) {
      return res.status(400).json({ success: false, error: 'Invalid date path.' });
    }
    if (!/^[\w\-]+\.png$/.test(filename)) {
      return res.status(400).json({ success: false, error: 'Invalid filename.' });
    }

    const filePath = path.resolve(STORAGE_PATH, 'outputs', year, month, day, filename);

    // Ensure the resolved path stays within storage/outputs
    const outputsRoot = path.resolve(STORAGE_PATH, 'outputs');
    if (!filePath.startsWith(outputsRoot)) {
      return res.status(403).json({ success: false, error: 'Forbidden.' });
    }

    if (!(await fs.pathExists(filePath))) {
      return res.status(404).json({ success: false, error: 'File not found.' });
    }

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'image/png');
    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
