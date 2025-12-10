document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('register-form');
    const errorMessage = document.getElementById('error-message');
    const successMessage = document.getElementById('success-message');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';

        const userData = {
            username: document.getElementById('username').value,
            email: document.getElementById('email').value,
            password: document.getElementById('password').value
        };

        try {
            await Auth.register(userData);
            successMessage.textContent = 'Регистрация успешна! Перенаправление...';
            successMessage.style.display = 'block';
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        } catch (error) {
            errorMessage.textContent = error.message || 'Ошибка регистрации';
            errorMessage.style.display = 'block';
        }
    });
});

