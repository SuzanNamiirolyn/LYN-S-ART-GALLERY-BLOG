// Authentication System for Lyn's Art Gallery Blog

class AuthManager {
    constructor() {
        this.baseURL = 'http://localhost:3000/api/auth'; // Adjust if your server runs on different port
        this.token = localStorage.getItem('authToken');
        this.user = JSON.parse(localStorage.getItem('userData') || 'null');
        this.init();
    }

    init() {
        // Check if user is logged in on page load
        if (this.token && this.user) {
            this.showLoggedInState();
        } else {
            this.showLoggedOutState();
        }

        // Set up form event listeners
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Register form
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }
    }

    async handleLogin(e) {
        e.preventDefault();

        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch(`${this.baseURL}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (data.success) {
                this.token = data.token;
                this.user = data.user;

                // Store in localStorage
                localStorage.setItem('authToken', this.token);
                localStorage.setItem('userData', JSON.stringify(this.user));

                this.showMessage('login-message', 'Login successful!', 'success');
                this.showLoggedInState();
                this.closeLoginModal();

                // Reset form
                document.getElementById('loginForm').reset();
            } else {
                this.showMessage('login-message', data.message, 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showMessage('login-message', 'Network error. Please try again.', 'error');
        }
    }

    async handleRegister(e) {
        e.preventDefault();

        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;

        try {
            const response = await fetch(`${this.baseURL}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (data.success) {
                this.showMessage('register-message', 'Registration successful! Please login.', 'success');

                // Switch to login form
                setTimeout(() => {
                    this.showLoginForm();
                    document.getElementById('registerForm').reset();
                }, 2000);
            } else {
                this.showMessage('register-message', data.message, 'error');
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showMessage('register-message', 'Network error. Please try again.', 'error');
        }
    }

    async logout() {
        try {
            // Call logout endpoint if needed
            await fetch(`${this.baseURL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });
        } catch (error) {
            console.error('Logout error:', error);
        }

        // Clear local storage
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');

        this.token = null;
        this.user = null;

        this.showLoggedOutState();
        this.showToast('Logged out successfully');
    }

    showLoggedInState() {
        const userSection = document.getElementById('user-section');
        const loginBtn = document.getElementById('login-btn');

        if (userSection && loginBtn) {
            userSection.style.display = 'flex';
            loginBtn.style.display = 'none';

            // Update user name
            const userNameElement = document.getElementById('user-name');
            if (userNameElement && this.user) {
                userNameElement.textContent = this.user.name;
            }
        }
    }

    showLoggedOutState() {
        const userSection = document.getElementById('user-section');
        const loginBtn = document.getElementById('login-btn');

        if (userSection && loginBtn) {
            userSection.style.display = 'none';
            loginBtn.style.display = 'flex';
        }
    }

    showLoginForm() {
        document.getElementById('login-form').style.display = 'block';
        document.getElementById('register-form').style.display = 'none';
        document.querySelectorAll('.auth-tab')[0].classList.add('active');
        document.querySelectorAll('.auth-tab')[1].classList.remove('active');
    }

    showRegisterForm() {
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('register-form').style.display = 'block';
        document.querySelectorAll('.auth-tab')[1].classList.add('active');
        document.querySelectorAll('.auth-tab')[0].classList.remove('active');
    }

    openLoginModal() {
        const modal = document.getElementById('login-modal');
        modal.classList.add('active');
        modal.style.display = 'flex';
        this.showLoginForm();
    }

    closeLoginModal() {
        const modal = document.getElementById('login-modal');
        modal.classList.remove('active');
        modal.style.display = 'none';

        // Clear messages
        this.clearMessages();
    }

    showMessage(elementId, message, type) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = message;
            element.className = `auth-message ${type}`;
        }
    }

    clearMessages() {
        const messages = document.querySelectorAll('.auth-message');
        messages.forEach(msg => {
            msg.textContent = '';
            msg.className = 'auth-message';
        });
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        if (toast) {
            toast.textContent = message;
            toast.className = `toast ${type}`;
            toast.classList.add('show');

            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }
    }

    viewProfile() {
        // For now, just show a toast. You can expand this to show a profile modal
        this.showToast('Profile feature coming soon!');
    }

    // Utility method to get auth headers for API calls
    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
        };
    }

    // Check if user is authenticated
    isAuthenticated() {
        return !!(this.token && this.user);
    }

    // Get current user data
    getCurrentUser() {
        return this.user;
    }
}

// Global functions for HTML onclick handlers
function openLoginModal() {
    if (window.authManager) {
        window.authManager.openLoginModal();
    }
}

function closeLoginModal() {
    if (window.authManager) {
        window.authManager.closeLoginModal();
    }
}

function showLoginForm() {
    if (window.authManager) {
        window.authManager.showLoginForm();
    }
}

function showRegisterForm() {
    if (window.authManager) {
        window.authManager.showRegisterForm();
    }
}

function logout() {
    if (window.authManager) {
        window.authManager.logout();
    }
}

function viewProfile() {
    if (window.authManager) {
        window.authManager.viewProfile();
    }
}

// Initialize auth manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
});