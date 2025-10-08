document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;

    // --- Public Pages that DON'T require a login ---
    // This is the critical fix. We check if the user is on a public page first.
    if (path === '/login' || path === '/' || path === '/workout' || path === '/register') {
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', handleLogin);
        }
        // If an already logged-in user tries to visit the login page, redirect them to their dashboard.
        if (getSession() && (path === '/login' || path === '/')) {
            redirectToDashboard(getSession());
        }
        return; // Stop further execution for public pages
    }

    // --- Protected Pages that DO require a login ---
    const user = getSession();
    if (!user) {
        // If no user session on a protected page, redirect to login.
        window.location.href = '/login';
        return;
    }

    // Role-based page protection for protected pages.
    if (path.includes('/dashboard') && user.role !== 'admin' && user.role !== 'developer') {
        redirectToDashboard(user);
    }
    if (path.includes('/members') && user.role !== 'customer') {
        redirectToDashboard(user);
    }
});


// --- SESSION MANAGEMENT ---
function saveSession(user) { localStorage.setItem('fitnessHubUser', JSON.stringify(user)); }
function getSession() { return localStorage.getItem('fitnessHubUser') ? JSON.parse(localStorage.getItem('fitnessHubUser')) : null; }
function clearSession() { localStorage.removeItem('fitnessHubUser'); }
function handleLogout() { clearSession(); window.location.href = '/login'; }


// --- PAGE NAVIGATION ---
function redirectToDashboard(user) {
    if (user.role === 'admin') window.location.href = '/dashboard';
    else if (user.role === 'developer') window.location.href = '/dev-dashboard';
    else if (user.role === 'customer') window.location.href = '/members';
    else window.location.href = '/login'; // Fallback
}


// --- LOGIN & HEADER LOGIC ---
async function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('error-message');
    errorMessage.style.display = 'none';

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
        });
        const result = await response.json();
        if (result.success) {
            saveSession(result.user);
            redirectToDashboard(result.user);
        } else {
            errorMessage.textContent = result.message || 'Invalid username or password.';
            errorMessage.style.display = 'block';
        }
    } catch (error) {
        errorMessage.textContent = 'An error occurred. Please try again.';
        errorMessage.style.display = 'block';
    }
}

async function loadHeader() {
    const placeholder = document.getElementById('header-placeholder');
    if (!placeholder) return;
    const user = getSession();
    if (!user) return; // Don't load header if not logged in

    const gymName = user.gymName || 'Fitness Hub';
    const now = new Date();
    const dateString = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    placeholder.innerHTML = `
        <header class="app-header">
            <div class="header-container">
                <div class="header-left">
                    <img src="/assets/icon.png" alt="Logo" class="logo-icon-sm">
                    <h1 class="header-title">Kurnool Fitness Hub</h1>
                </div>
                <div class="header-right">
                    <div class="gym-info-display">${gymName}</div>
                    <div class="date-time-display">${dateString} | ${timeString}</div>
                    <div class="user-info">
                        <span>${user.username}</span>
                        <span class="role">${user.role}</span>
                    </div>
                    <button class="btn btn-ghost" onclick="handleLogout()">Logout</button>
                </div>
            </div>
        </header>
    `;
}
