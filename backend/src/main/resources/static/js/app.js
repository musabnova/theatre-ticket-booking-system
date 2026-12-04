"use strict";

const API_BASE = "/api/v1/theatre-bookings";
const UNIT_PRICE = 150;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const state = {
  all: [],
  report: null,
  cancelId: null,
  editRequest: 0
};

// ELEMENT REFERENCES
const bookForm = document.getElementById("book-form");
const editForm = document.getElementById("edit-form");

const bookingsBody = document.getElementById("bookings-body");
const allBookingsBody = document.getElementById("all-bookings-body");
const reportBookingsBody = document.getElementById("report-bookings-body");

const editModal = new bootstrap.Modal(document.getElementById("edit-modal"));
const cancelModal = new bootstrap.Modal(document.getElementById("cancel-modal"));

const refreshButton = document.getElementById("refresh-btn");
const showAllButton = document.getElementById("show-all-btn");
const reportShowAllButton = document.getElementById("report-show-all");

// INITIALIZATION
document.getElementById("book-date").min = todayIso();
document.getElementById("edit-date").min = todayIso();

bookForm.addEventListener("submit", onCreate);
editForm.addEventListener("submit", onUpdate);

bookForm.elements.seatsBooked.addEventListener("input", () => {
  updateEstimate(bookForm);
});

[bookForm, editForm].forEach((form) => {
  const customerInput = form?.elements?.customerName;
  if (!customerInput) return;

  customerInput.addEventListener("input", () => {
    validateCustomerNameField(form, customerInput.value);
  });
});

[bookingsBody, allBookingsBody, reportBookingsBody].forEach((body) => {
  body.addEventListener("click", onTableClick);
});

refreshButton.addEventListener("click", () => loadAll(true));
showAllButton.addEventListener("click", showAll);
reportShowAllButton.addEventListener("click", showAll);

document.getElementById("cancel-confirm").addEventListener("click", confirmCancel);

document.querySelectorAll("[data-section]").forEach((item) => {
  item.addEventListener("click", (event) => {
    event.preventDefault();
    setActiveSection(item.dataset.section);
  });
});

document.querySelectorAll("[data-go]").forEach((item) => {
  item.addEventListener("click", () => {
    setActiveSection(item.dataset.go);
  });
});

document.getElementById("report-date-form").addEventListener("submit", (event) => {
  searchReport(event, "date", "showDate", "Enter a show date.");
});

document.getElementById("report-movie-form").addEventListener("submit", (event) => {
  searchReport(event, "movie", "movieName", "Enter a movie name.");
});

document.getElementById("report-customer-form").addEventListener("submit", (event) => {
  searchReport(event, "customer", "customerName", "Enter a customer name.");
});

setActiveSection("dashboard");
updateEstimate(bookForm);
loadAll(false);

// SECTION NAVIGATION
function setActiveSection(sectionName) {
  const validSections = [
    "dashboard",
    "new-booking",
    "all-bookings",
    "reports"
  ];

  if (!validSections.includes(sectionName)) {
    sectionName = "dashboard";
  }

  document.querySelectorAll(".app-section").forEach((section) => {
    section.classList.toggle(
      "active",
      section.id === `section-${sectionName}`
    );
  });

  document.querySelectorAll("[data-section]").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.section === sectionName
    );
  });

  const titles = {
    dashboard: "Dashboard",
    "new-booking": "New Booking",
    "all-bookings": "All Bookings",
    reports: "Reports"
  };

  const pageTitle = document.getElementById("page-title");

  if (pageTitle) {
    pageTitle.textContent = titles[sectionName];
  }
}

// API HANDLER
async function api(path, options = {}) {
  const { method = "GET", body } = options;
  const headers = {};
  const init = { method, headers };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(
      new URL(API_BASE + path, window.location.origin),
      init
    );
  } catch {
    throw Object.assign(
      new Error("Cannot connect to the server. Make sure the backend is running."),
      { status: 0 }
    );
  }

  if (response.status === 204) {
    return null;
  }

  const responseText = await response.text();

  if (!responseText.trim()) {
    if (!response.ok) {
      throw Object.assign(
        new Error(response.statusText || "Request failed"),
        { status: response.status }
      );
    }
    return null;
  }

  let data;

  try {
    data = JSON.parse(responseText);
  } catch {
    throw Object.assign(
      new Error(
        response.ok
          ? "The server returned an unexpected response."
          : response.statusText || "Request failed"
      ),
      { status: response.status }
    );
  }

  if (!response.ok) {
    const error = new Error(
      data.message || response.statusText || "Request failed"
    );

    error.status = response.status;
    error.fieldErrors = normalizeFieldErrors(data.fieldErrors);
    throw error;
  }

  return data;
}

// NORMALIZE SERVER VALIDATION ERRORS
function normalizeFieldErrors(raw) {
  if (!raw) return null;

  if (Array.isArray(raw)) {
    const map = {};

    raw.forEach((item) => {
      if (!item || typeof item !== "object") return;

      const field = String(
        item.field || item.property || ""
      ).split(".").pop();

      const message = item.message || item.defaultMessage;

      if (field && message) {
        map[field] = String(message);
      }
    });

    return Object.keys(map).length ? map : null;
  }

  if (typeof raw === "object") {
    const map = {};

    Object.entries(raw).forEach(([field, value]) => {
      const key = field.split(".").pop();

      if (key && value != null) {
        map[key] = Array.isArray(value)
          ? value.join("; ")
          : String(value);
      }
    });

    return Object.keys(map).length ? map : null;
  }

  return null;
}

// LOAD ALL BOOKINGS
async function loadAll(announce = false) {
  setButtonBusy(refreshButton, true, "Refreshing...");

  try {
    const data = await api("");

    if (!Array.isArray(data)) {
      throw new Error("The server returned an unexpected response.");
    }

    state.all = data;
    state.report = null;

    renderStats(data);
    renderTable(data, "All bookings");

    showAllButton.hidden = true;
    reportShowAllButton.hidden = true;

    if (announce) {
      showAlert("success", "Bookings refreshed successfully.");
    }
  } catch (error) {
    document.getElementById("stat-bookings").textContent = "—";
    document.getElementById("stat-seats").textContent = "—";
    document.getElementById("stat-revenue").textContent = "—";

    renderMessage(error.message || "Could not load bookings.");
    showAlert("danger", error.message || "Could not load bookings.");
  } finally {
    setButtonBusy(refreshButton, false);
  }
}

// CREATE BOOKING
async function onCreate(event) {
  event.preventDefault();

  document.getElementById("book-date").min = todayIso();

  const errors = validateForm(bookForm);

  if (showFieldErrors(bookForm, errors)) {
    focusFirstInvalid(bookForm);
    return;
  }

  const button = document.getElementById("book-submit");
  setButtonBusy(button, true, "Saving...");

  try {
    const created = await api("", {
      method: "POST",
      body: payloadFrom(bookForm)
    });

    bookForm.reset();
    clearFieldErrors(bookForm);
    updateEstimate(bookForm);

    document.getElementById("book-date").min = todayIso();

    showAlert(
      "success",
      `Booking #${created.bookingId} created. Total: ${money.format(Number(created.totalAmount))}.`
    );

    await loadAll(false);
    setActiveSection("dashboard");
  } catch (error) {
    if (
      error.fieldErrors &&
      showFieldErrors(bookForm, error.fieldErrors)
    ) {
      focusFirstInvalid(bookForm);
    } else {
      showAlert("danger", error.message);
    }
  } finally {
    setButtonBusy(button, false);
  }
}

// OPEN EDIT MODAL
async function openEdit(id, trigger) {
  const requestId = ++state.editRequest;

  document.getElementById("edit-title").textContent = "Edit booking";
  document.getElementById("edit-loading").hidden = false;
  document.getElementById("edit-submit").disabled = true;

  editForm.hidden = true;
  clearFieldErrors(editForm);
  editModal.show();

  try {
    const booking = await api(`/${encodeURIComponent(id)}`);

    if (requestId !== state.editRequest) return;

    fillForm(editForm, booking);

    document.getElementById("edit-date").min = todayIso();
    document.getElementById("edit-title").textContent =
      `Edit booking #${booking.bookingId}`;

    document.getElementById("edit-loading").hidden = true;
    document.getElementById("edit-submit").disabled = false;

    editForm.hidden = false;
    editForm.elements.customerName.focus();
  } catch (error) {
    if (requestId !== state.editRequest) return;

    editModal.hide();

    if (trigger) trigger.focus();

    showAlert("danger", error.message);

    if (error.status === 404) {
      await loadAll(false);
    }
  }
}

// UPDATE BOOKING
async function onUpdate(event) {
  event.preventDefault();

  document.getElementById("edit-date").min = todayIso();

  const errors = validateForm(editForm);

  if (showFieldErrors(editForm, errors)) {
    focusFirstInvalid(editForm);
    return;
  }

  const button = document.getElementById("edit-submit");
  const id = editForm.dataset.id;

  setButtonBusy(button, true, "Saving...");

  try {
    const updated = await api(`/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payloadFrom(editForm)
    });

    editModal.hide();

    showAlert(
      "success",
      `Booking #${updated.bookingId} updated. Total: ${money.format(Number(updated.totalAmount))}.`
    );

    await reloadAfterChange();
  } catch (error) {
    if (
      error.fieldErrors &&
      showFieldErrors(editForm, error.fieldErrors)
    ) {
      focusFirstInvalid(editForm);
      return;
    }

    showAlert("danger", error.message);

    if (error.status === 404) {
      editModal.hide();
      await loadAll(false);
    }
  } finally {
    setButtonBusy(button, false);
  }
}

// OPEN CANCEL MODAL
function openCancel(id, trigger) {
  const booking = state.all.find(
    (item) => Number(item.bookingId) === Number(id)
  ) || {
    bookingId: id,
    customerName: "this customer",
    movieName: "this movie"
  };

  state.cancelId = id;

  document.getElementById("cancel-message").textContent =
    `Delete booking #${booking.bookingId} for ${booking.customerName} (${booking.movieName})?`;

  cancelModal.show();
  document.getElementById("cancel-modal")._trigger = trigger;
}

// CONFIRM CANCELLATION
async function confirmCancel() {
  const button = document.getElementById("cancel-confirm");
  const id = state.cancelId;

  if (id == null || button.disabled) return;

  setButtonBusy(button, true, "Deleting...");

  try {
    await api(`/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });

    state.cancelId = null;
    cancelModal.hide();

    showAlert("success", `Booking #${id} deleted successfully.`);

    await reloadAfterChange();
  } catch (error) {
    showAlert("danger", error.message);

    if (error.status === 404) {
      state.cancelId = null;
      cancelModal.hide();
      await loadAll(false);
    }
  } finally {
    setButtonBusy(button, false);
  }
}

// ======================================================
// REPORT SEARCH
// ======================================================

async function searchReport(event, kind, param, emptyMessage) {
  event.preventDefault();

  const form = event.currentTarget;
  const input = form.querySelector("input");
  const value = input.value.trim();
  const errorEl = form.querySelector("[data-report-error]");

  input.classList.remove("is-invalid");
  errorEl.textContent = "";

  if (!value) {
    input.classList.add("is-invalid");
    errorEl.textContent = emptyMessage;
    input.focus();
    return;
  }

  const button = form.querySelector("button");
  setButtonBusy(button, true, "Searching...");

  const params = new URLSearchParams();
  params.set(param, value);

  const path = kind === "date"
    ? `/reports/date?${params.toString()}`
    : kind === "movie"
      ? `/reports/movie?${params.toString()}`
      : `/reports/customer?${params.toString()}`;

  try {
    const data = await api(path);

    if (!Array.isArray(data)) {
      throw new Error("The server returned an unexpected response.");
    }

    const label = reportLabel(kind, value);

    state.report = {
      kind,
      param,
      value,
      label,
      results: data
    };

    renderStats(state.all);
    renderTable(data, label);

    reportShowAllButton.hidden = false;

    showAlert(
      "success",
      data.length
        ? `${data.length} booking(s) found.`
        : `No bookings found for ${label}.`
    );

  } catch (error) {
    showAlert("danger", error.message);
  } finally {
    setButtonBusy(button, false);
  }
}

// ======================================================
// SHOW ALL BOOKINGS
// ======================================================

async function showAll() {
  state.report = null;

  await loadAll(false);

  setActiveSection("all-bookings");
}

// ======================================================
// REFRESH AFTER EDIT OR CANCELLATION
// ======================================================

async function reloadAfterChange() {
  if (!state.report) {
    await loadAll(false);
    return;
  }

  const params = new URLSearchParams();
  params.set(state.report.param, state.report.value);

  const path = `/reports/${state.report.kind}?${params.toString()}`;

  try {
    const [all, filtered] = await Promise.all([
      api(""),
      api(path)
    ]);

    state.all = Array.isArray(all) ? all : [];

    const results = Array.isArray(filtered) ? filtered : [];

    state.report.results = results;

    renderStats(state.all);
    renderTable(results, state.report.label);

    reportShowAllButton.hidden = false;

  } catch (error) {
    showAlert("danger", error.message);
    await loadAll(false);
  }
}

// ======================================================
// TABLE ACTION HANDLER
// ======================================================

function onTableClick(event) {
  const button = event.target.closest("button[data-action]");

  if (!button || !event.currentTarget.contains(button)) {
    return;
  }

  const id = button.dataset.id;

  if (button.dataset.action === "edit") {
    openEdit(id, button);
  } else if (button.dataset.action === "cancel") {
    openCancel(id, button);
  }
}

// ======================================================
// DASHBOARD STATISTICS
// ======================================================

function renderStats(bookings) {
  const seats = bookings.reduce(
    (sum, booking) => sum + (Number(booking.seatsBooked) || 0),
    0
  );

  const cents = bookings.reduce((sum, booking) => {
    const amount = Number(booking.totalAmount);

    return sum + (
      Number.isFinite(amount)
        ? Math.round(amount * 100)
        : 0
    );
  }, 0);

  document.getElementById("stat-bookings").textContent =
    String(bookings.length);

  document.getElementById("stat-seats").textContent =
    String(seats);

  document.getElementById("stat-revenue").textContent =
    money.format(cents / 100);
}

// ======================================================
// RENDER ALL THREE TABLES
// ======================================================

function renderTable(bookings, caption) {
  const sortedAll = [...state.all].sort(
    (a, b) => Number(b.bookingId) - Number(a.bookingId)
  );

  const sortedReport = [...bookings].sort(
    (a, b) => Number(b.bookingId) - Number(a.bookingId)
  );

  // Dashboard: show only the five latest bookings.
  const recentBookings = sortedAll.slice(0, 5);

  document.getElementById("table-caption").textContent =
    `Recent bookings (${recentBookings.length})`;

  // All Bookings: show every booking.
  document.getElementById("all-table-caption").textContent =
    `All bookings (${state.all.length})`;

  // Reports: show filtered results.
  document.getElementById("report-table-caption").textContent =
    state.report
      ? `${caption} (${sortedReport.length})`
      : "Search results will appear here.";

  renderRows(
    bookingsBody,
    recentBookings,
    "No bookings yet. Create your first ticket."
  );

  renderRows(
    allBookingsBody,
    sortedAll,
    "No bookings available. Create your first booking."
  );

  renderRows(
    reportBookingsBody,
    state.report ? sortedReport : [],
    state.report
      ? `No bookings found for ${state.report.label}.`
      : "Use the filters above to search for bookings."
  );

  showAllButton.hidden = !state.report;
  reportShowAllButton.hidden = !state.report;
}

// ======================================================
// RENDER TABLE ROWS
// ======================================================

function renderRows(body, bookings, emptyMessage) {
  body.replaceChildren();

  if (!bookings.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 8;
    cell.className = "text-center py-4 text-secondary";
    cell.textContent = emptyMessage;

    row.append(cell);
    body.append(row);

    return;
  }

  const fragment = document.createDocumentFragment();

  bookings.forEach((booking) => {
    fragment.append(bookingRow(booking));
  });

  body.append(fragment);
}

// ======================================================
// ERROR MESSAGE IN TABLES
// ======================================================

function renderMessage(message) {
  [
    bookingsBody,
    allBookingsBody,
    reportBookingsBody
  ].forEach((body) => {
    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 8;
    cell.className = "text-center py-4 text-danger";
    cell.textContent = message;

    row.append(cell);
    body.append(row);
  });
}

// ======================================================
// CREATE BOOKING TABLE ROW
// ======================================================

function bookingRow(booking) {
  const row = document.createElement("tr");

  addCell(row, booking.bookingId);
  addCell(row, booking.customerName);
  addCell(row, booking.movieName);
  addCell(row, formatDate(booking.showDate));
  addCell(row, formatTime(booking.showTime));
  addCell(row, booking.seatsBooked);
  addCell(row, money.format(Number(booking.totalAmount)));

  const actions = document.createElement("td");
  actions.className = "text-nowrap";

  actions.append(
    actionButton(
      "Edit",
      "edit",
      booking.bookingId,
      "btn-outline-primary"
    )
  );

  actions.append(document.createTextNode(" "));

  actions.append(
    actionButton(
      "Delete",
      "cancel",
      booking.bookingId,
      "btn-outline-danger"
    )
  );

  row.append(actions);

  return row;
}

function actionButton(label, action, id, style) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = `btn btn-sm ${style}`;
  button.dataset.action = action;
  button.dataset.id = String(id);
  button.textContent = label;

  return button;
}

function addCell(row, value) {
  const cell = document.createElement("td");

  cell.textContent = value == null ? "" : String(value);

  row.append(cell);
}

// ======================================================
// FORM VALIDATION
// ======================================================

function getCustomerNameError(rawValue) {
  const customerName = String(rawValue ?? "").trim();

  if (!customerName) {
    return "Customer name is required.";
  }

  if (/^\d+(\.\d+)?$/.test(customerName) || /\d/.test(customerName)) {
    return "Customer name cannot be a number or contain digits.";
  }

  if (customerName.length > 100) {
    return "Customer name must be at most 100 characters.";
  }

  return "";
}

function validateCustomerNameField(form, rawValue) {
  const input = form?.elements?.customerName;
  if (!input) return;

  const feedback = form.querySelector('[data-error-for="customerName"]');
  const message = getCustomerNameError(rawValue);

  if (message) {
    input.classList.add("is-invalid");
    if (feedback) {
      feedback.textContent = message;
    }
  } else {
    input.classList.remove("is-invalid");
    if (feedback) {
      feedback.textContent = "";
    }
  }
}

function validateForm(form) {
  const errors = {};

  const customerName = form.elements.customerName.value.trim();
  const movieName = form.elements.movieName.value.trim();
  const showDate = form.elements.showDate.value.trim();
  const showTime = form.elements.showTime.value.trim().slice(0, 5);
  const seatsText = form.elements.seatsBooked.value.trim();

  const customerNameError = getCustomerNameError(customerName);
  if (customerNameError) {
    errors.customerName = customerNameError;
  }

  if (!movieName) {
    errors.movieName = "Movie name is required.";
  } else if (movieName.length > 100) {
    errors.movieName =
      "Movie name must be at most 100 characters.";
  }

  if (!showDate) {
    errors.showDate = "Show date is required.";
  } else if (showDate < todayIso()) {
    errors.showDate =
      "Show date must be today or a future date.";
  }

  if (!form.elements.showTime.value.trim()) {
    errors.showTime = "Show time is required.";
  } else if (!TIME_PATTERN.test(showTime)) {
    errors.showTime =
      "Show time must be in 24-hour HH:mm format.";
  }

  if (!seatsText) {
    errors.seatsBooked = "Seats booked is required.";
  } else if (
    !/^\d+$/.test(seatsText) ||
    Number(seatsText) <= 0
  ) {
    errors.seatsBooked =
      "Seats booked must be a whole number greater than 0.";
  }

  return errors;
}

// ======================================================
// CREATE API PAYLOAD
// ======================================================

function payloadFrom(form) {
  return {
    customerName: form.elements.customerName.value.trim(),
    movieName: form.elements.movieName.value.trim(),
    showDate: form.elements.showDate.value,
    showTime: form.elements.showTime.value.trim().slice(0, 5),
    seatsBooked: Number(form.elements.seatsBooked.value.trim())
  };
}

// ======================================================
// SHOW FORM ERRORS
// ======================================================

function showFieldErrors(form, errors) {
  clearFieldErrors(form);

  const fields = [
    "customerName",
    "movieName",
    "showDate",
    "showTime",
    "seatsBooked"
  ];

  let valid = true;

  fields.forEach((field) => {
    const message = errors[field];

    if (!message) return;

    valid = false;

    const input = form.elements[field];

    const feedback = form.querySelector(
      `[data-error-for="${field}"]`
    );

    if (input) {
      input.classList.add("is-invalid");
    }

    if (feedback) {
      feedback.textContent = message;
    }
  });

  return !valid;
}

function clearFieldErrors(form) {
  form.querySelectorAll(".is-invalid").forEach((input) => {
    input.classList.remove("is-invalid");
  });

  form.querySelectorAll("[data-error-for]").forEach((node) => {
    node.textContent = "";
  });
}

function focusFirstInvalid(form) {
  form.querySelector(".is-invalid")?.focus();
}

// ======================================================
// FILL EDIT FORM
// ======================================================

function fillForm(form, booking) {
  form.dataset.id = String(booking.bookingId);

  form.elements.customerName.value =
    booking.customerName ?? "";

  form.elements.movieName.value =
    booking.movieName ?? "";

  form.elements.showDate.value =
    String(booking.showDate ?? "").slice(0, 10);

  form.elements.showTime.value =
    String(booking.showTime ?? "").slice(0, 5);

  form.elements.seatsBooked.value =
    booking.seatsBooked ?? "";

  clearFieldErrors(form);
}

// ======================================================
// BOOKING PRICE ESTIMATE
// ======================================================

function updateEstimate(form) {
  const output = document.getElementById("book-estimate");

  if (!output || form !== bookForm) return;

  const seats = form.elements.seatsBooked.value.trim();

  output.textContent =
    /^\d+$/.test(seats) && Number(seats) > 0
      ? money.format(Number(seats) * UNIT_PRICE)
      : "—";
}

// ======================================================
// BUTTON LOADING STATE
// ======================================================

function setButtonBusy(button, busy, busyLabel) {
  if (!button) return;

  button.disabled = busy;

  const spinner = button.querySelector("[data-spinner]");
  const label = button.querySelector("[data-label]");

  if (spinner) {
    spinner.classList.toggle("d-none", !busy);
  }

  if (label) {
    if (!button.dataset.idleLabel) {
      button.dataset.idleLabel = label.textContent;
    }

    label.textContent =
      busy && busyLabel
        ? busyLabel
        : button.dataset.idleLabel;
  }
}

// ======================================================
// ALERT MESSAGES
// ======================================================

function showAlert(type, message) {
  const area = document.getElementById("alert-area");

  const alert = document.createElement("div");

  alert.className =
    `alert alert-${type} alert-dismissible fade show`;

  alert.setAttribute(
    "role",
    type === "danger" ? "alert" : "status"
  );

  const text = document.createElement("span");
  text.textContent = message;

  const close = document.createElement("button");

  close.type = "button";
  close.className = "btn-close";
  close.setAttribute("data-bs-dismiss", "alert");
  close.setAttribute("aria-label", "Close");

  alert.append(text, close);
  area.replaceChildren(alert);
}

// ======================================================
// REPORT LABEL
// ======================================================

function reportLabel(kind, value) {
  if (kind === "date") {
    return formatDate(value);
  }

  return value;
}

// ======================================================
// DATE HELPERS
// ======================================================

function todayIso() {
  const now = new Date();

  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(
    String(iso ?? "")
  );

  if (!match) {
    return iso == null ? "" : String(iso);
  }

  const month = Number(match[2]) - 1;

  if (month < 0 || month > 11) {
    return String(iso);
  }

  return `${match[3]} ${MONTHS[month]} ${match[1]}`;
}

// ======================================================
// TIME HELPERS
// ======================================================

function formatTime(value) {
  const match = /^(\d{2}):(\d{2})/.exec(
    String(value ?? "")
  );

  if (
    !match ||
    !TIME_PATTERN.test(`${match[1]}:${match[2]}`)
  ) {
    return value == null ? "" : String(value);
  }

  let hours = Number(match[1]);

  const suffix = hours >= 12 ? "PM" : "AM";

  hours = hours % 12 || 12;

  return `${String(hours).padStart(2, "0")}:${match[2]} ${suffix}`;
}