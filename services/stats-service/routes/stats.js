import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// Принять событие от других сервисов
router.post('/events', async (req, res) => {
    try {
        const { event_type, data, timestamp } = req.body;
        
        if (!event_type) {
            return res.status(400).json({ error: 'event_type обязателен' });
        }

        await pool.query(
            `INSERT INTO stats_events (event_type, data, created_at)
             VALUES ($1, $2, $3)`,
            [event_type, JSON.stringify(data), timestamp || new Date()]
        );

        res.json({ message: 'Событие сохранено' });
    } catch (err) {
        console.error('Ошибка сохранения события:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Общая статистика
router.get('/stats/overview', async (req, res) => {
    try {
        const totalMemes = await pool.query('SELECT COUNT(*)::int FROM memes');
        const totalUsers = await pool.query('SELECT COUNT(*)::int FROM users');
        const totalLikes = await pool.query('SELECT COUNT(*)::int FROM likes');
        const totalEvents = await pool.query('SELECT COUNT(*)::int FROM stats_events');

        res.json({
            totalMemes: totalMemes.rows[0].count,
            totalUsers: totalUsers.rows[0].count,
            totalLikes: totalLikes.rows[0].count,
            totalEvents: totalEvents.rows[0].count
        });
    } catch (err) {
        console.error('Ошибка получения статистики:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Топ мемов по лайкам
router.get('/stats/memes/top', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT m.id, m.title, m.image_url AS "imageUrl", 
                   COUNT(l.user_id)::int AS "likesCount"
            FROM memes m
            LEFT JOIN likes l ON l.meme_id = m.id
            GROUP BY m.id
            ORDER BY "likesCount" DESC
            LIMIT 10
        `);
        res.json(result.rows);
    } catch (err) {
        console.error('Ошибка получения топ мемов:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Активность пользователей (количество действий)
router.get('/stats/users/activity', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT u.username, COUNT(se.id)::int AS "actionsCount"
            FROM users u
            LEFT JOIN stats_events se ON (se.data::json->>'userId')::int = u.id
            GROUP BY u.id
            ORDER BY "actionsCount" DESC
            LIMIT 10
        `);
        res.json(result.rows);
    } catch (err) {
        console.error('Ошибка получения активности:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Все события (для отладки)
router.get('/events', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM stats_events ORDER BY created_at DESC LIMIT 50'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Ошибка получения событий:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

export default router;