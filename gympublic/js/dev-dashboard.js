// gympublic/js/dev-dashboard.js

document.addEventListener('DOMContentLoaded', async () => {
    try {
        await loadHeader();
        await populateGymsDropdowns();
        await populateAdminsDropdown();
    } catch (error) {
        console.error("An error occurred during page load:", error);
        showAlert("Could not load all page data.", "destructive");
    } finally {
        document.getElementById('loader')?.classList.add('hidden');
    }

    // ### FIX: All event listeners are now correctly attached ###
    document.getElementById('add-gym-form').addEventListener('submit', handleAddGym);
    document.getElementById('add-admin-form').addEventListener('submit', handleAddAdmin);
    document.getElementById('update-admin-form').addEventListener('submit', handleUpdateAdmin);
    document.getElementById('select-admin-to-update').addEventListener('change', handleAdminSelectionChange);
    document.getElementById('download-gyms-csv').addEventListener('click', handleDownloadGyms); 
    document.getElementById('download-admins-csv').addEventListener('click', handleDownloadAdmins);
});

async function handleDownloadGyms() {
    try {
        const response = await fetch('/api/gyms');
        const result = await response.json();
        if (result.success) {
            downloadAsCSV(result.data, 'gyms.csv');
        } else {
            showAlert('Failed to fetch gym data.', 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred during download.', 'destructive');
    }
}

async function handleDownloadAdmins() {
    try {
        const response = await fetch('/api/admins');
        const result = await response.json();
        if (result.success) {
            // The password is already excluded by the API
            downloadAsCSV(result.data, 'admins.csv');
        } else {
            showAlert('Failed to fetch admin data.', 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred during download.', 'destructive');
    }
}

let allAdmins = []; // Store fetched admins to avoid re-fetching

async function populateGymsDropdowns() {
    const selects = [document.getElementById('gymId'), document.getElementById('update-gymId')];
    try {
        const response = await fetch('/api/gyms');
        const result = await response.json();
        if (result.success) {
            selects.forEach(select => {
                if (select) {
                    select.innerHTML = '<option value="">Select a gym</option>';
                    result.data.forEach(gym => {
                        const option = document.createElement('option');
                        option.value = gym._id;
                        option.textContent = gym.name;
                        select.appendChild(option);
                    });
                }
            });
        }
    } catch (error) {
        console.error('Failed to load gyms:', error);
    }
}

async function populateAdminsDropdown() {
    const select = document.getElementById('select-admin-to-update');
    try {
        const response = await fetch('/api/admins');
        const result = await response.json();
        if (result.success) {
            allAdmins = result.data;
            select.innerHTML = '<option value="">-- Choose an admin to edit --</option>';
            allAdmins.forEach(admin => {
                const option = document.createElement('option');
                option.value = admin.username;
                option.textContent = admin.username;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Failed to load admins:', error);
    }
}

function handleAdminSelectionChange(event) {
    const selectedUsername = event.target.value;
    const updateFields = document.getElementById('update-fields');
    if (!selectedUsername) {
        updateFields.style.display = 'none';
        return;
    }
    const selectedAdmin = allAdmins.find(admin => admin.username === selectedUsername);
    if (selectedAdmin) {
        document.getElementById('update-username').value = selectedAdmin.username;
        document.getElementById('update-gymId').value = selectedAdmin.gymId;
        document.getElementById('update-password').value = '';
        updateFields.style.display = 'flex';
    }
}

async function handleAddGym(event) {
    event.preventDefault();
    const form = event.target;
    const gymName = form.elements.gymName.value;
    try {
        const response = await fetch('/api/gyms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gymName }) });
        const result = await response.json();
        if (result.success) {
            showAlert('Gym added successfully!');
            form.reset();
            populateGymsDropdowns();
        } else { showAlert(result.message, 'destructive'); }
    } catch (error) { showAlert('An error occurred.', 'destructive'); }
}

async function handleAddAdmin(event) {
    event.preventDefault();
    const form = event.target;
    const adminData = { username: form.elements.username.value, password: form.elements.password.value, gymId: form.elements.gymId.value };
    try {
        const response = await fetch('/api/admins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(adminData) });
        const result = await response.json();
        if (result.success) {
            showAlert('Admin added successfully!');
            form.reset();
            populateAdminsDropdown();
        } else { showAlert(result.message, 'destructive'); }
    } catch (error) { showAlert('An error occurred.', 'destructive'); }
}

async function handleUpdateAdmin(event) {
    event.preventDefault();
    const username = document.getElementById('update-username').value;
    const updateData = {
        gymId: document.getElementById('update-gymId').value,
        password: document.getElementById('update-password').value,
    };
    if (!updateData.password) { delete updateData.password; }
    try {
        const response = await fetch(`/api/admins/${username}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updateData) });
        const result = await response.json();
        if (result.success) {
            showAlert('Admin updated successfully!');
            document.getElementById('update-fields').style.display = 'none';
            document.getElementById('select-admin-to-update').value = '';
            populateAdminsDropdown();
        } else {
            showAlert(result.message, 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred.', 'destructive');
    }
}