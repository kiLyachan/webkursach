import User from '../models/User.js';

export const getAllUsers = async (req, res) => {
  try {
    const { search } = req.query;
    const users = await User.findAll(search ? search.trim() : '');
    res.json(users);
  } catch (error) {
    console.error('Ошибка получения списка пользователей:', error);
    res.status(500).json({ error: 'Ошибка при получении пользователей' });
  }
};

export const updateUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, role, avatar_url, password } = req.body;

    const allowedRoles = ['user', 'admin'];
    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Недопустимая роль пользователя' });
    }

    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    await User.update(id, { username, email, role, avatar_url });

    if (password) {
      await User.updatePassword(id, password);
    }

    const updatedUser = await User.findById(id);
    res.json({
      message: 'Данные пользователя обновлены',
      user: updatedUser
    });
  } catch (error) {
    console.error('Ошибка обновления пользователя:', error);
    const message = error.code === '23505'
      ? 'Пользователь с таким именем или email уже существует'
      : 'Ошибка при обновлении пользователя';
    res.status(500).json({ error: message });
  }
};

export const deleteUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (parseInt(id, 10) === req.user.id) {
      return res.status(400).json({ error: 'Нельзя удалить собственный аккаунт' });
    }

    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    await User.delete(id);
    res.json({ message: 'Пользователь удалён' });
  } catch (error) {
    console.error('Ошибка удаления пользователя:', error);
    res.status(500).json({ error: 'Ошибка при удалении пользователя' });
  }
};

