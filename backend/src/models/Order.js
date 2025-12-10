import pool from '../config/db.js';

class Order {
  static async create(orderData) {
    const { user_id, build_id, items } = orderData;
    
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      let totalAmount = 0;
      let orderItems = [];
      
      // Если передан build_id, создаем заказ из сборки
      if (build_id) {
        // Получаем информацию о сборке
        const buildResult = await client.query(
          'SELECT total_price, status FROM computer_build WHERE id = $1',
          [build_id]
        );
        
        if (buildResult.rows.length === 0) {
          throw new Error('Сборка не найдена');
        }
        
        const build = buildResult.rows[0];
        
        if (build.status !== 'ready') {
          throw new Error('Сборка не готова к заказу');
        }
        
        // Проверяем наличие всех компонентов
        const componentsResult = await client.query(
          `SELECT bc.component_id, bc.quantity, c.stock_quantity, c.name, c.price
           FROM build_component bc
           JOIN component c ON bc.component_id = c.id
           WHERE bc.build_id = $1`,
          [build_id]
        );
        
        for (const item of componentsResult.rows) {
          if (item.stock_quantity < item.quantity) {
            throw new Error(`Недостаточно комплектующего: ${item.name}`);
          }
          orderItems.push({
            component_id: item.component_id,
            quantity: item.quantity,
            price: item.price
          });
          totalAmount += item.price * item.quantity;
        }
        
        // Обновляем статус сборки
        await client.query(
          'UPDATE computer_build SET status = $1 WHERE id = $2',
          ['ordered', build_id]
        );
      } 
      // Если передан массив items, создаем заказ из товаров корзины
      else if (items && Array.isArray(items) && items.length > 0) {
        console.log('Создание заказа из товаров корзины, количество товаров:', items.length);
        
        // Проверяем наличие всех товаров и получаем их цены
        for (const item of items) {
          const componentId = item.component_id || item.product_id;
          
          if (!componentId) {
            throw new Error('Не указан ID комплектующего в товаре');
          }
          
          const componentResult = await client.query(
            'SELECT id, name, price, stock_quantity FROM component WHERE id = $1',
            [componentId]
          );
          
          if (componentResult.rows.length === 0) {
            throw new Error(`Комплектующее с ID ${componentId} не найдено`);
          }
          
          const component = componentResult.rows[0];
          
          if (component.stock_quantity < item.quantity) {
            throw new Error(`Недостаточно комплектующего: ${component.name} (остаток: ${component.stock_quantity}, требуется: ${item.quantity})`);
          }
          
          orderItems.push({
            component_id: component.id,
            quantity: item.quantity,
            price: component.price
          });
          totalAmount += component.price * item.quantity;
        }
      } else {
        throw new Error('Необходимо указать либо build_id, либо items');
      }
      
      // Создаем заказ
      const orderResult = await client.query(
        'INSERT INTO orders (user_id, build_id, total_amount, status) VALUES ($1, $2, $3, $4) RETURNING *',
        [user_id, build_id || null, totalAmount, 'pending']
      );
      const order = orderResult.rows[0];
      
      // Добавляем товары в заказ
      for (const item of orderItems) {
        await client.query(
          'INSERT INTO order_item (order_id, component_id, quantity, price) VALUES ($1, $2, $3, $4)',
          [order.id, item.component_id, item.quantity, item.price]
        );
      }
      
      // Обновляем количество комплектующих на складе
      for (const item of orderItems) {
        await client.query(
          'UPDATE component SET stock_quantity = stock_quantity - $1 WHERE id = $2',
          [item.quantity, item.component_id]
        );
      }
      
      await client.query('COMMIT');
      return order;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findByUserId(userId) {
    const result = await pool.query(
      `SELECT o.*, cb.name as build_name 
       FROM orders o 
       LEFT JOIN computer_build cb ON o.build_id = cb.id 
       WHERE o.user_id = $1 
       ORDER BY o.order_date DESC`,
      [userId]
    );
    return result.rows;
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT o.*, cb.name as build_name, u.username 
       FROM orders o 
       LEFT JOIN computer_build cb ON o.build_id = cb.id 
       LEFT JOIN users u ON o.user_id = u.id 
       WHERE o.id = $1`,
      [id]
    );
    return result.rows[0];
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT o.*, u.username, cb.name as build_name 
      FROM orders o 
      LEFT JOIN users u ON o.user_id = u.id 
      LEFT JOIN computer_build cb ON o.build_id = cb.id 
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (filters.status) {
      query += ` AND o.status = $${paramCount++}`;
      params.push(filters.status);
    }

    query += ' ORDER BY o.order_date DESC';
    
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async updateStatus(id, status) {
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0];
  }

  static async getOrderBuild(orderId) {
    // Получаем информацию о сборке, если она есть
    const buildResult = await pool.query(
      `SELECT cb.*, 
              (SELECT json_agg(json_build_object(
                'id', c.id,
                'name', c.name,
                'price', c.price,
                'quantity', bc.quantity,
                'category_name', cat.name
              ))
              FROM build_component bc
              JOIN component c ON bc.component_id = c.id
              LEFT JOIN category cat ON c.category_id = cat.id
              WHERE bc.build_id = cb.id) as components
       FROM orders o
       LEFT JOIN computer_build cb ON o.build_id = cb.id
       WHERE o.id = $1`,
      [orderId]
    );
    
    // Если сборки нет, получаем товары из order_item
    if (!buildResult.rows[0] || !buildResult.rows[0].id) {
      const itemsResult = await pool.query(
        `SELECT 
          json_agg(json_build_object(
            'id', c.id,
            'name', c.name,
            'price', oi.price,
            'quantity', oi.quantity,
            'category_name', COALESCE(cat.name, 'Без категории')
          )) as components
         FROM order_item oi
         JOIN component c ON oi.component_id = c.id
         LEFT JOIN category cat ON c.category_id = cat.id
         WHERE oi.order_id = $1`,
        [orderId]
      );
      
      const components = itemsResult.rows[0]?.components || [];
      return {
        components: components
      };
    }
    
    return buildResult.rows[0];
  }
}

export default Order;
