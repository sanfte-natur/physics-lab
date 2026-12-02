require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'physics_lab',
});

console.log("Запуск создания админа...");
console.log("База данных:", process.env.DB_NAME);

const hash = bcrypt.hashSync('123456', 10);

const query = `
    INSERT INTO users (username, email, password_hash, role) 
    VALUES ('@admin', 'admin@mail.com', $1, 'admin') 
    ON CONFLICT (email) DO UPDATE SET password_hash = $1, role = 'admin'
`;

pool.query(query, [hash], (err, res) => {
    if (err) {
        console.log("ОШИБКА БАЗЫ ДАННЫХ:", err.message);
    } else {
        console.log("АДМИН УСПЕШНО СОЗДАН!");
        console.log("Email: admin@mail.com");
        console.log("Пароль: 123456");
    }
    pool.end();
});