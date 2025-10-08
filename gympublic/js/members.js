// A global variable to track the current month for the member calendar
let memberCalendarDate = new Date();
let allMemberRecords = []; // Store all records to avoid re-fetching

document.addEventListener('DOMContentLoaded', async () => {
    try {
        await loadHeader();
        const user = getSession();
        if (user) {
            await populateMemberDashboard(user);
        }
        // Add event listeners for the calendar buttons
        document.getElementById('calendar-prev-btn').addEventListener('click', () => changeMemberCalendarMonth(-1));
        document.getElementById('calendar-next-btn').addEventListener('click', () => changeMemberCalendarMonth(1));
    } catch (error) {
        console.error("An error occurred during page load:", error);
    } finally {
        setTimeout(() => { document.getElementById('loader')?.classList.add('hidden'); }, 300);
    }
});

async function populateMemberDashboard(user) {
    try {
        const memberRes = await fetch(`/api/members?gymId=${user.gymId}`);
        const memberResult = await memberRes.json();
        const member = memberResult.data.find(m => m.username === user.username);
        if (!member) throw new Error('Member profile not found');
        
        const attendanceRes = await fetch(`/api/attendance/${member._id}`);
        const attendanceResult = await attendanceRes.json();
        allMemberRecords = attendanceResult.data;

        document.getElementById('welcome-message').textContent = `Welcome, ${member.name}!`;
        populateBillingDetails(member);
        populateAttendanceWidgets(allMemberRecords); // Pass the records

    } catch(err) {
        console.error("Error populating member dashboard:", err);
    }
}

function populateBillingDetails(member) {
    const billingContent = document.getElementById('billing-details-content');
    if(!billingContent) return;
    const startDate = new Date(member.startDate);
    const endDate = new Date(member.endDate);
    const today = new Date();
    const totalDays = Math.max(1, (endDate - startDate) / (1000 * 3600 * 24));
    const daysPassed = Math.max(0, (today - startDate) / (1000 * 3600 * 24));
    const daysRemaining = Math.max(0, Math.ceil((endDate - today) / (1000 * 3600 * 24)));
    const progress = Math.min(100, (daysPassed / totalDays) * 100);
    billingContent.innerHTML = `<div class="billing-info-item"><strong>Plan:</strong> ${member.plan} - ₹${member.pricing}/month</div> <div class="billing-info-item"><strong>Billing Cycle:</strong> ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}</div> <div class="progress-bar-container"><div class="progress-bar" style="width: ${progress}%;"></div></div> <p style="text-align: right; font-size: 0.875rem; color: var(--muted-foreground); margin-top: 0.5rem;">${daysRemaining} days remaining</p>`;
}

function populateAttendanceWidgets(records) {
    const streak = calculateStreak(records);
    const streakCard = document.getElementById('attendance-streak-card');
    streakCard.innerHTML = `
        <div class="card-header"><h2 class="card-title">Attendance Streak</h2></div>
        <div class="card-content">
            <div class="streak-number">${streak}</div>
            <p class="card-description">${streak === 1 ? 'Day' : 'Days'}</p>
        </div>
    `;
    renderMemberCalendar(records);
}

function calculateStreak(records) {
    if (!records || records.length === 0) return 0;
    const presentDates = records.filter(r => r.status === 'present').map(r => new Date(r.date)).sort((a, b) => b.getTime() - a.getTime());
    if (presentDates.length === 0) return 0;
    let streak = 0;
    let today = new Date(); today.setHours(0, 0, 0, 0);
    let yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
    if (presentDates[0] && presentDates[0].getTime() >= yesterday.getTime()) {
        streak = 1;
        let lastDate = presentDates[0];
        for (let i = 1; i < presentDates.length; i++) {
            let expectedPreviousDay = new Date(lastDate);
            expectedPreviousDay.setDate(lastDate.getDate() - 1);
            if (presentDates[i].getTime() === expectedPreviousDay.getTime()) {
                streak++;
                lastDate = presentDates[i];
            } else if (presentDates[i].getTime() !== lastDate.getTime()) {
                break;
            }
        }
    }
    return streak;
}

function changeMemberCalendarMonth(direction) {
    memberCalendarDate.setMonth(memberCalendarDate.getMonth() + direction);
    renderMemberCalendar(allMemberRecords); // Re-render using all records
}

// ### THIS IS THE MISSING FUNCTION THAT HAS BEEN ADDED BACK ###
function renderMemberCalendar(records) {
    const calendarBody = document.getElementById('member-calendar-body');
    const monthTitle = document.getElementById('calendar-month-title');
    const mainMonthTitle = document.getElementById('calendar-main-month-title');
    if (!calendarBody || !monthTitle) return;

    const monthName = memberCalendarDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    monthTitle.textContent = monthName;
    mainMonthTitle.textContent = monthName;

    calendarBody.innerHTML = '';
    
    const year = memberCalendarDate.getFullYear();
    const month = memberCalendarDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startingDayOfWeek = firstDayOfMonth.getDay();

    const recordsMap = new Map(records.map(r => [new Date(r.date).toDateString(), r.status]));

    for (let i = 0; i < startingDayOfWeek; i++) {
        calendarBody.insertAdjacentHTML('beforeend', `<div class="mini-calendar-day is-empty"></div>`);
    }

    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
        const date = new Date(year, month, day);
        const status = recordsMap.get(date.toDateString()) || '';
        calendarBody.insertAdjacentHTML('beforeend', `<div class="mini-calendar-day ${status}">${day}</div>`);
    }
}