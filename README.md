# Smart Bus Pass & Real-Time Bus Tracking System – Tasgaon Taluka

## Project Overview
Smart Bus Pass is a web-based application developed to simplify bus pass management and provide real-time bus tracking for passengers in Tasgaon Taluka.

The system provides separate dashboards for Admin, Passengers, and Conductors to manage bus passes, routes, buses, and travel validation.

## Technologies Used

- **Frontend:** React.js, HTML, CSS, JavaScript
- **Backend:** Java, Spring Boot
- **Database:** MySQL
- **Build Tools:** Maven, Vite
- **Security:** Spring Security, JWT
- **Version Control:** Git and GitHub

## Main Modules

### 1. Admin
- Manage passenger pass applications.
- Approve and manage bus passes.
- Manage routes, stops, and bus fleet.
- Assign conductor duties.
- View pass registry and complaints.

### 2. Passenger
- Register and log in.
- Apply for a bus pass.
- Upload required documents.
- Make payments.
- View pass details and QR code.
- Renew bus passes.

### 3. Conductor
- Log in to the conductor dashboard.
- Scan passenger QR codes.
- Validate bus passes.
- Check daily travel usage.

## Bus Pass Categories
- Student Pass
- Service Pass
- Physically Disabled Pass

## Project Structure

- `backend/` – Spring Boot application
- `frontend/` – React.js application
- `.gitignore` – Files excluded from Git

## How to Run the Project

### Backend
1. Open the backend folder.
2. Configure MySQL database settings using your local environment variables.
3. Run:

```bash
mvn spring-boot:run
```

### Frontend
1. Open the frontend folder.
2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm run dev
```

## Database
MySQL is used to store passenger details, bus information, routes, pass applications, payments, and travel records.

## Project Purpose
The main objective is to digitize bus pass management, reduce manual work, improve pass verification, and make public transportation more convenient.

## Developed As
MCA Major Project – Smart Bus Pass & Real-Time Bus Tracking System, Tasgaon Taluka.