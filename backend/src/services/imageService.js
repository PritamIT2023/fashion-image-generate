const axios = require('axios');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');

const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

function getHFApiUrl() {
  const model = process.env.HF_MODEL || 'black-forest-labs/FLUX.1-schnell';
  return `https://router.huggingface.co/hf-inference/models/${model}`;
}

/**
 * Convert a hex color to a human-readable description for the prompt.
 * E.g. "#FF0000" → "vivid crimson red (#FF0000)"
 */
function hexToColorDescription(hex) {
  if (!hex) return 'neutral';
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2 / 255;

  if (lightness < 0.15) return `deep black (${hex})`;
  if (lightness > 0.88) return `pure white (${hex})`;

  if (r > g && r > b) return `${lightness > 0.6 ? 'light ' : lightness < 0.35 ? 'vivid ' : ''}crimson red (${hex})`;
  if (g > r && g > b) return `${lightness > 0.6 ? 'light ' : lightness < 0.35 ? 'deep ' : ''}green (${hex})`;
  if (b > r && b > g) return `${lightness > 0.6 ? 'light ' : lightness < 0.35 ? 'deep ' : ''}blue (${hex})`;
  if (r > b && g > b) return `${lightness > 0.6 ? 'light ' : ''}golden yellow (${hex})`;
  if (r > g && b > g) return `${lightness > 0.6 ? 'light ' : ''}royal purple (${hex})`;
  if (g > r && b > r) return `${lightness > 0.6 ? 'light ' : ''}teal (${hex})`;

  return `color ${hex}`;
}

/**
 * Build a detailed FLUX prompt from generation inputs.
 *
 * CASE A — text inputs only
 * CASE B — garment image provided
 * CASE C — fabric image provided
 * CASE D — both garment and fabric images provided
 */
function buildPrompt({ garmentText, garmentImagePath, colorHex, fabricText, fabricImagePath }) {
  const hasGarmentImage = !!garmentImagePath;
  const hasFabricImage = !!fabricImagePath;
  const colorDesc = hexToColorDescription(colorHex);
  const garment = garmentText ? garmentText.trim() : 'elegant garment';
  const fabric = fabricText ? fabricText.trim() : 'premium fabric';

  // CASE D — Both garment image and fabric image provided
  if (hasGarmentImage && hasFabricImage) {
    return (
      `Using the provided garment reference image and fabric texture reference image, generate a premium ` +
      `photorealistic fashion product photo. Preserve garment structure while applying realistic ` +
      `${colorDesc} fabric texture and color styling. ` +
      `Studio lighting, ecommerce clothing photography, white background, ultra detailed`
    );
  }

  // CASE B — Garment image provided only
  if (hasGarmentImage) {
    const fabricPart = fabricText ? `${fabric} ` : '';
    return (
      `Create a realistic ecommerce fashion product photo using the provided garment reference image. ` +
      `Apply ${colorDesc} ${fabricPart}fabric texture with premium realistic detailing, ` +
      `studio lighting, white background, ultra realistic clothing photography`
    );
  }

  // CASE C — Fabric image provided only
  if (hasFabricImage) {
    const garmentPart = garmentText ? `${garment} ` : '';
    return (
      `Generate a photorealistic ${garmentPart}fashion garment in ${colorDesc} using the provided fabric texture reference. ` +
      `Maintain realistic textile appearance, luxury fashion photography, ecommerce style, white background`
    );
  }

  // CASE A — Text inputs only
  return (
    `Professional ecommerce fashion photography of a luxurious ${fabric} ${garment} in ${colorDesc} color, ` +
    `highly detailed premium fashion wear, realistic fabric folds, studio lighting, white background, ` +
    `ultra realistic, fashion catalog style`
  );
}

/**
 * Determine the effective color hex.
 * If a color reference image was uploaded, sample its dominant color.
 */
async function resolveColorHex(colorHex, colorImagePath) {
  if (colorImagePath && (await fs.pathExists(colorImagePath))) {
    const { dominant } = await sharp(colorImagePath).stats();
    return `#${dominant.r.toString(16).padStart(2, '0')}${dominant.g.toString(16).padStart(2, '0')}${dominant.b.toString(16).padStart(2, '0')}`;
  }
  return colorHex || '#888888';
}

/**
 * Parse a friendly error message from an HF API error response (arraybuffer).
 */
function parseFriendlyError(err) {
  const status = err.response?.status;

  // Always log the raw HF response for server-side debugging
  if (err.response?.data) {
    try {
      const raw = JSON.parse(Buffer.from(err.response.data).toString());
      console.error('[FLUX] HF error response:', JSON.stringify(raw));
    } catch (_) {
      console.error('[FLUX] HF HTTP status:', status);
    }
  }

  if (err.code === 'ECONNABORTED') {
    return { message: 'Image generation is taking longer than expected. Please try again in a moment.', status: 503 };
  }

  if (status === 403) {
    return {
      message:
        'HF token does not have Inference Providers permission. ' +
        'Create a fine-grained token with "Make calls to Inference Providers" at ' +
        'huggingface.co/settings/tokens, then update HF_TOKEN in .env and restart the server.',
      status: 403,
    };
  }

  if (status === 503) {
    let detail = '';
    try {
      detail = JSON.parse(Buffer.from(err.response.data).toString()).error || '';
    } catch (_) {}
    if (detail.toLowerCase().includes('loading')) {
      return { message: 'The generation model is loading. Please try again in a moment.', status: 503 };
    }
    return { message: 'Image generation is taking longer than expected. Please try again in a moment.', status: 503 };
  }

  if (status === 429) {
    return { message: 'Generation service is temporarily busy. Please try again in a moment.', status: 429 };
  }

  return { message: 'Please try again in a moment.', status: 502 };
}

/**
 * Main image generation service — uses Hugging Face FLUX API.
 *
 * Steps:
 *  1. Resolve effective color (hex or sampled from uploaded image)
 *  2. Build a descriptive prompt (Cases A–D)
 *  3. Call HF FLUX inference API via axios
 *  4. Save image buffer to storage/outputs/YYYY/MM/DD/
 *  5. Return image URL + metadata
 */
async function generateImage({ garmentImagePath, garmentText, colorHex, colorImagePath, fabricImagePath, fabricText }) {
  if (!process.env.HF_TOKEN) {
    throw Object.assign(new Error('HF_TOKEN is not set in environment variables.'), { status: 500 });
  }

  // Step 1 — Resolve color
  const effectiveHex = await resolveColorHex(colorHex, colorImagePath);

  // Step 2 — Build prompt
  const prompt = buildPrompt({ garmentText, garmentImagePath, colorHex: effectiveHex, fabricText, fabricImagePath });
  console.log('[FLUX] Prompt:', prompt);

  // Step 3 — Call HF FLUX inference API
  const hfApiUrl = getHFApiUrl();
  console.log('[FLUX] URL:', hfApiUrl);
  let response;
  try {
    response = await axios.post(
      hfApiUrl,
      { inputs: prompt, parameters: { width: 768, height: 1024, num_inference_steps: 4 } },
      {
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          'Content-Type': 'application/json',
          Accept: 'image/jpeg',
          'x-wait-for-model': 'true',
        },
        responseType: 'arraybuffer',
        timeout: 120000,
      }
    );
  } catch (err) {
    const { message, status } = parseFriendlyError(err);
    throw Object.assign(new Error(message), { status });
  }

  const buffer = Buffer.from(response.data);
  const contentType = response.headers['content-type'] || 'image/jpeg';
  const ext = contentType.includes('png') ? 'png' : 'jpg';

  // Step 4 — Save to dated output folder
  const now = new Date();
  const dateFolder = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
  const outputDir = path.resolve(STORAGE_PATH, 'outputs', dateFolder);
  await fs.ensureDir(outputDir);

  const filename = `garment_output_${uuidv4()}.${ext}`;
  const outputPath = path.join(outputDir, filename);
  await fs.writeFile(outputPath, buffer);

  // Step 5 — Get actual image dimensions
  const { width, height } = await sharp(buffer).metadata();
  const imageUrl = `/outputs/${dateFolder}/${filename}`;

  return {
    filename,
    imageUrl,
    outputPath,
    width: width || 768,
    height: height || 1024,
    colorHex: effectiveHex,
    prompt,
    generatedAt: now.toISOString(),
  };
}

module.exports = { generateImage };
