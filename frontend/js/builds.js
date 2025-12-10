let featuredBuilds = [];
let lastOptimalResult = null;

async function loadFeaturedBuilds() {
    const container = document.getElementById('featured-builds');
    if (!container) return;

    try {
        container.innerHTML = '<p class="text-center" style="width:100%;">Загрузка готовых сборок...</p>';
        featuredBuilds = await ApiClient.get('/builds/featured');

        if (!featuredBuilds || featuredBuilds.length === 0) {
            container.innerHTML = '<p class="text-center" style="width:100%;">Готовые сборки скоро появятся.</p>';
            return;
        }

        container.innerHTML = featuredBuilds.map(build => {
            const componentsPreview = (build.components || []).slice(0, 4).map(component => `
                <li>
                    <strong>${component.category_name || 'Компонент'}:</strong>
                    <span>${component.name}</span>
                </li>
            `).join('');

            const totalPrice = Number(build.total_price || 0).toLocaleString('ru-RU');
            return `
                <div class="build-card">
                    <div class="build-card-header">
                        <h3>${build.name}</h3>
                        <span class="badge badge-success">${totalPrice} ₽</span>
                    </div>
                    <p class="build-description">${build.description || 'Подробное описание появится позже.'}</p>
                    <ul class="build-components-list">
                        ${componentsPreview}
                    </ul>
                    <div class="build-card-actions">
                        <button class="btn btn-primary" onclick="showBuildDetails(${build.id})">Подробнее</button>
                        <button class="btn btn-success" onclick="addBuildToCart(${build.id})">Добавить в корзину</button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Ошибка загрузки сборок:', error);
        container.innerHTML = '<p class="text-center" style="width:100%;">Не удалось загрузить сборки. Попробуйте позже.</p>';
    }
}

window.showBuildDetails = function(buildId) {
    const build = featuredBuilds.find(item => item.id === buildId);
    if (!build) {
        alert('Сборка не найдена');
        return;
    }

    const modal = document.getElementById('build-modal');
    const modalContent = document.getElementById('build-modal-content');
    if (!modal || !modalContent) return;

    const componentsRows = (build.components || []).map(component => `
        <tr>
            <td>${component.category_name || 'Категория'}</td>
            <td>${component.name}</td>
            <td>${parseFloat(component.price).toFixed(2)} ₽</td>
        </tr>
    `).join('');

    modalContent.innerHTML = `
        <div class="modal-header">
            <h2>${build.name}</h2>
            <span class="close" onclick="closeBuildModal()"></span>
        </div>
        <div class="modal-body">
            <p style="margin-bottom: 1rem;">${build.description || ''}</p>
            <div class="table-container" style="margin: 1rem 0;">
                <table>
                    <thead>
                        <tr>
                            <th>Категория</th>
                            <th>Компонент</th>
                            <th>Цена</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${componentsRows}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="2" style="text-align:right;">Итого:</td>
                            <td style="font-weight:bold; color:#00ff88;">${parseFloat(build.total_price).toFixed(2)} ₽</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            <div class="modal-footer">
                <button class="btn btn-success" onclick="addBuildToCart(${build.id})">Добавить все в корзину</button>
                <button class="btn btn-danger" onclick="closeBuildModal()">Закрыть</button>
            </div>
        </div>
    `;

    modal.style.display = 'flex';
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeBuildModal = function() {
    const modal = document.getElementById('build-modal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => {
        modal.style.display = 'none';
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
    }, 250);
};

document.addEventListener('click', (event) => {
    const modal = document.getElementById('build-modal');
    if (modal && event.target === modal) {
        closeBuildModal();
    }
});

function addComponentsToCart(components) {
    if (!Auth.isAuthenticated()) {
        alert('Для добавления в корзину необходимо войти в систему');
        window.location.href = 'login.html';
        return;
    }

    if (!components || components.length === 0) {
        alert('Нет компонентов для добавления');
        return;
    }

    let cart = getCart();
    const problems = [];

    components.forEach(component => {
        if (!component || !component.id) return;

        const existing = cart.find(item => item.id === component.id);
        if (existing) {
            if (existing.quantity >= component.stock_quantity) {
                problems.push(`${component.name} — недостаточно на складе`);
            } else {
                existing.quantity += 1;
            }
        } else {
            cart.push({
                id: component.id,
                name: component.name,
                price: parseFloat(component.price),
                quantity: 1,
                stock_quantity: component.stock_quantity || 1
            });
        }
    });

    saveCart(cart);

    if (problems.length > 0) {
        alert(`Некоторые компоненты не удалось добавить:\n${problems.join('\n')}`);
    } else {
        alert('Все компоненты добавлены в корзину');
    }
}

window.addBuildToCart = function(buildId) {
    const build = featuredBuilds.find(item => item.id === buildId);
    if (!build) {
        alert('Сборка не найдена');
        return;
    }
    addComponentsToCart(build.components);
    closeBuildModal();
};

function setupOptimalCalculator() {
    const form = document.getElementById('optimal-form');
    if (!form) return;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const budgetInput = document.getElementById('budget-input');
        const status = document.getElementById('calculator-status');
        const resultContainer = document.getElementById('optimal-result');

        const budget = parseFloat(budgetInput.value);
        if (!budget || budget < 20000) {
            alert('Введите бюджет от 20 000 ₽');
            return;
        }

        const categories = Array.from(document.querySelectorAll('input[name="categories"]:checked'))
            .map(input => parseInt(input.value));

        try {
            status.textContent = 'Расчёт...';
            const response = await ApiClient.post('/builds/calculate-optimal', {
                budget,
                preferences: { categories }
            });
            lastOptimalResult = response;
            renderOptimalResult(response, resultContainer);
            status.textContent = '';
        } catch (error) {
            console.error('Ошибка расчёта:', error);
            status.textContent = '';
            resultContainer.innerHTML = '<p class="text-center">Не удалось рассчитать оптимальную сборку.</p>';
        }
    });
}

function renderOptimalResult(data, container) {
    if (!data || !data.components || data.components.length === 0) {
        container.innerHTML = '<p class="text-center">Для заданного бюджета подходящих комплектующих не найдено.</p>';
        return;
    }

    const componentsList = data.components.map(component => `
        <li>
            <div>
                <strong>${component.category_name || 'Категория'}:</strong> ${component.name}
            </div>
            <span>${parseFloat(component.price).toFixed(2)} ₽</span>
        </li>
    `).join('');

    const compatibility = data.compatibility || { compatible: true, issues: [] };

    container.innerHTML = `
        <div class="optimal-summary">
            <div>
                <span class="summary-label">Стоимость комплекта:</span>
                <span class="summary-value">${data.totalPrice.toFixed(2)} ₽</span>
            </div>
            <div>
                <span class="summary-label">Остаток бюджета:</span>
                <span class="summary-value">${data.remainingBudget.toFixed(2)} ₽</span>
            </div>
            <div>
                <span class="summary-label">Совместимость:</span>
                <span class="summary-value ${compatibility.compatible ? 'text-success' : 'text-warning'}">
                    ${compatibility.compatible ? 'Подтверждена' : 'Есть предупреждения'}
                </span>
            </div>
        </div>
        ${compatibility.issues && compatibility.issues.length > 0 ? `
            <div class="compatibility-alert">
                <strong>Предупреждения:</strong>
                <ul>
                    ${compatibility.issues.map(issue => `<li>${issue}</li>`).join('')}
                </ul>
            </div>
        ` : ''}
        <ul class="optimal-components-list">
            ${componentsList}
        </ul>
        <div class="form-actions">
            <button class="btn btn-success" onclick="addOptimalToCart()">Добавить в корзину</button>
        </div>
    `;
}

window.addOptimalToCart = function() {
    if (!lastOptimalResult || !lastOptimalResult.components) {
        alert('Сначала выполните расчёт');
        return;
    }
    addComponentsToCart(lastOptimalResult.components);
};

// Функция переключения между секциями
window.switchBuildsSection = function(section) {
    // Скрываем все секции
    const sections = document.querySelectorAll('.builds-content-section');
    sections.forEach(sec => sec.classList.remove('active'));
    
    // Убираем активный класс со всех кнопок
    const buttons = document.querySelectorAll('.builds-nav-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    
    // Показываем выбранную секцию
    const targetSection = document.getElementById(`${section}-section`);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Активируем соответствующую кнопку
    const targetButton = document.querySelector(`.builds-nav-btn[data-section="${section}"]`);
    if (targetButton) {
        targetButton.classList.add('active');
    }
    
    // Если переключились на готовые сборки, загружаем их (если еще не загружены)
    if (section === 'featured' && featuredBuilds.length === 0) {
        loadFeaturedBuilds();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // По умолчанию показываем секцию готовых сборок
    switchBuildsSection('featured');
    loadFeaturedBuilds();
    setupOptimalCalculator();
});

