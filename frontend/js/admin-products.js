let allCategories = [];
let currentProductId = null;

async function loadCategories() {
    try {
        allCategories = await ApiClient.get('/categories');
        const select = document.getElementById('product-category');
        select.innerHTML = '<option value="">Выберите категорию</option>';
        allCategories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = cat.name;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Ошибка загрузки категорий:', error);
    }
}

async function loadProducts() {
    if (!Auth.isAuthenticated() || Auth.getUser().role !== 'admin') {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        const products = await ApiClient.get('/components');
        const tbody = document.getElementById('products-table');
        
        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">Товары не найдены</td></tr>';
            return;
        }
        
        tbody.innerHTML = products.map(product => `
            <tr>
                <td>${product.id}</td>
                <td>${product.name}</td>
                <td>${product.category_name || 'Без категории'}</td>
                <td>${parseFloat(product.price).toFixed(2)} ₽</td>
                <td>${product.stock_quantity} шт.</td>
                <td>
                    <button onclick="editProduct(${product.id})" class="btn btn-primary" style="margin-right: 0.5rem;">Редактировать</button>
                    <button onclick="deleteProduct(${product.id})" class="btn btn-danger">Удалить</button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Ошибка загрузки товаров:', error);
        document.getElementById('products-table').innerHTML = 
            '<tr><td colspan="6" class="text-center">Ошибка загрузки товаров</td></tr>';
    }
}

window.editProduct = async function(id) {
    try {
        const product = await ApiClient.get(`/components/${id}`);
        currentProductId = id;
        
        document.getElementById('modal-title').textContent = 'Редактировать товар';
        document.getElementById('product-id').value = product.id;
        document.getElementById('product-name').value = product.name || '';
        document.getElementById('product-description').value = product.description || '';
        document.getElementById('product-category').value = product.category_id || '';
        document.getElementById('product-price').value = product.price || '';
        document.getElementById('product-stock').value = product.stock_quantity || 0;
        document.getElementById('product-image').value = product.image_url || '';
        document.getElementById('product-specs').value = product.specifications ? JSON.stringify(product.specifications, null, 2) : '';
        
        openProductModal();
    } catch (error) {
        console.error('Ошибка загрузки товара:', error);
        alert('Ошибка загрузки товара');
    }
};

window.deleteProduct = async function(id) {
    if (!confirm('Вы уверены, что хотите удалить этот товар?')) {
        return;
    }
    
    try {
        await ApiClient.delete(`/components/${id}`);
        alert('Товар успешно удалён');
        loadProducts();
    } catch (error) {
        console.error('Ошибка удаления товара:', error);
        alert('Ошибка удаления товара: ' + (error.message || 'Неизвестная ошибка'));
    }
};

window.openProductModal = function() {
    const modal = document.getElementById('product-modal');
    modal.style.display = 'flex';
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
};

window.closeProductModal = function() {
    const modal = document.getElementById('product-modal');
    modal.classList.remove('show');
    setTimeout(() => {
        modal.style.display = 'none';
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.getElementById('product-form').reset();
        currentProductId = null;
        document.getElementById('modal-title').textContent = 'Добавить товар';
    }, 300);
};

document.getElementById('add-product-btn').addEventListener('click', () => {
    currentProductId = null;
    document.getElementById('product-form').reset();
    document.getElementById('modal-title').textContent = 'Добавить товар';
    openProductModal();
});

document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    try {
        const formData = {
            name: document.getElementById('product-name').value,
            description: document.getElementById('product-description').value,
            category_id: parseInt(document.getElementById('product-category').value),
            price: parseFloat(document.getElementById('product-price').value),
            stock_quantity: parseInt(document.getElementById('product-stock').value) || 0,
            image_url: document.getElementById('product-image').value || null
        };
        
        // Парсим характеристики
        const specsText = document.getElementById('product-specs').value.trim();
        if (specsText) {
            try {
                formData.specifications = JSON.parse(specsText);
            } catch (err) {
                alert('Ошибка в формате JSON характеристик');
                return;
            }
        }
        
        if (currentProductId) {
            // Обновление
            await ApiClient.put(`/components/${currentProductId}`, formData);
            alert('Товар успешно обновлён');
        } else {
            // Создание
            await ApiClient.post('/components', formData);
            alert('Товар успешно добавлен');
        }
        
        closeProductModal();
        loadProducts();
    } catch (error) {
        console.error('Ошибка сохранения товара:', error);
        alert('Ошибка сохранения товара: ' + (error.message || 'Неизвестная ошибка'));
    }
});

// Закрытие модального окна при клике вне его
document.addEventListener('click', (e) => {
    const modal = document.getElementById('product-modal');
    if (modal && e.target === modal) {
        closeProductModal();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadProducts();
});

