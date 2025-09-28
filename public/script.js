// aBrainThread - Main Application JavaScript

class aBrainThread {
    constructor() {
        this.bubbles = [];
        this.maxBubbles = 12;
        this.init();
    }

    init() {
        this.createBubbleAnimation();
        this.loadTheme();
        this.setupEventListeners();
        this.setupBubbleInteraction();
        this.setupNavbarScroll();
    }

    // Bubble Animation System
    createBubbleAnimation() {
        const container = document.getElementById('backgroundAnimation');
        if (!container) return;
        
        container.innerHTML = '';
        this.bubbles = [];
        
        for (let i = 0; i < this.maxBubbles; i++) {
            this.createBubble(container);
        }
    }

    createBubble(container) {
        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        
        const size = Math.random() * 120 + 30;
        bubble.style.width = size + 'px';
        bubble.style.height = size + 'px';
        
        bubble.style.left = Math.random() * window.innerWidth + 'px';
        bubble.style.top = Math.random() * window.innerHeight + 'px';
        
        bubble.style.animationDelay = Math.random() * 20 + 's';
        bubble.style.animationDuration = (Math.random() * 10 + 15) + 's';
        
        // Make bubbles clickable but not interfere with buttons
        bubble.style.pointerEvents = 'auto';
        bubble.style.zIndex = '0';
        
        container.appendChild(bubble);
        this.bubbles.push(bubble);
    }

    setupBubbleInteraction() {
        document.addEventListener('click', (e) => {
            // Check if click is on an interactive element
            const isInteractiveElement = e.target.matches('button, a, input, select, textarea, [onclick], .btn, .nav-link, .modal, .close-btn') ||
                                        e.target.closest('button, a, input, select, textarea, [onclick], .btn, .nav-link, .modal, .close-btn');
            
            // Only trigger bubble effects if NOT clicking on interactive elements
            if (!isInteractiveElement) {
                this.createClickEffect(e.clientX, e.clientY);
            }
        });

        // Add direct click handlers to bubbles
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('bubble')) {
                e.stopPropagation();
                this.createClickEffect(e.clientX, e.clientY);
            }
        });
    }

    createClickEffect(x, y) {
        // Find nearby bubbles and animate them
        this.bubbles.forEach(bubble => {
            const rect = bubble.getBoundingClientRect();
            const bubbleX = rect.left + rect.width / 2;
            const bubbleY = rect.top + rect.height / 2;
            
            const distance = Math.sqrt(
                Math.pow(x - bubbleX, 2) + Math.pow(y - bubbleY, 2)
            );
            
            if (distance < 150) {
                bubble.classList.add('clicked');
                setTimeout(() => {
                    bubble.classList.remove('clicked');
                }, 600);
            }
        });

        // Create temporary ripple effect
        this.createRippleEffect(x, y);
    }

    createRippleEffect(x, y) {
        const ripple = document.createElement('div');
        ripple.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            width: 0;
            height: 0;
            background: radial-gradient(circle, rgba(59, 130, 246, 0.3), transparent);
            border-radius: 50%;
            pointer-events: none;
            z-index: 1000;
            animation: ripple 0.6s ease-out;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes ripple {
                to {
                    width: 100px;
                    height: 100px;
                    margin-left: -50px;
                    margin-top: -50px;
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(ripple);
        
        setTimeout(() => {
            document.body.removeChild(ripple);
            document.head.removeChild(style);
        }, 600);
    }

    // Theme Management
    toggleTheme() {
        document.body.classList.toggle('dark-theme');
        
        const themeIcon = document.querySelector('#themeToggle i');
        const isDark = document.body.classList.contains('dark-theme');
        
        themeIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
        localStorage.setItem('abrainthread_theme', isDark ? 'dark' : 'light');
        
        // Recreate bubbles to update colors
        this.createBubbleAnimation();
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('abrainthread_theme');
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-theme');
            const themeIcon = document.querySelector('#themeToggle i');
            if (themeIcon) themeIcon.className = 'fas fa-sun';
        }
    }

    // Navbar Scroll Effect
    setupNavbarScroll() {
        let lastScrollY = window.scrollY;
        const navbar = document.querySelector('.navbar');
        
        window.addEventListener('scroll', () => {
            const currentScrollY = window.scrollY;
            
            if (currentScrollY > 100) {
                navbar.style.transform = currentScrollY > lastScrollY ? 
                    'translateY(-100%)' : 'translateY(0)';
            } else {
                navbar.style.transform = 'translateY(0)';
            }
            
            lastScrollY = currentScrollY;
        });
    }

    // Event Listeners Setup
    setupEventListeners() {
        // Resize handler for bubbles
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.createBubbleAnimation();
            }, 250);
        });

        // Modal close handlers
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeAllModals();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
            
            // Theme toggle with Ctrl+Shift+T
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'T') {
                e.preventDefault();
                this.toggleTheme();
            }
        });

        // Performance optimization - pause animations when tab is hidden
        document.addEventListener('visibilitychange', () => {
            const bubbles = document.querySelectorAll('.bubble');
            bubbles.forEach(bubble => {
                bubble.style.animationPlayState = 
                    document.hidden ? 'paused' : 'running';
            });
        });

        // Form validation helpers
        this.setupFormValidation();
    }

    setupFormValidation() {
        document.addEventListener('input', (e) => {
            if (e.target.matches('input, textarea, select')) {
                this.validateField(e.target);
            }
        });
    }

    validateField(field) {
        const value = field.value.trim();
        const isRequired = field.hasAttribute('required');
        const isValid = !isRequired || value !== '';
        
        field.style.borderColor = isValid ? '' : 'var(--error-color)';
        field.style.boxShadow = isValid ? '' : '0 0 0 2px rgba(239, 68, 68, 0.1)';
    }

    // Modal Management
    closeAllModals() {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.style.display = 'none';
        });
    }

    // Notification System
    showNotification(message, type = 'info', duration = 4000) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, duration);
    }

    // Utility Methods
    formatDate(date) {
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(date);
    }

    copyToClipboard(text) {
        if (navigator.clipboard) {
            return navigator.clipboard.writeText(text)
                .then(() => this.showNotification('Copied to clipboard!', 'success'))
                .catch(() => this.fallbackCopy(text));
        } else {
            this.fallbackCopy(text);
        }
    }

    fallbackCopy(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.cssText = `
            position: fixed;
            left: -999999px;
            top: -999999px;
            opacity: 0;
        `;
        
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
            this.showNotification('Copied to clipboard!', 'success');
        } catch (err) {
            this.showNotification('Failed to copy to clipboard', 'error');
        }
        
        document.body.removeChild(textArea);
    }

    // Loading state management
    setLoading(element, isLoading) {
        if (isLoading) {
            element.disabled = true;
            element.dataset.originalContent = element.innerHTML;
            element.innerHTML = '<div class="loading"></div> Loading...';
        } else {
            element.disabled = false;
            element.innerHTML = element.dataset.originalContent || element.innerHTML;
        }
    }

    // Smooth scrolling utility
    smoothScrollTo(selector) {
        const element = document.querySelector(selector);
        if (element) {
            element.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    }

    // Local storage helpers with error handling
    setStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.warn('Failed to save to localStorage:', error);
            return false;
        }
    }

    getStorage(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.warn('Failed to read from localStorage:', error);
            return defaultValue;
        }
    }

    removeStorage(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.warn('Failed to remove from localStorage:', error);
            return false;
        }
    }
}

// Global utility functions
function toggleTheme() {
    if (window.aBrainThreadApp) {
        window.aBrainThreadApp.toggleTheme();
    }
}

function showNotification(message, type = 'info') {
    if (window.aBrainThreadApp) {
        window.aBrainThreadApp.showNotification(message, type);
    }
}

function copyToClipboard(text) {
    if (window.aBrainThreadApp) {
        window.aBrainThreadApp.copyToClipboard(text);
    }
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.aBrainThreadApp = new aBrainThread();
    
    // Add global styles for bubbles and animations
    const style = document.createElement('style');
    style.textContent = `
        .bubble {
            cursor: pointer;
        }
        
        .bubble:hover {
            transform: scale(1.1);
            opacity: 0.8;
        }
        
        .navbar {
            transition: transform 0.3s ease;
        }
        
        @media (prefers-reduced-motion: reduce) {
            .bubble {
                animation: none !important;
            }
            
            .bubble:hover {
                transform: none;
            }
        }
    `;
    document.head.appendChild(style);
    
    console.log('aBrainThread application initialized successfully!');
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = aBrainThread;
}