# Theatre Ticket Booking

A single-page booking desk for the Theatre Booking Management System. It is plain HTML, CSS, and vanilla JavaScript modules. There is no framework, npm install, or build step.

The page talks to the Spring Boot API at `http://localhost:8080/api/v1/theatrebookings`.

## Prerequisites

- The backend is running on port **8080**.
- CORS allows the frontend origin `http://localhost:5500` (and `http://127.0.0.1:5500`).
- Open the app over HTTP on port 5500. Opening `index.html` as a `file://` page will not work: ES modules and the API both require a real origin.

## Run the frontend

### Live Server (port 5500)

1. In Cursor or VS Code, open the `theatre-frontend` folder (or the `index.html` file inside it).
2. Start Live Server and set its port to **5500**.
3. Open `http://localhost:5500`.

If Live Server is serving the whole repository instead of this folder, the page is at `http://localhost:5500/theatre-frontend/`. The origin is still `http://localhost:5500`, which matches the CORS allow-list.

### Python

From the `theatre-frontend` directory:

```bash
python -m http.server 5500
```

Then open `http://localhost:5500`.

## Features

- Summary cards for total bookings, seats, and revenue, updated after every create, update, and cancel.
- Book a ticket with client-side validation, a live seat estimate, and the server-calculated total in the success toast.
- Sortable bookings table, refresh, loading and empty states, edit modal, and cancel confirmation.
- Reports by show date, movie, and customer, including an empty-result message and Clear.
- Toasts, focus-trapped modals, and a layout that stacks on small screens.

## Troubleshooting

### CORS error in the browser console

The page origin is not allowed. Use port **5500** (`http://localhost:5500` or `http://127.0.0.1:5500`) and restart the backend if `WebConfig` was changed after it started.

### "Cannot connect to the server..."

The API is not reachable at `http://localhost:8080`. Start the Spring Boot app and refresh the bookings list. The message also appears when the request is blocked before a response (including a CORS failure).

### The bookings table stays blank

- A loading skeleton should appear first. If the API returns no rows, the empty state says "No bookings yet. Book your first ticket!"
- If the backend is down, the panel shows the connection error and a red toast instead of an empty table.
- Confirm the base URL in `js/config.js` is `http://localhost:8080/api/v1/theatrebookings`.
