let cart = getCart();

function saveCart() {
    window.saveCart(cart);
}

function renderCart() {
    const container = document.getElementById('cart-container');
    const summary = document.getElementById('cart-summary');
    
    if (cart.length === 0) {
        container.innerHTML = '<p class="text-center">Корзина пуста</p>';
        summary.style.display = 'none';
        return;
    }
    
    let total = 0;
    container.innerHTML = `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Товар</th>
                        <th>Цена</th>
                        <th>Количество</th>
                        <th>Сумма</th>
                        <th>Действия</th>
                    </tr>
                </thead>
                <tbody>
                    ${cart.map((item, index) => {
                        const itemTotal = item.price * item.quantity;
                        total += itemTotal;
                        return `
                            <tr>
                                <td>${item.name}</td>
                                <td>${item.price} ₽</td>
                                <td>
                                    <input type="number" min="1" max="${item.stock_quantity}" 
                                           value="${item.quantity}" 
                                           onchange="updateQuantity(${index}, this.value)">
                                </td>
                                <td>${itemTotal} ₽</td>
                                <td>
                                    <button class="btn btn-danger" onclick="removeFromCart(${index})">
                                        Удалить
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    document.getElementById('total-amount').textContent = total.toFixed(2);
    summary.style.display = 'block';
}

window.updateQuantity = function(index, quantity) {
    quantity = parseInt(quantity);
    if (quantity > 0 && quantity <= cart[index].stock_quantity) {
        cart[index].quantity = quantity;
        saveCart();
        renderCart();
    }
};

window.removeFromCart = function(index) {
    cart.splice(index, 1);
    saveCart();
    renderCart();
};

document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.isAuthenticated()) {
        document.getElementById('cart-container').innerHTML = 
            '<p class="text-center">Для оформления заказа необходимо <a href="login.html">войти в систему</a></p>';
        return;
    }
    
    // Обновляем корзину при загрузке страницы (на случай смены пользователя)
    cart = getCart();
    renderCart();
    
    document.getElementById('checkout-btn').addEventListener('click', () => {
        if (cart.length === 0) {
            alert('Корзина пуста');
            return;
        }
        
        // Показываем модальное окно подтверждения
        showOrderConfirmation();
    });
    
    function showOrderConfirmation() {
        let total = 0;
        const itemsList = cart.map(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            return `
                <tr>
                    <td>${item.name}</td>
                    <td>${item.quantity} шт.</td>
                    <td>${item.price} ₽</td>
                    <td>${itemTotal.toFixed(2)} ₽</td>
                </tr>
            `;
        }).join('');
        
        const modal = document.getElementById('order-confirmation-modal');
        const modalContent = document.getElementById('order-confirmation-content');
        
        modalContent.innerHTML = `
            <div class="modal-header">
                <h2>Подтверждение заказа</h2>
                <span class="close" onclick="closeOrderConfirmation()">&times;</span>
            </div>
            <div class="modal-body">
                <h3>Состав заказа:</h3>
                <div class="table-container" style="margin: 1rem 0;">
                    <table>
                        <thead>
                            <tr>
                                <th>Товар</th>
                                <th>Количество</th>
                                <th>Цена</th>
                                <th>Сумма</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${itemsList}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colspan="3" style="text-align: right; font-weight: bold;">Итого:</td>
                                <td style="font-weight: bold; color: #00ff88; font-size: 1.2rem;">${total.toFixed(2)} ₽</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
                <div class="modal-footer">
                    <button onclick="confirmOrder()" class="btn btn-success">Подтвердить заказ</button>
                    <button onclick="closeOrderConfirmation()" class="btn btn-danger">Отмена</button>
                </div>
            </div>
        `;
        
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        document.body.classList.add('modal-open');
    }
    
    window.closeOrderConfirmation = function() {
        const modal = document.getElementById('order-confirmation-modal');
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = '';
            document.body.classList.remove('modal-open');
        }
    };
    
    // Закрытие модального окна при клике вне его
    document.addEventListener('click', (e) => {
        const modal = document.getElementById('order-confirmation-modal');
        if (modal && e.target === modal) {
            closeOrderConfirmation();
        }
    });
    
    window.confirmOrder = async function() {
        try {
            // Проверяем, что корзина не пуста
            if (!cart || cart.length === 0) {
                alert('Корзина пуста');
                return;
            }
            
            // Формируем массив товаров для заказа
            const items = cart.map(item => {
                if (!item.id) {
                    throw new Error(`Товар "${item.name}" не имеет ID`);
                }
                return {
                    component_id: parseInt(item.id),
                    quantity: parseInt(item.quantity) || 1
                };
            });
            
            console.log('Отправка заказа:', { 
                items, 
                itemsCount: items.length,
                cart: cart 
            });
            
            // Отправляем запрос на создание заказа
            const response = await ApiClient.post('/orders', { items });
            console.log('Заказ создан:', response);
            
            // Очищаем корзину
            clearCart();
            cart = [];
            closeOrderConfirmation();
            alert('Заказ успешно оформлен!');
            window.location.href = 'profile.html';
        } catch (error) {
            console.error('Ошибка оформления заказа:', error);
            const errorMessage = error.message || error.error || 'Ошибка оформления заказа';
            alert(errorMessage);
        }
    };
});

