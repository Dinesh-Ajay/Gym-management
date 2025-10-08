document.addEventListener('DOMContentLoaded', async () => {
    const planNameEl = document.getElementById('plan-name');
    const planPriceEl = document.getElementById('plan-price');
    const registerForm = document.getElementById('register-form');
    const errorMessageEl = document.getElementById('error-message');

    // --- 1. Get Plan Details from URL ---
    const params = new URLSearchParams(window.location.search);
    const planId = params.get('planId');
    const planName = params.get('planName');
    const planPrice = params.get('planPrice');

    if (!planId || !planName || !planPrice) {
        window.location.href = '/workout';
        return;
    }
    
    // --- 2. THE FIX: Populate the gym selection dropdown ---
    await populateGyms();

    // --- 3. Display Plan Details ---
    planNameEl.textContent = planName;
    planPriceEl.textContent = `₹${planPrice} / month`;

    // --- 4. Handle Form Submission ---
    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorMessageEl.style.display = 'none';

        const formData = new FormData(registerForm);
        const memberData = Object.fromEntries(formData.entries());
        
        if (!memberData.gymId) {
            errorMessageEl.textContent = 'Please select a gym.';
            errorMessageEl.style.display = 'block';
            return;
        }

        const startDate = new Date();
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);

        const apiData = {
            name: memberData.name,
            username: memberData.username,
            password: memberData.password,
            phone: memberData.phone,
            plan: planName,
            pricing: parseFloat(planPrice),
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0],
            gymId: memberData.gymId 
        };

        try {
            const response = await fetch('/api/members', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(apiData)
            });

            const result = await response.json();

            if (!response.ok) {
                 throw new Error(result.message || 'Registration failed.');
            }
            
            if (result.success) {
                generateBill(apiData, { name: planName, price: planPrice });
                showAlert('Registration successful! Redirecting to login...');
                setTimeout(() => {
                    window.location.href = '/login';
                }, 3000);
            }

        } catch (error) {
            errorMessageEl.textContent = error.message;
            errorMessageEl.style.display = 'block';
        }
    });
});

/**
 * Fetches the list of gyms from the API and populates the dropdown.
 * THIS IS THE FUNCTION THAT WAS MISSING.
 */
async function populateGyms() {
    const gymSelect = document.getElementById('gymId');
    try {
        const response = await fetch('/api/gyms');
        const result = await response.json();
        
        if (result.success && result.data.length > 0) {
            gymSelect.innerHTML = '<option value="" disabled selected>-- Select a Gym --</option>';
            result.data.forEach(gym => {
                const option = document.createElement('option');
                option.value = gym._id;
                option.textContent = gym.name;
                gymSelect.appendChild(option);
            });
        } else {
            gymSelect.innerHTML = '<option value="">Could not load gyms</option>';
        }
    } catch (error) {
        console.error('Failed to fetch gyms:', error);
        gymSelect.innerHTML = '<option value="">Error loading gyms</option>';
    }
}

/**
 * Generates and displays a bill in a new browser window.
 */
function generateBill(memberData, planDetails) {
    const joiningFee = 500;
    const planCost = parseFloat(planDetails.price);
    const gstPercent = +(Math.random() * 5).toFixed(2);
    const subtotal = joiningFee + planCost;
    const gstAmount = +(subtotal * (gstPercent / 100)).toFixed(2);
    const totalBill = +(subtotal + gstAmount).toFixed(2);

    const billWindow = window.open('', 'Bill Receipt', 'width=800,height=700,scrollbars=yes,resizable=yes');
    
    const billHtml = `
        <html>
        <head>
            <title>Invoice - Kurnool Fitness Hub</title>
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap" rel="stylesheet">
            <style>
                body { font-family: 'Poppins', sans-serif; margin: 0; padding: 2rem; background-color: #f9fafb; color: #111827; }
                .bill-container { max-width: 700px; margin: auto; border: 1px solid #d1d5db; padding: 2.5rem; border-radius: 0.5rem; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); }
                .header { text-align: center; border-bottom: 2px solid #e5e7eb; padding-bottom: 1rem; margin-bottom: 2rem; }
                .header h1 { margin: 0; font-size: 2rem; color: #3b82f6; }
                .header p { margin: 0.25rem 0 0; color: #6b7280; }
                .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 2rem; }
                .details-grid div p { margin: 0.25rem 0; }
                .details-grid strong { color: #374151; }
                table { width: 100%; border-collapse: collapse; margin-top: 2rem; }
                th, td { padding: 0.8rem 1rem; border-bottom: 1px solid #e5e7eb; text-align: left; }
                thead { background-color: #f3f4f6; }
                .text-right { text-align: right; }
                .totals { margin-top: 2rem; float: right; width: 50%; }
                .totals table { width: 100%; }
                .totals td:first-child { font-weight: 600; color: #4b5563; }
                .grand-total { font-size: 1.25rem; font-weight: bold; color: #3b82f6; }
                .footer { text-align: center; margin-top: 4rem; padding-top: 2rem; border-top: 2px solid #e5e7eb; font-size: 0.875rem; color: #6b7280;}
            </style>
        </head>
        <body>
            <div class="bill-container">
                <div class="header">
                    <h1>Kurnool Fitness Hub</h1>
                    <p>Invoice / Bill Receipt</p>
                </div>
                <div class="details-grid">
                    <div>
                        <p><strong>Member Name:</strong> ${memberData.name}</p>
                        <p><strong>Username:</strong> ${memberData.username}</p>
                    </div>
                    <div style="text-align: right;">
                        <p><strong>Invoice Date:</strong> ${new Date().toLocaleDateString()}</p>
                        <p><strong>Membership Start:</strong> ${new Date(memberData.startDate).toLocaleDateString()}</p>
                    </div>
                </div>
                <table>
                    <thead><tr><th>Description</th><th class="text-right">Amount</th></tr></thead>
                    <tbody>
                        <tr><td>Joining Fee</td><td class="text-right">₹${joiningFee.toFixed(2)}</td></tr>
                        <tr><td>${planDetails.name} (1 Month)</td><td class="text-right">₹${planCost.toFixed(2)}</td></tr>
                    </tbody>
                </table>

                <div class="totals">
                    <table>
                        <tr><td>Subtotal</td><td class="text-right">₹${subtotal.toFixed(2)}</td></tr>
                        <tr><td>GST (${gstPercent}%)</td><td class="text-right">₹${gstAmount.toFixed(2)}</td></tr>
                        <tr><td class="grand-total">Total Amount Paid</td><td class="text-right grand-total">₹${totalBill.toFixed(2)}</td></tr>
                    </table>
                </div>

                 <div style="clear:both;"></div>

                <div class="footer">
                    <p>Thank you for joining Kurnool Fitness Hub! We're excited to be a part of your fitness journey.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    billWindow.document.write(billHtml);
    billWindow.document.close();
    billWindow.print();
}