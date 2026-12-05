import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import memesRoutes from './routes/memes.js';

dotenv.config();

const app = express();
const __dirname = dirname(fileURLToPath(import.meta.url));

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

// Раздача фронтенда
app.use(express.static(join(__dirname, 'public')));

// Health-check для проверок
app.get('/health', (req, res) => {
    res.json({ service: 'memes-service', status: 'running' });
});

app.use('/memes', memesRoutes);

// SPA fallback
app.get('*', (req, res) => {
    res.sendFile(join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
    console.log(`🎭 Memes Service запущен на порту ${PORT}`);
});