// Handles UI elements like dynamic alerts/toasts
function showAlert(message, type = 'default') {
    const container = document.getElementById('alert-container');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert ${type === 'destructive' ? 'alert-destructive' : ''}`;
    alertDiv.textContent = message;

    container.appendChild(alertDiv);

    // Remove the alert after 3 seconds
    setTimeout(() => {
        alertDiv.style.opacity = '0';
        setTimeout(() => alertDiv.remove(), 500);
    }, 3000);
}