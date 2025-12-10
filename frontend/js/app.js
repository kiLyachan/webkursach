// Конфигурация API
const API_BASE_URL = 'http://localhost:3000/api';

// Утилиты для работы с API
class ApiClient {
    static async request(endpoint, options = {}) {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options,
                headers
            });

            // Проверяем Content-Type ответа
            const contentType = response.headers.get('content-type');
            let data;

            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                // Если сервер вернул не JSON (например, HTML страницу ошибки)
                const text = await response.text();
                console.error('Сервер вернул не JSON:', text.substring(0, 200));
                
                if (response.status === 404) {
                    throw new Error('Эндпоинт не найден. Проверьте, что сервер запущен и маршрут существует.');
                } else if (response.status === 500) {
                    throw new Error('Внутренняя ошибка сервера. Проверьте логи сервера.');
                } else {
                    throw new Error(`Ошибка сервера (${response.status}): ${response.statusText}`);
                }
            }

            if (!response.ok) {
                throw new Error(data.error || data.message || 'Ошибка запроса');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            // Если это уже наша ошибка, просто пробрасываем её
            if (error.message) {
                throw error;
            }
            // Иначе создаём новую ошибку
            throw new Error(error.message || 'Ошибка подключения к серверу');
        }
    }

    static get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }

    static post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    static put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    static delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
}

// Управление аутентификацией
class Auth {
    static isAuthenticated() {
        return !!localStorage.getItem('token');
    }

    static getUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    }

    static setUser(user, token) {
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('token', token);
    }

    static logout() {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        window.location.href = 'index.html';
    }

    static async login(username, password) {
        const data = await ApiClient.post('/auth/login', { username, password });
        this.setUser(data.user, data.token);
        return data;
    }

    static async register(userData) {
        const data = await ApiClient.post('/auth/register', userData);
        this.setUser(data.user, data.token);
        return data;
    }

    static async getProfile() {
        return await ApiClient.get('/auth/profile');
    }
}

// Обновление навигации в зависимости от статуса авторизации
function updateNavigation() {
    const authMenu = document.getElementById('auth-menu');
    const userMenu = document.getElementById('user-menu');
    const adminMenu = document.getElementById('admin-menu');
    const navAvatar = document.getElementById('nav-avatar');

    if (Auth.isAuthenticated()) {
        const user = Auth.getUser();
        
        if (authMenu) authMenu.style.display = 'none';
        if (userMenu) userMenu.style.display = 'block';
        
        // Показываем аватар в навигации
        if (navAvatar && user) {
            if (user.avatar_url) {
                navAvatar.innerHTML = `<img src="${user.avatar_url}" alt="Аватар" class="nav-avatar-img" onerror="this.style.display='none'">`;
                navAvatar.style.display = 'inline-block';
            } else {
                navAvatar.innerHTML = '';
                navAvatar.style.display = 'none';
            }
        }
        
        if (user && user.role === 'admin' && adminMenu) {
            adminMenu.style.display = 'block';
        }
    } else {
        if (authMenu) authMenu.style.display = 'block';
        if (userMenu) userMenu.style.display = 'none';
        if (adminMenu) adminMenu.style.display = 'none';
        if (navAvatar) navAvatar.style.display = 'none';
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    updateNavigation();
    
    // Обработчик для кнопки выхода (может быть несколько на странице)
    document.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'logout-btn') {
            e.preventDefault();
            Auth.logout();
        }
    });
    
    // Улучшенное управление выпадающим меню с задержкой
    const dropdowns = document.querySelectorAll('.dropdown');
    dropdowns.forEach(dropdown => {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        const menu = dropdown.querySelector('.dropdown-menu');
        
        if (toggle && menu) {
            let closeTimeout;
            
            // Функция открытия меню
            const openMenu = () => {
                clearTimeout(closeTimeout);
                dropdown.classList.add('active');
                menu.style.display = 'block';
                setTimeout(() => {
                    menu.style.opacity = '1';
                    menu.style.pointerEvents = 'auto';
                }, 10);
            };
            
            // Функция закрытия меню с задержкой
            const closeMenu = () => {
                menu.style.opacity = '0';
                menu.style.pointerEvents = 'none';
                closeTimeout = setTimeout(() => {
                    menu.style.display = 'none';
                    dropdown.classList.remove('active');
                }, 400); // Увеличена задержка до 400ms
            };
            
            // Открытие меню при наведении на dropdown
            dropdown.addEventListener('mouseenter', openMenu);
            
            // Открытие меню при наведении на само меню (на случай, если курсор уже там)
            menu.addEventListener('mouseenter', () => {
                clearTimeout(closeTimeout);
                openMenu();
            });
            
            // Закрытие меню при уходе курсора с задержкой
            dropdown.addEventListener('mouseleave', (e) => {
                // Проверяем, не переходит ли курсор на меню
                const relatedTarget = e.relatedTarget;
                if (relatedTarget && !menu.contains(relatedTarget) && !dropdown.contains(relatedTarget)) {
                    closeMenu();
                }
            });
            
            // Закрытие меню при уходе курсора с меню
            menu.addEventListener('mouseleave', (e) => {
                const relatedTarget = e.relatedTarget;
                if (relatedTarget && !dropdown.contains(relatedTarget) && !menu.contains(relatedTarget)) {
                    closeMenu();
                }
        });
    }
});
    
    // Закрытие выпадающего меню при клике вне его
    document.addEventListener('click', (e) => {
        const dropdowns = document.querySelectorAll('.dropdown');
        dropdowns.forEach(dropdown => {
            if (!dropdown.contains(e.target)) {
                const menu = dropdown.querySelector('.dropdown-menu');
                if (menu) {
                    menu.style.opacity = '0';
                    menu.style.pointerEvents = 'none';
                    setTimeout(() => {
                        menu.style.display = 'none';
                        dropdown.classList.remove('active');
                    }, 200);
                }
            }
        });
    });
});

// Утилиты для работы с корзиной (привязанной к пользователю)
function getCartKey() {
    const user = Auth.getUser();
    return user ? `cart_${user.id}` : 'cart_guest';
}

function getCart() {
    const key = getCartKey();
    return JSON.parse(localStorage.getItem(key) || '[]');
}

function saveCart(cart) {
    const key = getCartKey();
    localStorage.setItem(key, JSON.stringify(cart));
}

function clearCart() {
    const key = getCartKey();
    localStorage.removeItem(key);
}

// Экспорт для использования в других модулях
window.ApiClient = ApiClient;
window.Auth = Auth;
window.updateNavigation = updateNavigation;
window.getCart = getCart;
window.saveCart = saveCart;
window.clearCart = clearCart;

