async function loadOrders() {
    if (!Auth.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        const orders = await ApiClient.get('/orders/my-orders');
        const container = document.getElementById('orders-list');
        
        if (orders.length === 0) {
            container.innerHTML = '<p class="text-center">У вас пока нет заказов</p>';
            return;
        }
        
        const statusColors = {
            'pending': '#ffa502',
            'processing': '#00d4ff',
            'completed': '#00ff88',
            'cancelled': '#ff4757',
            'ordered': '#00d4ff'
        };
        const statusNames = {
            'pending': 'Ожидает обработки',
            'processing': 'В обработке',
            'completed': 'Завершён',
            'cancelled': 'Отменён',
            'ordered': 'Заказан'
        };
        
        container.innerHTML = orders.map(order => {
            const statusColor = statusColors[order.status] || '#e0e0e0';
            const statusName = statusNames[order.status] || order.status;
            
            return `
                <div class="order-card">
                    <div class="order-card-header">
                        <h3>Заказ #${order.id}</h3>
                        <span class="order-status" style="background-color: ${statusColor}20; color: ${statusColor}; border: 1px solid ${statusColor};">
                            ${statusName}
                        </span>
                    </div>
                    <div class="order-card-body">
                        <div class="order-info-item">
                            <span class="order-info-label">Дата:</span>
                            <span class="order-info-value">${new Date(order.order_date).toLocaleString('ru-RU')}</span>
                        </div>
                        <div class="order-info-item">
                            <span class="order-info-label">Сумма:</span>
                            <span class="order-info-value" style="color: #00ff88; font-weight: bold; font-size: 1.1rem;">
                                ${parseFloat(order.total_amount).toFixed(2)} ₽
                            </span>
                        </div>
                        ${order.build_name ? `
                        <div class="order-info-item">
                            <span class="order-info-label">Сборка:</span>
                            <span class="order-info-value">${order.build_name}</span>
                        </div>
                        ` : ''}
                    </div>
                    <div class="order-card-footer">
                        <button class="btn btn-primary" onclick="viewOrderDetails(${order.id})">
                            Подробнее
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Ошибка загрузки заказов:', error);
        document.getElementById('orders-list').innerHTML = 
            '<p class="text-center">Ошибка загрузки заказов</p>';
    }
}

window.viewOrderDetails = async function(orderId) {
    try {
        const order = await ApiClient.get(`/orders/${orderId}`);
        showOrderDetailsModal(order);
    } catch (error) {
        console.error('Ошибка загрузки деталей заказа:', error);
        alert('Ошибка загрузки деталей заказа: ' + (error.message || 'Неизвестная ошибка'));
    }
};

function showOrderDetailsModal(order) {
    const modal = document.getElementById('order-details-modal');
    const modalContent = document.getElementById('order-details-content');
    
    // Формируем статус с цветом
    const statusColors = {
        'pending': '#ffa502',
        'processing': '#00d4ff',
        'completed': '#00ff88',
        'cancelled': '#ff4757',
        'ordered': '#00d4ff'
    };
    const statusNames = {
        'pending': 'Ожидает обработки',
        'processing': 'В обработке',
        'completed': 'Завершён',
        'cancelled': 'Отменён',
        'ordered': 'Заказан'
    };
    const statusColor = statusColors[order.status] || '#e0e0e0';
    const statusName = statusNames[order.status] || order.status;
    
    // Формируем список товаров
    let itemsHTML = '';
    let hasItems = false;
    
    // Проверяем товары из сборки
    if (order.build && order.build.components && Array.isArray(order.build.components) && order.build.components.length > 0) {
        hasItems = true;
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
    }
    
    // Если товаров нет, показываем сообщение
    if (!hasItems) {
        itemsHTML = '<tr><td colspan="5" class="text-center" style="padding: 2rem; color: #b0b0b0;">Товары не найдены или заказ пуст</td></tr>';
    }
    
    modalContent.innerHTML = `
        <div class="modal-header">
            <h2>Детали заказа #${order.id}</h2>
            <span class="close" onclick="closeOrderDetailsModal()">&times;</span>
        </div>
        <div class="modal-body">
            <div class="order-info-section">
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
    
    // Показываем модальное окно
    modal.style.display = 'flex';
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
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

// Закрытие модального окна при клике вне его
document.addEventListener('click', (e) => {
    const modal = document.getElementById('order-details-modal');
    if (modal && e.target === modal) {
        closeOrderDetailsModal();
    }
});

// Закрытие модального окна по клавише Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeOrderDetailsModal();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadOrders();
});

