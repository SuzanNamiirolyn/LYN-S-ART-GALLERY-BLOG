// theme.js
const THEME_KEY = 'lynArtGalleryTheme';
const DEFAULT_THEME = 'light';

// Initialize theme on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    
    // Add click animation
    const themeToggle = document.querySelector('.theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', function() {
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = '';
            }, 200);
        });
    }
});

// Initialize theme based on saved preference or system preference
function initializeTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    
    if (savedTheme) {
        setTheme(savedTheme);
    } else {
        // Check system preference
        const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
        if (prefersDarkScheme.matches) {
            setTheme('dark');
        } else {
            setTheme('light');
        }
    }
}

// Toggle between light and dark themes
function toggleTheme() {
    const currentTheme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    setTheme(newTheme);
}

// Set theme
function setTheme(theme) {
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
        updateThemeIcon('dark');
    } else {
        document.body.classList.remove('dark-theme');
        updateThemeIcon('light');
    }
    
    // Save preference
    localStorage.setItem(THEME_KEY, theme);
}

// Update theme toggle icon
function updateThemeIcon(theme) {
    const themeIcon = document.getElementById('theme-icon');
    const themeText = document.getElementById('theme-text');
    
    if (themeIcon && themeText) {
        if (theme === 'dark') {
            // Dark theme: Sun icon (like in your image)
            themeIcon.className = 'fas fa-sun';
            themeText.textContent = 'Light';
            
            // Add sun-like glow effect
            themeIcon.style.color = '#ffffff';
            themeIcon.style.textShadow = '0 0 10px rgba(255, 255, 255, 1)';
            themeIcon.style.transition = 'all 0.5s ease';
            
        } else {
            // Light theme: Moon icon (like in your image)
            themeIcon.className = 'fas fa-moon';
            themeText.textContent = 'Dark';
            
            // Moon styling
            themeIcon.style.color = '#ffffff';
            themeIcon.style.textShadow = 'none';
            themeIcon.style.transition = 'all 0.5s ease';
        }
    }
}

// Expose toggleTheme globally
window.toggleTheme = toggleTheme;