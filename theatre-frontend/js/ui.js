import { CURRENCY, UNIT_PRICE_PREVIEW } from "./config.js";
import { bookingCountLabel, formatMoney, formatShowDate, formatShowTime } from "./utils.js";

const FIELD_NAMES = ["customerName", "movieName", "showDate", "showTime", "seatsBooked"];
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])"
].join(",");

let modalSession = null;

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function initStaticCopy() {
  const note = `Estimate only. The final amount is calculated by the server. Preview price ${CURRENCY}${UNIT_PRICE_PREVIEW} per seat.`;
  document.querySelectorAll("[data-price-note]").forEach((element) => {
    element.textContent = note;
  });
}

export function applyDateMin(input) {
  if (input) {
    input.min = todayLocalInputValue();
  }
}

export function readForm(form) {
  return {
    customerName: form.elements.customerName.value,
    movieName: form.elements.movieName.value,
    showDate: form.elements.showDate.value,
    showTime: form.elements.showTime.value,
    seatsBooked: form.elements.seatsBooked.value
  };
}

export function fillForm(form, booking) {
  form.elements.customerName.value = booking.customerName ?? "";
  form.elements.movieName.value = booking.movieName ?? "";
  form.elements.showDate.value = String(booking.showDate ?? "").slice(0, 10);
  form.elements.showTime.value = String(booking.showTime ?? "").slice(0, 5);
  form.elements.seatsBooked.value = booking.seatsBooked ?? "";
}

export function resetBookingForm(form) {
  form.reset();
  showFieldErrors(form, {});
  updateEstimate(form, "");
}

export function updateEstimate(form, seatsValue) {
  const output = form.querySelector("[data-estimate]");
  if (!output) {
    return;
  }
  const seats = String(seatsValue ?? "").trim();
  if (!/^\d+$/.test(seats) || Number(seats) < 1) {
    output.textContent = "—";
    return;
  }
  output.textContent = formatMoney(Number(seats) * UNIT_PRICE_PREVIEW);
}

export function showFieldErrors(form, errors) {
  let matched = false;
  for (const field of FIELD_NAMES) {
    const message = errors?.[field] ? String(errors[field]) : "";
    if (setFieldError(form, field, message) && message) {
      matched = true;
    }
  }
  return matched;
}

export function setFieldError(form, field, message) {
  const input = form.elements[field];
  const errorEl = form.querySelector(`[data-error-for="${field}"]`);
  if (!input || !errorEl) {
    return false;
  }
  errorEl.textContent = message || "";
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", errorEl.id);
  } else {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
  return true;
}

export function focusFirstInvalid(form) {
  const invalid = form.querySelector("[aria-invalid='true']");
  invalid?.focus();
}

export function setButtonBusy(button, busy) {
  if (!button) {
    return;
  }
  button.disabled = busy;
  button.classList.toggle("is-busy", busy);
  button.setAttribute("aria-busy", busy ? "true" : "false");
  const label = button.querySelector(".btn__label");
  const next = busy ? button.dataset.busyLabel : button.dataset.idleLabel;
  if (label && next) {
    label.textContent = next;
  }
}

export function setFormBusy(form, busy) {
  const button = form.querySelector("[type='submit']");
  setButtonBusy(button, busy);
  form.querySelectorAll("input").forEach((input) => {
    input.disabled = busy;
  });
}

export function renderStats(bookings) {
  const seats = bookings.reduce((sum, booking) => sum + (Number(booking.seatsBooked) || 0), 0);
  const revenueCents = bookings.reduce((sum, booking) => {
    const amount = Number(booking.totalAmount);
    return sum + (Number.isFinite(amount) ? Math.round(amount * 100) : 0);
  }, 0);
  text("stat-bookings", String(bookings.length));
  text("stat-seats", String(seats));
  text("stat-revenue", formatMoney(revenueCents / 100));
}

export function showBookingsLoading() {
  hide("bookings-empty");
  hide("bookings-error");
  hide("bookings-table-wrap");
  show("bookings-loading");
}

export function showBookingsEmpty() {
  hide("bookings-loading");
  hide("bookings-error");
  hide("bookings-table-wrap");
  show("bookings-empty");
}

export function showBookingsError(message) {
  hide("bookings-loading");
  hide("bookings-empty");
  hide("bookings-table-wrap");
  show("bookings-error");
  text("bookings-error-text", message);
}

export function showBookingsTable(bookings) {
  hide("bookings-loading");
  hide("bookings-empty");
  hide("bookings-error");
  show("bookings-table-wrap");
  renderBookingRows(document.getElementById("bookings-body"), bookings, true);
}

export function syncSortHeaders(key, direction) {
  document.querySelectorAll("#bookings-table th").forEach((header) => {
    const button = header.querySelector("[data-sort]");
    if (!button) {
      return;
    }
    const active = button.dataset.sort === key;
    header.setAttribute("aria-sort", active ? (direction === "asc" ? "ascending" : "descending") : "none");
    const arrow = button.querySelector(".sort-arrow");
    if (arrow) {
      arrow.textContent = active ? (direction === "asc" ? "▲" : "▼") : "";
    }
  });
}

export function setCancelCopy(booking) {
  text(
    "cancel-message",
    `Cancel booking #${booking.bookingId} for ${booking.customerName} (${booking.movieName})?`
  );
}

export function setEditLoading(isLoading) {
  document.getElementById("edit-loading").hidden = !isLoading;
  document.getElementById("edit-form").hidden = isLoading;
}

export function setEditTitle(title) {
  text("edit-modal-title", title);
}

export function setReportFieldError(form, message) {
  const errorEl = form.querySelector(".field-error");
  const input = form.querySelector("input");
  if (!errorEl || !input) {
    return;
  }
  errorEl.textContent = message || "";
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", errorEl.id);
  } else {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
}

export function showReportLoading() {
  show("report-output");
  show("report-loading");
  hide("report-empty");
  hide("report-table-wrap");
  text("report-count", "Searching…");
}

export function showReportResults(bookings, subject) {
  show("report-output");
  hide("report-loading");
  text("report-count", bookingCountLabel(bookings.length));
  if (bookings.length === 0) {
    hide("report-table-wrap");
    show("report-empty");
    text("report-empty", `No bookings found for ${subject}.`);
    return;
  }
  hide("report-empty");
  show("report-table-wrap");
  renderBookingRows(document.getElementById("report-body"), bookings, false);
}

export function clearReportView() {
  hide("report-output");
  hide("report-loading");
  hide("report-empty");
  hide("report-table-wrap");
  text("report-count", "");
  text("report-empty", "");
  const body = document.getElementById("report-body");
  if (body) {
    body.replaceChildren();
  }
}

export function showToast(type, message) {
  const stack = document.getElementById("toast-stack");
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const textNode = document.createElement("p");
  textNode.textContent = message;

  const close = document.createElement("button");
  close.type = "button";
  close.className = "toast__close";
  close.setAttribute("aria-label", "Dismiss notification");
  close.textContent = "×";

  toast.append(textNode, close);
  stack.append(toast);

  const remove = () => {
    toast.remove();
  };
  const timer = setTimeout(remove, 4000);
  close.addEventListener("click", () => {
    clearTimeout(timer);
    remove();
  });
}

export function openModal(modal, trigger) {
  if (modalSession?.modal && modalSession.modal !== modal) {
    closeModal(modalSession.modal);
  }
  modal.hidden = false;
  document.body.classList.add("has-modal");

  const onKeydown = (event) => handleModalKeydown(modal, event);
  const onClick = (event) => {
    if (event.target.closest("[data-dismiss='modal']")) {
      closeModal(modal);
    }
  };
  document.addEventListener("keydown", onKeydown);
  modal.addEventListener("click", onClick);
  modalSession = { modal, trigger, onKeydown, onClick };
  focusModalStart(modal);
}

export function closeModal(modal) {
  if (!modal) {
    return;
  }
  const session = modalSession?.modal === modal ? modalSession : null;
  if (session) {
    document.removeEventListener("keydown", session.onKeydown);
    modal.removeEventListener("click", session.onClick);
    modalSession = null;
  }
  modal.hidden = true;
  if (!document.querySelector(".modal:not([hidden])")) {
    document.body.classList.remove("has-modal");
  }
  if (session?.trigger && typeof session.trigger.focus === "function") {
    session.trigger.focus();
  }
}

export function isModalOpen(modal) {
  return modalSession?.modal === modal && !modal.hidden;
}

export function focusModalStart(modal) {
  const dialog = modal.querySelector(".modal__dialog") || modal;
  const preferred = [...dialog.querySelectorAll("[data-autofocus]")].find(isFocusable);
  const target = preferred || getFocusable(dialog)[0];
  target?.focus();
}

function renderBookingRows(tbody, bookings, withActions) {
  const fragment = document.createDocumentFragment();
  for (const booking of bookings) {
    const row = document.createElement("tr");
    appendCell(row, "ID", booking.bookingId == null ? "" : String(booking.bookingId));
    appendCell(row, "Customer", booking.customerName);
    appendCell(row, "Movie", booking.movieName);
    appendCell(row, "Show Date", formatShowDate(booking.showDate));
    appendCell(row, "Show Time", formatShowTime(booking.showTime));
    appendCell(row, "Seats", booking.seatsBooked == null ? "" : String(booking.seatsBooked));
    appendCell(row, "Total", formatMoney(booking.totalAmount));
    if (withActions) {
      const cell = document.createElement("td");
      cell.dataset.label = "Actions";
      cell.className = "actions";
      const group = document.createElement("div");
      group.className = "row-actions";
      group.append(
        actionButton("Edit", "edit", booking.bookingId),
        actionButton("Cancel", "cancel", booking.bookingId)
      );
      cell.append(group);
      row.append(cell);
    }
    fragment.append(row);
  }
  tbody.replaceChildren(fragment);
}

function actionButton(label, action, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = action === "cancel" ? "btn btn--ghost btn--danger" : "btn btn--ghost";
  button.dataset.action = action;
  button.dataset.id = String(id);
  button.textContent = label;
  return button;
}

function appendCell(row, label, value) {
  const cell = document.createElement("td");
  cell.dataset.label = label;
  cell.textContent = value == null ? "" : String(value);
  row.append(cell);
}

function handleModalKeydown(modal, event) {
  if (modal.hidden) {
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    closeModal(modal);
    return;
  }
  if (event.key !== "Tab") {
    return;
  }
  const dialog = modal.querySelector(".modal__dialog") || modal;
  const items = getFocusable(dialog);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !dialog.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function getFocusable(container) {
  return [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter(isFocusable);
}

function isFocusable(element) {
  return !element.disabled && !element.closest("[hidden]");
}

function show(id) {
  document.getElementById(id).hidden = false;
}

function hide(id) {
  document.getElementById(id).hidden = true;
}

function text(id, value) {
  document.getElementById(id).textContent = value == null ? "" : String(value);
}

function todayLocalInputValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
