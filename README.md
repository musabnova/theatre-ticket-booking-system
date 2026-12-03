# 🎬 Theatre Ticket Booking System

A full-stack Theatre Ticket Booking System built using **Java, Spring Boot, MySQL, HTML, CSS, Bootstrap 5, and JavaScript**. The application allows users to manage theatre bookings, calculate ticket prices, update or cancel reservations, filter bookings, and generate booking reports.

🌐 **Live Demo:** [Open Theatre Ticket Booking System](https://theatre-ticket-booking-system-production-f505883d.up.railway.app)

---

## 📌 Project Overview

The Theatre Ticket Booking System is a web-based application designed to simplify theatre reservation management.

Users can create new bookings, view existing reservations, update booking details, cancel bookings, and access booking statistics through a dashboard.

The backend is developed using Spring Boot REST APIs, while MySQL is used for persistent data storage. The frontend communicates with the backend using JavaScript Fetch API.

## ✨ Features

- **Dashboard:** View booking statistics and revenue.
- **Create Booking:** Add new theatre ticket reservations.
- **View Bookings:** Display all existing bookings.
- **Update Booking:** Edit existing reservation details.
- **Cancel Booking:** Delete bookings with confirmation.
- **Search & Filters:** Filter bookings by date, movie, and customer.
- **Reports:** Generate reports based on booking date, movie, and customer.
- **Automatic Price Calculation:** Calculate the total amount based on the number of seats.
- **Form Validation:** Validate required fields and seat quantity.
- **Database Integration:** Store booking records in MySQL.
- **Responsive Interface:** Bootstrap-based user interface.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Java 17 | Backend programming |
| Spring Boot 3.x | REST API development |
| Spring Data JPA | Database operations |
| Hibernate | ORM |
| MySQL | Database |
| HTML5 | Frontend structure |
| CSS3 | Styling |
| Bootstrap 5 | Responsive UI |
| JavaScript | Frontend functionality |
| Fetch API | Backend communication |
| Maven | Build and dependency management |
| Docker | Containerization |
| Railway | Cloud deployment |
| Git & GitHub | Version control |

## 🏗️ Project Architecture

```text
Theatre Ticket Booking System
│
├── Frontend
│   ├── HTML5
│   ├── CSS3
│   ├── Bootstrap 5
│   └── JavaScript
│
├── Backend
│   ├── Controller
│   ├── Service
│   ├── Repository
│   ├── Entity
│   ├── DTO
│   ├── Mapper
│   ├── Exception Handling
│   └── Configuration
│
└── Database
    └── MySQL
```

The frontend sends HTTP requests to Spring Boot REST APIs. The backend processes requests through the controller, service, and repository layers and interacts with the MySQL database.

## 💰 Ticket Pricing

The system uses a fixed ticket price of **₹150 per seat**.

**Formula:**

```text
Total Amount = Number of Seats × ₹150
```

Example:

| Seats Booked | Total Amount |
|---:|---:|
| 1 | ₹150 |
| 2 | ₹300 |
| 3 | ₹450 |
| 4 | ₹600 |
| 5 | ₹750 |

The total amount is calculated by the backend rather than trusting the value sent by the frontend.

## 📋 Booking Information

Each booking contains:

- Booking ID
- Customer Name
- Movie Name
- Show Date
- Show Time
- Number of Seats
- Total Amount

## 🔗 REST API

**Base URL:**

```text
/api/v1/theatre-bookings
```

| HTTP Method | Operation |
|---|---|
| GET | Retrieve bookings |
| POST | Create a booking |
| PUT | Update a booking |
| DELETE | Cancel a booking |

The application also provides report endpoints for date, movie, and customer-based reports.

## 🗄️ Database

**Database:** MySQL

The application uses Spring Data JPA and Hibernate for database operations.

Database initialization is handled through:

- `schema.sql` – Creates the database table structure.
- `data.sql` – Inserts sample booking records.

Database credentials are configured through environment variables rather than hardcoded into the application.

## ⚙️ Local Installation and Setup

### Prerequisites

Install the following:

- Java 17 or later
- Maven
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/musabnova/theatre-ticket-booking-system.git
```

### 2. Navigate to the Project

```bash
cd theatre-ticket-booking-system
```

### 3. Configure Database

Create a MySQL database named:

```sql
CREATE DATABASE theatre_db;
```

Configure these environment variables before starting the application:

```text
DB_URL=jdbc:mysql://localhost:3306/theatre_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC&characterEncoding=UTF-8

DB_USERNAME=root

DB_PASSWORD=your_mysql_password
```

Replace the username and password with your local MySQL credentials.

### 4. Run the Backend

Navigate to the backend directory:

```bash
cd backend
```

Build the project:

```bash
mvn clean package
```

Run the application:

```bash
java -jar target/theatre-booking-1.0.0.jar
```

### 5. Open the Application

Visit:

```text
http://localhost:8080
```

The frontend is served directly from the Spring Boot static resources directory.

## ☁️ Deployment

The application is deployed using **Railway**.

Deployment architecture:

- Spring Boot backend hosted on Railway.
- MySQL database hosted on Railway.
- Frontend served through the Spring Boot application.
- Docker used for backend containerization.
- GitHub repository connected for deployment.

**Live Application:**

https://theatre-ticket-booking-system-production-f505883d.up.railway.app

## 🔐 Environment Variables

The backend uses the following environment variables:

| Variable | Description |
|---|---|
| `DB_URL` | MySQL JDBC connection URL |
| `DB_USERNAME` | Database username |
| `DB_PASSWORD` | Database password |
| `PORT` | Application server port |

Never commit database passwords or other sensitive credentials to GitHub.

## 🚀 Future Improvements

- User authentication and authorization.
- Theatre and screen management.
- Real-time seat availability.
- Online payment integration.
- Digital ticket generation.
- Email booking confirmations.
- Advanced analytics dashboard.

## 👨‍💻 Author

**Musab Ahmad**

- GitHub: [@musabnova](https://github.com/musabnova)
- Project Repository: [Theatre Ticket Booking System](https://github.com/musabnova/theatre-ticket-booking-system)

---

⭐ If you find this project interesting, consider giving the repository a star!

**Built with Java, Spring Boot, MySQL, and passion for learning.**
