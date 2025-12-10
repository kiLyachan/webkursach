import Comment from '../models/Comment.js';

export const createComment = async (req, res) => {
  try {
    const { build_id, component_id, text, rating } = req.body;
    const user_id = req.user.id;

    if ((!build_id && !component_id) || !text) {
      return res.status(400).json({ error: 'ID сборки или комплектующего и текст комментария обязательны' });
    }

    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({ error: 'Рейтинг должен быть от 1 до 5' });
    }

    const comment = await Comment.create({ user_id, build_id, component_id, text, rating });
    res.status(201).json(comment);
  } catch (error) {
    console.error('Ошибка создания комментария:', error);
    res.status(500).json({ error: 'Ошибка при создании комментария' });
  }
};

export const getComponentComments = async (req, res) => {
  try {
    const { componentId } = req.params;
    const comments = await Comment.findByComponentId(componentId);
    res.json(comments);
  } catch (error) {
    console.error('Ошибка получения комментариев:', error);
    res.status(500).json({ error: 'Ошибка при получении комментариев' });
  }
};

export const getBuildComments = async (req, res) => {
  try {
    const { buildId } = req.params;
    const comments = await Comment.findByBuildId(buildId);
    res.json(comments);
  } catch (error) {
    console.error('Ошибка получения комментариев:', error);
    res.status(500).json({ error: 'Ошибка при получении комментариев' });
  }
};

export const getComponentRating = async (req, res) => {
  try {
    const { componentId } = req.params;
    const rating = await Comment.getComponentRating(componentId);
    res.json(rating);
  } catch (error) {
    console.error('Ошибка получения рейтинга:', error);
    res.status(500).json({ error: 'Ошибка при получении рейтинга' });
  }
};

export const getBuildRating = async (req, res) => {
  try {
    const { buildId } = req.params;
    const rating = await Comment.getBuildRating(buildId);
    res.json(rating);
  } catch (error) {
    console.error('Ошибка получения рейтинга:', error);
    res.status(500).json({ error: 'Ошибка при получении рейтинга' });
  }
};

export const updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findById(id);
    
    if (!comment) {
      return res.status(404).json({ error: 'Комментарий не найден' });
    }

    if (comment.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этому комментарию' });
    }

    const updatedComment = await Comment.update(id, req.body);
    res.json(updatedComment);
  } catch (error) {
    console.error('Ошибка обновления комментария:', error);
    res.status(500).json({ error: 'Ошибка при обновлении комментария' });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findById(id);
    
    if (!comment) {
      return res.status(404).json({ error: 'Комментарий не найден' });
    }

    if (comment.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этому комментарию' });
    }

    await Comment.delete(id);
    res.json({ message: 'Комментарий успешно удален' });
  } catch (error) {
    console.error('Ошибка удаления комментария:', error);
    res.status(500).json({ error: 'Ошибка при удалении комментария' });
  }
};
