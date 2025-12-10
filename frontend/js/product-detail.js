const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get('id');

async function loadProduct() {
    if (!productId) {
        window.location.href = 'products.html';
        return;
    }
    
    try {
        const product = await ApiClient.get(`/components/${productId}`);
        const container = document.getElementById('product-detail');
        
        container.innerHTML = `
            <h1>${product.name}</h1>
            <p><strong>Категория:</strong> ${product.category_name || 'Без категории'}</p>
            <p><strong>Описание:</strong> ${product.description || 'Описание отсутствует'}</p>
            <p class="price" style="font-size: 2rem; margin: 1rem 0;">${product.price} ₽</p>
            <p><strong>Остаток на складе:</strong> ${product.stock_quantity} шт.</p>
            <button class="btn btn-primary" onclick="addToCart(${product.id}, '${product.name}', ${product.price}, ${product.stock_quantity})">
                Добавить в корзину
            </button>
        `;
        
        loadComments();
        loadRating();
    } catch (error) {
        console.error('Ошибка загрузки товара:', error);
        document.getElementById('product-detail').innerHTML = 
            '<p class="text-center">Товар не найден</p>';
    }
}

async function loadComments() {
    try {
        const comments = await ApiClient.get(`/comments/component/${productId}`);
        const container = document.getElementById('comments-list');
        
        if (comments.length === 0) {
            container.innerHTML = '<p>Пока нет отзывов</p>';
        } else {
            container.innerHTML = comments.map(comment => `
                <div style="border-bottom: 1px solid #ddd; padding: 1rem 0;">
                    <p><strong>${comment.username || 'Аноним'}</strong> 
                       ${comment.rating ? `- ${comment.rating}/5 ⭐` : ''}</p>
                    <p>${comment.text}</p>
                    <p style="color: #7f8c8d; font-size: 0.9rem;">
                        ${new Date(comment.created_at).toLocaleDateString('ru-RU')}
                    </p>
                </div>
            `).join('');
        }
        
        if (Auth.isAuthenticated()) {
            document.getElementById('comment-form-container').style.display = 'block';
        }
    } catch (error) {
        console.error('Ошибка загрузки комментариев:', error);
    }
}

async function loadRating() {
    try {
        const rating = await ApiClient.get(`/comments/component/${productId}/rating`);
        if (rating.avg_rating) {
            const ratingDiv = document.createElement('div');
            ratingDiv.innerHTML = `
                <p><strong>Средний рейтинг:</strong> ${parseFloat(rating.avg_rating).toFixed(1)}/5 
                   (${rating.total_reviews} отзывов)</p>
            `;
            document.getElementById('product-detail').appendChild(ratingDiv);
        }
    } catch (error) {
        console.error('Ошибка загрузки рейтинга:', error);
    }
}

window.addToCart = function(id, name, price, stockQuantity) {
    if (!Auth.isAuthenticated()) {
        alert('Для добавления товара в корзину необходимо войти в систему');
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
}

document.addEventListener('DOMContentLoaded', () => {
    loadProduct();
    
    const commentForm = document.getElementById('comment-form');
    if (commentForm) {
        commentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!Auth.isAuthenticated()) {
                alert('Для оставления отзыва необходимо войти в систему');
                return;
            }
            
            try {
                await ApiClient.post('/comments', {
                    component_id: parseInt(productId),
                    text: document.getElementById('comment-text').value,
                    rating: parseInt(document.getElementById('rating').value)
                });
                
                alert('Отзыв успешно добавлен');
                commentForm.reset();
                loadComments();
                loadRating();
            } catch (error) {
                alert(error.message || 'Ошибка добавления отзыва');
            }
        });
    }
});

