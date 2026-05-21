const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { generateImage } = require('../services/imageService');

/**
 * POST /api/generate
 * Accepts multipart/form-data with optional file fields.
 */
router.post(
  '/',
  upload.fields([
    { name: 'garmentImage', maxCount: 1 },
    { name: 'colorImage', maxCount: 1 },
    { name: 'fabricImage', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const { garmentText, colorHex, fabricText } = req.body;
      const files = req.files || {};

      const garmentImagePath = files.garmentImage?.[0]?.path || null;
      const colorImagePath = files.colorImage?.[0]?.path || null;
      const fabricImagePath = files.fabricImage?.[0]?.path || null;

      // Validate — at least one garment input
      if (!garmentImagePath && !garmentText) {
        return res.status(400).json({ success: false, error: 'Garment design is required (image or text).' });
      }
      // Validate — at least one color input
      if (!colorHex && !colorImagePath) {
        return res.status(400).json({ success: false, error: 'Color input is required (hex or image).' });
      }
      // Validate — at least one fabric input
      if (!fabricImagePath && !fabricText) {
        return res.status(400).json({ success: false, error: 'Fabric/material is required (image or text).' });
      }
      // Validate hex format if provided
      if (colorHex && !/^#[0-9A-Fa-f]{6}$/.test(colorHex)) {
        return res.status(400).json({ success: false, error: 'Invalid hex color format. Use #RRGGBB.' });
      }

      const result = await generateImage({
        garmentImagePath,
        garmentText,
        colorHex,
        colorImagePath,
        fabricImagePath,
        fabricText,
      });

      const metadata = {
        garmentInput: garmentImagePath ? `Image (${files.garmentImage[0].originalname})` : `Text — ${garmentText}`,
        color: `${result.colorHex}`,
        fabricInput: fabricImagePath ? `Image (${files.fabricImage[0].originalname})` : `Text — ${fabricText}`,
        imageSize: `${result.width} × ${result.height}`,
        quality: 'High (FLUX)',
        prompt: result.prompt,
        generatedAt: result.generatedAt,
        filename: result.filename,
      };

      res.json({ success: true, imageUrl: result.imageUrl, metadata });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
