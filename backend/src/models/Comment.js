import pool from '../config/db.js';

class Comment {
  static async create(commentData) {
    const { user_id, build_id, component_id, text, rating } = commentData;
    const result = await pool.query(
      'INSERT INTO comment (user_id, build_id, component_id, text, rating) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [user_id, build_id, component_id, text, rating]
    );
    return result.rows[0];
  }

  static async findByComponentId(componentId) {
    const result = await pool.query(
      `SELECT c.*, u.username 
       FROM comment c 
       LEFT JOIN users u ON c.user_id = u.id 
       WHERE c.component_id = $1 
       ORDER BY c.created_at DESC`,
      [componentId]
    );
    return result.rows;
  }

  static async findByBuildId(buildId) {
    const result = await pool.query(
      `SELECT c.*, u.username 
       FROM comment c 
       LEFT JOIN users u ON c.user_id = u.id 
       WHERE c.build_id = $1 
       ORDER BY c.created_at DESC`,
      [buildId]
    );
    return result.rows;
  }

  static async findById(id) {
    const result = await pool.query('SELECT * FROM comment WHERE id = $1', [id]);
    return result.rows[0];
  }

  static async update(id, commentData) {
    const { text, rating } = commentData;
    const result = await pool.query(
      'UPDATE comment SET text = $1, rating = $2 WHERE id = $3 RETURNING *',
      [text, rating, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM comment WHERE id = $1', [id]);
  }

  static async getComponentRating(componentId) {
    const result = await pool.query(
      'SELECT AVG(rating) as avg_rating, COUNT(*) as total_reviews FROM comment WHERE component_id = $1',
      [componentId]
    );
    return result.rows[0];
  }

  static async getBuildRating(buildId) {
    const result = await pool.query(
      'SELECT AVG(rating) as avg_rating, COUNT(*) as total_reviews FROM comment WHERE build_id = $1',
      [buildId]
    );
    return result.rows[0];
  }
}

export default Comment;
