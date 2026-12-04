# 🎬 Theatre Ticket Booking System

<p align="center">
  <strong>A Full-Stack Theatre Ticket Booking Application</strong>
  <br/>
  Built with Java, Spring Boot, MySQL, HTML, CSS and Bootstrap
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
https://theatre-ticket-booking-system-production-f505883d.up.railway.app

**GitHub Repository:**  
https://github.com/musabnova/theatre-ticket-booking-system

---

## 📌 About The Project

The Theatre Ticket Booking System is a full-stack web application developed to manage theatre ticket bookings efficiently.

It provides an interactive dashboard where users can create, view, update, search, filter and cancel theatre bookings.

The application uses a Spring Boot REST API for backend operations and MySQL for persistent data storage. The frontend communicates with the backend using JavaScript Fetch API.

The project is deployed on Railway, making it accessible online without requiring the developer's laptop to remain switched on.

---

## ✨ Features

### 🎟️ Booking Management
- Create new theatre bookings.
- View all existing bookings.
- Update booking information.
- Cancel bookings with confirmation.
- Automatically calculate booking amounts.

### 🔍 Search & Filtering
- Filter bookings by date.
- Filter bookings by movie name.
- Filter bookings by customer name.

### 📊 Dashboard & Reports
- View total bookings.
- View total seats booked.
- Calculate total revenue.
- Generate booking reports.

### ⚙️ Backend Features
- RESTful API architecture.
- Spring Boot layered architecture.
- MySQL database integration.
- DTO-based data transfer.
- Exception handling.
- CORS configuration.

### 🎨 User Interface
- Responsive Bootstrap 5 design.
- Lavender and White color theme.
- Interactive booking forms.
- Loading and error messages.
- Success notifications.
- Confirmation before cancellation.

---

## 📸 Project Screenshots

### 1. Dashboard

![Dashboard](screenshots/dashboard.png)

### 2. Booking Management

![Bookings](screenshots/bookings.png)

### 3. Create New Booking

![Create Booking](screenshots/create-booking.png)

### 4. Edit Booking

![Edit Booking](screenshots/edit-booking.png)

### 5. Reports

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
│   ├── bookings.png
│   ├── create-booking.png
│   ├── edit-booking.png
│   └── reports.png
│
├── .gitignore
└── README.md
```

---

## 💰 Booking Calculation

The system uses a fixed ticket price of **₹150 per seat**.

**Formula:**

```text
Total Amount = Seats Booked × Ticket Price
```

Example:

| Details | Value |
|---|---:|
| Ticket Price | ₹150 |
| Seats Booked | 3 |
| Total Amount | ₹450 |

The total amount is calculated by the backend to maintain consistency.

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
  "seatsBooked": 2
}
```

### Example Booking Response

```json
{
  "bookingId": 1,
  "customerName": "John Smith",
  "movieName": "Interstellar",
  "showDate": "2026-12-15",
  "showTime": "18:30",
  "seatsBooked": 2,
  "totalAmount": 300.00
}
```

### Validation Rules

- Customer name and movie name cannot be blank.
- Show date must be today or a future date.
- Show time must follow the 24-hour `HH:mm` format.
- Seats booked must be at least 1.
- Booking ID and total amount are generated or managed by the backend and are read-only in the DTO.
- Ticket price is ₹150 per seat.

*Note: The API examples illustrate the booking data structure. Verify individual routes against the current controller before using them independently.*

---

## 🗄️ Database

**Database:** MySQL 8

The application uses MySQL to store theatre booking information.

Main booking fields include:

- Booking ID
- Customer Name
- Movie Name
- Show Date
- Show Time
- Seats Booked
- Total Amount

Database schema and initial sample data are maintained through:

```text
schema.sql
data.sql
```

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
cd theatre-ticket-booking-system/backend
```

### 3. Configure MySQL

Create a database named:

```sql
CREATE DATABASE theatre_db;
```

Configure the database connection using environment variables.

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
```

Set the corresponding environment variables for your local MySQL installation.

### 4. Run the Application

```bash
mvn spring-boot:run
```

### 5. Open the Application

Visit:

```text
http://localhost:8080
```

The frontend is served directly by the Spring Boot application.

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

---

## 🔐 Security & Configuration

- Database credentials are managed through environment variables.
- Sensitive configuration is not committed to GitHub.
- `.gitignore` excludes generated build files and local environment files.
- Backend performs booking amount calculation.
- API requests are handled through Spring Boot controllers.

---

## 🔮 Future Improvements

- User authentication and authorization.
- Theatre and screen management.
- Multiple seat categories.
- Online payment integration.
- Interactive seat selection.
- Email booking confirmations.
- QR-code-based tickets.
- Admin analytics dashboard.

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
