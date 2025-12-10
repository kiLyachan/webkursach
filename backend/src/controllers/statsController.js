import pool from '../config/db.js';

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalComponents,
      totalBuilds,
      totalOrders,
      totalRevenue,
      recentOrders,
      lowStockComponents
    ] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM users'),
      pool.query('SELECT COUNT(*) as count FROM component'),
      pool.query('SELECT COUNT(*) as count FROM computer_build'),
      pool.query('SELECT COUNT(*) as count FROM orders'),
      pool.query('SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE status = $1', ['completed']),
      pool.query(`
        SELECT o.*, u.username, cb.name as build_name
        FROM orders o 
        LEFT JOIN users u ON o.user_id = u.id 
        LEFT JOIN computer_build cb ON o.build_id = cb.id
        ORDER BY o.order_date DESC 
        LIMIT 10
      `),
      pool.query('SELECT * FROM component WHERE stock_quantity < 10 ORDER BY stock_quantity ASC')
    ]);

    res.json({
      totalUsers: parseInt(totalUsers.rows[0].count),
      totalComponents: parseInt(totalComponents.rows[0].count),
      totalBuilds: parseInt(totalBuilds.rows[0].count),
      totalOrders: parseInt(totalOrders.rows[0].count),
      totalRevenue: parseFloat(totalRevenue.rows[0].total),
      recentOrders: recentOrders.rows,
      lowStockComponents: lowStockComponents.rows
    });
  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({ error: 'Ошибка при получении статистики' });
  }
};

export const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let query = `
      SELECT 
        DATE(order_date) as date,
        COUNT(*) as order_count,
        SUM(total_amount) as revenue
      FROM orders
      WHERE status = 'completed'
    `;
    
    const params = [];
    if (startDate) {
      query += ` AND order_date >= $${params.length + 1}`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND order_date <= $${params.length + 1}`;
      params.push(endDate);
    }
    
    query += ' GROUP BY DATE(order_date) ORDER BY date DESC';
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения отчета о продажах:', error);
    res.status(500).json({ error: 'Ошибка при получении отчета о продажах' });
  }
};

export const getPopularComponents = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const result = await pool.query(`
      SELECT 
        c.*,
        COUNT(bc.id) as times_used,
        cat.name as category_name
      FROM component c
      LEFT JOIN build_component bc ON c.id = bc.component_id
      LEFT JOIN computer_build cb ON bc.build_id = cb.id AND cb.status = 'ready'
      LEFT JOIN category cat ON c.category_id = cat.id
      GROUP BY c.id, cat.name
      ORDER BY times_used DESC NULLS LAST
      LIMIT $1
    `, [limit]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения популярных комплектующих:', error);
    res.status(500).json({ error: 'Ошибка при получении популярных комплектующих' });
  }
};

export const getOrdersByStatus = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT status, COUNT(*) as count
      FROM orders
      GROUP BY status
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения статистики по статусам заказов:', error);
    res.status(500).json({ error: 'Ошибка при получении статистики' });
  }
};

export const getCategoriesStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        cat.name as category_name,
        COUNT(c.id) as component_count,
        SUM(oi.quantity) as total_sold
      FROM category cat
      LEFT JOIN component c ON cat.id = c.category_id
      LEFT JOIN order_item oi ON c.id = oi.component_id
      GROUP BY cat.id, cat.name
      ORDER BY total_sold DESC NULLS LAST
      LIMIT 10
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения статистики по категориям:', error);
    res.status(500).json({ error: 'Ошибка при получении статистики' });
  }
};

export const getMonthlyRevenue = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        TO_CHAR(order_date, 'YYYY-MM') as month,
        SUM(total_amount) as revenue,
        COUNT(*) as order_count
      FROM orders
      WHERE status = 'completed'
      GROUP BY TO_CHAR(order_date, 'YYYY-MM')
      ORDER BY month DESC
      LIMIT 12
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения выручки по месяцам:', error);
    res.status(500).json({ error: 'Ошибка при получении статистики' });
  }
};
