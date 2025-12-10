document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('login-form');
    const errorMessage = document.getElementById('error-message');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorMessage.style.display = 'none';

        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        try {
            await Auth.login(username, password);
            window.location.href = 'index.html';
        } catch (error) {
            errorMessage.textContent = error.message || 'Ошибка входа в систему';
            errorMessage.style.display = 'block';
        }
    });
});

