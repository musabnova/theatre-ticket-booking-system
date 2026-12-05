"use strict";

const API_BASE = "/api/v1/theatre-bookings";
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const CUSTOMER_NAME_PATTERN = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ALL_BOOKINGS_PAGE_SIZE = 8;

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
  editRequest: 0,
  movies: [],
  categories: [],
  layout: null,
  currentTicket: null,
  allSearchQuery: "",
  allPage: 1
};

// ELEMENT REFERENCES
const appShell = document.getElementById("app-shell");
const sidebarToggleButton = document.getElementById("sidebar-toggle-btn");
const mobileMenuButton = document.getElementById("mobile-menu-btn");
const sidebarOverlay = document.getElementById("sidebar-overlay");

const bookForm = document.getElementById("book-form");
const editForm = document.getElementById("edit-form");

const bookingsBody = document.getElementById("bookings-body");
const allBookingsBody = document.getElementById("all-bookings-body");
const reportBookingsBody = document.getElementById("report-bookings-body");

const allSearchInput = document.getElementById("all-search-input");
const allPaginationEl = document.getElementById("all-pagination");
const allPageInfoEl = document.getElementById("all-page-info");
const allPrevBtn = document.getElementById("all-prev-btn");
const allNextBtn = document.getElementById("all-next-btn");

const editModalEl = document.getElementById("edit-modal");
const cancelModalEl = document.getElementById("cancel-modal");
const ticketModalEl = document.getElementById("ticket-modal");

const editModal = new bootstrap.Modal(editModalEl);
const cancelModal = new bootstrap.Modal(cancelModalEl);
const ticketModal = new bootstrap.Modal(ticketModalEl);

const refreshButton = document.getElementById("refresh-btn");
const showAllButton = document.getElementById("show-all-btn");
const reportShowAllButton = document.getElementById("report-show-all");

// SEAT PICKERS FOR CREATE AND EDIT FORMS
const bookSeatPicker = createSeatPicker({
  form: bookForm,
  container: document.getElementById("book-seat-container"),
  getExcludeBookingId: () => null
});

const editSeatPicker = createSeatPicker({
  form: editForm,
  container: document.getElementById("edit-seat-container"),
  getExcludeBookingId: () => (editForm.dataset.id ? Number(editForm.dataset.id) : null)
});

// INITIALIZATION
renderCurrentDate();
setupSidebarNavigation();
renderSkeletonRows(bookingsBody, 5);
renderSkeletonRows(allBookingsBody, 6);

document.getElementById("book-date").min = todayIso();
document.getElementById("edit-date").min = todayIso();

bookForm.addEventListener("submit", onCreate);
editForm.addEventListener("submit", onUpdate);

document.getElementById("book-clear-seats").addEventListener("click", () => {
  bookSeatPicker.clearSelection();
});

document.querySelectorAll("[data-time-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const targetInput = document.getElementById(button.dataset.timeTarget);
    if (!targetInput) return;
    targetInput.value = button.dataset.time;
    targetInput.dispatchEvent(new Event("change", { bubbles: true }));
  });
});

setupCustomerNameValidation(bookForm);
setupCustomerNameValidation(editForm);
bindShowChangeListeners(bookForm, bookSeatPicker);
bindShowChangeListeners(editForm, editSeatPicker);

[bookingsBody, allBookingsBody, reportBookingsBody].forEach((body) => {
  body.addEventListener("click", onTableClick);
});

allSearchInput.addEventListener("input", () => {
  state.allSearchQuery = allSearchInput.value.trim().toLowerCase();
  state.allPage = 1;
  renderAllBookingsPage();
});

allPrevBtn.addEventListener("click", () => {
  if (state.allPage > 1) {
    state.allPage--;
    renderAllBookingsPage();
  }
});

allNextBtn.addEventListener("click", () => {
  state.allPage++;
  renderAllBookingsPage();
});

refreshButton.addEventListener("click", () => refreshAllData(true));
showAllButton.addEventListener("click", showAll);
reportShowAllButton.addEventListener("click", showAll);

document.getElementById("cancel-confirm").addEventListener("click", confirmCancel);
document.getElementById("ticket-print-btn").addEventListener("click", printTicket);
document.getElementById("ticket-download-btn").addEventListener("click", downloadTicket);

document.querySelectorAll("[data-section]").forEach((item) => {
  item.addEventListener("click", (event) => {
    event.preventDefault();
    setActiveSection(item.dataset.section);
    closeMobileSidebar();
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
  searchReport(event, "movie", "movieName", "Select a movie.");
});

document.getElementById("report-movie").addEventListener("change", (event) => {
  const select = event.currentTarget;
  select.classList.remove("is-invalid");
  const errorEl = select.form?.querySelector("[data-report-error]");
  if (errorEl) errorEl.textContent = "";
});

document.getElementById("report-customer-form").addEventListener("submit", (event) => {
  searchReport(event, "customer", "customerName", "Enter a customer name.");
});

setActiveSection("dashboard");
refreshAllData(false);

// ======================================================
// HEADER DATE & SIDEBAR NAVIGATION
// ======================================================

function renderCurrentDate() {
  const dateEl = document.getElementById("current-date");
  if (!dateEl) return;
  try {
    dateEl.textContent = new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(new Date());
  } catch {
    dateEl.textContent = formatDate(todayIso());
  }
}

function setupSidebarNavigation() {
  if (sidebarToggleButton) {
    sidebarToggleButton.addEventListener("click", () => {
      const collapsed = appShell.classList.toggle("sidebar-collapsed");
      sidebarToggleButton.setAttribute("aria-expanded", collapsed ? "false" : "true");
    });
  }

  if (mobileMenuButton) {
    mobileMenuButton.addEventListener("click", () => {
      const open = appShell.classList.toggle("sidebar-open");
      mobileMenuButton.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeMobileSidebar);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && appShell.classList.contains("sidebar-open")) {
      closeMobileSidebar();
    }
  });
}

function closeMobileSidebar() {
  appShell.classList.remove("sidebar-open");
  if (mobileMenuButton) {
    mobileMenuButton.setAttribute("aria-expanded", "false");
  }
}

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

  document.querySelectorAll(".nav-item[data-section]").forEach((button) => {
    const isActive = button.dataset.section === sectionName;
    button.classList.toggle("active", isActive);
    if (isActive) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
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

  if ((sectionName === "new-booking" || sectionName === "reports") && (!state.layout || !state.movies.length)) {
    loadMetadata();
  }
}

// ======================================================
// API HANDLER
// ======================================================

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

function normalizeFieldErrors(raw) {
  if (!raw) return null;

  if (Array.isArray(raw)) {
    const map = {};
    raw.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const field = String(item.field || item.property || "").split(".").pop();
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
        map[key] = Array.isArray(value) ? value.join("; ") : String(value);
      }
    });
    return Object.keys(map).length ? map : null;
  }

  return null;
}

// ======================================================
// METADATA & BOOKINGS LOADERS
// ======================================================

async function refreshAllData(announce = false) {
  await Promise.all([
    loadMetadata(),
    loadAll(announce)
  ]);

  if (bookSeatPicker.hasCompleteShowSelection()) {
    bookSeatPicker.refreshAvailability({ clearSelection: false });
  }
}

async function loadMetadata() {
  try {
    const [movies, categories, layout] = await Promise.all([
      api("/movies"),
      api("/seat-categories"),
      api("/seat-layout")
    ]);

    state.movies = Array.isArray(movies) ? movies : [];
    state.categories = Array.isArray(categories) ? categories : [];
    state.layout = layout && Array.isArray(layout.rows) ? layout : null;

    populateMovieDropdown(bookForm.elements.movieName, state.movies, "Select a movie…");
    populateMovieDropdown(editForm.elements.movieName, state.movies, "Select a movie…");
    populateMovieDropdown(document.getElementById("report-movie"), state.movies, "Select a movie…");

    bookSeatPicker.renderMetadata();
    editSeatPicker.renderMetadata();
  } catch (error) {
    showAlert("danger", error.message || "Could not load movie catalogue and seat layout.");
  }
}

function populateMovieDropdown(selectEl, movies, placeholderText) {
  if (!selectEl) return;
  const previousValue = selectEl.value;
  selectEl.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = placeholderText;
  selectEl.append(placeholder);

  movies.forEach((movie) => {
    const option = document.createElement("option");
    option.value = movie;
    option.textContent = movie;
    selectEl.append(option);
  });

  if (previousValue) {
    ensureSelectOption(selectEl, previousValue);
    selectEl.value = previousValue;
  }
}

function ensureSelectOption(selectEl, value) {
  if (!selectEl || !value) return;
  const exists = Array.from(selectEl.options).some((opt) => opt.value === value);
  if (!exists) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    selectEl.append(option);
  }
}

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
    renderAnalytics(data);
    renderHighlightCard(data);
    renderTopMovies(data);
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
    renderAnalytics([]);
    renderHighlightCard([]);
    renderTopMovies([]);

    renderMessage(error.message || "Could not load bookings.");
    showAlert("danger", error.message || "Could not load bookings.");
  } finally {
    setButtonBusy(refreshButton, false);
  }
}

// ======================================================
// DASHBOARD ANALYTICS & SPOTLIGHT (REAL DATA ONLY)
// ======================================================

function renderAnalytics(bookings) {
  const chartEl = document.getElementById("analytics-chart");
  if (!chartEl) return;
  chartEl.replaceChildren();

  if (!bookings.length) {
    const empty = document.createElement("div");
    empty.className = "chart-empty";
    empty.textContent = "No booking data recorded yet. Create a booking to view date-based performance.";
    chartEl.append(empty);
    return;
  }

  const byDate = new Map();
  bookings.forEach((b) => {
    const dateKey = String(b.showDate ?? "").slice(0, 10) || "Unknown";
    const entry = byDate.get(dateKey) || { date: dateKey, revenueCents: 0, seats: 0 };
    const amount = Number(b.totalAmount);
    entry.revenueCents += Number.isFinite(amount) ? Math.round(amount * 100) : 0;
    entry.seats += Number(b.seatsBooked) || 0;
    byDate.set(dateKey, entry);
  });

  const sortedDates = Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);

  const maxRevenue = Math.max(...sortedDates.map((d) => d.revenueCents), 1);
  const maxSeats = Math.max(...sortedDates.map((d) => d.seats), 1);

  sortedDates.forEach((entry) => {
    const col = document.createElement("div");
    col.className = "chart-col";

    const pair = document.createElement("div");
    pair.className = "chart-bars-pair";

    const revBar = document.createElement("div");
    revBar.className = "chart-bar chart-bar-revenue";
    const revPct = Math.max(8, Math.round((entry.revenueCents / maxRevenue) * 100));
    revBar.style.height = `${revPct}%`;
    revBar.title = `${formatDate(entry.date)} · Revenue: ${money.format(entry.revenueCents / 100)}`;

    const seatBar = document.createElement("div");
    seatBar.className = "chart-bar chart-bar-seats";
    const seatPct = Math.max(8, Math.round((entry.seats / maxSeats) * 100));
    seatBar.style.height = `${seatPct}%`;
    seatBar.title = `${formatDate(entry.date)} · Seats: ${entry.seats}`;

    pair.append(revBar, seatBar);

    const val = document.createElement("span");
    val.className = "chart-value";
    val.textContent = money.format(entry.revenueCents / 100);

    const lbl = document.createElement("span");
    lbl.className = "chart-label";
    lbl.textContent = formatShortDate(entry.date);

    col.append(pair, val, lbl);
    chartEl.append(col);
  });
}

function renderHighlightCard(bookings) {
  const movieEl = document.getElementById("highlight-movie");
  const summaryEl = document.getElementById("highlight-summary");
  const avgEl = document.getElementById("highlight-avg-seats");
  const countEl = document.getElementById("highlight-movies-count");
  if (!movieEl) return;

  if (!bookings.length) {
    movieEl.textContent = "Ready for Showtime";
    summaryEl.textContent = "No reservations recorded yet. Start by reserving seats for an upcoming show.";
    avgEl.textContent = "0";
    countEl.textContent = String(state.movies.length || 0);
    return;
  }

  const totalsByMovie = new Map();
  let totalSeats = 0;

  bookings.forEach((b) => {
    const movie = b.movieName || "Unknown";
    const cur = totalsByMovie.get(movie) || { movie, revenueCents: 0, seats: 0 };
    const amount = Number(b.totalAmount);
    const seats = Number(b.seatsBooked) || 0;
    cur.revenueCents += Number.isFinite(amount) ? Math.round(amount * 100) : 0;
    cur.seats += seats;
    totalSeats += seats;
    totalsByMovie.set(movie, cur);
  });

  const top = Array.from(totalsByMovie.values())
    .sort((a, b) => b.revenueCents - a.revenueCents || b.seats - a.seats)[0];

  movieEl.textContent = top.movie;
  summaryEl.textContent = `Leading box office title with ${top.seats} seat(s) and ${money.format(top.revenueCents / 100)} in ticket sales.`;
  avgEl.textContent = (totalSeats / bookings.length).toFixed(1);
  countEl.textContent = String(totalsByMovie.size);
}

function renderTopMovies(bookings) {
  const listEl = document.getElementById("top-movies-list");
  if (!listEl) return;
  listEl.replaceChildren();

  if (!bookings.length) {
    const p = document.createElement("p");
    p.className = "text-muted small mb-0";
    p.textContent = "No bookings available to rank movies yet.";
    listEl.append(p);
    return;
  }

  const byMovie = new Map();
  bookings.forEach((b) => {
    const name = b.movieName || "Unknown";
    const entry = byMovie.get(name) || { name, seats: 0, revenueCents: 0 };
    entry.seats += Number(b.seatsBooked) || 0;
    const amount = Number(b.totalAmount);
    entry.revenueCents += Number.isFinite(amount) ? Math.round(amount * 100) : 0;
    byMovie.set(name, entry);
  });

  const ranked = Array.from(byMovie.values())
    .sort((a, b) => b.seats - a.seats || b.revenueCents - a.revenueCents)
    .slice(0, 5);
  const maxSeats = Math.max(...ranked.map((m) => m.seats), 1);

  ranked.forEach((movie) => {
    const item = document.createElement("div");
    item.className = "top-movie-item";

    const head = document.createElement("div");
    head.className = "top-movie-head";
    const title = document.createElement("strong");
    title.textContent = movie.name;
    const meta = document.createElement("span");
    meta.textContent = `${movie.seats} seats · ${money.format(movie.revenueCents / 100)}`;
    head.append(title, meta);

    const track = document.createElement("div");
    track.className = "top-movie-track";
    const fill = document.createElement("div");
    fill.className = "top-movie-fill";
    fill.style.width = `${Math.max(8, Math.round((movie.seats / maxSeats) * 100))}%`;
    track.append(fill);

    item.append(head, track);
    listEl.append(item);
  });
}

// ======================================================
// INTERACTIVE SEAT PICKER CONTROLLER
// ======================================================

function createSeatPicker({ form, container, getExcludeBookingId }) {
  const gridEl = container.querySelector("[data-seat-grid]");
  const promptEl = container.querySelector("[data-seat-prompt]");
  const loadingEl = container.querySelector("[data-seat-loading]");
  const errorEl = container.querySelector("[data-seat-error]");
  const errorTextEl = container.querySelector("[data-seat-error-text]");
  const retryBtn = container.querySelector("[data-seat-retry]");
  const countEl = container.querySelector("[data-selected-count]");
  const selectedSeatsEl = container.querySelector("[data-selected-seats]");
  const estimatedTotalEl = container.querySelector("[data-estimated-total]");
  const categoryPillsEl = container.querySelector("[data-category-pills]");
  const categorySelectEl = form.querySelector("[data-category-filter]");
  const seatErrorFeedbackEl = container.querySelector('[data-error-for="seatCodes"]');

  const pickerState = {
    selectedSeats: new Set(),
    bookedSeats: new Set(),
    availabilityLoaded: false,
    loading: false,
    requestCounter: 0,
    highlightedCategory: ""
  };

  gridEl.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-seat-code]");
    if (!button || !pickerState.availabilityLoaded || pickerState.loading) return;

    const seatCode = button.dataset.seatCode;
    if (!seatCode || pickerState.bookedSeats.has(seatCode)) return;

    if (pickerState.selectedSeats.has(seatCode)) {
      pickerState.selectedSeats.delete(seatCode);
      button.classList.remove("is-selected");
      button.setAttribute("aria-pressed", "false");
    } else {
      pickerState.selectedSeats.add(seatCode);
      button.classList.add("is-selected");
      button.setAttribute("aria-pressed", "true");
    }

    if (seatErrorFeedbackEl && pickerState.selectedSeats.size > 0) {
      seatErrorFeedbackEl.textContent = "";
    }

    updateSummary();
  });

  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      refreshAvailability({ clearSelection: false });
    });
  }

  if (categorySelectEl) {
    categorySelectEl.addEventListener("change", () => {
      setHighlightedCategory(categorySelectEl.value);
    });
  }

  if (categoryPillsEl) {
    categoryPillsEl.addEventListener("click", (event) => {
      const pill = event.target.closest("button[data-category-code]");
      if (!pill) return;
      const code = pill.dataset.categoryCode;
      const next = pickerState.highlightedCategory === code ? "" : code;
      setHighlightedCategory(next);
    });
  }

  function setHighlightedCategory(categoryCode) {
    pickerState.highlightedCategory = categoryCode || "";
    if (categorySelectEl) {
      categorySelectEl.value = pickerState.highlightedCategory;
    }
    if (categoryPillsEl) {
      categoryPillsEl.querySelectorAll("button[data-category-code]").forEach((pill) => {
        pill.classList.toggle("active", pill.dataset.categoryCode === pickerState.highlightedCategory);
      });
    }
    gridEl.querySelectorAll(".seat-row").forEach((rowEl) => {
      const rowCategory = rowEl.dataset.categoryCode;
      const dim = Boolean(pickerState.highlightedCategory) && rowCategory !== pickerState.highlightedCategory;
      rowEl.classList.toggle("is-dimmed", dim);
      rowEl.classList.toggle("is-highlighted", Boolean(pickerState.highlightedCategory) && !dim);
    });
  }

  function renderMetadata() {
    const categories = state.categories.length
      ? state.categories
      : (state.layout?.categories || []);

    if (categorySelectEl) {
      const prev = pickerState.highlightedCategory;
      categorySelectEl.replaceChildren();
      const allOpt = document.createElement("option");
      allOpt.value = "";
      allOpt.textContent = "All Categories (A–H)";
      categorySelectEl.append(allOpt);

      categories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat.categoryCode;
        opt.textContent = `${cat.displayName} — ${money.format(Number(cat.price))}`;
        categorySelectEl.append(opt);
      });
      categorySelectEl.value = prev;
    }

    if (categoryPillsEl) {
      categoryPillsEl.replaceChildren();
      categories.forEach((cat) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = `category-pill tier-${String(cat.categoryCode).toLowerCase()}`;
        pill.dataset.categoryCode = cat.categoryCode;
        pill.textContent = `${cat.displayName} ${money.format(Number(cat.price))}`;
        if (pickerState.highlightedCategory === cat.categoryCode) {
          pill.classList.add("active");
        }
        categoryPillsEl.append(pill);
      });
    }

    if (pickerState.availabilityLoaded) {
      renderSeatGrid();
      updateSummary();
    }
  }

  function hasCompleteShowSelection() {
    const movieName = form.elements.movieName.value.trim();
    const showDate = form.elements.showDate.value.trim();
    const showTime = form.elements.showTime.value.trim().slice(0, 5);
    return Boolean(movieName && showDate && TIME_PATTERN.test(showTime));
  }

  function resetToPrompt(message = "Select a movie, show date, and show time above to load live seat availability.") {
    pickerState.requestCounter++;
    pickerState.selectedSeats.clear();
    pickerState.bookedSeats.clear();
    pickerState.availabilityLoaded = false;
    pickerState.loading = false;

    loadingEl.classList.add("d-none");
    errorEl.classList.add("d-none");
    promptEl.textContent = message;
    promptEl.classList.remove("d-none");
    gridEl.replaceChildren();
    updateSummary();
  }

  function clearSelection() {
    pickerState.selectedSeats.clear();
    gridEl.querySelectorAll("button.is-selected").forEach((btn) => {
      btn.classList.remove("is-selected");
      btn.setAttribute("aria-pressed", "false");
    });
    if (seatErrorFeedbackEl) {
      seatErrorFeedbackEl.textContent = "";
    }
    updateSummary();
  }

  async function refreshAvailability({ clearSelection: shouldClear = true, preserveSeats = null } = {}) {
    if (!hasCompleteShowSelection()) {
      resetToPrompt();
      return;
    }

    if (!state.layout) {
      await loadMetadata();
      if (!state.layout) {
        return;
      }
    }

    if (shouldClear) {
      pickerState.selectedSeats.clear();
    } else if (Array.isArray(preserveSeats)) {
      pickerState.selectedSeats = new Set(
        preserveSeats.map((s) => String(s).trim().toUpperCase()).filter(Boolean)
      );
    }

    const requestId = ++pickerState.requestCounter;
    pickerState.loading = true;
    pickerState.availabilityLoaded = false;

    promptEl.classList.add("d-none");
    errorEl.classList.add("d-none");
    loadingEl.classList.remove("d-none");

    const params = new URLSearchParams({
      movieName: form.elements.movieName.value.trim(),
      showDate: form.elements.showDate.value.trim(),
      showTime: form.elements.showTime.value.trim().slice(0, 5)
    });

    const excludeId = getExcludeBookingId ? getExcludeBookingId() : null;
    if (excludeId != null && Number.isFinite(excludeId)) {
      params.set("excludeBookingId", String(excludeId));
    }

    try {
      const data = await api(`/seats/availability?${params.toString()}`);
      if (requestId !== pickerState.requestCounter) return;

      const booked = Array.isArray(data?.bookedSeats) ? data.bookedSeats : [];
      pickerState.bookedSeats = new Set(booked.map((code) => String(code).toUpperCase()));

      Array.from(pickerState.selectedSeats).forEach((code) => {
        if (pickerState.bookedSeats.has(code)) {
          pickerState.selectedSeats.delete(code);
        }
      });

      pickerState.availabilityLoaded = true;
      renderSeatGrid();
      updateSummary();
    } catch (error) {
      if (requestId !== pickerState.requestCounter) return;
      pickerState.availabilityLoaded = false;
      gridEl.replaceChildren();
      errorTextEl.textContent = error.message || "Failed to load live seat availability.";
      errorEl.classList.remove("d-none");
      updateSummary();
    } finally {
      if (requestId === pickerState.requestCounter) {
        pickerState.loading = false;
        loadingEl.classList.add("d-none");
      }
    }
  }

  function renderSeatGrid() {
    gridEl.replaceChildren();
    if (!state.layout || !Array.isArray(state.layout.rows)) return;

    const fragment = document.createDocumentFragment();
    let previousCategory = null;

    state.layout.rows.forEach((rowData) => {
      if (rowData.categoryCode !== previousCategory) {
        const tierLabel = document.createElement("div");
        tierLabel.className = `tier-divider tier-${String(rowData.categoryCode).toLowerCase()}`;
        tierLabel.textContent = `${rowData.displayName} · ${money.format(Number(rowData.price))}`;
        fragment.append(tierLabel);
        previousCategory = rowData.categoryCode;
      }

      const rowEl = document.createElement("div");
      rowEl.className = `seat-row tier-${String(rowData.categoryCode).toLowerCase()}`;
      rowEl.dataset.categoryCode = rowData.categoryCode;

      if (pickerState.highlightedCategory) {
        const matches = rowData.categoryCode === pickerState.highlightedCategory;
        rowEl.classList.toggle("is-highlighted", matches);
        rowEl.classList.toggle("is-dimmed", !matches);
      }

      const rowLabel = document.createElement("span");
      rowLabel.className = "seat-row-label";
      rowLabel.textContent = rowData.row;
      rowEl.append(rowLabel);

      const seatsWrap = document.createElement("div");
      seatsWrap.className = "seat-row-buttons";

      rowData.seats.forEach((seatCode, index) => {
        if (index === 5) {
          const aisle = document.createElement("span");
          aisle.className = "seat-aisle";
          aisle.setAttribute("aria-hidden", "true");
          seatsWrap.append(aisle);
        }

        const isBooked = pickerState.bookedSeats.has(seatCode);
        const isSelected = !isBooked && pickerState.selectedSeats.has(seatCode);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `seat-btn tier-${String(rowData.categoryCode).toLowerCase()}`;
        btn.dataset.seatCode = seatCode;
        btn.dataset.categoryCode = rowData.categoryCode;
        btn.dataset.price = String(rowData.price);
        btn.textContent = seatCode;
        btn.title = isBooked
          ? `${seatCode} (${rowData.displayName}) — Booked`
          : `${seatCode} (${rowData.displayName} · ${money.format(Number(rowData.price))})`;

        if (isBooked) {
          btn.classList.add("is-booked");
          btn.disabled = true;
          btn.setAttribute("aria-disabled", "true");
        } else {
          btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
          if (isSelected) {
            btn.classList.add("is-selected");
          }
        }

        seatsWrap.append(btn);
      });

      const rowPrice = document.createElement("span");
      rowPrice.className = "seat-row-price";
      rowPrice.textContent = money.format(Number(rowData.price));

      rowEl.append(seatsWrap, rowPrice);
      fragment.append(rowEl);
    });

    gridEl.append(fragment);
  }

  function updateSummary() {
    const selected = getSelectedSeats();
    countEl.textContent = String(selected.length);
    selectedSeatsEl.replaceChildren();

    if (!selected.length) {
      const empty = document.createElement("span");
      empty.className = "text-muted";
      empty.textContent = "No seats selected yet";
      selectedSeatsEl.append(empty);
      estimatedTotalEl.textContent = money.format(0);
      return;
    }

    const seatMetaMap = buildSeatMetaMap();
    let totalCents = 0;

    selected.forEach((seatCode) => {
      const meta = seatMetaMap.get(seatCode);
      const price = meta ? Number(meta.price) : 0;
      totalCents += Math.round(price * 100);

      const chip = document.createElement("span");
      chip.className = "selected-seat-chip";
      chip.textContent = meta
        ? `${seatCode} (${meta.displayName} ${money.format(price)})`
        : seatCode;
      selectedSeatsEl.append(chip);
    });

    estimatedTotalEl.textContent = money.format(totalCents / 100);
  }

  function buildSeatMetaMap() {
    const map = new Map();
    if (!state.layout || !Array.isArray(state.layout.rows)) return map;
    state.layout.rows.forEach((row) => {
      row.seats.forEach((seatCode) => {
        map.set(seatCode, {
          categoryCode: row.categoryCode,
          displayName: row.displayName,
          price: row.price
        });
      });
    });
    return map;
  }

  function getSelectedSeats() {
    if (!state.layout || !Array.isArray(state.layout.rows)) {
      return Array.from(pickerState.selectedSeats).sort();
    }
    const order = [];
    state.layout.rows.forEach((row) => {
      row.seats.forEach((seatCode) => {
        if (pickerState.selectedSeats.has(seatCode)) {
          order.push(seatCode);
        }
      });
    });
    return order;
  }

  return {
    renderMetadata,
    hasCompleteShowSelection,
    resetToPrompt,
    clearSelection,
    refreshAvailability,
    getSelectedSeats,
    isAvailabilityLoaded: () => pickerState.availabilityLoaded,
    isLoading: () => pickerState.loading
  };
}

function bindShowChangeListeners(form, seatPicker) {
  ["movieName", "showDate", "showTime"].forEach((fieldName) => {
    const field = form.elements[fieldName];
    if (!field) return;
    field.addEventListener("change", () => {
      if (seatPicker.hasCompleteShowSelection()) {
        seatPicker.refreshAvailability({ clearSelection: true });
      } else {
        seatPicker.resetToPrompt();
      }
    });
  });
}

// ======================================================
// CREATE BOOKING
// ======================================================

async function onCreate(event) {
  event.preventDefault();
  document.getElementById("book-date").min = todayIso();

  const errors = validateForm(bookForm, bookSeatPicker);
  if (showFieldErrors(bookForm, errors)) {
    focusFirstInvalid(bookForm);
    return;
  }

  const button = document.getElementById("book-submit");
  setButtonBusy(button, true, "Confirming...");

  try {
    const created = await api("", {
      method: "POST",
      body: payloadFrom(bookForm, bookSeatPicker)
    });

    bookForm.reset();
    clearFieldErrors(bookForm);
    document.getElementById("book-date").min = todayIso();
    bookSeatPicker.resetToPrompt();

    showAlert(
      "success",
      `Booking #${created.bookingId} confirmed. Total: ${money.format(Number(created.totalAmount))}.`
    );

    await loadAll(false);
    openTicketModal(created);
  } catch (error) {
    if (error.status === 409) {
      showAlert("danger", `${error.message} Live seat availability has been refreshed.`);
      showSeatConflictError(bookForm, error.message);
      await bookSeatPicker.refreshAvailability({ clearSelection: false });
      return;
    }

    if (error.fieldErrors && showFieldErrors(bookForm, error.fieldErrors)) {
      focusFirstInvalid(bookForm);
    } else {
      showAlert("danger", error.message);
    }
  } finally {
    setButtonBusy(button, false);
  }
}

// ======================================================
// OPEN & UPDATE BOOKING
// ======================================================

async function openEdit(id, trigger) {
  const requestId = ++state.editRequest;

  document.getElementById("edit-title").textContent = "Edit Booking";
  document.getElementById("edit-loading").hidden = false;
  document.getElementById("edit-submit").disabled = true;
  document.getElementById("edit-legacy-note").classList.add("d-none");

  editForm.hidden = true;
  clearFieldErrors(editForm);
  editSeatPicker.resetToPrompt();
  editModal.show();

  try {
    if (!state.layout || !state.movies.length) {
      await loadMetadata();
    }

    const booking = await api(`/${encodeURIComponent(id)}`);
    if (requestId !== state.editRequest) return;

    fillEditForm(editForm, booking);

    document.getElementById("edit-date").min = todayIso();
    document.getElementById("edit-title").textContent = `Edit Booking #${booking.bookingId}`;

    const isLegacy = !Array.isArray(booking.seatCodes) || booking.seatCodes.length === 0;
    document.getElementById("edit-legacy-note").classList.toggle("d-none", !isLegacy);

    document.getElementById("edit-loading").hidden = true;
    document.getElementById("edit-submit").disabled = false;
    editForm.hidden = false;

    await editSeatPicker.refreshAvailability({
      clearSelection: false,
      preserveSeats: booking.seatCodes || []
    });

    if (requestId === state.editRequest) {
      editForm.elements.customerName.focus();
    }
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

async function onUpdate(event) {
  event.preventDefault();
  document.getElementById("edit-date").min = todayIso();

  const errors = validateForm(editForm, editSeatPicker);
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
      body: payloadFrom(editForm, editSeatPicker)
    });

    editModal.hide();

    showAlert(
      "success",
      `Booking #${updated.bookingId} updated. Total: ${money.format(Number(updated.totalAmount))}.`
    );

    await reloadAfterChange();
    if (bookSeatPicker.hasCompleteShowSelection()) {
      await bookSeatPicker.refreshAvailability({ clearSelection: false });
    }
  } catch (error) {
    if (error.status === 409) {
      showAlert("danger", `${error.message} Live seat availability has been refreshed.`);
      showSeatConflictError(editForm, error.message);
      await editSeatPicker.refreshAvailability({ clearSelection: false });
      return;
    }

    if (error.fieldErrors && showFieldErrors(editForm, error.fieldErrors)) {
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

function showSeatConflictError(form, message) {
  const feedback = form.querySelector('[data-error-for="seatCodes"]');
  if (feedback) {
    feedback.textContent = message;
  }
}

// ======================================================
// CANCEL BOOKING
// ======================================================

function openCancel(id, trigger) {
  const booking = state.all.find((item) => Number(item.bookingId) === Number(id)) || {
    bookingId: id,
    customerName: "this customer",
    movieName: "this movie"
  };

  state.cancelId = id;
  document.getElementById("cancel-message").textContent =
    `Delete booking #${booking.bookingId} for ${booking.customerName} (${booking.movieName})? Any reserved seats will be released immediately.`;

  cancelModal.show();
  cancelModalEl._trigger = trigger;
}

async function confirmCancel() {
  const button = document.getElementById("cancel-confirm");
  const id = state.cancelId;
  if (id == null || button.disabled) return;

  setButtonBusy(button, true, "Deleting...");

  try {
    await api(`/${encodeURIComponent(id)}`, { method: "DELETE" });

    state.cancelId = null;
    cancelModal.hide();

    showAlert("success", `Booking #${id} deleted successfully and its seats are now available.`);

    await reloadAfterChange();
    if (bookSeatPicker.hasCompleteShowSelection()) {
      await bookSeatPicker.refreshAvailability({ clearSelection: false });
    }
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
// DIGITAL TICKET GENERATION, BARCODE, PRINT & DOWNLOAD
// ======================================================

async function openTicketById(id) {
  try {
    const booking = await api(`/${encodeURIComponent(id)}`);
    openTicketModal(booking);
  } catch (error) {
    showAlert("danger", error.message || "Could not load booking ticket.");
  }
}

function getBarcodeWidths(seedText) {
  const widths = [];
  const text = String(seedText || "0");
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    widths.push((code % 3) + 1);
    widths.push(((code >> 2) % 2) + 1);
    widths.push(((code >> 4) % 3) + 1);
  }
  return widths;
}

function openTicketModal(booking) {
  if (!booking || booking.bookingId == null) return;
  state.currentTicket = booking;

  const paddedId = String(booking.bookingId).padStart(6, "0");
  const ticketId = `TBS-${paddedId}`;
  const dateCompact = String(booking.showDate ?? "").replaceAll("-", "");
  const bookingRef = `REF-${dateCompact || "SHOW"}-${booking.bookingId}`;

  document.getElementById("ticket-movie").textContent = booking.movieName || "—";
  document.getElementById("ticket-status").textContent = "CONFIRMED";
  document.getElementById("ticket-id").textContent = ticketId;
  document.getElementById("ticket-booking-id").textContent = `#${booking.bookingId}`;
  document.getElementById("ticket-ref").textContent = bookingRef;
  document.getElementById("ticket-customer").textContent = booking.customerName || "—";
  document.getElementById("ticket-date").textContent = formatDate(booking.showDate);
  document.getElementById("ticket-time").textContent = formatTime(booking.showTime);
  document.getElementById("ticket-seat-count").textContent = `${booking.seatsBooked ?? 0} Seat(s)`;
  document.getElementById("ticket-total").textContent = money.format(Number(booking.totalAmount || 0));
  document.getElementById("ticket-barcode-label").textContent = `${ticketId} · ${bookingRef}`;

  const barcodeBarsEl = document.getElementById("ticket-barcode-bars");
  if (barcodeBarsEl) {
    barcodeBarsEl.replaceChildren();
    getBarcodeWidths(`${ticketId}${bookingRef}`).forEach((w) => {
      const bar = document.createElement("span");
      bar.className = "barcode-bar";
      bar.style.width = `${w}px`;
      barcodeBarsEl.append(bar);
    });
  }

  const seatCodesEl = document.getElementById("ticket-seat-codes");
  const breakdownEl = document.getElementById("ticket-breakdown");
  seatCodesEl.replaceChildren();
  breakdownEl.replaceChildren();

  const seatDetails = Array.isArray(booking.seats) ? booking.seats : [];
  const seatCodes = Array.isArray(booking.seatCodes) ? booking.seatCodes : [];

  if (seatDetails.length > 0) {
    seatDetails.forEach((seat) => {
      const codeBadge = document.createElement("span");
      codeBadge.className = "ticket-seat-badge";
      codeBadge.textContent = seat.seatCode;
      seatCodesEl.append(codeBadge);

      const line = document.createElement("div");
      line.className = "ticket-breakdown-row";
      const left = document.createElement("span");
      left.textContent = `Seat ${seat.seatCode} (${formatCategoryName(seat.category)})`;
      const right = document.createElement("strong");
      right.textContent = money.format(Number(seat.unitPrice));
      line.append(left, right);
      breakdownEl.append(line);
    });
  } else if (seatCodes.length > 0) {
    seatCodes.forEach((code) => {
      const codeBadge = document.createElement("span");
      codeBadge.className = "ticket-seat-badge";
      codeBadge.textContent = code;
      seatCodesEl.append(codeBadge);
    });
  } else {
    const legacyBadge = document.createElement("span");
    legacyBadge.className = "ticket-seat-badge legacy";
    legacyBadge.textContent = `${booking.seatsBooked ?? 0} Seat(s) (Historical Booking)`;
    seatCodesEl.append(legacyBadge);

    const legacyNote = document.createElement("div");
    legacyNote.className = "ticket-breakdown-row";
    const left = document.createElement("span");
    left.textContent = `Standard Admission × ${booking.seatsBooked ?? 0}`;
    const right = document.createElement("strong");
    right.textContent = money.format(Number(booking.totalAmount || 0));
    legacyNote.append(left, right);
    breakdownEl.append(legacyNote);
  }

  ticketModal.show();
}

function formatCategoryName(categoryCode) {
  const match = state.categories.find(
    (c) => String(c.categoryCode).toUpperCase() === String(categoryCode || "").toUpperCase()
  );
  if (match) return match.displayName;
  const str = String(categoryCode || "");
  return str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
}

function printTicket() {
  if (!state.currentTicket) return;
  window.print();
}

function downloadTicket() {
  const booking = state.currentTicket;
  if (!booking) return;

  const paddedId = String(booking.bookingId).padStart(6, "0");
  const ticketId = `TBS-${paddedId}`;
  const dateCompact = String(booking.showDate ?? "").replaceAll("-", "");
  const bookingRef = `REF-${dateCompact || "SHOW"}-${booking.bookingId}`;
  const seatDetails = Array.isArray(booking.seats) ? booking.seats : [];

  const rowHeight = 30;
  const breakdownCount = Math.max(seatDetails.length, 1);
  const width = 1000;
  const height = 520 + breakdownCount * rowHeight;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    downloadTicketHtmlFallback(booking, ticketId, bookingRef);
    return;
  }

  // Soft-teal palette ticket canvas
  ctx.fillStyle = "#f7fafa";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#a1cfcb";
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Header strip (--primary)
  ctx.fillStyle = "#5da59f";
  ctx.fillRect(22, 22, width - 44, 110);

  ctx.fillStyle = "#0e1615";
  ctx.font = "bold 14px Inter, Segoe UI, sans-serif";
  ctx.fillText("THEATRE BOOKING SYSTEM", 52, 58);

  ctx.font = "bold 30px Inter, Segoe UI, sans-serif";
  ctx.fillText(String(booking.movieName || "Movie Ticket"), 52, 102);

  // CONFIRMED pill
  ctx.fillStyle = "#f7fafa";
  ctx.fillRect(width - 210, 48, 156, 38);
  ctx.strokeStyle = "#0e1615";
  ctx.lineWidth = 1;
  ctx.strokeRect(width - 210, 48, 156, 38);
  ctx.fillStyle = "#0e1615";
  ctx.font = "bold 15px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CONFIRMED", width - 132, 72);
  ctx.textAlign = "left";

  // Metadata
  const metaY = 172;
  drawTicketField(ctx, "TICKET ID", ticketId, 52, metaY);
  drawTicketField(ctx, "BOOKING ID", `#${booking.bookingId}`, 300, metaY);
  drawTicketField(ctx, "BOOKING REF", bookingRef, 540, metaY);

  // Perforated divider
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = "#a1cfcb";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 228);
  ctx.lineTo(width - 48, 228);
  ctx.stroke();
  ctx.restore();

  // Customer & Show details
  const detailY = 264;
  drawTicketField(ctx, "CUSTOMER NAME", String(booking.customerName || "—"), 52, detailY);
  drawTicketField(ctx, "SHOW DATE", formatDate(booking.showDate), 340, detailY);
  drawTicketField(ctx, "SHOW TIME", formatTime(booking.showTime), 580, detailY);
  drawTicketField(ctx, "TOTAL SEATS", `${booking.seatsBooked ?? 0} Seat(s)`, 780, detailY);

  // Breakdown
  ctx.fillStyle = "#4b8c86";
  ctx.font = "bold 12px Inter, Segoe UI, sans-serif";
  ctx.fillText("SEAT NUMBERS & CATEGORY BREAKDOWN", 52, 346);

  let y = 380;
  if (seatDetails.length > 0) {
    seatDetails.forEach((seat) => {
      ctx.fillStyle = "#0e1615";
      ctx.font = "16px Inter, Segoe UI, sans-serif";
      ctx.fillText(`Seat ${seat.seatCode}  —  ${formatCategoryName(seat.category)}`, 52, y);

      ctx.font = "bold 16px Inter, Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(money.format(Number(seat.unitPrice)), width - 52, y);
      ctx.textAlign = "left";
      y += rowHeight;
    });
  } else {
    ctx.fillStyle = "#0e1615";
    ctx.font = "16px Inter, Segoe UI, sans-serif";
    ctx.fillText(`Historical Booking (${booking.seatsBooked ?? 0} seat(s))`, 52, y);
    y += rowHeight;
  }

  // Footer band (--card-tint)
  const footerTop = height - 110;
  ctx.fillStyle = "#dfeeed";
  ctx.fillRect(22, footerTop, width - 44, 88);

  ctx.fillStyle = "#4b8c86";
  ctx.font = "bold 12px Inter, Segoe UI, sans-serif";
  ctx.fillText("TOTAL AMOUNT CONFIRMED", 52, footerTop + 30);

  ctx.fillStyle = "#0e1615";
  ctx.font = "bold 28px Inter, Segoe UI, sans-serif";
  ctx.fillText(money.format(Number(booking.totalAmount || 0)), 52, footerTop + 66);

  // Deterministic barcode on PNG
  const widths = getBarcodeWidths(`${ticketId}${bookingRef}`);
  let bx = width - 52 - widths.reduce((sum, w) => sum + w + 2, 0);
  widths.forEach((w) => {
    ctx.fillStyle = "#0e1615";
    ctx.fillRect(bx, footerTop + 20, w, 28);
    bx += w + 2;
  });

  ctx.fillStyle = "#0e1615";
  ctx.font = "12px monospace";
  ctx.textAlign = "right";
  ctx.fillText(`${ticketId} | ${bookingRef}`, width - 52, footerTop + 68);
  ctx.textAlign = "left";

  const link = document.createElement("a");
  link.download = `theatre-ticket-${booking.bookingId}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function drawTicketField(ctx, label, value, x, y) {
  ctx.fillStyle = "#4b8c86";
  ctx.font = "bold 11px Inter, Segoe UI, sans-serif";
  ctx.fillText(label, x, y);

  ctx.fillStyle = "#0e1615";
  ctx.font = "bold 19px Inter, Segoe UI, sans-serif";
  ctx.fillText(value, x, y + 26);
}

function downloadTicketHtmlFallback(booking, ticketId, bookingRef) {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${ticketId}</title></head><body><h1>THEATRE BOOKING SYSTEM</h1><p>Ticket: ${ticketId} | Booking #${booking.bookingId} | Ref: ${bookingRef}</p><p>Status: CONFIRMED</p><p>Customer: ${escapeHtml(booking.customerName)}</p><p>Movie: ${escapeHtml(booking.movieName)}</p><p>Show: ${escapeHtml(formatDate(booking.showDate))} ${escapeHtml(formatTime(booking.showTime))}</p><p>Seats: ${escapeHtml((booking.seatCodes || []).join(", ") || String(booking.seatsBooked))}</p><p>Total: ${escapeHtml(money.format(Number(booking.totalAmount || 0)))}</p></body></html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `theatre-ticket-${booking.bookingId}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// ======================================================
// REPORT SEARCH
// ======================================================

async function searchReport(event, kind, param, emptyMessage) {
  event.preventDefault();

  const form = event.currentTarget;
  const field = form.elements[param] || form.querySelector("input, select");
  const value = field.value.trim();
  const errorEl = form.querySelector("[data-report-error]");

  field.classList.remove("is-invalid");
  errorEl.textContent = "";

  if (!value) {
    field.classList.add("is-invalid");
    errorEl.textContent = emptyMessage;
    field.focus();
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
    state.report = { kind, param, value, label, results: data };

    renderStats(state.all);
    renderTable(data, label);
    reportShowAllButton.hidden = false;

    showAlert(
      "success",
      data.length ? `${data.length} booking(s) found.` : `No bookings found for ${label}.`
    );
  } catch (error) {
    showAlert("danger", error.message);
  } finally {
    setButtonBusy(button, false);
  }
}

async function showAll() {
  state.report = null;
  state.allSearchQuery = "";
  state.allPage = 1;
  if (allSearchInput) allSearchInput.value = "";
  await loadAll(false);
  setActiveSection("all-bookings");
}

async function reloadAfterChange() {
  if (!state.report) {
    await loadAll(false);
    return;
  }

  const params = new URLSearchParams();
  params.set(state.report.param, state.report.value);
  const path = `/reports/${state.report.kind}?${params.toString()}`;

  try {
    const [all, filtered] = await Promise.all([api(""), api(path)]);
    state.all = Array.isArray(all) ? all : [];
    const results = Array.isArray(filtered) ? filtered : [];
    state.report.results = results;

    renderStats(state.all);
    renderAnalytics(state.all);
    renderHighlightCard(state.all);
    renderTopMovies(state.all);
    renderTable(results, state.report.label);
    reportShowAllButton.hidden = false;
  } catch (error) {
    showAlert("danger", error.message);
    await loadAll(false);
  }
}

// ======================================================
// TABLE ACTION HANDLER & RENDERING
// ======================================================

function onTableClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button || !event.currentTarget.contains(button)) return;

  const id = button.dataset.id;
  if (button.dataset.action === "ticket") {
    openTicketById(id);
  } else if (button.dataset.action === "edit") {
    openEdit(id, button);
  } else if (button.dataset.action === "cancel") {
    openCancel(id, button);
  }
}

function renderStats(bookings) {
  const seats = bookings.reduce((sum, booking) => sum + (Number(booking.seatsBooked) || 0), 0);
  const cents = bookings.reduce((sum, booking) => {
    const amount = Number(booking.totalAmount);
    return sum + (Number.isFinite(amount) ? Math.round(amount * 100) : 0);
  }, 0);

  document.getElementById("stat-bookings").textContent = String(bookings.length);
  document.getElementById("stat-seats").textContent = String(seats);
  document.getElementById("stat-revenue").textContent = money.format(cents / 100);
}

function renderTable(bookings, caption) {
  const sortedAll = [...state.all].sort((a, b) => Number(b.bookingId) - Number(a.bookingId));
  const sortedReport = [...bookings].sort((a, b) => Number(b.bookingId) - Number(a.bookingId));
  const recentBookings = sortedAll.slice(0, 5);

  document.getElementById("table-caption").textContent = `Recent bookings (${recentBookings.length})`;
  document.getElementById("report-table-caption").textContent = state.report
    ? `${caption} (${sortedReport.length})`
    : "Search results will appear here.";

  renderRows(bookingsBody, recentBookings, "No bookings yet. Create your first ticket.");
  renderAllBookingsPage();
  renderRows(
    reportBookingsBody,
    state.report ? sortedReport : [],
    state.report ? `No bookings found for ${state.report.label}.` : "Use the filters above to search for bookings."
  );

  showAllButton.hidden = !state.report;
  reportShowAllButton.hidden = !state.report;
}

function renderAllBookingsPage() {
  const sortedAll = [...state.all].sort((a, b) => Number(b.bookingId) - Number(a.bookingId));
  const query = state.allSearchQuery;

  const filtered = query
    ? sortedAll.filter((b) => {
        const idMatch = String(b.bookingId ?? "").includes(query);
        const customerMatch = String(b.customerName ?? "").toLowerCase().includes(query);
        const movieMatch = String(b.movieName ?? "").toLowerCase().includes(query);
        return idMatch || customerMatch || movieMatch;
      })
    : sortedAll;

  const totalPages = Math.max(1, Math.ceil(filtered.length / ALL_BOOKINGS_PAGE_SIZE));
  if (state.allPage > totalPages) {
    state.allPage = totalPages;
  }

  const startIndex = (state.allPage - 1) * ALL_BOOKINGS_PAGE_SIZE;
  const pageItems = filtered.slice(startIndex, startIndex + ALL_BOOKINGS_PAGE_SIZE);

  document.getElementById("all-table-caption").textContent = query
    ? `Filtered bookings (${filtered.length} of ${state.all.length})`
    : `All bookings (${state.all.length})`;

  renderRows(
    allBookingsBody,
    pageItems,
    query ? "No bookings match your search filter." : "No bookings available. Create your first booking."
  );

  if (filtered.length > ALL_BOOKINGS_PAGE_SIZE) {
    allPaginationEl.hidden = false;
    allPageInfoEl.textContent = `Showing ${startIndex + 1}–${startIndex + pageItems.length} of ${filtered.length} (Page ${state.allPage} of ${totalPages})`;
    allPrevBtn.disabled = state.allPage <= 1;
    allNextBtn.disabled = state.allPage >= totalPages;
  } else {
    allPaginationEl.hidden = true;
  }
}

function renderSkeletonRows(body, count) {
  body.replaceChildren();
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const row = document.createElement("tr");
    for (let c = 0; c < 8; c++) {
      const cell = document.createElement("td");
      const bar = document.createElement("div");
      bar.className = "skeleton-line";
      cell.append(bar);
      row.append(cell);
    }
    fragment.append(row);
  }
  body.append(fragment);
}

function renderRows(body, bookings, emptyMessage) {
  body.replaceChildren();

  if (!bookings.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 8;
    cell.className = "text-center py-4 text-muted";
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

function renderMessage(message) {
  [bookingsBody, allBookingsBody, reportBookingsBody].forEach((body) => {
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

function bookingRow(booking) {
  const row = document.createElement("tr");

  addCell(row, `#${booking.bookingId}`);
  addCell(row, booking.customerName);
  addCell(row, booking.movieName);
  addCell(row, formatDate(booking.showDate));
  addCell(row, formatTime(booking.showTime));

  const seatsCell = document.createElement("td");
  const seatCountText = String(booking.seatsBooked ?? 0);
  if (Array.isArray(booking.seatCodes) && booking.seatCodes.length > 0) {
    seatsCell.textContent = `${seatCountText} (${booking.seatCodes.join(", ")})`;
  } else {
    seatsCell.textContent = seatCountText;
  }
  row.append(seatsCell);

  addCell(row, money.format(Number(booking.totalAmount)));

  const actions = document.createElement("td");
  actions.className = "text-nowrap";
  const group = document.createElement("div");
  group.className = "table-action-group";
  group.append(
    actionButton("View Ticket", "ticket", booking.bookingId, "btn-soft btn-table", "bi-ticket-perforated"),
    actionButton("Edit", "edit", booking.bookingId, "btn-soft btn-table", "bi-pencil"),
    actionButton("Delete", "cancel", booking.bookingId, "btn-table btn-table-danger", "bi-trash3")
  );
  actions.append(group);
  row.append(actions);

  return row;
}

function actionButton(label, action, id, style, iconClass) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `btn btn-sm ${style}`;
  button.dataset.action = action;
  button.dataset.id = String(id);
  button.title = label;
  button.setAttribute("aria-label", `${label} booking #${id}`);

  const icon = document.createElement("i");
  icon.className = `bi ${iconClass} me-1`;
  icon.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.textContent = label;

  button.append(icon, text);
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

function setupCustomerNameValidation(form) {
  const customerInput = form?.elements?.customerName;
  if (!customerInput) return;

  // Never modify input.value or strip spaces while typing; clear invalid state once valid.
  customerInput.addEventListener("input", () => {
    if (!customerInput.classList.contains("is-invalid")) {
      return;
    }
    if (!getCustomerNameError(customerInput.value)) {
      validateCustomerNameField(form, customerInput.value);
    }
  });

  customerInput.addEventListener("blur", () => {
    validateCustomerNameField(form, customerInput.value);
  });
}

function getCustomerNameError(rawValue) {
  const customerName = String(rawValue ?? "");

  if (!customerName.trim()) {
    return "Customer name is required.";
  }

  if (customerName.length > 100) {
    return "Customer name must be at most 100 characters.";
  }

  if (!CUSTOMER_NAME_PATTERN.test(customerName)) {
    return "Customer name must contain only English letters A-Z or a-z and single spaces between words.";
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
    if (feedback) feedback.textContent = message;
  } else {
    input.classList.remove("is-invalid");
    if (feedback) feedback.textContent = "";
  }
}

function validateForm(form, seatPicker) {
  const errors = {};

  const movieName = form.elements.movieName.value.trim();
  const showDate = form.elements.showDate.value.trim();
  const showTime = form.elements.showTime.value.trim().slice(0, 5);

  const customerNameError = getCustomerNameError(form.elements.customerName.value);
  if (customerNameError) {
    errors.customerName = customerNameError;
  }

  if (!movieName) {
    errors.movieName = "Please select a movie.";
  } else if (movieName.length > 100) {
    errors.movieName = "Movie name must be at most 100 characters.";
  }

  if (!showDate) {
    errors.showDate = "Show date is required.";
  } else if (showDate < todayIso()) {
    errors.showDate = "Show date must be today or a future date.";
  }

  if (!form.elements.showTime.value.trim()) {
    errors.showTime = "Show time is required.";
  } else if (!TIME_PATTERN.test(showTime)) {
    errors.showTime = "Show time must be in 24-hour HH:mm format.";
  }

  if (seatPicker) {
    if (seatPicker.isLoading()) {
      errors.seatCodes = "Please wait for live seat availability to finish loading.";
    } else if (seatPicker.hasCompleteShowSelection() && !seatPicker.isAvailabilityLoaded()) {
      errors.seatCodes = "Seat availability could not be verified. Click Retry above.";
    } else if (seatPicker.getSelectedSeats().length === 0) {
      errors.seatCodes = "Please select at least one seat.";
    }
  }

  return errors;
}

function payloadFrom(form, seatPicker) {
  return {
    customerName: form.elements.customerName.value,
    movieName: form.elements.movieName.value.trim(),
    showDate: form.elements.showDate.value,
    showTime: form.elements.showTime.value.trim().slice(0, 5),
    seatCodes: seatPicker.getSelectedSeats()
  };
}

function showFieldErrors(form, errors) {
  clearFieldErrors(form);

  const fields = ["customerName", "movieName", "showDate", "showTime", "seatCodes"];
  let valid = true;

  fields.forEach((field) => {
    const message = errors[field];
    if (!message) return;

    valid = false;
    const input = form.elements[field];
    const feedback = form.querySelector(`[data-error-for="${field}"]`);
    if (input) input.classList.add("is-invalid");
    if (feedback) feedback.textContent = message;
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

function fillEditForm(form, booking) {
  form.dataset.id = String(booking.bookingId);
  form.elements.customerName.value = booking.customerName ?? "";

  const movieValue = booking.movieName ?? "";
  ensureSelectOption(form.elements.movieName, movieValue);
  form.elements.movieName.value = movieValue;

  form.elements.showDate.value = String(booking.showDate ?? "").slice(0, 10);
  form.elements.showTime.value = String(booking.showTime ?? "").slice(0, 5);
  clearFieldErrors(form);
}

// ======================================================
// UI HELPERS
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
    label.textContent = busy && busyLabel ? busyLabel : button.dataset.idleLabel;
  }
}

function showAlert(type, message) {
  const area = document.getElementById("alert-area");
  const alert = document.createElement("div");
  alert.className = `alert alert-${type} alert-dismissible fade show`;
  alert.setAttribute("role", type === "danger" ? "alert" : "status");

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

function reportLabel(kind, value) {
  return kind === "date" ? formatDate(value) : value;
}

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ""));
  if (!match) return iso == null ? "" : String(iso);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return String(iso);
  return `${match[3]} ${MONTHS[month]} ${match[1]}`;
}

function formatShortDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ""));
  if (!match) return iso == null ? "" : String(iso);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return String(iso);
  return `${match[3]} ${MONTHS[month]}`;
}

function formatTime(value) {
  const match = /^(\d{2}):(\d{2})/.exec(String(value ?? ""));
  if (!match || !TIME_PATTERN.test(`${match[1]}:${match[2]}`)) {
    return value == null ? "" : String(value);
  }
  let hours = Number(match[1]);
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${match[2]} ${suffix}`;
}
