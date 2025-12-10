let charts = {};

async function loadDashboardStats() {
    if (!Auth.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }
    
    const user = Auth.getUser();
    if (user.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }
    
    try {
        const stats = await ApiClient.get('/stats/dashboard');
        const container = document.getElementById('dashboard-stats');
        
        container.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">👥</div>
                <div class="stat-content">
                    <div class="stat-value">${stats.totalUsers}</div>
                    <div class="stat-label">Пользователей</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">🔧</div>
                <div class="stat-content">
                    <div class="stat-value">${stats.totalComponents}</div>
                    <div class="stat-label">Комплектующих</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">💻</div>
                <div class="stat-content">
                    <div class="stat-value">${stats.totalBuilds}</div>
                    <div class="stat-label">Сборок</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">📦</div>
                <div class="stat-content">
                    <div class="stat-value">${stats.totalOrders}</div>
                    <div class="stat-label">Заказов</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">💰</div>
                <div class="stat-content">
                    <div class="stat-value">${parseFloat(stats.totalRevenue).toFixed(2)} ₽</div>
                    <div class="stat-label">Выручка</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">⚠️</div>
                <div class="stat-content">
                    <div class="stat-value">${stats.lowStockComponents.length}</div>
                    <div class="stat-label">Низкий остаток</div>
                </div>
            </div>
        `;
        
        // Загружаем список товаров с низким остатком
        const lowStockList = document.getElementById('low-stock-list');
        if (stats.lowStockComponents.length > 0) {
            lowStockList.innerHTML = stats.lowStockComponents.slice(0, 8).map(item => `
                <div class="low-stock-item">
                    <strong>${item.name}</strong>
                    <small>Осталось: ${item.stock_quantity} шт.</small>
                </div>
            `).join('');
        } else {
            lowStockList.innerHTML = '<p style="color: #00ff88;">Все товары в наличии</p>';
        }
        
        // Загружаем данные для диаграмм
        await loadCharts();
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
        document.getElementById('dashboard-stats').innerHTML = 
            '<p>Ошибка загрузки статистики</p>';
    }
}

async function loadCharts() {
    try {
        // Диаграмма продаж по дням
        const salesData = await ApiClient.get('/stats/sales');
        if (salesData && salesData.length > 0) {
            createSalesChart(salesData);
        }
        
        // Диаграмма статусов заказов
        const ordersStatusData = await ApiClient.get('/stats/orders-status');
        if (ordersStatusData && ordersStatusData.length > 0) {
            createOrdersStatusChart(ordersStatusData);
        }
        
        // Диаграмма категорий
        const categoriesData = await ApiClient.get('/stats/categories');
        if (categoriesData && categoriesData.length > 0) {
            createCategoriesChart(categoriesData);
        }
        
        // Диаграмма выручки по месяцам
        const revenueData = await ApiClient.get('/stats/monthly-revenue');
        if (revenueData && revenueData.length > 0) {
            createRevenueChart(revenueData);
        }
    } catch (error) {
        console.error('Ошибка загрузки данных для диаграмм:', error);
    }
}

function createSalesChart(data) {
    const ctx = document.getElementById('salesChart');
    if (!ctx) return;
    
    const labels = data.map(item => new Date(item.date).toLocaleDateString('ru-RU')).reverse();
    const revenue = data.map(item => parseFloat(item.revenue || 0)).reverse();
    
    if (charts.sales) charts.sales.destroy();
    
    charts.sales = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Выручка (₽)',
                data: revenue,
                borderColor: '#00d4ff',
                backgroundColor: 'rgba(0, 212, 255, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#e0e0e0' },
                    display: true
                }
            },
            scales: {
                x: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(0, 212, 255, 0.1)' } },
                y: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(0, 212, 255, 0.1)' } }
            }
        }
    });
}

function createOrdersStatusChart(data) {
    const ctx = document.getElementById('ordersStatusChart');
    if (!ctx) return;
    
    const statusNames = {
        'pending': 'Ожидает',
        'processing': 'В обработке',
        'completed': 'Завершён',
        'cancelled': 'Отменён',
        'ordered': 'Заказан'
    };
    
    const labels = data.map(item => statusNames[item.status] || item.status);
    const counts = data.map(item => parseInt(item.count));
    const colors = ['#ffa502', '#00d4ff', '#00ff88', '#ff4757', '#5f27cd'];
    
    if (charts.ordersStatus) charts.ordersStatus.destroy();
    
    charts.ordersStatus = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: counts,
                backgroundColor: colors.slice(0, data.length),
                borderColor: '#0a0e27',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#e0e0e0', padding: 15 }
                }
            }
        }
    });
}

function createCategoriesChart(data) {
    const ctx = document.getElementById('categoriesChart');
    if (!ctx) return;
    
    const labels = data.map(item => item.category_name || 'Без категории');
    const sold = data.map(item => parseInt(item.total_sold || 0));
    
    if (charts.categories) charts.categories.destroy();
    
    charts.categories = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Продано товаров',
                data: sold,
                backgroundColor: 'rgba(0, 212, 255, 0.6)',
                borderColor: '#00d4ff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#e0e0e0' },
                    display: true
                }
            },
            scales: {
                x: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(0, 212, 255, 0.1)' } },
                y: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(0, 212, 255, 0.1)' } }
            }
        }
    });
}

function createRevenueChart(data) {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;
    
    const labels = data.map(item => {
        const [year, month] = item.month.split('-');
        const monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
    }).reverse();
    const revenue = data.map(item => parseFloat(item.revenue || 0)).reverse();
    
    if (charts.revenue) charts.revenue.destroy();
    
    charts.revenue = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Выручка (₽)',
                data: revenue,
                backgroundColor: 'rgba(0, 255, 136, 0.6)',
                borderColor: '#00ff88',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#e0e0e0' },
                    display: true
                }
            },
            scales: {
                x: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(0, 212, 255, 0.1)' } },
                y: { ticks: { color: '#e0e0e0' }, grid: { color: 'rgba(0, 212, 255, 0.1)' } }
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadDashboardStats();
});

