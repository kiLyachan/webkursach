let allProducts = [];
let allCategories = [];

async function loadCategories() {
    try {
        allCategories = await ApiClient.get('/categories');
        const select = document.getElementById('category-filter');
        select.innerHTML = '<option value="">Все категории</option>';
        allCategories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Ошибка загрузки категорий:', error);
    }
}

async function loadProducts() {
    try {
        const search = document.getElementById('search-input')?.value || '';
        const categoryId = document.getElementById('category-filter')?.value || '';
        
        let url = '/components';
        const params = [];
        if (search) params.push(`search=${encodeURIComponent(search)}`);
        if (categoryId) params.push(`category_id=${categoryId}`);
        if (params.length > 0) url += '?' + params.join('&');
        
        allProducts = await ApiClient.get(url);
        renderProducts();
    } catch (error) {
        console.error('Ошибка загрузки комплектующих:', error);
        const container = document.getElementById('products-list');
        if (container) {
            container.innerHTML = 
                `<p class="text-center" style="color: #e74c3c;">
                    Ошибка загрузки комплектующих.<br>
                    ${error.message || 'Проверьте, что сервер запущен на порту 3000.'}<br>
                    <small>Откройте консоль браузера (F12) для подробностей</small>
                </p>`;
        }
    }
}

function renderProducts() {
    const container = document.getElementById('products-list');
    
    if (allProducts.length === 0) {
        container.innerHTML = '<p class="text-center">Товары не найдены</p>';
        return;
    }
    
    container.innerHTML = allProducts.map(product => `
        <div class="product-card">
            <div class="product-image-container">
                <img src="${product.image_url || 'https://via.placeholder.com/300x200/1e2139/00d4ff?text=No+Image'}" 
                     alt="${product.name}" 
                     class="product-image"
                     onerror="this.src='https://via.placeholder.com/300x200/1e2139/00d4ff?text=No+Image'">
            </div>
            <div class="product-card-body">
                <h3>${product.name}</h3>
                <p class="description">${product.description || 'Описание отсутствует'}</p>
                <p>Категория: ${product.category_name || 'Без категории'}</p>
                <p class="price">${product.price} ₽</p>
                <p>Остаток: ${product.stock_quantity} шт.</p>
                <button onclick="openProductModal(${product.id})" class="btn btn-primary">Подробнее</button>
            </div>
        </div>
    `).join('');
}

// Модальное окно для деталей товара
window.openProductModal = async function(productId) {
    try {
        const product = await ApiClient.get(`/components/${productId}`);
        const modal = document.getElementById('product-modal');
        const modalContent = document.getElementById('product-modal-content');
        
        if (!modal || !modalContent) {
            console.error('Модальное окно не найдено на странице');
            return;
        }
        
        // Парсим спецификации если они есть
        let specs = {};
        try {
            specs = typeof product.specifications === 'string' 
                ? JSON.parse(product.specifications) 
                : (product.specifications || {});
        } catch (e) {
            specs = {};
        }
        
        // Формируем HTML для спецификаций
        let specsHTML = '';
        if (Object.keys(specs).length > 0) {
            specsHTML = '<div class="specs"><h3>Характеристики</h3>';
            for (const [key, value] of Object.entries(specs)) {
                const keyName = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                specsHTML += `<div class="specs-item"><strong>${keyName}:</strong> <span>${value}</span></div>`;
            }
            specsHTML += '</div>';
        }
        
        modalContent.innerHTML = `
            <div class="modal-header">
                <h2>${product.name}</h2>
                <span class="close" onclick="closeProductModal()">&times;</span>
            </div>
            <div class="modal-body">
                <div class="modal-product-image-container">
                    <img src="${product.image_url || 'https://via.placeholder.com/600x400/1e2139/00d4ff?text=No+Image'}" 
                         alt="${product.name}" 
                         class="modal-product-image"
                         onerror="this.src='https://via.placeholder.com/600x400/1e2139/00d4ff?text=No+Image'">
                </div>
                <p><strong>Категория:</strong> ${product.category_name || 'Без категории'}</p>
                <p><strong>Описание:</strong> ${product.description || 'Описание отсутствует'}</p>
                ${specsHTML}
                <div class="price-large">${product.price} ₽</div>
                <p><strong>Остаток на складе:</strong> ${product.stock_quantity} шт.</p>
                <div class="modal-footer">
                    <button onclick="addToCartFromModal(${product.id}, '${product.name.replace(/'/g, "\\'")}', ${product.price}, ${product.stock_quantity})" class="btn btn-primary">
                        Добавить в корзину
                    </button>
                    <button onclick="closeProductModal()" class="btn btn-danger">
                        Закрыть
                    </button>
                </div>
            </div>
        `;
        
        // Показываем модальное окно с анимацией
        modal.style.display = 'flex';
        document.body.classList.add('modal-open');
        document.body.style.overflow = 'hidden';
        setTimeout(() => {
            modal.classList.add('show');
        }, 10);
    } catch (error) {
        console.error('Ошибка загрузки товара:', error);
        alert('Ошибка загрузки информации о товаре');
    }
}

window.closeProductModal = function() {
    const modal = document.getElementById('product-modal');
    if (modal) {
        modal.classList.remove('show');
        document.body.classList.remove('modal-open');
        setTimeout(() => {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }, 300);
    }
}

// Добавляем функцию для добавления в корзину из модального окна
window.addToCartFromModal = function(id, name, price, stockQuantity) {
    if (!Auth.isAuthenticated()) {
        alert('Для добавления товара в корзину необходимо войти в систему');
        closeProductModal();
        window.location.href = 'login.html';
        return;
    }
    
    let cart = getCart();
    const existingItem = cart.find(item => item.id === id);
    
    if (existingItem) {
        if (existingItem.quantity >= stockQuantity) {
            alert('Недостаточно товара на складе');
            return;
        }
        existingItem.quantity++;
    } else {
        cart.push({ id, name, price, quantity: 1, stock_quantity: stockQuantity });
    }
    
    saveCart(cart);
    alert('Товар добавлен в корзину');
    closeProductModal();
};

// Закрытие модального окна при клике вне его
document.addEventListener('click', function(event) {
    const modal = document.getElementById('product-modal');
    if (modal && event.target === modal) {
        closeProductModal();
    }
});

// Закрытие модального окна при нажатии Escape
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const modal = document.getElementById('product-modal');
        if (modal && modal.classList.contains('show')) {
            closeProductModal();
        }
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadProducts();
    
    const searchInput = document.getElementById('search-input');
    const categoryFilter = document.getElementById('category-filter');
    
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(loadProducts, 500);
        });
    }
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', loadProducts);
    }
});


