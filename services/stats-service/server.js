import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import statsRoutes from './routes/stats.js';

dotenv.config();

const app = express();

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

app.use('/', statsRoutes);

app.get('/', (req, res) => {
    res.json({ service: 'stats-service', status: 'running' });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
    console.log(`📊 Stats Service запущен на порту ${PORT}`);
});