# 🎬 Theatre Ticket Booking System

<p align="center">
  <strong>A Full-Stack Theatre Ticket Booking Application</strong>
  <br/>
  Built with Java, Spring Boot, MySQL, HTML, CSS, Bootstrap and JavaScript
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-orange?logo=openjdk&logoColor=white" alt="Java 17"/>
  <img src="https://img.shields.io/badge/Spring%20Boot-3.x-6DB33F?logo=springboot&logoColor=white" alt="Spring Boot"/>
  <img src="https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white" alt="MySQL"/>
  <img src="https://img.shields.io/badge/Bootstrap-5-7952B3?logo=bootstrap&logoColor=white" alt="Bootstrap 5"/>
  <img src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript"/>
  <img src="https://img.shields.io/badge/Deployment-Railway-8B5CF6?logo=railway&logoColor=white" alt="Railway"/>
</p>

---

## 🌐 Live Demo

**Live Application:**
https://theatre-ticket-booking.up.railway.app/

**GitHub Repository:**
https://github.com/musabnova/theatre-ticket-booking-system

---

## 📌 About The Project

The Theatre Ticket Booking System is a full-stack web application developed to manage theatre ticket bookings efficiently.

It provides an interactive dashboard where users can create, view, update, search, filter and cancel theatre bookings.

The application includes an interactive seat selection system, multiple seat categories, automatic ticket price calculation and digital ticket generation.

The backend is powered by Spring Boot REST APIs, while MySQL provides persistent data storage. The frontend communicates with the backend using JavaScript Fetch API.

The project is deployed on Railway and is accessible online.

---

## ✨ Features

### 🎟️ Booking Management
- Create new theatre bookings.
- View all existing bookings.
- Update booking information and selected seats.
- Cancel bookings with confirmation.
- Automatically calculate booking amounts based on seat categories.
- Generate digital booking tickets.
- Print and download generated tickets.

### 💺 Interactive Seat Selection
- Interactive 8-row × 10-seat layout.
- 80 seats available per show.
- Select and deselect individual seats.
- Display available, selected and booked seats.
- Real-time seat availability.
- Prevent duplicate seat bookings.
- Different pricing for different seat categories.

### 💰 Seat Categories & Pricing

| Category | Rows | Ticket Price |
|---|---|---:|
| Silver | A–B | ₹150 |
| Gold | C–D | ₹250 |
| Platinum | E–F | ₹350 |
| Premium | G | ₹450 |
| Recliner | H | ₹600 |

### 🔍 Search & Filtering
- Filter bookings by date.
- Filter bookings by movie name.
- Filter bookings by customer name.
- Search and manage existing bookings.

### 📊 Dashboard & Reports
- View total bookings.
- View total seats booked.
- Calculate total revenue.
- View booking statistics.
- Generate booking reports.
- View recent bookings and movie information.

### ⚙️ Backend Features
- RESTful API architecture.
- Spring Boot layered architecture.
- MySQL database integration.
- DTO-based data transfer.
- Exception handling.
- Transactional seat booking and updates.
- Duplicate seat booking prevention.
- Server-side ticket price calculation.
- CORS configuration.

### 🎨 User Interface
- Responsive Bootstrap 5 design.
- Modern dashboard with sidebar navigation.
- Interactive booking forms.
- Dynamic seat selection interface.
- Generated ticket interface.
- Loading and error messages.
- Success notifications.
- Confirmation before cancellation.

---

## 📸 Project Screenshots

### 1. Dashboard

![Dashboard](screenshots/dashboard.png)

### 2. Interactive Seat Selection

![Seat Selection](screenshots/seat-selection.png)

### 3. Generated Ticket

![Generated Ticket](screenshots/generated-ticket.png)

### 4. Booking Management

![Booking Management](screenshots/booking-management.png)

### 5. Reports & Analytics

![Reports](screenshots/reports.png)

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Java 17 | Backend programming |
| Spring Boot 3.x | Backend framework |
| Spring Data JPA | Database operations |
| Hibernate | ORM |
| MySQL 8 | Relational database |
| Maven | Dependency management |
| HTML5 | Frontend structure |
| CSS3 | Styling |
| Bootstrap 5 | Responsive UI |
| JavaScript | Frontend functionality |
| Fetch API | Backend communication |
| Docker | Application containerization |
| Railway | Cloud deployment |
| Git & GitHub | Version control |

---

## 🏗️ Project Architecture

The application follows a layered architecture.

```text
                 FRONTEND
                     |
          HTML + CSS + Bootstrap
                     |
                JavaScript
                     |
                 Fetch API
                     |
                     ▼
              SPRING BOOT API
                     |
                Controller
                     |
                  Service
                     |
                 Repository
                     |
                     ▼
                   MySQL
```

### Backend Layers

| Layer | Responsibility |
|---|---|
| Controller | Handles HTTP requests |
| Service | Implements business logic |
| Repository | Performs database operations |
| Entity | Represents database tables |
| DTO | Transfers data between layers |
| Mapper | Converts DTOs and entities |
| Exception | Handles application errors |
| Config | Application configuration |

---

## 📂 Project Structure

```text
theatre-ticket-booking-system/
│
├── backend/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       │   └── com/example/theatre/
│   │       │       ├── controller/
│   │       │       ├── service/
│   │       │       ├── repository/
│   │       │       ├── entity/
│   │       │       ├── dto/
│   │       │       ├── mapper/
│   │       │       ├── exception/
│   │       │       └── config/
│   │       │
│   │       └── resources/
│   │           ├── application.properties
│   │           ├── schema.sql
│   │           ├── data.sql
│   │           └── static/
│   │               ├── index.html
│   │               ├── css/
│   │               │   └── style.css
│   │               └── js/
│   │                   └── app.js
│   │
│   ├── Dockerfile
│   └── pom.xml
│
├── screenshots/
│   ├── dashboard.png
│   ├── seat-selection.png
│   ├── generated-ticket.png
│   ├── booking-management.png
│   └── reports.png
│
├── .gitignore
└── README.md
```

---

## 💰 Booking Calculation

The system calculates the ticket amount based on the selected seat categories.

**Formula:**

```text
Total Amount = Sum of Prices of All Selected Seats
```

**Example:**

| Seat | Category | Price |
|---|---|---:|
| A1 | Silver | ₹150 |
| C1 | Gold | ₹250 |
| H1 | Recliner | ₹600 |
| **Total** | | **₹1,000** |

The backend calculates the final amount using the configured seat category prices. The client cannot override the calculated booking amount.

---

## 🔗 REST API Documentation

**Base URL:**

```text
/api/v1/theatre-bookings
```

### Booking Endpoints

| HTTP Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/theatre-bookings` | Get all bookings |
| GET | `/api/v1/theatre-bookings/{id}` | Get booking by ID |
| POST | `/api/v1/theatre-bookings` | Create a booking |
| PUT | `/api/v1/theatre-bookings/{id}` | Update a booking |
| DELETE | `/api/v1/theatre-bookings/{id}` | Cancel a booking |

### Seat & Movie Endpoints

| HTTP Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/theatre-bookings/movies` | Get available movies |
| GET | `/api/v1/theatre-bookings/seat-categories` | Get seat categories and prices |
| GET | `/api/v1/theatre-bookings/seat-layout` | Get theatre seat layout |
| GET | `/api/v1/theatre-bookings/seats/availability` | Check seat availability |

The seat availability endpoint accepts `movieName`, `showDate` and `showTime` query parameters. It also supports `excludeBookingId` when editing an existing booking.

### Report Endpoints

| HTTP Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/theatre-bookings/reports/date?showDate=2026-12-15` | Filter by show date |
| GET | `/api/v1/theatre-bookings/reports/movie?movieName=Interstellar` | Filter by movie |
| GET | `/api/v1/theatre-bookings/reports/customer?customerName=John` | Filter by customer |

### Example Booking Request

```json
{
  "customerName": "John Smith",
  "movieName": "Interstellar",
  "showDate": "2026-12-15",
  "showTime": "18:30",
  "seatCodes": ["A1", "C1", "H1"]
}
```

The backend calculates `seatsBooked` and `totalAmount` from the selected seats.

### Example Booking Response

The response includes the booking information, selected seat codes and calculated amount.

```json
{
  "bookingId": 1,
  "customerName": "John Smith",
  "movieName": "Interstellar",
  "showDate": "2026-12-15",
  "showTime": "18:30",
  "seatsBooked": 3,
  "seatCodes": ["A1", "C1", "H1"],
  "totalAmount": 1000.00
}
```

*The response above is a simplified illustration of the booking data.*

### Validation Rules

- Customer name and movie name cannot be blank.
- Customer name must contain valid alphabetic words separated by single spaces.
- Show date must be today or a future date.
- Show time must follow the 24-hour `HH:mm` format.
- At least one valid seat code must be selected.
- Seat codes must belong to the theatre layout.
- Already-booked seats cannot be booked again for the same movie, date and show time.
- Booking ID, seat count and total amount are managed by the backend.

---

## 🗄️ Database

**Database:** MySQL 8

The application uses MySQL to store theatre booking information.

### Main Database Tables

| Table | Purpose |
|---|---|
| `TheatreBookings` | Stores customer and booking information |
| `SeatCategories` | Stores seat category names and ticket prices |
| `BookingSeats` | Stores individual seats associated with bookings |

### Database Initialization

Database schema and initial seat category data are maintained through:

```text
schema.sql
data.sql
```

The initialization scripts create missing tables and insert missing seat category records without intentionally replacing existing category prices or deleting existing bookings.

---

## 🚀 Run Locally

### Prerequisites

Install the following:

- Java 17 or later
- Maven
- MySQL 8
- Git
- IDE such as IntelliJ IDEA, Eclipse or VS Code

### 1. Clone the Repository

```bash
git clone https://github.com/musabnova/theatre-ticket-booking-system.git
```

### 2. Open the Project

```bash
cd theatre-ticket-booking-system
```

### 3. Configure MySQL

Create a database named:

```sql
CREATE DATABASE theatre_db;
```

Configure the database connection using environment variables.

**Example PowerShell configuration:**

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/theatre_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
```

Replace the password with your local MySQL password.

### 4. Run the Application

From the project root:

```powershell
mvn -f backend/pom.xml spring-boot:run
```

### 5. Open the Application

Visit:

```text
http://localhost:8080
```

The frontend is served directly by the Spring Boot application from its static resources.

---

## ☁️ Deployment

The application is deployed using **Railway**.

### Deployment Setup

- Backend: Spring Boot application.
- Database: Railway MySQL.
- Containerization: Docker.
- Hosting: Railway.
- Database connectivity: Railway private networking.
- Frontend: Served through Spring Boot static resources.

Environment variables are configured in Railway rather than hardcoded in the source code.

**Live Application:**
https://theatre-ticket-booking.up.railway.app/

---

## 🔐 Security & Configuration

- Database credentials are managed through environment variables.
- Sensitive configuration is not committed to GitHub.
- `.gitignore` excludes generated build files and local environment files.
- Booking amounts are calculated on the backend.
- Seat availability is checked before booking.
- Database constraints help prevent duplicate seat reservations.
- Booking updates use transactional database operations.

---

## 🔮 Future Improvements

- User authentication and authorization.
- Theatre and screen management.
- Online payment integration.
- Email booking confirmations.
- QR-code-based ticket verification.
- Advanced admin analytics.

---

## 👨‍💻 Author

**Musab Ahmad**

Computer Science & Engineering Student

- GitHub: [@musabnova](https://github.com/musabnova)
- Project: [Theatre Ticket Booking System](https://github.com/musabnova/theatre-ticket-booking-system)

---

## ⭐ Support

If you find this project interesting, consider giving the repository a ⭐ on GitHub.

Thank you for visiting!

<p align="center">
  <strong>Built with ❤️ using Java and Spring Boot</strong>
</p>