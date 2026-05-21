const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');

const STORAGE_PATH = process.env.STORAGE_PATH || './storage';
const RECORDS_FILE = path.resolve(STORAGE_PATH, 'records', 'generations.json');

/**
 * GET /api/history
 * Returns all saved generation records.
 */
router.get('/', async (req, res, next) => {
  try {
    if (!(await fs.pathExists(RECORDS_FILE))) {
      return res.json({ success: true, records: [] });
    }
    const records = await fs.readJson(RECORDS_FILE);
    res.json({ success: true, records });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
