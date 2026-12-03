require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

async function fixSequence() {
    try {
        console.log('Исправление последовательности ID...');
        
        // Сбрасываем счетчик ID для таблицы experiments
        await pool.query(`
            SELECT setval('experiments_id_seq', (SELECT MAX(id) FROM experiments));
        `);
        
        console.log('Последовательность ID успешно исправлена!');
        process.exit(0);
    } catch (err) {
        console.error('Ошибка:', err.message);
        process.exit(1);
    }
}

fixSequence();