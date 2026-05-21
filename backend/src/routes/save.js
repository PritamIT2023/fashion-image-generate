const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

const STORAGE_PATH = process.env.STORAGE_PATH || './storage';
const RECORDS_FILE = path.resolve(STORAGE_PATH, 'records', 'generations.json');

/**
 * POST /api/save
 * Body: { imageUrl, metadata, rating, comment }
 */
router.post('/', async (req, res, next) => {
  try {
    const { imageUrl, metadata, rating, comment } = req.body;

    if (!imageUrl || !metadata) {
      return res.status(400).json({ success: false, error: 'imageUrl and metadata are required.' });
    }
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, error: 'Rating (1–5) is required before saving.' });
    }

    // Load existing records or start fresh
    let records = [];
    if (await fs.pathExists(RECORDS_FILE)) {
      records = await fs.readJson(RECORDS_FILE);
    }

    const record = {
      id: uuidv4(),
      imageUrl,
      metadata,
      rating,
      comment: comment || '',
      savedAt: new Date().toISOString(),
    };

    records.unshift(record); // newest first
    await fs.writeJson(RECORDS_FILE, records, { spaces: 2 });

    res.json({ success: true, record });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
