import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      console.log('authenticateToken: Токен не предоставлен');
      return res.status(401).json({ error: 'Токен доступа не предоставлен' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('authenticateToken: Токен декодирован:', { userId: decoded.userId, role: decoded.role });
    
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      console.log('authenticateToken: Пользователь не найден для userId:', decoded.userId);
      return res.status(401).json({ error: 'Пользователь не найден' });
    }

    req.user = { id: user.id, role: user.role };
    console.log('authenticateToken: Пользователь установлен:', req.user);
    next();
  } catch (error) {
    console.error('authenticateToken: Ошибка:', error.message);
    return res.status(403).json({ error: 'Недействительный токен: ' + error.message });
  }
};

export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Требуется аутентификация' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав доступа' });
    }

    next();
  };
};

