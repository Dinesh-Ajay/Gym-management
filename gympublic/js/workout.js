document.addEventListener('DOMContentLoaded', async () => {
    // This script now handles both existing members and new user registrations.
    try {
        const user = getSession(); 
        
        if (user) {
            // User is logged in, load the header and their specific plan view.
            await loadHeader();
            await populateAllWorkoutsForMember(user);
        } else {
            // New user, show plans for registration. No header needed.
            await populateAllWorkoutsForRegistration();
        }
    } catch (error) {
        console.error("Error loading workouts page:", error);
        showAlert("Could not load workout plans.", "destructive");
    } finally {
        setTimeout(() => { document.getElementById('loader')?.classList.add('hidden'); }, 300);
    }
});


/**
 * Populates the workout list for a new user to select a plan and register.
 */
async function populateAllWorkoutsForRegistration() {
    const container = document.getElementById('all-workouts-container');
    if (!container) return;
    try {
        const response = await fetch('/api/workouts');
        const result = await response.json();

        if (!result.success || result.data.length === 0) {
            container.innerHTML = '<p>No workout plans found at this time.</p>';
            return;
        }

        container.innerHTML = ''; 
        result.data.forEach(workout => {
            let imagesHTML = workout.images.map(imgUrl => `<img src="${imgUrl}" alt="${workout.name} image" class="workout-gallery-image">`).join('');
            
            // The button is now a link to the registration page with plan details in the URL
            const buttonHTML = `
                <a href="/register?planId=${workout._id}&planName=${encodeURIComponent(workout.name)}&planPrice=${workout.price}" class="btn btn-primary btn-full-width">
                    Select This Plan
                </a>
            `;

            container.innerHTML += `
                <div class="card workout-list-card">
                    <div class="workout-list-card-content">
                        <div class="workout-list-details">
                            <h2 class="workout-title">${workout.name}</h2>
                            <p class="card-description">${workout.description}</p>
                            <div class="workout-image-gallery">${imagesHTML}</div>
                        </div>
                        <div class="workout-list-price-card">
                            <h3>Membership Plan</h3>
                            <div class="workout-price">
                                <span>₹${workout.price}</span>
                                <span class="card-description">/month</span>
                            </div>
                            ${buttonHTML}
                        </div>
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error("Failed to populate workouts for registration:", error);
        container.innerHTML = '<p>Error loading workout plans. Please try again.</p>';
    }
}


/**
 * Populates the workout list for a logged-in member to view or change their plan.
 * @param {object} user - The logged-in user object from the session.
 */
async function populateAllWorkoutsForMember(user) {
    const container = document.getElementById('all-workouts-container');
    if (!container) return;

    try {
        const [memberRes, workoutsRes] = await Promise.all([
            fetch(`/api/members?gymId=${user.gymId}`),
            fetch('/api/workouts')
        ]);

        const memberResult = await memberRes.json();
        const workoutsResult = await workoutsRes.json();

        if (!workoutsResult.success || workoutsResult.data.length === 0) {
            container.innerHTML = '<p>No workouts found.</p>';
            return;
        }
        
        const currentMember = memberResult.success ? memberResult.data.find(m => m.username === user.username) : null;
        
        container.innerHTML = '';
        workoutsResult.data.forEach(workout => {
            let imagesHTML = workout.images.map(imgUrl => `<img src="${imgUrl}" alt="${workout.name} image" class="workout-gallery-image">`).join('');
            
            const isCurrentPlan = currentMember && currentMember.plan === workout.name;
            const buttonHTML = `
                <button 
                    id="select-plan-${workout._id}" 
                    class="btn ${isCurrentPlan ? 'btn-secondary' : 'btn-primary'} btn-full-width" 
                    data-plan-id="${workout._id}" 
                    ${isCurrentPlan ? 'disabled' : ''}
                >
                    ${isCurrentPlan ? 'Current Plan' : 'Select This Plan'}
                </button>
            `;

            container.innerHTML += `
                 <div class="card workout-list-card">
                    <div class="workout-list-card-content">
                        <div class="workout-list-details">
                            <h2 class="workout-title">${workout.name}</h2>
                            <p class="card-description">${workout.description}</p>
                            <div class="workout-image-gallery">${imagesHTML}</div>
                        </div>
                        <div class="workout-list-price-card">
                            <h3>Membership Plan</h3>
                            <div class="workout-price">
                                <span>₹${workout.price}</span>
                                <span class="card-description">/month</span>
                            </div>
                            ${buttonHTML}
                        </div>
                    </div>
                </div>
            `;
        });
        
        document.querySelectorAll('.btn[data-plan-id]:not(:disabled)').forEach(button => {
            button.addEventListener('click', handleSelectPlan);
        });

    } catch (error) {
        console.error("Failed to populate workouts for member:", error);
        container.innerHTML = '<p>Error loading workouts. Please try again.</p>';
    }
}

/**
 * Handles the plan update for an existing member.
 * @param {Event} event - The click event from the "Select This Plan" button.
 */
async function handleSelectPlan(event) {
    const planId = event.target.dataset.planId;
    const user = getSession();
    
    const response = await fetch(`/api/members?gymId=${user.gymId}`);
    const result = await response.json();
    if (!result.success) { return showAlert('Could not verify member details.', 'destructive'); }

    const member = result.data.find(m => m.username === user.username);
    if (!member) { return showAlert('Member profile not found.', 'destructive'); }

    const updateResponse = await fetch('/api/members/plan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: member._id, planId: planId }),
    });
    const updateResult = await updateResponse.json();
    if (updateResult.success) {
        showAlert(updateResult.message);
        window.location.reload();
    } else {
        showAlert(updateResult.message, 'destructive');
    }
}
