let buildsCache = [];
let componentsCache = [];
let currentBuildId = null;

function ensureAdminAccessForBuilds() {
    if (!Auth.isAuthenticated()) {
        window.location.href = 'login.html';
        return false;
    }
    const user = Auth.getUser();
    if (!user || user.role !== 'admin') {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

function setBuildsTableState(message) {
    const tbody = document.getElementById('builds-table');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="7" class="text-center">${message}</td></tr>`;
}

async function loadBuilds() {
    if (!ensureAdminAccessForBuilds()) return;
    try {
        setBuildsTableState('Загрузка...');
        // Для управления готовыми сборками админом показываем все сборки со статусом "ready"
        // (те же, что отображаются на пользовательской вкладке "Сборки")
        buildsCache = await ApiClient.get('/builds/featured');
        renderBuildsTable();
    } catch (error) {
        console.error('Ошибка загрузки сборок:', error);
        setBuildsTableState(error.message || 'Ошибка загрузки сборок');
    }
}

function renderBuildsTable() {
    const tbody = document.getElementById('builds-table');
    if (!tbody) return;

    if (!buildsCache || buildsCache.length === 0) {
        setBuildsTableState('Сборки не найдены');
        return;
    }

    tbody.innerHTML = buildsCache.map(build => {
        const statusName = build.status === 'ready' ? 'Готовая' : 'Черновик';
        const componentsCount = Array.isArray(build.components) ? build.components.length : (build.components_count || '—');
        const totalPrice = build.total_price != null ? `${parseFloat(build.total_price).toFixed(2)} ₽` : '—';
        return `
            <tr>
                <td>${build.id}</td>
                <td>${build.name || 'Без названия'}</td>
                <td>${build.description ? build.description.substring(0, 80) + (build.description.length > 80 ? '…' : '') : '—'}</td>
                <td>${statusName}</td>
                <td>${totalPrice}</td>
                <td>${componentsCount}</td>
                <td>
                    <button class="btn btn-primary" style="margin-right:0.5rem;" onclick="window.openBuildAdminModal(${build.id})">Редактировать</button>
                    <button class="btn btn-danger" onclick="window.deleteBuild(${build.id})">Удалить</button>
                </td>
            </tr>
        `;
    }).join('');
}

async function loadComponentsForSelect() {
    try {
        const select = document.getElementById('component-select');
        if (!select) return;

        if (componentsCache.length === 0) {
            componentsCache = await ApiClient.get('/components');
        }

        if (!componentsCache || componentsCache.length === 0) {
            select.innerHTML = '<option value="">Комплектующие не найдены</option>';
            return;
        }

        select.innerHTML = '<option value="">Выберите компонент для добавления</option>' +
            componentsCache.map(c => {
                const category = c.category_name || 'Без категории';
                const price = parseFloat(c.price || 0).toFixed(2);
                return `<option value="${c.id}">[${category}] ${c.name} — ${price} ₽ (осталось: ${c.stock_quantity})</option>`;
            }).join('');
    } catch (error) {
        console.error('Ошибка загрузки комплектующих:', error);
        const select = document.getElementById('component-select');
        if (select) {
            select.innerHTML = '<option value="">Ошибка загрузки списка комплектующих</option>';
        }
    }
}

async function fillBuildForm(buildId) {
    const nameInput = document.getElementById('build-name');
    const descInput = document.getElementById('build-description');
    const statusSelect = document.getElementById('build-status');
    const totalPriceInput = document.getElementById('build-total-price');
    const componentsTbody = document.getElementById('build-components-table');

    if (!nameInput || !descInput || !statusSelect || !totalPriceInput || !componentsTbody) return;

    if (!buildId) {
        currentBuildId = null;
        nameInput.value = '';
        descInput.value = '';
        statusSelect.value = 'draft';
        totalPriceInput.value = '—';
        componentsTbody.innerHTML = '<tr><td colspan="6" class="text-center">Сохраните сборку, чтобы добавить компоненты</td></tr>';
        document.getElementById('build-modal-title').textContent = 'Добавить сборку';
        return;
    }

    try {
        const build = await ApiClient.get(`/builds/${buildId}`);
        currentBuildId = build.id;
        document.getElementById('build-id').value = build.id;
        nameInput.value = build.name || '';
        descInput.value = build.description || '';
        statusSelect.value = build.status || 'draft';
        totalPriceInput.value = build.total_price != null ? `${parseFloat(build.total_price).toFixed(2)} ₽` : '—';
        document.getElementById('build-modal-title').textContent = `Редактировать сборку #${build.id}`;

        const components = Array.isArray(build.components) ? build.components : [];
        if (components.length === 0) {
            componentsTbody.innerHTML = '<tr><td colspan="6" class="text-center">В сборке пока нет компонентов</td></tr>';
        } else {
            componentsTbody.innerHTML = components.map(c => {
                const price = parseFloat(c.price || 0);
                const quantity = parseInt(c.quantity || 1, 10);
                const sum = price * quantity;
                return `
                    <tr>
                        <td>${c.category_name || 'Без категории'}</td>
                        <td>${c.name}</td>
                        <td>${price.toFixed(2)} ₽</td>
                        <td>${quantity}</td>
                        <td>${sum.toFixed(2)} ₽</td>
                        <td>
                            <button class="btn btn-danger" onclick="window.removeComponentFromBuild(${build.id}, ${c.id})">Удалить</button>
                        </td>
                    </tr>
                `;
            }).join('');
        }
    } catch (error) {
        console.error('Ошибка загрузки сборки:', error);
        alert(error.message || 'Ошибка загрузки данных сборки');
    }
}

window.openBuildAdminModal = function (buildId) {
    if (!ensureAdminAccessForBuilds()) return;
    const modal = document.getElementById('build-modal-admin');
    if (!modal) return;

    fillBuildForm(buildId);
    loadComponentsForSelect();

    modal.style.display = 'flex';
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => modal.classList.add('show'), 10);
};

window.closeBuildAdminModal = function () {
    const modal = document.getElementById('build-modal-admin');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => {
        modal.style.display = 'none';
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
    }, 250);
};

window.deleteBuild = async function (buildId) {
    if (!ensureAdminAccessForBuilds()) return;
    if (!confirm('Удалить эту сборку? Это действие нельзя отменить.')) return;

    try {
        await ApiClient.delete(`/builds/${buildId}`);
        alert('Сборка удалена');
        await loadBuilds();
    } catch (error) {
        console.error('Ошибка удаления сборки:', error);
        alert(error.message || 'Не удалось удалить сборку');
    }
};

window.removeComponentFromBuild = async function (buildId, componentId) {
    if (!ensureAdminAccessForBuilds()) return;
    try {
        await ApiClient.delete(`/builds/${buildId}/components/${componentId}`);
        await fillBuildForm(buildId);
        await loadBuilds();
    } catch (error) {
        console.error('Ошибка удаления компонента:', error);
        alert(error.message || 'Не удалось удалить компонент из сборки');
    }
};

async function handleSaveBuild() {
    if (!ensureAdminAccessForBuilds()) return;

    const nameInput = document.getElementById('build-name');
    const descInput = document.getElementById('build-description');
    const statusSelect = document.getElementById('build-status');

    if (!nameInput || !statusSelect) return;

    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const status = statusSelect.value;

    if (!name) {
        alert('Введите название сборки');
        return;
    }

    try {
        if (!currentBuildId) {
            // Создание новой сборки
            const created = await ApiClient.post('/builds', { name, description });
            currentBuildId = created.id;
            // Обновляем статус (по умолчанию создание идёт как draft)
            const updated = await ApiClient.put(`/builds/${created.id}`, { name, description, status });
            alert('Сборка создана');
            await loadBuilds();
            await fillBuildForm(updated.id);
        } else {
            // Обновление существующей
            await ApiClient.put(`/builds/${currentBuildId}`, { name, description, status });
            alert('Сборка обновлена');
            await loadBuilds();
            await fillBuildForm(currentBuildId);
        }
    } catch (error) {
        console.error('Ошибка сохранения сборки:', error);
        alert(error.message || 'Не удалось сохранить сборку');
    }
}

async function handleAddComponentToBuild() {
    if (!ensureAdminAccessForBuilds()) return;
    if (!currentBuildId) {
        alert('Сначала сохраните сборку, затем добавляйте компоненты');
        return;
    }

    const select = document.getElementById('component-select');
    const quantityInput = document.getElementById('component-quantity');
    if (!select || !quantityInput) return;

    const componentId = parseInt(select.value, 10);
    const quantity = parseInt(quantityInput.value, 10) || 1;

    if (!componentId) {
        alert('Выберите компонент');
        return;
    }

    try {
        await ApiClient.post(`/builds/${currentBuildId}/components`, {
            component_id: componentId,
            quantity
        });
        await fillBuildForm(currentBuildId);
        await loadBuilds();
    } catch (error) {
        console.error('Ошибка добавления компонента:', error);
        alert(error.message || 'Не удалось добавить компонент в сборку');
    }
}

function initAdminBuildsPage() {
    if (!ensureAdminAccessForBuilds()) return;

    const addBtn = document.getElementById('add-build-btn');
    const saveBtn = document.getElementById('save-build-btn');
    const addComponentBtn = document.getElementById('add-component-btn');

    if (addBtn) {
        addBtn.addEventListener('click', () => {
            currentBuildId = null;
            fillBuildForm(null);
            openBuildAdminModal(null);
        });
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', handleSaveBuild);
    }

    if (addComponentBtn) {
        addComponentBtn.addEventListener('click', handleAddComponentToBuild);
    }

    document.addEventListener('click', (e) => {
        const modal = document.getElementById('build-modal-admin');
        if (modal && e.target === modal) {
            window.closeBuildAdminModal();
        }
    });

    loadBuilds();
    loadComponentsForSelect();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdminBuildsPage);
} else {
    initAdminBuildsPage();
}


