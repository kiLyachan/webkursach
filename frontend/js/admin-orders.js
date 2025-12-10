let allOrders = [];

async function loadOrders() {
    if (!Auth.isAuthenticated() || Auth.getUser().role !== 'admin') {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        allOrders = await ApiClient.get('/orders/all');
        filterOrders();
    } catch (error) {
        console.error('Ошибка загрузки заказов:', error);
        document.getElementById('orders-table').innerHTML = 
            '<tr><td colspan="6" class="text-center">Ошибка загрузки заказов</td></tr>';
    }
}

const STATUS_COLORS = {
    pending: '#ffa502',
    processing: '#00d4ff',
    completed: '#00ff88',
    cancelled: '#ff4757',
    ordered: '#00d4ff'
};

const STATUS_NAMES = {
    pending: 'Ожидает',
    processing: 'В обработке',
    completed: 'Завершён',
    cancelled: 'Отменён',
    ordered: 'Заказан'
};

function filterOrders() {
    const statusFilterEl = document.getElementById('status-filter');
    const statusFilter = statusFilterEl ? statusFilterEl.value : '';
    const filteredOrders = statusFilter ? allOrders.filter(order => order.status === statusFilter) : allOrders;
    const tbody = document.getElementById('orders-table');
    if (!tbody) {
        return;
    }

    if (filteredOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Заказы не найдены</td></tr>';
        return;
    }

    tbody.innerHTML = filteredOrders.map(order => {
        const statusColor = STATUS_COLORS[order.status] || '#e0e0e0';
        const statusName = STATUS_NAMES[order.status] || order.status;
        
        return `
            <tr>
                <td>${order.id}</td>
                <td>${order.username || 'Неизвестно'}</td>
                <td>${new Date(order.order_date).toLocaleString('ru-RU')}</td>
                <td>${parseFloat(order.total_amount).toFixed(2)} ₽</td>
                <td>
                    <span style="color: ${statusColor}; font-weight: bold;">${statusName}</span>
                </td>
                <td>
                    <button onclick="viewOrderDetails(${order.id})" class="btn btn-primary" style="margin-right: 0.5rem;">Подробнее</button>
                    <select onchange="updateOrderStatus(${order.id}, this.value)" style="background: #1e2139; color: #e0e0e0; border: 1px solid rgba(0, 212, 255, 0.3); padding: 0.5rem; border-radius: 4px;">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Ожидает</option>
                        <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>В обработке</option>
                        <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Завершён</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Отменён</option>
                    </select>
                </td>
            </tr>
        `;
    }).join('');
}

window.updateOrderStatus = async function(orderId, status) {
    try {
        await ApiClient.put(`/orders/${orderId}/status`, { status });
        alert('Статус заказа успешно обновлён');
        loadOrders();
    } catch (error) {
        console.error('Ошибка обновления статуса:', error);
        alert('Ошибка обновления статуса: ' + (error.message || 'Неизвестная ошибка'));
        loadOrders(); // Перезагружаем, чтобы вернуть старое значение
    }
};

window.viewOrderDetails = async function(orderId) {
    try {
        const order = await ApiClient.get(`/orders/${orderId}`);
        showOrderDetailsModal(order);
    } catch (error) {
        console.error('Ошибка загрузки деталей заказа:', error);
        alert('Ошибка загрузки деталей заказа');
    }
};

function showOrderDetailsModal(order) {
    const modal = document.getElementById('order-details-modal');
    const modalContent = document.getElementById('order-details-content');
    
    const statusNamesFull = {
        pending: 'Ожидает обработки',
        processing: 'В обработке',
        completed: 'Завершён',
        cancelled: 'Отменён',
        ordered: 'Заказан'
    };
    const statusColor = STATUS_COLORS[order.status] || '#e0e0e0';
    const statusName = statusNamesFull[order.status] || order.status;
    
    let itemsHTML = '';
    if (order.build && order.build.components && Array.isArray(order.build.components) && order.build.components.length > 0) {
        itemsHTML = order.build.components.map(item => {
            const itemPrice = parseFloat(item.price) || 0;
            const itemQuantity = parseInt(item.quantity) || 1;
            const itemTotal = itemPrice * itemQuantity;
            
            return `
                <tr>
                    <td>${item.name || 'Неизвестный товар'}</td>
                    <td>${item.category_name || 'Без категории'}</td>
                    <td>${itemQuantity} шт.</td>
                    <td>${itemPrice.toFixed(2)} ₽</td>
                    <td>${itemTotal.toFixed(2)} ₽</td>
                </tr>
            `;
        }).join('');
    } else {
        itemsHTML = '<tr><td colspan="5" class="text-center" style="padding: 2rem; color: #b0b0b0;">Товары не найдены</td></tr>';
    }
    
    modalContent.innerHTML = `
        <div class="modal-header">
            <h2>Детали заказа #${order.id}</h2>
            <span class="close" onclick="closeOrderDetailsModal()">&times;</span>
        </div>
        <div class="modal-body">
            <div class="order-info-section">
                <div class="info-row">
                    <span class="info-label">Пользователь:</span>
                    <span class="info-value">${order.username || 'Неизвестно'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Дата заказа:</span>
                    <span class="info-value">${new Date(order.order_date).toLocaleString('ru-RU')}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Статус:</span>
                    <span class="info-value" style="color: ${statusColor}; font-weight: bold;">
                        ${statusName}
                    </span>
                </div>
                ${order.build_name ? `
                <div class="info-row">
                    <span class="info-label">Сборка:</span>
                    <span class="info-value">${order.build_name}</span>
                </div>
                ` : ''}
                <div class="info-row">
                    <span class="info-label">Итоговая сумма:</span>
                    <span class="info-value" style="color: #00ff88; font-size: 1.3rem; font-weight: bold;">
                        ${parseFloat(order.total_amount).toFixed(2)} ₽
                    </span>
                </div>
            </div>
            
            <h3 style="margin-top: 2rem; margin-bottom: 1rem; color: #00d4ff;">Состав заказа:</h3>
            <div class="table-container" style="margin: 1rem 0;">
                <table>
                    <thead>
                        <tr>
                            <th>Товар</th>
                            <th>Категория</th>
                            <th>Количество</th>
                            <th>Цена</th>
                            <th>Сумма</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHTML}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="4" style="text-align: right; font-weight: bold; padding-top: 1.5rem;">Итого:</td>
                            <td style="font-weight: bold; color: #00ff88; font-size: 1.2rem; padding-top: 1.5rem;">
                                ${parseFloat(order.total_amount).toFixed(2)} ₽
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            
            <div class="modal-footer" style="margin-top: 2rem;">
                <button onclick="closeOrderDetailsModal()" class="btn btn-primary" style="width: 100%;">
                    Закрыть
                </button>
            </div>
        </div>
    `;
    
    if (modal) {
        modal.style.display = 'flex';
        document.body.classList.add('modal-open');
        document.body.style.overflow = 'hidden';
        setTimeout(() => {
            modal.classList.add('show');
        }, 10);
    }
}

window.closeOrderDetailsModal = function() {
    const modal = document.getElementById('order-details-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.style.display = 'none';
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
        }, 300);
    }
};

document.addEventListener('click', (e) => {
    const modal = document.getElementById('order-details-modal');
    if (modal && e.target === modal) {
        closeOrderDetailsModal();
    }
});

function initAdminOrdersPage() {
    const statusFilter = document.getElementById('status-filter');
    if (statusFilter) {
        statusFilter.addEventListener('change', filterOrders);
    }
    loadOrders();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdminOrdersPage);
} else {
    initAdminOrdersPage();
}

