import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import jwt from 'jsonwebtoken';

const router = Router();

// Функция для отправки событий в Stats Service
async function notifyStats(eventType, data) {
    try {
        await fetch(`${process.env.STATS_SERVICE_URL}/events`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                event_type: eventType, 
                data: data, 
                timestamp: new Date().toISOString() 
            })
        });
    } catch (err) {
        // Если Stats Service еще не запущен или упал, мы не ломаем основную логику
        console.warn(`Не удалось отправить событие в Stats Service: ${eventType}`);
    }
}

// Получить все мемы (Read)
router.get('/', async (req, res) => {
    try {
        const header = req.headers.authorization;
        let userId = null;
        if (header && header.startsWith('Bearer ')) {
            try {
                const payload = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
                userId = payload.id;
            } catch {}
        }

        const result = await pool.query(`
            SELECT 
                m.id, m.title, m.image_url AS "imageUrl", m.caption, m.created_at AS "createdAt",
                u.username AS author, u.id AS "authorId",
                COUNT(l.user_id)::int AS "likesCount",
                COALESCE(bool_or(l.user_id = $1), false) AS "likedByMe"
            FROM memes m
            JOIN users u ON u.id = m.author_id
            LEFT JOIN likes l ON l.meme_id = m.id
            GROUP BY m.id, u.id
            ORDER BY m.created_at DESC
        `, [userId]);

        res.json(result.rows);
    } catch (err) {
        console.error('Ошибка получения мемов:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Создать мем (Create)
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { title, imageUrl, caption } = req.body;
        if (!title || !imageUrl) return res.status(400).json({ error: 'title и imageUrl обязательны' });

        const result = await pool.query(
            `INSERT INTO memes (title, image_url, caption, author_id)
             VALUES ($1, $2, $3, $4)
             RETURNING id, title, image_url AS "imageUrl", caption, created_at AS "createdAt"`,
            [title, imageUrl, caption || '', req.user.id]
        );

        // Отправляем событие в Stats Service
        await notifyStats('meme_created', { memeId: result.rows[0].id, userId: req.user.id });

        res.status(201).json({
            ...result.rows[0],
            author: req.user.username,
            authorId: req.user.id,
            likesCount: 0,
            likedByMe: false
        });
    } catch (err) {
        console.error('Ошибка создания мема:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Обновить мем (Update)
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const memeId = parseInt(req.params.id);
        const { title, imageUrl, caption } = req.body;

        const result = await pool.query(
            `UPDATE memes 
             SET title = COALESCE($1, title), 
                 image_url = COALESCE($2, image_url), 
                 caption = COALESCE($3, caption)
             WHERE id = $4 AND author_id = $5
             RETURNING id, title, image_url AS "imageUrl", caption, created_at AS "createdAt"`,
            [title, imageUrl, caption, memeId, req.user.id]
        );

        if (result.rows.length === 0) return res.status(404).json({ error: 'Мем не найден или нет прав' });

        await notifyStats('meme_updated', { memeId: memeId, userId: req.user.id });

        res.json({ ...result.rows[0], author: req.user.username, authorId: req.user.id });
    } catch (err) {
        console.error('Ошибка обновления:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Удалить мем (Delete)
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const memeId = parseInt(req.params.id);

        const result = await pool.query(
            'DELETE FROM memes WHERE id = $1 AND author_id = $2 RETURNING id',
            [memeId, req.user.id]
        );

        if (result.rows.length === 0) return res.status(404).json({ error: 'Мем не найден или нет прав' });

        await notifyStats('meme_deleted', { memeId: memeId, userId: req.user.id });

        res.json({ message: 'Мем удалён' });
    } catch (err) {
        console.error('Ошибка удаления:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Поставить/снять лайк
router.post('/:id/like', authMiddleware, async (req, res) => {
    try {
        const memeId = parseInt(req.params.id);
        const userId = req.user.id;

        const existing = await pool.query('SELECT 1 FROM likes WHERE user_id = $1 AND meme_id = $2', [userId, memeId]);
        
        if (existing.rows.length > 0) {
            await pool.query('DELETE FROM likes WHERE user_id = $1 AND meme_id = $2', [userId, memeId]);
        } else {
            await pool.query('INSERT INTO likes (user_id, meme_id) VALUES ($1, $2)', [userId, memeId]);
        }

        const count = await pool.query('SELECT COUNT(*)::int FROM likes WHERE meme_id = $1', [memeId]);
        const liked = await pool.query('SELECT 1 FROM likes WHERE user_id = $1 AND meme_id = $2', [userId, memeId]);

        // Отправляем событие лайка
        await notifyStats('meme_liked', { memeId: memeId, userId: userId });

        res.json({ likesCount: count.rows[0].count, liked: liked.rows.length > 0 });
    } catch (err) {
        console.error('Ошибка лайка:', err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

export default router;