// Загрузка популярных товаров на главной странице
async function loadPopularProducts() {
    try {
        const products = await ApiClient.get('/stats/popular-components?limit=6');
        const container = document.getElementById('popular-products-list');
        
        if (!container) return;
        
        if (products.length === 0) {
            container.innerHTML = '<p class="text-center">Товары не найдены</p>';
            return;
        }
        
        container.innerHTML = products.map(product => `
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
                    <p class="price">${product.price} ₽</p>
                    <p>Остаток: ${product.stock_quantity} шт.</p>
                    <button onclick="openProductModal(${product.id})" class="btn btn-primary">Подробнее</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Ошибка загрузки популярных товаров:', error);
    }
}

// Модальное окно для деталей товара (если не загружено из products.js)
if (typeof window.openProductModal === 'undefined') {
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
    };
}

if (typeof window.closeProductModal === 'undefined') {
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
    };
}

if (typeof window.addToCartFromModal === 'undefined') {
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
}

// Эффект размытия hero-секции при скролле
function setupScrollBlur() {
    const heroSection = document.querySelector('.hero');
    if (!heroSection) return;
    
    const heroTitle = heroSection.querySelector('h1');
    const heroDescription = heroSection.querySelector('p');
    const heroButton = heroSection.querySelector('.btn');
    
    if (!heroTitle) return;
    
    let lastScrollTop = 0;
    const maxBlur = 15; // Максимальное размытие в пикселях
    const blurStartPoint = 100; // Начало размытия после 100px скролла
    const blurEndPoint = 500; // Максимальное размытие при 500px скролла
    
    // Устанавливаем плавные переходы
    [heroTitle, heroDescription, heroButton].forEach(el => {
        if (el) {
            el.style.transition = 'filter 0.3s ease-out, opacity 0.3s ease-out';
        }
    });
    
    function updateBlur() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollDirection = scrollTop > lastScrollTop ? 'down' : 'up';
        lastScrollTop = scrollTop;
        
        // Вычисляем прогресс размытия
        let blurProgress = 0;
        if (scrollTop > blurStartPoint) {
            blurProgress = Math.min((scrollTop - blurStartPoint) / (blurEndPoint - blurStartPoint), 1);
        }
        
        // Применяем размытие и изменение прозрачности
        const blurValue = blurProgress * maxBlur;
        const opacityValue = 1 - (blurProgress * 0.5); // Уменьшаем прозрачность до 50%
        
        // Применяем эффекты ко всем элементам
        [heroTitle, heroDescription, heroButton].forEach(el => {
            if (el) {
                el.style.filter = `blur(${blurValue}px)`;
                el.style.opacity = opacityValue;
            }
        });
    }
    
    // Обновляем при скролле
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                updateBlur();
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });
    
    // Обновляем при загрузке страницы
    updateBlur();
    
    // Обновляем при изменении размера окна
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            updateBlur();
        }, 100);
    });
}

// Загрузка при инициализации страницы
document.addEventListener('DOMContentLoaded', () => {
    loadPopularProducts();
    setupScrollBlur();
});

