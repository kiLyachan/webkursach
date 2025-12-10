import pool from '../config/db.js';

class Component {
  static async findAll(filters = {}) {
    let query = `
      SELECT c.*, cat.name as category_name 
      FROM component c 
      LEFT JOIN category cat ON c.category_id = cat.id 
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (filters.category_id) {
      query += ` AND c.category_id = $${paramCount++}`;
      params.push(filters.category_id);
    }

    if (filters.search) {
      query += ` AND (c.name ILIKE $${paramCount} OR c.description ILIKE $${paramCount})`;
      params.push(`%${filters.search}%`);
      paramCount++;
    }

    if (filters.min_price) {
      query += ` AND c.price >= $${paramCount++}`;
      params.push(filters.min_price);
    }

    if (filters.max_price) {
      query += ` AND c.price <= $${paramCount++}`;
      params.push(filters.max_price);
    }

    query += ' ORDER BY c.price ASC';
    
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT c.*, cat.name as category_name 
       FROM component c 
       LEFT JOIN category cat ON c.category_id = cat.id 
       WHERE c.id = $1`,
      [id]
    );
    return result.rows[0];
  }

  static async findByCategory(categoryId) {
    const result = await pool.query(
      'SELECT * FROM component WHERE category_id = $1 ORDER BY price ASC',
      [categoryId]
    );
    return result.rows;
  }

  static async create(componentData) {
    const { name, description, category_id, price, stock_quantity, specifications, image_url } = componentData;
    const result = await pool.query(
      `INSERT INTO component (name, description, category_id, price, stock_quantity, specifications, image_url) 
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7) RETURNING *`,
      [name, description, category_id, price, stock_quantity || 0, specifications || {}, image_url]
    );
    return result.rows[0];
  }

  static async update(id, componentData) {
    const { name, description, category_id, price, stock_quantity, specifications, image_url } = componentData;
    const result = await pool.query(
      `UPDATE component 
       SET name = $1, description = $2, category_id = $3, price = $4, stock_quantity = $5, 
           specifications = $6::jsonb, image_url = $7 
       WHERE id = $8 RETURNING *`,
      [name, description, category_id, price, stock_quantity, specifications || {}, image_url, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM component WHERE id = $1', [id]);
  }

  static async updateStock(id, quantity) {
    const result = await pool.query(
      'UPDATE component SET stock_quantity = stock_quantity - $1 WHERE id = $2 RETURNING *',
      [quantity, id]
    );
    return result.rows[0];
  }

  // Получить оптимальные компоненты по категориям для заданного бюджета
  static async getOptimalComponents(budget, requiredCategories = []) {
    const categories = requiredCategories.length > 0 
      ? requiredCategories 
      : [1, 2, 3, 4, 5, 6, 7, 8]; // Все категории по умолчанию

    const optimalComponents = [];
    let remainingBudget = budget;

    // Приоритет категорий (обязательные компоненты)
    const priorityOrder = [1, 3, 4, 5, 6, 7, 2, 8]; // CPU, MB, RAM, Storage, PSU, Case, GPU, Cooling
    
    for (const categoryId of priorityOrder) {
      if (!categories.includes(categoryId)) continue;

      const components = await this.findByCategory(categoryId);
      if (components.length === 0) continue;

      // Находим лучший компонент в рамках бюджета
      let bestComponent = null;
      for (const component of components) {
        if (component.price <= remainingBudget && component.stock_quantity > 0) {
          if (!bestComponent || component.price <= bestComponent.price) {
            bestComponent = component;
          }
        }
      }

      if (bestComponent) {
        optimalComponents.push(bestComponent);
        remainingBudget -= bestComponent.price;
      }
    }

    return {
      components: optimalComponents,
      totalPrice: optimalComponents.reduce((sum, c) => sum + parseFloat(c.price), 0),
      remainingBudget: remainingBudget
    };
  }
}

export default Component;

