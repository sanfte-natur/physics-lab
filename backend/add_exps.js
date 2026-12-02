require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'physics_lab',
});

const query = `
INSERT INTO experiments (id, title, category, description, difficulty) VALUES 
(1, 'Математический маятник', 'Механика', 'Исследование колебаний', 2), 
(2, 'Свободное падение', 'Механика', 'Падение тела', 1), 
(3, 'Наклонная плоскость', 'Механика', 'Движение по плоскости', 2), 
(4, 'Закон Ома', 'Электричество', 'Зависимость тока от напряжения', 2), 
(5, 'Колебательный контур', 'Электричество', 'Электромагнитные колебания', 3), 
(6, 'Преломление света', 'Оптика', 'Закон Снеллиуса', 2) 
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;
`;

pool.query(query)
    .then(() => {
        console.log("=========================================");
        console.log("ОПЫТЫ УСПЕШНО ДОБАВЛЕНЫ В БАЗУ!");
        console.log("=========================================");
        process.exit(0);
    })
    .catch(e => {
        console.error("Ошибка:", e.message);
        process.exit(1);
    });