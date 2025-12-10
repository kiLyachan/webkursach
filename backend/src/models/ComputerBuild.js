import pool from '../config/db.js';

class ComputerBuild {
  static async create(buildData) {
    const { user_id, name, description } = buildData;
    const result = await pool.query(
      `INSERT INTO computer_build (user_id, name, description, total_price, status) 
       VALUES ($1, $2, $3, 0, 'draft') RETURNING *`,
      [user_id, name, description]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM computer_build WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const result = await pool.query(
      'SELECT * FROM computer_build WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  }

  static async findFeaturedBuilds() {
    const result = await pool.query(
      `SELECT cb.*,
              COALESCE((
                SELECT json_agg(json_build_object(
                  'id', c.id,
                  'name', c.name,
                  'price', c.price,
                  'category_id', c.category_id,
                  'category_name', cat.name,
                  'stock_quantity', c.stock_quantity,
                  'description', c.description,
                  'specifications', c.specifications
                ))
                FROM build_component bc
                JOIN component c ON bc.component_id = c.id
                LEFT JOIN category cat ON c.category_id = cat.id
                WHERE bc.build_id = cb.id
              ), '[]'::json) AS components
       FROM computer_build cb
       WHERE cb.status = 'ready'
       ORDER BY cb.total_price ASC`
    );
    return result.rows.map(build => ({
      ...build,
      components: build.components || []
    }));
  }

  static async update(id, buildData) {
    const { name, description, status } = buildData;
    const result = await pool.query(
      `UPDATE computer_build 
       SET name = $1, description = $2, status = $3, updated_at = now() 
       WHERE id = $4 RETURNING *`,
      [name, description, status, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM computer_build WHERE id = $1', [id]);
  }

  static async addComponent(buildId, componentId, quantity = 1) {
    const result = await pool.query(
      `INSERT INTO build_component (build_id, component_id, quantity) 
       VALUES ($1, $2, $3) 
       ON CONFLICT (build_id, component_id) 
       DO UPDATE SET quantity = build_component.quantity + $3
       RETURNING *`,
      [buildId, componentId, quantity]
    );
    await this.recalculateTotalPrice(buildId);
    return result.rows[0];
  }

  static async removeComponent(buildId, componentId) {
    await pool.query(
      'DELETE FROM build_component WHERE build_id = $1 AND component_id = $2',
      [buildId, componentId]
    );
    await this.recalculateTotalPrice(buildId);
  }

  static async getBuildComponents(buildId) {
    const result = await pool.query(
      `SELECT bc.*, c.name, c.price, c.description, c.specifications, 
              c.stock_quantity, cat.name as category_name
       FROM build_component bc
       JOIN component c ON bc.component_id = c.id
       LEFT JOIN category cat ON c.category_id = cat.id
       WHERE bc.build_id = $1`,
      [buildId]
    );
    return result.rows;
  }

  static async recalculateTotalPrice(buildId) {
    const result = await pool.query(
      `UPDATE computer_build 
       SET total_price = (
         SELECT COALESCE(SUM(c.price * bc.quantity), 0)
         FROM build_component bc
         JOIN component c ON bc.component_id = c.id
         WHERE bc.build_id = $1
       ),
       updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [buildId]
    );
    return result.rows[0];
  }

  static async calculateOptimalBuild(budget, preferences = {}) {
    // Логика расчета оптимальной сборки
    const Component = (await import('./Component.js')).default;
    const requiredCategories = preferences.categories || [];
    
    const optimal = await Component.getOptimalComponents(budget, requiredCategories);
    
    return {
      components: optimal.components,
      totalPrice: optimal.totalPrice,
      remainingBudget: optimal.remainingBudget,
      compatibility: this.checkCompatibility(optimal.components)
    };
  }

  static checkCompatibility(components) {
    const issues = [];
    const cpu = components.find(c => c.category_id === 1);
    const mb = components.find(c => c.category_id === 3);
    const psu = components.find(c => c.category_id === 6);
    const gpu = components.find(c => c.category_id === 2);

    // Проверка совместимости сокета CPU и материнской платы
    if (cpu && mb) {
      const cpuSocket = cpu.specifications?.socket;
      const mbSocket = mb.specifications?.socket;
      if (cpuSocket && mbSocket && cpuSocket !== mbSocket) {
        issues.push('Несовместимость сокета процессора и материнской платы');
      }
    }

    // Проверка мощности блока питания
    if (psu) {
      const totalPower = components.reduce((sum, c) => {
        const power = c.specifications?.power_consumption || c.specifications?.tdp || 0;
        return sum + (parseInt(power) || 0);
      }, 0);
      const psuPower = parseInt(psu.specifications?.power || 0);
      if (totalPower > psuPower * 0.8) {
        issues.push('Мощность блока питания может быть недостаточной');
      }
    }

    return {
      compatible: issues.length === 0,
      issues: issues
    };
  }
}

export default ComputerBuild;

