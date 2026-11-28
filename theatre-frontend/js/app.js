import {
  ApiError,
  cancelBooking,
  createBooking,
  getAllBookings,
  getBookingById,
  getBookingsByCustomer,
  getBookingsByDate,
  getBookingsByMovie,
  updateBooking
} from "./api.js";
import {
  applyDateMin,
  clearReportView,
  closeModal,
  fillForm,
  focusFirstInvalid,
  focusModalStart,
  initStaticCopy,
  isModalOpen,
  openModal,
  readForm,
  renderStats,
  resetBookingForm,
  setButtonBusy,
  setCancelCopy,
  setEditLoading,
  setEditTitle,
  setFieldError,
  setFormBusy,
  setReportFieldError,
  showBookingsEmpty,
  showBookingsError,
  showBookingsLoading,
  showBookingsTable,
  showFieldErrors,
  showReportLoading,
  showReportResults,
  showToast,
  syncSortHeaders,
  updateEstimate
} from "./ui.js";
import {
  fieldNames,
  formatMoney,
  formatShowDate,
  sortBookings,
  validateBookingFields
} from "./utils.js";

const TABS = [
  { id: "bookings", button: "tab-bookings", panel: "panel-bookings" },
  { id: "book", button: "tab-book", panel: "panel-book" },
  { id: "reports", button: "tab-reports", panel: "panel-reports" }
];

const REPORTS = {
  date: {
    run: getBookingsByDate,
    emptyMessage: "Enter a show date to search.",
    subject: (value) => formatShowDate(value)
  },
  movie: {
    run: getBookingsByMovie,
    emptyMessage: "Enter a movie name to search.",
    subject: (value) => value
  },
  customer: {
    run: getBookingsByCustomer,
    emptyMessage: "Enter a customer name to search.",
    subject: (value) => value
  }
};

const state = {
  bookings: [],
  sortKey: "bookingId",
  sortDir: "desc",
  listRequest: 0,
  reportRequest: 0,
  editRequest: 0,
  editSave: 0,
  loadedOnce: false,
  editId: null,
  cancelId: null,
  lastReport: null
};

const bookForm = document.getElementById("book-form");
const editForm = document.getElementById("edit-form");
const editModal = document.getElementById("edit-modal");
const cancelModal = document.getElementById("cancel-modal");
const bookingsPanel = document.getElementById("panel-bookings");

init();

function init() {
  initStaticCopy();
  applyDateMin(bookForm.elements.showDate);
  applyDateMin(editForm.elements.showDate);
  bindTabs();
  bindBookingForm(bookForm, onCreate);
  bindBookingForm(editForm, onUpdate);
  bindReports();
  document.getElementById("refresh-btn").addEventListener("click", () => {
    loadBookings({ notify: true });
  });
  document.getElementById("empty-book-btn").addEventListener("click", () => {
    switchTab("book");
    bookForm.elements.customerName.focus();
  });
  document.querySelector("#bookings-table thead").addEventListener("click", onSortClick);
  document.getElementById("bookings-body").addEventListener("click", onBookingAction);
  document.getElementById("cancel-confirm").addEventListener("click", confirmCancel);
  document.getElementById("report-clear").addEventListener("click", clearReports);
  switchTab("bookings");
  loadBookings();
}

function bindTabs() {
  for (const tab of TABS) {
    document.getElementById(tab.button).addEventListener("click", () => switchTab(tab.id));
  }
  document.querySelector(".tabs").addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
      return;
    }
    const buttons = TABS.map((tab) => document.getElementById(tab.button));
    const index = buttons.indexOf(document.activeElement);
    if (index === -1) {
      return;
    }
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (index + delta + TABS.length) % TABS.length;
    switchTab(TABS[nextIndex].id);
    buttons[nextIndex].focus();
  });
}

function switchTab(id) {
  for (const tab of TABS) {
    const selected = tab.id === id;
    const button = document.getElementById(tab.button);
    const panel = document.getElementById(tab.panel);
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
    panel.hidden = !selected;
  }
  if (id === "book") {
    applyDateMin(bookForm.elements.showDate);
  }
}

function bindBookingForm(form, onSubmit) {
  form.addEventListener("submit", onSubmit);
  for (const field of fieldNames()) {
    form.elements[field].addEventListener("blur", () => {
      applyDateMin(form.elements.showDate);
      const { errors } = validateBookingFields(readForm(form));
      setFieldError(form, field, errors[field] || "");
    });
  }
  form.elements.seatsBooked.addEventListener("input", () => {
    updateEstimate(form, form.elements.seatsBooked.value);
  });
}

async function onCreate(event) {
  event.preventDefault();
  if (bookForm.dataset.submitting === "true") {
    return;
  }
  bookForm.dataset.submitting = "true";
  try {
    applyDateMin(bookForm.elements.showDate);
    const result = validateBookingFields(readForm(bookForm));
    showFieldErrors(bookForm, result.errors);
    if (!result.valid) {
      focusFirstInvalid(bookForm);
      return;
    }
    setFormBusy(bookForm, true);
    const created = await createBooking(result.payload);
    if (!created || created.bookingId == null) {
      throw new ApiError("The server returned an unexpected response.");
    }
    showToast("success", `Booking #${created.bookingId} confirmed. Total ${formatMoney(created.totalAmount)}.`);
    resetBookingForm(bookForm);
    applyDateMin(bookForm.elements.showDate);
    await loadBookings();
    switchTab("bookings");
    await replayReport();
  } catch (error) {
    presentRequestError(error, bookForm);
  } finally {
    delete bookForm.dataset.submitting;
    setFormBusy(bookForm, false);
  }
}

async function onUpdate(event) {
  event.preventDefault();
  if (editForm.dataset.submitting === "true" || state.editId == null) {
    return;
  }
  editForm.dataset.submitting = "true";
  const seq = ++state.editSave;
  const id = state.editId;
  try {
    applyDateMin(editForm.elements.showDate);
    const result = validateBookingFields(readForm(editForm));
    showFieldErrors(editForm, result.errors);
    if (!result.valid) {
      focusFirstInvalid(editForm);
      return;
    }
    setFormBusy(editForm, true);
    const updated = await updateBooking(id, result.payload);
    if (!updated || updated.bookingId == null) {
      throw new ApiError("The server returned an unexpected response.");
    }
    showToast("success", `Booking #${updated.bookingId} updated. Total ${formatMoney(updated.totalAmount)}.`);
    if (seq === state.editSave && isModalOpen(editModal)) {
      closeModal(editModal);
    }
    await loadBookings();
    await replayReport();
  } catch (error) {
    if (seq !== state.editSave) {
      showToast("error", errorMessage(error));
      if (isNotFound(error)) {
        await loadBookings();
      }
      return;
    }
    presentRequestError(error, editForm);
    if (isNotFound(error)) {
      if (isModalOpen(editModal)) {
        closeModal(editModal);
      }
      await loadBookings();
    }
  } finally {
    if (seq === state.editSave) {
      delete editForm.dataset.submitting;
      setFormBusy(editForm, false);
    }
  }
}

async function loadBookings({ notify = false } = {}) {
  const seq = ++state.listRequest;
  if (!state.loadedOnce) {
    showBookingsLoading();
  }
  bookingsPanel.setAttribute("aria-busy", "true");
  const refreshButton = document.getElementById("refresh-btn");
  setButtonBusy(refreshButton, true);
  try {
    const data = await getAllBookings();
    if (seq !== state.listRequest) {
      return;
    }
    if (!Array.isArray(data)) {
      throw new ApiError("The server returned an unexpected response.");
    }
    state.bookings = data;
    state.loadedOnce = true;
    renderBookings();
    if (notify) {
      showToast("info", "Bookings refreshed.");
    }
  } catch (error) {
    if (seq !== state.listRequest) {
      return;
    }
    const message = errorMessage(error);
    if (!state.loadedOnce) {
      showBookingsError(message);
    }
    showToast("error", message);
  } finally {
    if (seq === state.listRequest) {
      bookingsPanel.setAttribute("aria-busy", "false");
      setButtonBusy(refreshButton, false);
    }
  }
}

function renderBookings() {
  renderStats(state.bookings);
  syncSortHeaders(state.sortKey, state.sortDir);
  if (state.bookings.length === 0) {
    showBookingsEmpty();
    return;
  }
  showBookingsTable(sortBookings(state.bookings, state.sortKey, state.sortDir));
}

function onSortClick(event) {
  const button = event.target.closest("[data-sort]");
  if (!button) {
    return;
  }
  const key = button.dataset.sort;
  if (state.sortKey === key) {
    state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
  } else {
    state.sortKey = key;
    state.sortDir = "asc";
  }
  if (state.loadedOnce) {
    renderBookings();
  }
}

function onBookingAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button || !event.currentTarget.contains(button)) {
    return;
  }
  const id = Number(button.dataset.id);
  if (!Number.isInteger(id)) {
    return;
  }
  if (button.dataset.action === "edit") {
    openEdit(id, button);
  } else if (button.dataset.action === "cancel") {
    openCancel(id, button);
  }
}

async function openEdit(id, trigger) {
  state.editSave += 1;
  const seq = ++state.editRequest;
  state.editId = id;
  delete editForm.dataset.submitting;
  setFormBusy(editForm, false);
  showFieldErrors(editForm, {});
  setEditTitle("Edit booking");
  setEditLoading(true);
  if (isModalOpen(editModal)) {
    closeModal(editModal);
  }
  openModal(editModal, trigger);
  try {
    const booking = await getBookingById(id);
    if (seq !== state.editRequest || !isModalOpen(editModal)) {
      return;
    }
    fillForm(editForm, booking);
    applyDateMin(editForm.elements.showDate);
    updateEstimate(editForm, editForm.elements.seatsBooked.value);
    setEditTitle(`Edit booking #${booking.bookingId}`);
    setEditLoading(false);
    focusModalStart(editModal);
  } catch (error) {
    if (seq !== state.editRequest || !isModalOpen(editModal)) {
      return;
    }
    showToast("error", errorMessage(error));
    closeModal(editModal);
    if (isNotFound(error)) {
      await loadBookings();
    }
  }
}

function openCancel(id, trigger) {
  const booking = state.bookings.find((item) => Number(item.bookingId) === id);
  if (!booking) {
    showToast("error", "That booking is no longer in the list.");
    loadBookings();
    return;
  }
  state.cancelId = id;
  setCancelCopy(booking);
  openModal(cancelModal, trigger);
}

async function confirmCancel() {
  const button = document.getElementById("cancel-confirm");
  if (button.disabled || state.cancelId == null) {
    return;
  }
  const id = state.cancelId;
  setButtonBusy(button, true);
  try {
    await cancelBooking(id);
    showToast("success", `Booking #${id} cancelled.`);
    state.cancelId = null;
    if (isModalOpen(cancelModal)) {
      closeModal(cancelModal);
    }
    await loadBookings();
    await replayReport();
  } catch (error) {
    showToast("error", errorMessage(error));
    if (isNotFound(error)) {
      state.cancelId = null;
      if (isModalOpen(cancelModal)) {
        closeModal(cancelModal);
      }
      await loadBookings();
    }
  } finally {
    setButtonBusy(button, false);
  }
}

function bindReports() {
  for (const form of document.querySelectorAll("[data-report]")) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const kind = form.dataset.report;
      const input = form.querySelector("input");
      const value = input.value.trim();
      if (!value) {
        setReportFieldError(form, REPORTS[kind].emptyMessage);
        input.focus();
        return;
      }
      setReportFieldError(form, "");
      runReport(kind, value, form);
    });
    form.querySelector("input").addEventListener("input", () => setReportFieldError(form, ""));
  }
}

async function runReport(kind, value, form) {
  const seq = ++state.reportRequest;
  const button = form.querySelector("[type='submit']");
  setButtonBusy(button, true);
  showReportLoading();
  try {
    const data = await REPORTS[kind].run(value);
    if (seq !== state.reportRequest) {
      return;
    }
    if (!Array.isArray(data)) {
      throw new ApiError("The server returned an unexpected response.");
    }
    state.lastReport = { kind, value };
    showReportResults(data, REPORTS[kind].subject(value));
  } catch (error) {
    if (seq !== state.reportRequest) {
      return;
    }
    state.lastReport = null;
    clearReportView();
    showToast("error", errorMessage(error));
  } finally {
    if (seq === state.reportRequest) {
      setButtonBusy(button, false);
    }
  }
}

async function replayReport() {
  if (!state.lastReport) {
    return;
  }
  const { kind, value } = state.lastReport;
  const seq = ++state.reportRequest;
  try {
    const data = await REPORTS[kind].run(value);
    if (seq !== state.reportRequest || !state.lastReport) {
      return;
    }
    if (!Array.isArray(data)) {
      return;
    }
    showReportResults(data, REPORTS[kind].subject(value));
  } catch (error) {
    if (seq !== state.reportRequest) {
      return;
    }
    showToast("error", errorMessage(error));
  }
}

function clearReports() {
  state.reportRequest += 1;
  state.lastReport = null;
  for (const form of document.querySelectorAll("[data-report]")) {
    form.reset();
    setReportFieldError(form, "");
    setButtonBusy(form.querySelector("[type='submit']"), false);
  }
  clearReportView();
}

function presentRequestError(error, form) {
  if (error instanceof ApiError && error.fieldErrors && showFieldErrors(form, error.fieldErrors)) {
    focusFirstInvalid(form);
    return;
  }
  showToast("error", errorMessage(error));
}

function isNotFound(error) {
  return error instanceof ApiError && error.status === 404;
}

function errorMessage(error) {
  return error?.message || "Request failed.";
}
