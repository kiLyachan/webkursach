# Быстрый старт проекта

## Шаг 1: Настройка базы данных PostgreSQL

1. Убедитесь, что PostgreSQL установлен и запущен
2. Создайте базу данных:
```sql
CREATE DATABASE webkursach;
```

3. Примените схему базы данных:
```bash
psql -U postgres -d webkursach -f schema.sql
```

Или через командную строку Windows:
```cmd
psql -U postgres -d webkursach -f schema.sql
```

## Шаг 2: Настройка бэкенда

1. Перейдите в директорию бэкенда:
```bash
cd backend
```

2. Установите зависимости:
```bash
npm install
```

3. Создайте файл `.env` в директории `backend/`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=webkursach
DB_USER=postgres
DB_PASSWORD=ваш_пароль_postgres

JWT_SECRET=your-secret-key-change-in-production-2025
PORT=3000
```

**Важно:** Замените `ваш_пароль_postgres` на ваш реальный пароль PostgreSQL.

4. Запустите сервер:
```bash
npm start
```

Или для разработки с автоматической перезагрузкой:
```bash
npm run dev
```

Сервер будет доступен по адресу: `http://localhost:3000`

## Шаг 3: Запуск фронтенда

### Вариант 1: Простой способ (открыть в браузере)

1. Откройте файл `frontend/index.html` в браузере
2. **Важно:** Из-за CORS политики браузера, для работы с API нужно использовать веб-сервер

### Вариант 2: Через локальный веб-сервер (рекомендуется)

#### Python (если установлен):
```bash
cd frontend
python -m http.server 8000
```

#### Node.js (если установлен):
```bash
cd frontend
npx http-server -p 8000
```

#### Live Server (расширение VS Code):
- Установите расширение "Live Server" в VS Code
- Правой кнопкой на `frontend/index.html` → "Open with Live Server"

Фронтенд будет доступен по адресу: `http://localhost:8000`

## Шаг 4: Проверка работы

1. Откройте браузер и перейдите на `http://localhost:8000` (или другой порт, если использовали другой)
2. Попробуйте зарегистрировать нового пользователя
3. Войдите в систему
4. Просмотрите каталог комплектующих
5. Создайте сборку компьютера

## Тестовые пользователи

После применения `schema.sql` созданы тестовые пользователи:
- **admin** / пароль: `admin` (роль: admin)
- **user1** / пароль: `user1` (роль: user)

**Внимание:** Пароли в тестовых данных не хешированы правильно. Для реального использования зарегистрируйте пользователей через форму регистрации.

## Структура проекта

```
webkursach/
├── backend/              # Node.js сервер
│   ├── src/
│   │   ├── config/      # Конфигурация БД
│   │   ├── models/      # Модели данных
│   │   ├── controllers/ # Контроллеры
│   │   ├── routes/      # API маршруты
│   │   ├── middleware/  # Middleware
│   │   └── server.js    # Главный файл
│   ├── package.json
│   └── .env             # Создайте этот файл!
├── frontend/            # HTML/CSS/JS клиент
│   ├── css/
│   ├── js/
│   └── *.html
└── schema.sql          # Схема БД
```

## API Endpoints

После запуска сервера доступны следующие endpoints:

- `GET http://localhost:3000/` - Информация об API
- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход
- `GET /api/components` - Список комплектующих
- `GET /api/components/optimal?budget=100000` - Оптимальные комплектующие
- `POST /api/builds` - Создать сборку
- `GET /api/builds/my-builds` - Мои сборки
- `POST /api/builds/calculate-optimal` - Рассчитать оптимальную сборку

Полный список endpoints смотрите в `README.md`

## Решение проблем

### Ошибка подключения к БД
- Проверьте, что PostgreSQL запущен
- Проверьте настройки в `.env` файле
- Убедитесь, что база данных `webkursach` создана

### CORS ошибки
- Убедитесь, что фронтенд запущен через веб-сервер, а не просто открыт файл
- Проверьте, что бэкенд запущен на порту 3000

### Порт уже занят
- Измените порт в `.env` файле (например, `PORT=3001`)
- Обновите `API_BASE_URL` в `frontend/js/app.js`

## Дополнительная информация

Подробная документация находится в файле `README.md`

