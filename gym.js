const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 3000;
const MONGO_URI = 'mongodb://localhost:27017';
const DB_NAME = 'gym';

// --- Middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'gympublic')));

// --- Helper function to create a gymId from a name ---
const generateGymId = (name) => {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '');
};

// --- MongoDB Connection ---
let db;
async function connectToMongo() {
    try {
        const client = new MongoClient(MONGO_URI);
        await client.connect();
        console.log('✅ Successfully connected to MongoDB.');
        db = client.db(DB_NAME);
        await seedDatabase();
    } catch (err) {
        console.error('❌ Could not connect to MongoDB.', err);
        process.exit(1);
    }
}

// --- Database Seeding ---
async function seedDatabase() {
    console.log('Checking database collections for seeding...');

    // Seed Gyms only if the collection is empty
    if ((await db.collection('gyms').countDocuments()) === 0) {
        console.log('Seeding gyms...');
        const gymsToSeed = [
            { _id: generateGymId('Meg Gym'), name: 'Meg Gym' },
            { _id: generateGymId('Fitfox Studio'), name: 'Fitfox Studio' },
            { _id: generateGymId('Reborn Fitness'), name: 'Reborn Fitness' },
        ];
        await db.collection('gyms').insertMany(gymsToSeed);
    }

    // Seed Users only if the collection is empty
    if ((await db.collection('users').countDocuments()) === 0) {
        console.log('Seeding users...');
        const usersToSeed = [
            { username: 'jayesh', password: await bcrypt.hash('229x1a02a8', 10), role: 'admin', gymId: generateGymId('Meg Gym') },
            { username: 'varshath', password: await bcrypt.hash('229x1a02b1', 10), role: 'customer', gymId: generateGymId('Meg Gym') },
            { username: 'pradeep', password: await bcrypt.hash('229x1a02a5', 10), role: 'developer' },
        ];
        await db.collection('users').insertMany(usersToSeed);
    }
    
    // Seed Members only if the collection is empty
    if ((await db.collection('members').countDocuments()) === 0) {
    
        const membersToSeed = [
            { _id: new ObjectId(), name: 'Varshath', username: 'varshath', phone: '123-456-7890', plan: 'CrossFit Challenge', pricing: 1500, startDate: new Date(new Date().setDate(new Date().getDate() - 15)), endDate: new Date(new Date().setDate(new Date().getDate() + 15)), gymId: generateGymId('Meg Gym') }
        ];
        await db.collection('members').insertMany(membersToSeed);
    }

    // Seed Workouts only if the collection is empty
    if ((await db.collection('workouts').countDocuments()) === 0) {

        const workoutsToSeed = [
            { _id: 'weighttraining', name: 'Weight Training', price: 1200, description: 'A strength training program...', images: ['/assets/wt/wt_1.jpg','/assets/wt/wt_2.jpg','/assets/wt/wt_3.jpg','/assets/wt/wt_4.jpg','/assets/wt/wt_5.jpg','/assets/wt/wt_6.jpg'] },
            { _id: 'cardioblast', name: 'Cardio Blast', price: 700, description: 'A high-intensity interval training (HIIT)...', images: ['/assets/cardio/c_1.jpg','/assets/cardio/c_2.jpg','/assets/cardio/c_3.jpg','/assets/cardio/c_4.jpg','/assets/cardio/c_5.jpg','/assets/cardio/c_6.jpg'] },
            { _id: 'weightandcardio', name: 'Weight + Cardio Training', price: 1600, description: 'The best of both worlds...', images: ['/assets/wt/wt_1.jpg','/assets/cardio/c_1.jpg','/assets/wt/wt_2.jpg','/assets/cardio/c_2.jpg','/assets/wt/wt_3.jpg','/assets/cardio/c_3.jpg'] }
        ];
        await db.collection('workouts').insertMany(workoutsToSeed);
    }
    console.log('✅ Database seeded successfully.');
}


// --- HTML Serving Routes ---
app.get('/', (req, res) => res.redirect('/login'));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'gympublic', 'html', 'login.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'gympublic', 'html', 'dashboard.html')));
app.get('/members', (req, res) => res.sendFile(path.join(__dirname, 'gympublic', 'html', 'members.html')));
app.get('/dev-dashboard', (req, res) => res.sendFile(path.join(__dirname, 'gympublic', 'html', 'dev-dashboard.html')));
app.get('/workout', (req, res) => res.sendFile(path.join(__dirname, 'gympublic', 'html', 'workout.html')));
// Added route for the new registration page
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'gympublic', 'html', 'register.html')));


// Login
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) { return res.status(400).json({ success: false, message: 'Username and password are required.' }); }
    try {
        const user = await db.collection('users').findOne({ username });
        if (!user) { return res.status(401).json({ success: false, message: 'Invalid credentials.' }); }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) { return res.status(401).json({ success: false, message: 'Invalid credentials.' }); }
        let gymName = null;
        if (user.gymId) {
            const gym = await db.collection('gyms').findOne({ _id: user.gymId });
            if (gym) { gymName = gym.name; }
        }
        const userProfile = { username: user.username, role: user.role, gymId: user.gymId, gymName: gymName };
        res.json({ success: true, message: 'Login successful!', user: userProfile });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ success: false, message: 'Server error during login.' });
    }
});

// Members
app.get('/api/members', async (req, res) => {
    const { gymId } = req.query; 
    if (!gymId) {
        return res.status(400).json({ success: false, message: 'Gym ID is required.' });
    }
    try {
        const members = await db.collection('members').find({ gymId: gymId }).toArray();
        res.json({ success: true, data: members });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch members.' });
    }
});

app.get('/api/workouts', async (req, res) => {
    try {
        const workouts = await db.collection('workouts').find({}).toArray();
        res.json({ success: true, data: workouts });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch workouts.' });
    }
});

app.put('/api/members/plan', async (req, res) => {
    const { memberId, planId } = req.body;
    try {
        const member = await db.collection('members').findOne({ _id: new ObjectId(memberId) });
        const plan = await db.collection('workouts').findOne({ _id: planId });

        if (!member || !plan) {
            return res.status(404).json({ success: false, message: 'Member or Plan not found.' });
        }
        
        const updateData = {
            plan: plan.name,
            pricing: plan.price,
            startDate: new Date(),
            endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)) // Set plan for 1 month
        };

        await db.collection('members').updateOne({ _id: new ObjectId(memberId) }, { $set: updateData });
        res.json({ success: true, message: `Plan updated to ${plan.name}!` });

    } catch (err) {
        console.error("Plan update error:", err);
        res.status(500).json({ success: false, message: 'Failed to update plan.' });
    }
});


app.post('/api/members', async (req, res) => {
    const { name, username, password, phone, plan, pricing, startDate, endDate, gymId } = req.body;
    if (!name || !username || !password || !plan || !gymId) {
        return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }
    try {
        // Create the user login details first
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.collection('users').insertOne({ username, password: hashedPassword, role: 'customer', gymId });
        
        // Then create the member profile
        const newMember = { name, username, phone, plan, pricing: parseFloat(pricing), startDate: new Date(startDate), endDate: new Date(endDate), gymId };
        const result = await db.collection('members').insertOne(newMember);
        res.status(201).json({ success: true, message: 'Member added successfully', data: { ...newMember, _id: result.insertedId } });
    } catch (err) {
        if (err.code === 11000) { // This is the MongoDB duplicate key error code
            return res.status(409).json({ success: false, message: 'Username already exists. Please choose a different one.' });
        }
        console.error("Error adding member:", err);
        res.status(500).json({ success: false, message: 'Failed to add member.' });
    }
});

app.put('/api/members/:id', async (req, res) => {
    const { id } = req.params;
    const { name, phone, plan, pricing, startDate, endDate } = req.body;
    if (!ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid member ID.' });
    }
    try {
        const updateData = { name, phone, plan, pricing: parseFloat(pricing), startDate: new Date(startDate), endDate: new Date(endDate) };
        const result = await db.collection('members').updateOne({ _id: new ObjectId(id) }, { $set: updateData });
        if (result.matchedCount === 0) {
            return res.status(404).json({ success: false, message: 'Member not found.' });
        }
        res.json({ success: true, message: 'Member updated successfully.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to update member.' });
    }
});

app.delete('/api/members/:id', async (req, res) => {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: 'Invalid member ID.' });
    }
    try {
        const memberToDelete = await db.collection('members').findOne({ _id: new ObjectId(id) });
        if (!memberToDelete) {
             return res.status(404).json({ success: false, message: 'Member not found.' });
        }
        await db.collection('members').deleteOne({ _id: new ObjectId(id) });
        await db.collection('users').deleteOne({ username: memberToDelete.username });
        res.json({ success: true, message: 'Member deleted successfully.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to delete member.' });
    }
});

// ... (rest of the attendance, developer, and admin routes remain unchanged) ...

// Attendance
app.get('/api/attendance/today', async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const records = await db.collection('attendance').find({ date: { $gte: today, $lt: tomorrow } }).toArray();
        res.json({ success: true, data: records });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch attendance' });
    }
});

app.post('/api/attendance', async (req, res) => {
    const records = req.body;
    if (!Array.isArray(records)) {
        return res.status(400).json({ success: false, message: 'Invalid data format.' });
    }
    try {
        const bulkOps = records.map(record => ({
            updateOne: {
                filter: { customerId: record.customerId, date: new Date(new Date(record.date).setHours(0,0,0,0)) },
                update: { $set: { status: record.status } },
                upsert: true
            }
        }));
        if (bulkOps.length > 0) {
            await db.collection('attendance').bulkWrite(bulkOps);
        }
        res.json({ success: true, message: 'Attendance recorded successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to submit attendance.' });
    }
});

app.get('/api/attendance/:customerId', async (req, res) => {
    const { customerId } = req.params;
    try {
        const records = await db.collection('attendance').find({ customerId }).toArray();
        res.json({ success: true, data: records });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch attendance records.' });
    }
});

app.post('/api/attendance/manual', async (req, res) => {
    const { customerId, date, status } = req.body;
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    try {
        await db.collection('attendance').updateOne(
            { customerId, date: targetDate },
            { $set: { status } },
            { upsert: true }
        );
        res.json({ success: true, message: 'Attendance updated.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to update attendance.' });
    }
});


// --- Developer API Routes ---

// Gyms
app.get('/api/gyms', async (req, res) => {
    try {
        const gyms = await db.collection('gyms').find({}).toArray();
        res.json({ success: true, data: gyms });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch gyms.' });
    }
});

app.post('/api/gyms', async (req, res) => {
    const { gymName } = req.body;
    if (!gymName) {
        return res.status(400).json({ success: false, message: 'Gym name is required.' });
    }
    const newGymId = generateGymId(gymName);
    try {
        const existingGym = await db.collection('gyms').findOne({ _id: newGymId });
        if (existingGym) {
            return res.status(409).json({ success: false, message: 'A gym with a similar name already exists.' });
        }
        const newGym = { _id: newGymId, name: gymName };
        await db.collection('gyms').insertOne(newGym);
        res.status(201).json({ success: true, message: 'Gym added successfully.', data: newGym });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to add gym.' });
    }
});

// Admins
app.post('/api/admins', async (req, res) => {
    const { username, password, gymId } = req.body;
    if (!username || !password || !gymId) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    try {
        const existingAdmin = await db.collection('users').findOne({ gymId: gymId, role: 'admin' });
        if (existingAdmin) {
            return res.status(409).json({ success: false, message: 'This gym already has an admin assigned.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newAdmin = { username, password: hashedPassword, role: 'admin', gymId };
        await db.collection('users').insertOne(newAdmin);
        res.status(201).json({ success: true, message: 'Admin added successfully.' });
    } catch (err) {
        if (err.code === 11000) { return res.status(409).json({ success: false, message: 'Username already exists.' }); }
        res.status(500).json({ success: false, message: 'Failed to add admin.' });
    }
});

app.get('/api/admins', async (req, res) => {
    try {
        const admins = await db.collection('users').find(
            { role: 'admin' },
            { projection: { password: 0 } }
        ).toArray();
        res.json({ success: true, data: admins });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to fetch admins.' });
    }
});

app.put('/api/admins/:username', async (req, res) => {
    const { username } = req.params;
    const { password, gymId } = req.body;
    if (!gymId) {
        return res.status(400).json({ success: false, message: 'Gym ID is required.' });
    }
    try {
        const existingAdminInNewGym = await db.collection('users').findOne({ gymId: gymId, role: 'admin' });
        if (existingAdminInNewGym && existingAdminInNewGym.username !== username) {
            return res.status(409).json({ success: false, message: 'The target gym is already assigned to another admin.' });
        }
        const updateData = { $set: { gymId: gymId } };
        if (password) {
            updateData.$set.password = await bcrypt.hash(password, 10);
        }
        const result = await db.collection('users').updateOne({ username: username, role: 'admin' }, updateData);
        if (result.matchedCount === 0) {
            return res.status(404).json({ success: false, message: 'Admin not found.' });
        }
        res.json({ success: true, message: 'Admin details updated successfully.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to update admin details.' });
    }
});


// --- 404 Handler & Server Startup ---
app.use((req, res) => {
    res.status(404).send("Sorry, can't find that!");
});

connectToMongo();
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});
