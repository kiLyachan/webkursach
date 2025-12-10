import pool from '../config/db.js';

class Product {
  static async findAll(filters = {}) {
    let query = 'SELECT p.*, c.name as category_name FROM product p LEFT JOIN category c ON p.category_id = c.id WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (filters.category_id) {
      query += ` AND p.category_id = $${paramCount++}`;
      params.push(filters.category_id);
    }

    if (filters.search) {
      query += ` AND (p.name ILIKE $${paramCount} OR p.description ILIKE $${paramCount})`;
      params.push(`%${filters.search}%`);
      paramCount++;
    }

    query += ' ORDER BY p.id DESC';
    
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async findById(id) {
    const result = await pool.query(
      'SELECT p.*, c.name as category_name FROM product p LEFT JOIN category c ON p.category_id = c.id WHERE p.id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async create(productData) {
    const { name, description, price, stock_quantity, category_id } = productData;
    const result = await pool.query(
      'INSERT INTO product (name, description, price, stock_quantity, category_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, description, price, stock_quantity, category_id]
    );
    return result.rows[0];
  }

  static async update(id, productData) {
    const { name, description, price, stock_quantity, category_id } = productData;
    const result = await pool.query(
      'UPDATE product SET name = $1, description = $2, price = $3, stock_quantity = $4, category_id = $5 WHERE id = $6 RETURNING *',
      [name, description, price, stock_quantity, category_id, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM product WHERE id = $1', [id]);
  }

  static async updateStock(id, quantity) {
    const result = await pool.query(
      'UPDATE product SET stock_quantity = stock_quantity - $1 WHERE id = $2 RETURNING *',
      [quantity, id]
    );
    return result.rows[0];
  }
}

export default Product;

