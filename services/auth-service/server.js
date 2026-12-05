import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';

dotenv.config();

const app = express();

// Разрешаем запросы с фронтенда и от других сервисов
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.use('/auth', authRoutes);

// Простая проверка, что сервис жив
app.get('/', (req, res) => {
    res.json({ service: 'auth-service', status: 'running' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`🔐 Auth Service запущен на порту ${PORT}`);
});