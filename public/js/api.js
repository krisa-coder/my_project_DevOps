const AUTH_API = 'http://localhost:3001';
const MEMES_API = 'http://localhost:3002';
const STATS_API = 'http://localhost:3003';

function getToken() { return localStorage.getItem('memehub_token'); }
function setToken(token) { localStorage.setItem('memehub_token', token); }
function clearToken() { localStorage.removeItem('memehub_token'); }

async function request(baseUrl, path, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(baseUrl + path, { ...options, headers: { ...headers, ...options.headers } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
    return data;
}

export const api = {
    async getMemes() { 
        return request(MEMES_API, '/memes'); 
    },
    
    async createMeme(meme) {
        return request(MEMES_API, '/memes', {
            method: 'POST',
            body: JSON.stringify({ title: meme.title, imageUrl: meme.imageUrl, caption: meme.caption })
        });
    },
    
    async updateMeme(memeId, data) {
        return request(MEMES_API, `/memes/${memeId}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async deleteMeme(memeId) {
        return request(MEMES_API, `/memes/${memeId}`, { method: 'DELETE' });
    },
    
    async likeMeme(memeId) { 
        return request(MEMES_API, `/memes/${memeId}/like`, { method: 'POST' }); 
    },
    
    async register(username, password) {
        const data = await request(AUTH_API, '/auth/register', { 
            method: 'POST', 
            body: JSON.stringify({ username, password }) 
        });
        setToken(data.token); 
        return data.user;
    },
    
    async login(username, password) {
        const data = await request(AUTH_API, '/auth/login', { 
            method: 'POST', 
            body: JSON.stringify({ username, password }) 
        });
        setToken(data.token); 
        return data.user;
    },
    
    async getCurrentUser() {
        const token = getToken();
        if (!token) return null;
        try {
            await request(MEMES_API, '/memes');
            const payload = JSON.parse(atob(token.split('.')[1]));
            return { id: payload.id, username: payload.username };
        } catch {
            clearToken(); 
            return null;
        }
    },
    
    async logout() { 
        clearToken(); 
    },

    // Новые методы для статистики
    async getStatsOverview() {
        return request(STATS_API, '/stats/overview');
    },

    async getTopMemes() {
        return request(STATS_API, '/stats/memes/top');
    },

    async getUserActivity() {
        return request(STATS_API, '/stats/users/activity');
    }
};