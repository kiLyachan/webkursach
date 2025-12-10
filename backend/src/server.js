import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Импорт маршрутов
import authRoutes from './routes/authRoutes.js';
import componentRoutes from './routes/componentRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import buildRoutes from './routes/buildRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import userRoutes from './routes/userRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Логирование всех запросов для отладки
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Маршруты
app.use('/api/auth', authRoutes);
app.use('/api/components', componentRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/builds', buildRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/users', userRoutes);

// Логирование всех запросов для отладки
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Базовый маршрут
app.get('/', (req, res) => {
  res.json({ 
    message: 'API веб-приложения курсовой работы',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      components: '/api/components',
      categories: '/api/categories',
      builds: '/api/builds',
      orders: '/api/orders',
      comments: '/api/comments',
      stats: '/api/stats',
      users: '/api/users'
    }
  });
});

// Обработка 404 - маршрут не найден (должен быть ПОСЛЕ всех маршрутов)
app.use((req, res) => {
  console.log(`404 - Маршрут не найден: ${req.method} ${req.path}`);
  res.status(404).json({ 
    error: 'Маршрут не найден',
    path: req.path,
    method: req.method,
    availableRoutes: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET /api/auth/profile',
      'PUT /api/auth/avatar',
      'PUT /api/auth/profile'
    ]
  });
});

// Обработка ошибок
app.use((err, req, res, next) => {
  console.error('Ошибка сервера:', err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
  console.log(`API доступно по адресу: http://localhost:${PORT}`);
});

