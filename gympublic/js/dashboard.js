document.addEventListener('DOMContentLoaded', async () => {
    try {
        await loadHeader();
        await fetchAndRenderMembers();
        await populateAttendanceManager();
    } catch (error) {
        console.error("An error occurred during page load:", error);
        showAlert("Could not load all page data.", "destructive");
    } finally {
        // ### FIX: Added a small delay to make the loader visible ###
        setTimeout(() => {
            document.getElementById('loader')?.classList.add('hidden');
        }, 300); // 300 millisecond delay
    }

    // ### FIX: All event listeners are now correctly attached ###
    document.getElementById('add-member-form').addEventListener('submit', handleAddMember);
    document.getElementById('edit-member-form').addEventListener('submit', handleUpdateMember);
    document.getElementById('edit-cancel-btn').addEventListener('click', () => document.getElementById('edit-modal').close());
    document.getElementById('submit-attendance-btn').addEventListener('click', handleAttendanceSubmit);
    document.getElementById('prev-month-btn').addEventListener('click', () => changeMonth(-1));
    document.getElementById('next-month-btn').addEventListener('click', () => changeMonth(1));
    document.getElementById('download-members-csv').addEventListener('click', handleDownloadMembers);
});

async function handleDownloadMembers() {
    const user = getSession();
    if (!user) return;
    try {
        const response = await fetch(`/api/members?gymId=${user.gymId}`);
        const result = await response.json();
        if (result.success && result.data.length > 0) {
            // Clean up the data for export
            const dataToExport = result.data.map(({ _id, gymId, ...rest }) => ({
                ...rest,
                startDate: new Date(rest.startDate).toLocaleDateString(),
                endDate: new Date(rest.endDate).toLocaleDateString(),
            }));
            downloadAsCSV(dataToExport, 'members.csv');
        } else {
            showAlert('No member data to download.', 'destructive');
        }
    } catch (error) {
        showAlert('Failed to fetch data for download.', 'destructive');
    }
}

// --- Attendance Functions (Daily Checklist & Monthly Modal) ---
async function populateAttendanceManager() {
    const user = getSession();
    if (!user || !user.gymId) return;
    const container = document.getElementById('attendance-list-container');
    container.innerHTML = '<p>Loading members...</p>';
    try {
        const [membersRes, attendanceRes] = await Promise.all([
            fetch(`/api/members?gymId=${user.gymId}`),
            fetch('/api/attendance/today')
        ]);
        const membersResult = await membersRes.json();
        const attendanceResult = await attendanceRes.json();
        if (!membersResult.success || !attendanceResult.success) { throw new Error('Failed to load data for attendance.'); }
        const members = membersResult.data;
        const presentToday = new Set(attendanceResult.data.filter(r => r.status === 'present').map(r => r.customerId));
        container.innerHTML = '';
        if (members.length === 0) {
            container.innerHTML = '<p>No members found to mark attendance.</p>';
            return;
        }
        members.forEach(member => {
            const isPresent = presentToday.has(member._id);
            const memberRow = document.createElement('div');
            memberRow.className = 'attendance-row';
            memberRow.innerHTML = `<label for="attendance-${member._id}">${member.name}</label> <input type="checkbox" id="attendance-${member._id}" data-customer-id="${member._id}" ${isPresent ? 'checked' : ''}>`;
            container.appendChild(memberRow);
        });
    } catch (error) {
        console.error('Error populating attendance manager:', error);
        container.innerHTML = '<p>Could not load members.</p>';
        showAlert('Could not load members for attendance.', 'destructive');
    }
}

async function handleAttendanceSubmit() {
    const checkboxes = document.querySelectorAll('#attendance-list-container input[type="checkbox"]');
    const records = [];
    const today = new Date().toISOString().split('T')[0];
    checkboxes.forEach(box => {
        records.push({ customerId: box.dataset.customerId, date: today, status: box.checked ? 'present' : 'absent' });
    });
    if (records.length === 0) {
        showAlert('No members to submit.', 'default');
        return;
    }
    try {
        const response = await fetch('/api/attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(records) });
        const result = await response.json();
        if (result.success) {
            showAlert('Attendance submitted successfully!');
        } else {
            showAlert(result.message, 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred while submitting attendance.', 'destructive');
    }
}

// --- Monthly Attendance Modal Logic ---
let currentCalendarDate = new Date();
let currentAttendanceCustomerId = null;

function changeMonth(direction) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + direction);
    openAttendanceModal(null, currentAttendanceCustomerId); 
}

async function openAttendanceModal(button, customerIdToLoad = null) {
    const customerId = customerIdToLoad || button.dataset.id;
    const customerName = customerIdToLoad ? document.querySelector(`button[data-id='${customerId}']`).dataset.name : button.dataset.name;
    currentAttendanceCustomerId = customerId;
    const modal = document.getElementById('attendance-modal');
    document.getElementById('attendance-modal-title').textContent = `Attendance: ${customerName}`;
    try {
        const response = await fetch(`/api/attendance/${customerId}`);
        const result = await response.json();
        if (result.success) {
            renderAttendanceCalendar(customerId, result.data);
            if (!modal.open) { modal.showModal(); }
        } else {
            showAlert('Could not load attendance data.', 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred while fetching attendance.', 'destructive');
    }
}

function renderAttendanceCalendar(customerId, records) {
    const calendarBody = document.getElementById('calendar-grid-body');
    calendarBody.innerHTML = '';
    document.getElementById('attendance-modal-month').textContent = currentCalendarDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDayOfMonth.getDay();
    const recordsMap = new Map(records.map(r => [new Date(r.date).toDateString(), r.status]));
    for (let i = 0; i < startingDayOfWeek; i++) { calendarBody.insertAdjacentHTML('beforeend', `<div class="not-in-month"></div>`); }
    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
        const date = new Date(year, month, day);
        const status = recordsMap.get(date.toDateString()) || '';
        calendarBody.insertAdjacentHTML('beforeend', `
            <div class="calendar-day ${status}" data-date="${date.toISOString()}">
                ${day}
                <div class="day-actions">
                    <button class="btn btn-primary" onclick="handleManualAttendanceUpdate('${customerId}', '${date.toISOString()}', 'present')">P</button>
                    <button class="btn btn-destructive" onclick="handleManualAttendanceUpdate('${customerId}', '${date.toISOString()}', 'absent')">A</button>
                </div>
            </div>`);
    }
}

async function handleManualAttendanceUpdate(customerId, date, status) {
    try {
        const response = await fetch('/api/attendance/manual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerId, date, status }) });
        const result = await response.json();
        if (result.success) {
            showAlert(`Marked as ${status}.`);
            openAttendanceModal(null, customerId);
        } else {
            showAlert(result.message, 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred.', 'destructive');
    }
}
async function fetchAndRenderMembers() {
    const user = getSession();
    if (!user || !user.gymId) return;
    try {
        const response = await fetch(`/api/members?gymId=${user.gymId}`);
        const result = await response.json();
        if (result.success) {
            renderMembersTable(result.data);
        } else {
            showAlert('Failed to load members.', 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred while loading members.', 'destructive');
    }
}

function renderMembersTable(members) {
    const tableBody = document.getElementById('members-table-body');
    tableBody.innerHTML = ''; 
    if (members.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No members found.</td></tr>';
        return;
    }
    members.forEach(member => {
        const endDate = new Date(member.endDate);
        const isActive = new Date() <= endDate;
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${member.name}</td>
            <td>
                <div>${member.plan}</div>
                <div style="color: var(--muted-foreground); font-size: 0.875rem;">₹${member.pricing}/mo</div>
            </td>
            <td><span class="badge ${isActive ? 'badge-active' : 'badge-expired'}">${isActive ? 'Active' : 'Expired'}</span></td>
            <td>${member.phone}</td>
            <td class="actions-cell">
                <button class="btn-icon" title="View Monthly Attendance" data-id="${member._id}" data-name="${member.name}" onclick="openAttendanceModal(this)">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
                </button>
                <button class="btn-icon" title="Edit Member" data-id="${member._id}" data-name="${member.name}" onclick="openEditModal(this)">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                </button>
                <button class="btn-icon delete" title="Delete Member" data-id="${member._id}" data-name="${member.name}" onclick="handleDeleteMember(this)">
                     <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}


// --- Standard CRUD Operations & Modal Logic ---

async function handleAddMember(event) {
    event.preventDefault();
    const user = getSession();
    const form = event.target;
    const memberData = Object.fromEntries(new FormData(form).entries());
    memberData.gymId = user.gymId;

    try {
        const response = await fetch('/api/members', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(memberData)
        });
        const result = await response.json();
        if (result.success) {
            showAlert('Member added successfully!');
            form.reset();
            fetchAndRenderMembers();
            populateAttendanceManager();
        } else {
             showAlert(result.message, 'destructive');
        }
    } catch (error) {
        showAlert('An error occurred.', 'destructive');
    }
}

async function handleUpdateMember(event) {
    event.preventDefault();
    const memberId = document.getElementById('edit-member-id').value;
    const memberData = {
        name: document.getElementById('edit-name').value,
        phone: document.getElementById('edit-phone').value,
        plan: document.getElementById('edit-plan').value,
        pricing: document.getElementById('edit-pricing').value,
        startDate: document.getElementById('edit-startDate').value,
        endDate: document.getElementById('edit-endDate').value,
    };

    try {
        const response = await fetch(`/api/members/${memberId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(memberData)
        });
        const result = await response.json();
        if (result.success) {
            showAlert('Member updated successfully!');
            document.getElementById('edit-modal').close();
            fetchAndRenderMembers();
        } else {
            showAlert(result.message, 'destructive');
        }
    } catch (error) {
         showAlert('An error occurred.', 'destructive');
    }
}

async function handleDeleteMember(button) {
    const memberId = button.dataset.id;
    const memberName = button.dataset.name;
    
    if (confirm(`Are you sure you want to delete ${memberName}?`)) {
        try {
            const response = await fetch(`/api/members/${memberId}`, { method: 'DELETE' });
            const result = await response.json();
            if (result.success) {
                showAlert('Member deleted successfully!');
                fetchAndRenderMembers();
                populateAttendanceManager();
            } else {
                showAlert(result.message, 'destructive');
            }
        } catch (error) {
            showAlert('An error occurred.', 'destructive');
        }
    }
}

async function openEditModal(button) {
    const memberId = button.dataset.id;
    const user = getSession();
    try {
        const response = await fetch(`/api/members?gymId=${user.gymId}`);
        const result = await response.json();
        const member = result.data.find(m => m._id === memberId);
        
        if (member) {
            document.getElementById('edit-member-id').value = member._id;
            document.getElementById('edit-name').value = member.name;
            document.getElementById('edit-phone').value = member.phone;
            document.getElementById('edit-plan').value = member.plan;
            document.getElementById('edit-pricing').value = member.pricing;
            document.getElementById('edit-startDate').value = new Date(member.startDate).toISOString().split('T')[0];
            document.getElementById('edit-endDate').value = new Date(member.endDate).toISOString().split('T')[0];
            document.getElementById('edit-modal').showModal();
        }
    } catch (error) {
        showAlert('Could not fetch member details.', 'destructive');
    }
}