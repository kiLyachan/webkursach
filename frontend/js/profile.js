let currentUserData = null;

async function loadProfile() {
    if (!Auth.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }
    
    try {
        const user = await Auth.getProfile();
        currentUserData = user;
        
        document.getElementById('username-display').textContent = user.username;
        document.getElementById('email-display').textContent = user.email;
        document.getElementById('role').textContent = user.role === 'admin' ? 'Администратор' : 'Пользователь';
        document.getElementById('created_at').textContent = new Date(user.created_at).toLocaleDateString('ru-RU');
        
        // Загружаем аватар
        const avatarImg = document.getElementById('avatar-img');
        if (user.avatar_url) {
            avatarImg.src = user.avatar_url;
        } else {
            avatarImg.src = 'https://via.placeholder.com/150/1e2139/00d4ff?text=No+Avatar';
        }
        avatarImg.onerror = function() {
            this.src = 'https://via.placeholder.com/150/1e2139/00d4ff?text=No+Avatar';
        };
        
        // Обновляем аватар в localStorage
        const currentUser = Auth.getUser();
        if (currentUser) {
            currentUser.avatar_url = user.avatar_url;
            currentUser.username = user.username;
            currentUser.email = user.email;
            localStorage.setItem('user', JSON.stringify(currentUser));
            updateNavigation();
        }
    } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
        window.location.href = 'login.html';
    }
}

async function updateAvatar() {
    const avatarUrl = document.getElementById('avatar-input').value.trim();
    if (!avatarUrl) {
        alert('Введите URL изображения');
        return;
    }
    
    try {
        const response = await ApiClient.put('/auth/avatar', { avatar_url: avatarUrl });
        const avatarImg = document.getElementById('avatar-img');
        avatarImg.src = avatarUrl;
        avatarImg.onerror = function() {
            this.src = 'https://via.placeholder.com/150/1e2139/00d4ff?text=No+Avatar';
        };
        
        document.getElementById('avatar-input').value = '';
        document.getElementById('save-avatar-btn').style.display = 'none';
        
        // Обновляем аватар в localStorage
        const currentUser = Auth.getUser();
        if (currentUser) {
            currentUser.avatar_url = avatarUrl;
            localStorage.setItem('user', JSON.stringify(currentUser));
            updateNavigation();
        }
        
        alert('Аватар успешно обновлён');
    } catch (error) {
        console.error('Ошибка обновления аватара:', error);
        alert('Ошибка обновления аватара: ' + (error.message || 'Неизвестная ошибка'));
    }
}

async function updateUsername() {
    const newUsername = document.getElementById('username-input').value.trim();
    if (!newUsername) {
        alert('Введите имя пользователя');
        return;
    }
    
    if (newUsername === currentUserData.username) {
        cancelUsernameEdit();
        return;
    }
    
    try {
        const response = await ApiClient.put('/auth/profile', { username: newUsername });
        currentUserData.username = response.user.username;
        document.getElementById('username-display').textContent = response.user.username;
        
        // Обновляем в localStorage
        const currentUser = Auth.getUser();
        if (currentUser) {
            currentUser.username = response.user.username;
            localStorage.setItem('user', JSON.stringify(currentUser));
            updateNavigation();
        }
        
        cancelUsernameEdit();
        alert('Имя пользователя успешно обновлено');
    } catch (error) {
        console.error('Ошибка обновления имени пользователя:', error);
        alert('Ошибка обновления имени пользователя: ' + (error.message || 'Неизвестная ошибка'));
    }
}

async function updateEmail() {
    const newEmail = document.getElementById('email-input').value.trim();
    if (!newEmail) {
        alert('Введите email');
        return;
    }
    
    if (newEmail === currentUserData.email) {
        cancelEmailEdit();
        return;
    }
    
    try {
        const response = await ApiClient.put('/auth/profile', { email: newEmail });
        currentUserData.email = response.user.email;
        document.getElementById('email-display').textContent = response.user.email;
        
        // Обновляем в localStorage
        const currentUser = Auth.getUser();
        if (currentUser) {
            currentUser.email = response.user.email;
            localStorage.setItem('user', JSON.stringify(currentUser));
        }
        
        cancelEmailEdit();
        alert('Email успешно обновлён');
    } catch (error) {
        console.error('Ошибка обновления email:', error);
        alert('Ошибка обновления email: ' + (error.message || 'Неизвестная ошибка'));
    }
}

function startUsernameEdit() {
    document.getElementById('username-display').style.display = 'none';
    document.getElementById('edit-username-btn').style.display = 'none';
    document.getElementById('username-edit').style.display = 'block';
    document.getElementById('username-input').value = currentUserData.username;
    document.getElementById('username-input').focus();
}

function cancelUsernameEdit() {
    document.getElementById('username-display').style.display = 'block';
    document.getElementById('edit-username-btn').style.display = 'block';
    document.getElementById('username-edit').style.display = 'none';
    document.getElementById('username-input').value = '';
}

function startEmailEdit() {
    document.getElementById('email-display').style.display = 'none';
    document.getElementById('edit-email-btn').style.display = 'none';
    document.getElementById('email-edit').style.display = 'block';
    document.getElementById('email-input').value = currentUserData.email;
    document.getElementById('email-input').focus();
}

function cancelEmailEdit() {
    document.getElementById('email-display').style.display = 'block';
    document.getElementById('edit-email-btn').style.display = 'block';
    document.getElementById('email-edit').style.display = 'none';
    document.getElementById('email-input').value = '';
}

// Функции для редактирования пароля
function startPasswordEdit() {
    document.querySelector('#password-edit').previousElementSibling.querySelector('span').style.display = 'none';
    document.getElementById('edit-password-btn').style.display = 'none';
    document.getElementById('password-edit').style.display = 'block';
    document.getElementById('old-password-input').focus();
}

function cancelPasswordEdit() {
    document.querySelector('#password-edit').previousElementSibling.querySelector('span').style.display = 'inline';
    document.getElementById('edit-password-btn').style.display = 'block';
    document.getElementById('password-edit').style.display = 'none';
    document.getElementById('old-password-input').value = '';
    document.getElementById('new-password-input').value = '';
    document.getElementById('confirm-password-input').value = '';
}

async function updatePassword() {
    const oldPassword = document.getElementById('old-password-input').value;
    const newPassword = document.getElementById('new-password-input').value;
    const confirmPassword = document.getElementById('confirm-password-input').value;
    
    if (!oldPassword || !newPassword || !confirmPassword) {
        alert('Заполните все поля');
        return;
    }
    
    if (newPassword.length < 6) {
        alert('Новый пароль должен содержать минимум 6 символов');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        alert('Новые пароли не совпадают');
        return;
    }
    
    try {
        await ApiClient.put('/auth/password', {
            oldPassword,
            newPassword
        });
        
        cancelPasswordEdit();
        alert('Пароль успешно изменён');
    } catch (error) {
        console.error('Ошибка изменения пароля:', error);
        alert('Ошибка изменения пароля: ' + (error.message || 'Неизвестная ошибка'));
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadProfile();
    
    // Обработчик кнопки редактирования аватара
    const avatarEditBtn = document.querySelector('.avatar-edit-btn');
    const avatarInput = document.getElementById('avatar-input');
    const saveBtn = document.getElementById('save-avatar-btn');
    
    if (avatarEditBtn) {
        avatarEditBtn.addEventListener('click', () => {
            avatarInput.style.display = 'block';
            saveBtn.style.display = 'block';
            avatarInput.focus();
        });
    }
    
    if (saveBtn) {
        saveBtn.addEventListener('click', updateAvatar);
    }
    
    if (avatarInput) {
        avatarInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                updateAvatar();
            }
        });
    }
    
    // Обработчики для редактирования username
    const editUsernameBtn = document.getElementById('edit-username-btn');
    const saveUsernameBtn = document.getElementById('save-username-btn');
    const cancelUsernameBtn = document.getElementById('cancel-username-btn');
    const usernameInput = document.getElementById('username-input');
    
    if (editUsernameBtn) {
        editUsernameBtn.addEventListener('click', startUsernameEdit);
    }
    
    if (saveUsernameBtn) {
        saveUsernameBtn.addEventListener('click', updateUsername);
    }
    
    if (cancelUsernameBtn) {
        cancelUsernameBtn.addEventListener('click', cancelUsernameEdit);
    }
    
    if (usernameInput) {
        usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                updateUsername();
            } else if (e.key === 'Escape') {
                cancelUsernameEdit();
            }
        });
    }
    
    // Обработчики для редактирования email
    const editEmailBtn = document.getElementById('edit-email-btn');
    const saveEmailBtn = document.getElementById('save-email-btn');
    const cancelEmailBtn = document.getElementById('cancel-email-btn');
    const emailInput = document.getElementById('email-input');
    
    if (editEmailBtn) {
        editEmailBtn.addEventListener('click', startEmailEdit);
    }
    
    if (saveEmailBtn) {
        saveEmailBtn.addEventListener('click', updateEmail);
    }
    
    if (cancelEmailBtn) {
        cancelEmailBtn.addEventListener('click', cancelEmailEdit);
    }
    
    if (emailInput) {
        emailInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                updateEmail();
            } else if (e.key === 'Escape') {
                cancelEmailEdit();
            }
        });
    }
    
    // Обработчики для редактирования пароля
    const editPasswordBtn = document.getElementById('edit-password-btn');
    const savePasswordBtn = document.getElementById('save-password-btn');
    const cancelPasswordBtn = document.getElementById('cancel-password-btn');
    const oldPasswordInput = document.getElementById('old-password-input');
    const newPasswordInput = document.getElementById('new-password-input');
    const confirmPasswordInput = document.getElementById('confirm-password-input');
    
    if (editPasswordBtn) {
        editPasswordBtn.addEventListener('click', startPasswordEdit);
    }
    
    if (savePasswordBtn) {
        savePasswordBtn.addEventListener('click', updatePassword);
    }
    
    if (cancelPasswordBtn) {
        cancelPasswordBtn.addEventListener('click', cancelPasswordEdit);
    }
    
    if (oldPasswordInput) {
        oldPasswordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                newPasswordInput.focus();
            } else if (e.key === 'Escape') {
                cancelPasswordEdit();
            }
        });
    }
    
    if (newPasswordInput) {
        newPasswordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                confirmPasswordInput.focus();
            } else if (e.key === 'Escape') {
                cancelPasswordEdit();
            }
        });
    }
    
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                updatePassword();
            } else if (e.key === 'Escape') {
                cancelPasswordEdit();
            }
        });
    }
});

