import pool from '../config/db.js';

class Category {
  static async findAll() {
    const result = await pool.query('SELECT * FROM category ORDER BY name');
    return result.rows;
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM category WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async create(categoryData) {
    const { name } = categoryData;
    const result = await pool.query(
      'INSERT INTO category (name) VALUES ($1) RETURNING *',
      [name]
    );
    return result.rows[0];
  }

  static async update(id, categoryData) {
    const { name } = categoryData;
    const result = await pool.query(
      'UPDATE category SET name = $1 WHERE id = $2 RETURNING *',
      [name, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM category WHERE id = $1', [id]);
  }
}

export default Category;

