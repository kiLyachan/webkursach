import Order from '../models/Order.js';

export const createOrder = async (req, res) => {
  try {
    const { build_id, items } = req.body;
    const user_id = req.user.id;

    console.log('Создание заказа:', { build_id, items, user_id });

    // Проверяем, что передан либо build_id, либо items
    if (!build_id && (!items || !Array.isArray(items) || items.length === 0)) {
      return res.status(400).json({ error: 'Необходимо указать либо ID сборки, либо список товаров' });
    }

    const order = await Order.create({ user_id, build_id: build_id || null, items });
    res.status(201).json(order);
  } catch (error) {
    console.error('Ошибка создания заказа:', error);
    res.status(500).json({ error: error.message || 'Ошибка при создании заказа' });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const user_id = req.user.id;
    const orders = await Order.findByUserId(user_id);
    res.json(orders);
  } catch (error) {
    console.error('Ошибка получения заказов:', error);
    res.status(500).json({ error: 'Ошибка при получении заказов' });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);
    
    if (!order) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }

    // Проверяем, что заказ принадлежит пользователю или пользователь - администратор
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет доступа к этому заказу' });
    }

    const build = await Order.getOrderBuild(id);
    res.json({ ...order, build });
  } catch (error) {
    console.error('Ошибка получения заказа:', error);
    res.status(500).json({ error: 'Ошибка при получении заказа' });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const filters = {
      status: req.query.status
    };
    const orders = await Order.findAll(filters);
    res.json(orders);
  } catch (error) {
    console.error('Ошибка получения заказов:', error);
    res.status(500).json({ error: 'Ошибка при получении заказов' });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Статус обязателен' });
    }

    const order = await Order.updateStatus(id, status);
    
    if (!order) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Ошибка обновления статуса заказа:', error);
    res.status(500).json({ error: 'Ошибка при обновлении статуса заказа' });
  }
};

