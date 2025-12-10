import ComputerBuild from '../models/ComputerBuild.js';

export const getFeaturedBuilds = async (_req, res) => {
  try {
    const builds = await ComputerBuild.findFeaturedBuilds();
    res.json(builds);
  } catch (error) {
    console.error('Ошибка получения готовых сборок:', error);
    res.status(500).json({ error: 'Ошибка при получении готовых сборок' });
  }
};

export const createBuild = async (req, res) => {
  try {
    const { name, description } = req.body;
    const user_id = req.user.id;

    if (!name) {
      return res.status(400).json({ error: 'Название сборки обязательно' });
    }

    const build = await ComputerBuild.create({ user_id, name, description });
    res.status(201).json(build);
  } catch (error) {
    console.error('Ошибка создания сборки:', error);
    res.status(500).json({ error: 'Ошибка при создании сборки' });
  }
};

export const getBuildById = async (req, res) => {
  try {
    const { id } = req.params;
    const build = await ComputerBuild.findById(id);
    
    if (!build) {
      return res.status(404).json({ error: 'Сборка не найдена' });
    }

    // Проверяем доступ
    if (build.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этой сборке' });
    }

    const components = await ComputerBuild.getBuildComponents(id);
    res.json({ ...build, components });
  } catch (error) {
    console.error('Ошибка получения сборки:', error);
    res.status(500).json({ error: 'Ошибка при получении сборки' });
  }
};

export const getUserBuilds = async (req, res) => {
  try {
    const user_id = req.user.id;
    const builds = await ComputerBuild.findByUserId(user_id);
    res.json(builds);
  } catch (error) {
    console.error('Ошибка получения сборок:', error);
    res.status(500).json({ error: 'Ошибка при получении сборок' });
  }
};

export const updateBuild = async (req, res) => {
  try {
    const { id } = req.params;
    const build = await ComputerBuild.findById(id);
    
    if (!build) {
      return res.status(404).json({ error: 'Сборка не найдена' });
    }

    if (build.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этой сборке' });
    }

    const updated = await ComputerBuild.update(id, req.body);
    res.json(updated);
  } catch (error) {
    console.error('Ошибка обновления сборки:', error);
    res.status(500).json({ error: 'Ошибка при обновлении сборки' });
  }
};

export const deleteBuild = async (req, res) => {
  try {
    const { id } = req.params;
    const build = await ComputerBuild.findById(id);
    
    if (!build) {
      return res.status(404).json({ error: 'Сборка не найдена' });
    }

    if (build.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этой сборке' });
    }

    await ComputerBuild.delete(id);
    res.json({ message: 'Сборка успешно удалена' });
  } catch (error) {
    console.error('Ошибка удаления сборки:', error);
    res.status(500).json({ error: 'Ошибка при удалении сборки' });
  }
};

export const addComponentToBuild = async (req, res) => {
  try {
    const { id } = req.params;
    const { component_id, quantity } = req.body;
    const build = await ComputerBuild.findById(id);
    
    if (!build) {
      return res.status(404).json({ error: 'Сборка не найдена' });
    }

    if (build.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этой сборке' });
    }

    const result = await ComputerBuild.addComponent(id, component_id, quantity || 1);
    const updatedBuild = await ComputerBuild.findById(id);
    res.json({ build: updatedBuild, component: result });
  } catch (error) {
    console.error('Ошибка добавления комплектующего:', error);
    res.status(500).json({ error: 'Ошибка при добавлении комплектующего' });
  }
};

export const removeComponentFromBuild = async (req, res) => {
  try {
    const { id, componentId } = req.params;
    const build = await ComputerBuild.findById(id);
    
    if (!build) {
      return res.status(404).json({ error: 'Сборка не найдена' });
    }

    if (build.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этой сборке' });
    }

    await ComputerBuild.removeComponent(id, componentId);
    const updatedBuild = await ComputerBuild.findById(id);
    res.json(updatedBuild);
  } catch (error) {
    console.error('Ошибка удаления комплектующего:', error);
    res.status(500).json({ error: 'Ошибка при удалении комплектующего' });
  }
};

export const calculateOptimalBuild = async (req, res) => {
  try {
    const budget = parseFloat(req.body.budget);
    const preferences = req.body.preferences || {};

    if (!budget || budget <= 0) {
      return res.status(400).json({ error: 'Неверный бюджет' });
    }

    const optimal = await ComputerBuild.calculateOptimalBuild(budget, preferences);
    res.json(optimal);
  } catch (error) {
    console.error('Ошибка расчета оптимальной сборки:', error);
    res.status(500).json({ error: 'Ошибка при расчете оптимальной сборки' });
  }
};

