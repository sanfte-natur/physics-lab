require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

async function initDB() {
    try {
        console.log('Создание таблиц...');
        
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(20) DEFAULT 'user',
                avatar_url TEXT,
                bio TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS experiments (
                id SERIAL PRIMARY KEY,
                title VARCHAR(100) NOT NULL,
                category VARCHAR(50) NOT NULL,
                description TEXT,
                difficulty INTEGER DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS results (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                experiment_id INTEGER REFERENCES experiments(id) ON DELETE CASCADE,
                params JSONB,
                result_data JSONB,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS achievements (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                experiment_id INTEGER REFERENCES experiments(id) ON DELETE CASCADE,
                completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, experiment_id)
            );
        `);

        console.log('Добавление опытов...');
        await pool.query(`
            INSERT INTO experiments (id, title, category, description, difficulty) VALUES 
            (1, 'Математический маятник', 'Механика', 'Исследование колебаний', 2), 
            (2, 'Свободное падение', 'Механика', 'Падение тела', 1), 
            (3, 'Наклонная плоскость', 'Механика', 'Движение по плоскости', 2), 
            (4, 'Закон Ома', 'Электричество', 'Зависимость тока от напряжения', 2), 
            (5, 'Колебательный контур', 'Электричество', 'Электромагнитные колебания', 3), 
            (6, 'Преломление света', 'Оптика', 'Закон Снеллиуса', 2) 
            ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;
        `);

        console.log('Создание админа...');
        const hash = await bcrypt.hash('123456', 10);
        await pool.query(`
            INSERT INTO users (username, email, password_hash, role) 
            VALUES ('@admin', 'admin@mail.com', $1, 'admin') 
            ON CONFLICT (email) DO UPDATE SET password_hash = $1, role = 'admin'
        `, [hash]);

        console.log('БАЗА ДАННЫХ УСПЕШНО ИНИЦИАЛИЗИРОВАНА!');
        process.exit(0);
    } catch (err) {
        console.error('Ошибка инициализации:', err.message);
        process.exit(1);
    }
}

initDB();