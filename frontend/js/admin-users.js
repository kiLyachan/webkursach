let usersCache = [];
let searchValue = '';
let searchTimeout;

function ensureAdminAccess() {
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

function setTableState(message) {
    const tbody = document.getElementById('users-table');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="7" class="text-center">${message}</td></tr>`;
}

async function loadUsers() {
    if (!ensureAdminAccess()) return;

    try {
        setTableState('Загрузка...');
        const query = searchValue.trim();
        const endpoint = query ? `/users?search=${encodeURIComponent(query)}` : '/users';
        usersCache = await ApiClient.get(endpoint);
        renderUsers(usersCache);
    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        setTableState(error.message || 'Ошибка загрузки пользователей');
    }
}

function renderUsers(list) {
    const tbody = document.getElementById('users-table');
    if (!tbody) return;

    if (!list || list.length === 0) {
        setTableState('Пользователи не найдены');
        return;
    }

    tbody.innerHTML = list.map(user => {
        const createdAt = user.created_at ? new Date(user.created_at).toLocaleString('ru-RU') : '—';
        const avatar = user.avatar_url || 'https://via.placeholder.com/80x80/1e2139/00d4ff?text=Avatar';

        return `
            <tr>
                <td>${user.id}</td>
                <td>${user.username}</td>
                <td>${user.email}</td>
                <td>
                    <span class="role-badge ${user.role}">${user.role === 'admin' ? 'Админ' : 'Пользователь'}</span>
                </td>
                <td>${createdAt}</td>
                <td class="avatar-cell">
                    <img src="${avatar}" alt="Аватар" class="user-avatar-thumb" onerror="this.src='https://via.placeholder.com/80x80/1e2139/00d4ff?text=Avatar';">
                </td>
                <td class="table-actions">
                    <button class="btn btn-primary" onclick="openUserModal(${user.id})">Редактировать</button>
                    <button class="btn btn-danger" onclick="deleteUser(${user.id})">Удалить</button>
                </td>
            </tr>
        `;
    }).join('');
}

function fillEditForm(user) {
    document.getElementById('edit-user-id').value = user.id;
    document.getElementById('edit-username').value = user.username || '';
    document.getElementById('edit-email').value = user.email || '';
    document.getElementById('edit-role').value = user.role || 'user';
    document.getElementById('edit-avatar').value = user.avatar_url || '';
    document.getElementById('edit-password').value = '';
}

window.openUserModal = function(userId) {
    const user = usersCache.find(u => u.id === userId);
    if (!user) {
        alert('Пользователь не найден');
        return;
    }

    fillEditForm(user);
    const modal = document.getElementById('user-modal');
    if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('show'), 10);
        document.body.classList.add('modal-open');
        document.body.style.overflow = 'hidden';
    }
};

window.closeUserModal = function() {
    const modal = document.getElementById('user-modal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => {
        modal.style.display = 'none';
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
    }, 250);
};

window.deleteUser = async function(userId) {
    if (!ensureAdminAccess()) return;

    const confirmDelete = confirm('Удалить этого пользователя? Это действие нельзя отменить.');
    if (!confirmDelete) return;

    try {
        await ApiClient.delete(`/users/${userId}`);
        alert('Пользователь удалён');

        if (parseInt(document.getElementById('edit-user-id').value, 10) === userId) {
            closeUserModal();
        }

        await loadUsers();
    } catch (error) {
        console.error('Ошибка удаления пользователя:', error);
        alert(error.message || 'Не удалось удалить пользователя');
    }
};

async function handleUserFormSubmit(event) {
    event.preventDefault();
    if (!ensureAdminAccess()) return;

    const userId = document.getElementById('edit-user-id').value;
    const payload = {
        username: document.getElementById('edit-username').value.trim(),
        email: document.getElementById('edit-email').value.trim(),
        role: document.getElementById('edit-role').value,
        avatar_url: document.getElementById('edit-avatar').value.trim() || null
    };

    const password = document.getElementById('edit-password').value;
    if (password) {
        payload.password = password;
    }

    try {
        await ApiClient.put(`/users/${userId}`, payload);
        alert('Данные пользователя обновлены');
        closeUserModal();
        await loadUsers();
    } catch (error) {
        console.error('Ошибка обновления пользователя:', error);
        alert(error.message || 'Не удалось обновить пользователя');
    }
}

function initAdminUsersPage() {
    if (!ensureAdminAccess()) return;

    const searchInput = document.getElementById('user-search');
    const refreshBtn = document.getElementById('refresh-users');
    const form = document.getElementById('user-form');
    const deleteBtn = document.getElementById('delete-user-btn');

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchValue = e.target.value;
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                loadUsers();
            }, 400);
        });
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => loadUsers());
    }

    if (form) {
        form.addEventListener('submit', handleUserFormSubmit);
    }

    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
            const userId = parseInt(document.getElementById('edit-user-id').value, 10);
            if (userId) {
                window.deleteUser(userId);
            }
        });
    }

    document.addEventListener('click', (e) => {
        const modal = document.getElementById('user-modal');
        if (modal && e.target === modal) {
            closeUserModal();
        }
    });

    loadUsers();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAdminUsersPage);
} else {
    initAdminUsersPage();
}

