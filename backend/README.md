# Theatre Ticket Booking Management System

REST API for creating, updating, cancelling, and reporting theatre ticket bookings. The service calculates `totalAmount` on the server from `theatre.ticket.unit-price` (default `150.00`).

## Stack

- Java 17, Spring Boot 3.5, Maven
- Spring Web, Spring Data JPA, Bean Validation, MySQL, Lombok
- Tests: JUnit 5, Mockito, MockMvc

## Layout

```
com.example.theatre
├── TheatreBookingApplication
├── controller      TheatreController
├── service         TheatreService, TheatreServiceImpl
├── repository      TheatreRepository
├── entity          TheatreBooking
├── dto             TheatreBookingDTO
├── mapper          TheatreBookingMapper
├── exception       ResourceNotFoundException, InvalidBookingException,
│                   GlobalExceptionHandler, ErrorResponse
└── config          TheatreProperties
```

SQL scripts live in `src/main/resources/schema.sql` and `data.sql`.

## Setup

1. Install JDK 17+ and Maven 3.9+.
2. Start MySQL and, if you prefer not to rely on `createDatabaseIfNotExist`, create the database:

```sql
CREATE DATABASE IF NOT EXISTS theatre_db;
```

3. Set the datasource credentials in `src/main/resources/application.properties`:

```properties
spring.datasource.username=root
spring.datasource.password=root
theatre.ticket.unit-price=150.00
```

4. From the project root:

```bash
mvn test
mvn spring-boot:run
```

On startup the app runs `schema.sql`, validates the Hibernate mapping against `TheatreBookings` (`ddl-auto=validate`), then loads `data.sql` when the table is empty. The API listens on port `8080`.

`bookingId` and `totalAmount` are read-only. Any total sent by the client is ignored and replaced with `seatsBooked × unitPrice`, rounded half up to 2 decimal places.

## Sample requests

Use a `showDate` of today or later. The examples below use `2026-12-20`.

### Create a booking (201)

```bash
curl -i -X POST http://localhost:8080/api/v1/theatrebookings ^
  -H "Content-Type: application/json" ^
  -d "{\"customerName\":\"Elena Vasquez\",\"movieName\":\"Oppenheimer\",\"showDate\":\"2026-12-20\",\"showTime\":\"18:30\",\"seatsBooked\":2}"
```

### List bookings (200)

```bash
curl -i http://localhost:8080/api/v1/theatrebookings
```

### Get one booking (200)

```bash
curl -i http://localhost:8080/api/v1/theatrebookings/1
```

### Update a booking (200)

```bash
curl -i -X PUT http://localhost:8080/api/v1/theatrebookings/1 ^
  -H "Content-Type: application/json" ^
  -d "{\"customerName\":\"Elena Vasquez\",\"movieName\":\"Oppenheimer\",\"showDate\":\"2026-12-21\",\"showTime\":\"20:00\",\"seatsBooked\":3}"
```

### Cancel a booking (204)

```bash
curl -i -X DELETE http://localhost:8080/api/v1/theatrebookings/1
```

### Report by show date (200)

```bash
curl -i "http://localhost:8080/api/v1/theatrebookings/reports/date?showDate=2026-11-14"
```

### Report by movie (200)

```bash
curl -i "http://localhost:8080/api/v1/theatrebookings/reports/movie?movieName=Oppenheimer"
```

### Report by customer (200)

```bash
curl -i "http://localhost:8080/api/v1/theatrebookings/reports/customer?customerName=Elena%20Vasquez"
```

Report calls return `[]` with status 200 when nothing matches. Unknown ids return 404. Invalid bodies return 400 with `fieldErrors`.

On bash, replace the `^` line continuations with `\` and keep the JSON double quotes.
