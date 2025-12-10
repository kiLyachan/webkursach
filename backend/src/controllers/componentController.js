import Component from '../models/Component.js';

export const getAllComponents = async (req, res) => {
  try {
    const filters = {
      category_id: req.query.category_id,
      search: req.query.search,
      min_price: req.query.min_price,
      max_price: req.query.max_price
    };
    const components = await Component.findAll(filters);
    res.json(components);
  } catch (error) {
    console.error('Ошибка получения комплектующих:', error);
    res.status(500).json({ error: 'Ошибка при получении комплектующих' });
  }
};

export const getComponentById = async (req, res) => {
  try {
    const component = await Component.findById(req.params.id);
    if (!component) {
      return res.status(404).json({ error: 'Комплектующее не найдено' });
    }
    res.json(component);
  } catch (error) {
    console.error('Ошибка получения комплектующего:', error);
    res.status(500).json({ error: 'Ошибка при получении комплектующего' });
  }
};

export const createComponent = async (req, res) => {
  try {
    const { name, description, category_id, price, stock_quantity, specifications, image_url } = req.body;
    
    if (!name || !category_id || !price) {
      return res.status(400).json({ error: 'Название, категория и цена обязательны' });
    }

    const component = await Component.create({ 
      name, description, category_id, price, stock_quantity, specifications, image_url 
    });
    res.status(201).json(component);
  } catch (error) {
    console.error('Ошибка создания комплектующего:', error);
    res.status(500).json({ error: 'Ошибка при создании комплектующего' });
  }
};

export const updateComponent = async (req, res) => {
  try {
    const { id } = req.params;
    const component = await Component.update(id, req.body);
    
    if (!component) {
      return res.status(404).json({ error: 'Комплектующее не найдено' });
    }
    
    res.json(component);
  } catch (error) {
    console.error('Ошибка обновления комплектующего:', error);
    res.status(500).json({ error: 'Ошибка при обновлении комплектующего' });
  }
};

export const deleteComponent = async (req, res) => {
  try {
    const { id } = req.params;
    await Component.delete(id);
    res.json({ message: 'Комплектующее успешно удалено' });
  } catch (error) {
    console.error('Ошибка удаления комплектующего:', error);
    res.status(500).json({ error: 'Ошибка при удалении комплектующего' });
  }
};

export const getOptimalComponents = async (req, res) => {
  try {
    const budget = parseFloat(req.query.budget);
    const categories = req.query.categories ? req.query.categories.split(',').map(Number) : [];

    if (!budget || budget <= 0) {
      return res.status(400).json({ error: 'Неверный бюджет' });
    }

    const optimal = await Component.getOptimalComponents(budget, categories);
    res.json(optimal);
  } catch (error) {
    console.error('Ошибка расчета оптимальных комплектующих:', error);
    res.status(500).json({ error: 'Ошибка при расчете оптимальных комплектующих' });
  }
};

