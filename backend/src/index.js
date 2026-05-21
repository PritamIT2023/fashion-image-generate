require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');

const generateRoutes = require('./routes/generate');
const saveRoutes = require('./routes/save');
const historyRoutes = require('./routes/history');
const downloadRoutes = require('./routes/download');
const errorMiddleware = require('./middleware/error');

const app = express();
const PORT = process.env.PORT || 3001;
const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

// Ensure storage directories exist
fs.ensureDirSync(path.join(STORAGE_PATH, 'outputs'));
fs.ensureDirSync(path.join(STORAGE_PATH, 'uploads'));
fs.ensureDirSync(path.join(STORAGE_PATH, 'records'));
fs.ensureDirSync(path.join(STORAGE_PATH, 'templates'));

app.use(cors());
app.use(express.json());

// Serve generated output images statically
app.use('/outputs', express.static(path.resolve(STORAGE_PATH, 'outputs')));

// Routes
app.use('/api/generate', generateRoutes);
app.use('/api/save', saveRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/download', downloadRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Centralized error handler
app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Fashion Image Generator backend running on port ${PORT}`);
});
