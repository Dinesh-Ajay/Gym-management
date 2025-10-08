Kurnool Fitness Hub - Gym Management System
A full-stack gym management web application built with Node.js, Express, and MongoDB. This system provides a comprehensive solution for managing gym members, attendance, and administrative tasks with dedicated dashboards for different user roles.

Features
This application features three distinct user roles with tailored functionalities:

🧑‍💼 Admin Dashboard
Member Management: Add, edit, and delete gym members.

Attendance Tracking: Mark daily attendance for all members from a simple checklist.

Detailed Views: View a monthly attendance calendar for each individual member.

Data Export: Download a complete list of members in CSV format.

💻 Developer Dashboard
Multi-Gym Support: Add and manage different gym branches.

Admin Creation: Create new admin accounts and assign them to specific gyms.

System Data Export: Download lists of all gyms and admins as CSV files.

💪 Member (Customer) Dashboard
Personalized Welcome: A dedicated dashboard for each member.

Attendance Streak: View current attendance streak to stay motivated.

Membership Details: See current plan, pricing, and billing cycle progress.

Workout Plans: Explore and upgrade to different workout plans offered by the gym.

Technologies Used
Backend: Node.js, Express.js

Frontend: HTML5, CSS3, Vanilla JavaScript

Database: MongoDB

Authentication: Hashing passwords with bcrypt.js

Setup and Installation
To get a local copy up and running, follow these simple steps.

Prerequisites
Node.js installed (version 18.x or later recommended).

MongoDB installed and running on its default port (27017).

Installation Steps
Clone the repository:

Bash

git clone https://github.com/your-username/gym_project.git
Navigate to the project directory:

Bash

cd gym_project
Install NPM packages:

Bash

npm install
Start the server:

Bash

npm start
Your server will be running at http://localhost:3000. The application will automatically connect to the MongoDB database and seed it with initial data if it's empty.
