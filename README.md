# Fashion Image Generator

A full-stack fashion image generation app powered by the **Hugging Face FLUX.1-schnell** model. Users describe or upload a garment design, pick a color, and specify a fabric — the backend constructs a tailored prompt and calls the FLUX API to generate a photorealistic product image. Results can be rated, saved, and browsed in a history gallery.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Ant Design 5 + React Router v6 + Axios |
| Backend | Node.js + Express.js |
| AI Model | Hugging Face FLUX.1-schnell (via Inference API) |
| Image Processing | Sharp (dominant color sampling) |
| File Uploads | Multer |
| Storage | Local filesystem (JSON records + PNG outputs) |

---

## Features

- **Flexible garment input** — upload a reference image or describe the garment in text
- **Flexible color input** — use a color picker, type a hex value, or upload a color reference image (dominant color is sampled automatically via Sharp)
- **Flexible fabric input** — upload a fabric texture image or describe the material in text
- **Smart FLUX prompt builder** — constructs optimized prompts for all four input combinations (text-only, garment image, fabric image, both images)
- **3-screen generation flow** — input form → loading state → result viewer
- **Result screen** — displays generated image, generation metadata, and the FLUX prompt used
- **Download** — download the generated PNG directly from the result screen
- **Rate & save** — give a 1–5 star rating and optional comment before saving to history
- **History gallery** — browse all saved generations with metadata, ratings, and comments
- **Health check endpoint** — `GET /health`

---

## Project Structure

```
fashion-image-generator/
├── frontend/                  # React + Vite app
│   ├── src/
│   │   ├── pages/
│   │   │   ├── GeneratePage.jsx   # Main 3-screen generation flow
│   │   │   └── HistoryPage.jsx    # Saved generations gallery
│   │   ├── components/
│   │   │   └── ResultScreen.jsx   # Result display + rating + save UI
│   │   ├── utils/
│   │   │   └── api.js             # Axios API helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   └── vite.config.js
│
└── backend/                   # Node.js + Express API
    ├── src/
    │   ├── index.js               # Entry point, static output serving
    │   ├── routes/
    │   │   ├── generate.js        # POST /api/generate
    │   │   ├── save.js            # POST /api/save
    │   │   ├── history.js         # GET  /api/history
    │   │   └── download.js        # GET  /api/download/:y/:m/:d/:file
    │   ├── services/
    │   │   └── imageService.js    # FLUX prompt building + HF API call
    │   └── middleware/
    │       ├── upload.js          # Multer configuration
    │       └── error.js           # Centralized error handler
    └── storage/
        ├── uploads/               # Temporarily stored uploaded files
        ├── outputs/               # Generated images organised by YYYY/MM/DD/
        ├── templates/             # Reserved for garment base images
        └── records/
            └── generations.json   # All saved generation records
```

---

## Setup Instructions

### Prerequisites
- Node.js 18+
- npm 9+
- A Hugging Face account with an access token that has **"Make calls to Inference Providers"** permission

### 1. Configure Environment Variables

Create `backend/.env`:

```env
HF_TOKEN=hf_your_token_here
HF_MODEL=black-forest-labs/FLUX.1-schnell   # optional, this is the default
PORT=3001                                    # optional, default 3001
STORAGE_PATH=./storage                       # optional, default ./storage
```

> Get your token at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens). Create a **fine-grained token** and enable the *"Make calls to Inference Providers"* permission.

### 2. Install Backend Dependencies

```bash
cd fashion-image-generator/backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd fashion-image-generator/frontend
npm install
```

### 4. Start the Backend

```bash
cd fashion-image-generator/backend
npm run dev   # uses nodemon (auto-reload)
# or
npm start
```

Backend runs at: **http://localhost:3001**

### 5. Start the Frontend

```bash
cd fashion-image-generator/frontend
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/generate` | Generate garment image (multipart/form-data) |
| `POST` | `/api/save` | Save a generation record with rating |
| `GET` | `/api/history` | Get all saved generation records |
| `GET` | `/api/download/:y/:m/:d/:filename` | Download a generated image |
| `GET` | `/health` | Health check |

### POST /api/generate — Form Fields

At least one garment input, one color input, and one fabric input are required.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `garmentImage` | File | one of | Garment reference image (PNG/JPG/WEBP, max 10MB) |
| `garmentText` | String | one of | Garment description e.g. `"Silk Kurta"` |
| `colorHex` | String | one of | Hex color e.g. `#E00B48` |
| `colorImage` | File | one of | Color reference image — dominant color is sampled |
| `fabricImage` | File | one of | Fabric swatch image |
| `fabricText` | String | one of | Fabric description e.g. `"Silk"` |

### POST /api/save — Body (JSON)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `imageUrl` | String | yes | Path returned by `/api/generate` |
| `metadata` | Object | yes | Metadata object returned by `/api/generate` |
| `rating` | Number | yes | Star rating 1–5 |
| `comment` | String | no | Optional text comment |

---

## How Image Generation Works

1. **Color resolution** — if a `colorImage` is uploaded, Sharp samples its dominant RGB channel to derive the effective hex color; otherwise the provided `colorHex` is used.
2. **Prompt construction** — `imageService.js` builds an optimised FLUX prompt based on the combination of inputs provided:
   - *Text only* — luxury fashion photography prompt with garment, fabric, and color description.
   - *Garment image only* — instructs FLUX to preserve the garment structure while applying color/fabric.
   - *Fabric image only* — instructs FLUX to generate the garment shape while applying the texture reference.
   - *Both images* — instructs FLUX to combine both reference images.
3. **FLUX API call** — the prompt is sent to `https://router.huggingface.co/hf-inference/models/<HF_MODEL>` with `Authorization: Bearer <HF_TOKEN>`.
4. **Storage** — the returned PNG binary is written to `storage/outputs/YYYY/MM/DD/<uuid>.png` and served statically at `/outputs/…`.

---

## Environment Variables

All variables go in `backend/.env`:

```env
HF_TOKEN=hf_your_token_here          # Required — Hugging Face access token
HF_MODEL=black-forest-labs/FLUX.1-schnell  # Optional — model to use (default shown)
PORT=3001                             # Optional — backend port (default 3001)
STORAGE_PATH=./storage                # Optional — storage root (default ./storage)
```
