require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json({ limit: '5mb' }));

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

function auth(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'No token' });
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid token' });
    }
}

function adminOnly(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
}

app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) return res.status(400).json({ error: 'All fields required' });
        
        const hash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, role',
            [username, email, hash]
        );
        const user = result.rows[0];
        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
        
        res.status(201).json({ user, token });
    } catch (e) {
        if (e.code === '23505') return res.status(409).json({ error: 'Email or username taken' });
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

        const user = result.rows[0];
        const ok = await bcrypt.compare(password, user.password_hash);
        if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
        
        res.json({
            user: { id: user.id, username: user.username, email: user.email, role: user.role, avatar_url: user.avatar_url, bio: user.bio },
            token
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/experiments', async (req, res) => {
    try {
        const r = await pool.query('SELECT * FROM experiments ORDER BY id');
        res.json(r.rows);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/results', auth, async (req, res) => {
    try {
        const { experiment_id, params, result_data } = req.body;
        const r = await pool.query(
            'INSERT INTO results (user_id, experiment_id, params, result_data) VALUES ($1, $2, $3, $4) RETURNING *',
            [req.user.id, experiment_id, params || {}, result_data || {}]
        );
        
        await pool.query(
            'INSERT INTO achievements (user_id, experiment_id) VALUES ($1, $2) ON CONFLICT (user_id, experiment_id) DO NOTHING',
            [req.user.id, experiment_id]
        );
        
        res.status(201).json(r.rows[0]);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/results/me', auth, async (req, res) => {
    try {
        const r = await pool.query(
            `SELECT r.*, e.title, e.category 
             FROM results r 
             JOIN experiments e ON e.id = r.experiment_id 
             WHERE r.user_id = $1 
             ORDER BY r.created_at DESC`,
            [req.user.id]
        );
        res.json(r.rows);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/admin/stats', auth, adminOnly, async (req, res) => {
    try {
        const users = await pool.query('SELECT COUNT(*) FROM users');
        const exps = await pool.query('SELECT COUNT(*) FROM experiments');
        const results = await pool.query('SELECT COUNT(*) FROM results');
        res.json({
            users: Number(users.rows[0].count),
            experiments: Number(exps.rows[0].count),
            results: Number(results.rows[0].count)
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/admin/users', auth, adminOnly, async (req, res) => {
    try {
        const r = await pool.query('SELECT id, username, email, role FROM users ORDER BY id');
        res.json(r.rows);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.delete('/api/admin/users/:id', auth, adminOnly, async (req, res) => {
    try {
        await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/admin/experiments', auth, adminOnly, async (req, res) => {
    try {
        const { title, category, description, difficulty } = req.body;
        if (!title || !category) return res.status(400).json({ error: 'Title and category required' });
        
        const r = await pool.query(
            'INSERT INTO experiments (title, category, description, difficulty) VALUES ($1, $2, $3, $4) RETURNING *',
            [title, category, description || '', difficulty || 1]
        );
        res.status(201).json(r.rows[0]);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.delete('/api/admin/experiments/:id', auth, adminOnly, async (req, res) => {
    try {
        await pool.query('DELETE FROM experiments WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/health', async (req, res) => {
    try {
        const r = await pool.query('SELECT NOW() AS now');
        res.json({ status: 'ok', db_time: r.rows[0].now });
    } catch (e) {
        res.status(500).json({ status: 'error', message: e.message });
    }
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

pool.query('SELECT NOW()')
    .then(() => {
        console.log('PostgreSQL connected');
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server: http://0.0.0.0:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('DB connection failed:', err.message);
        process.exit(1);
    });