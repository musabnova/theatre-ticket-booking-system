import { API_BASE_URL } from "./config.js";

const TIMEOUT_MS = 15000;
const NETWORK_MESSAGE = "Cannot connect to the server. Make sure the backend is running on http://localhost:8080 and CORS is enabled.";
const TIMEOUT_MESSAGE = "The server took too long to respond.";

export class ApiError extends Error {
  constructor(message, status = 0, fieldErrors = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function createBooking(payload) {
  return request("", { method: "POST", body: payload });
}

export function getAllBookings() {
  return request("");
}

export function getBookingById(id) {
  return request(`/${encodeURIComponent(id)}`);
}

export function updateBooking(id, payload) {
  return request(`/${encodeURIComponent(id)}`, { method: "PUT", body: payload });
}

export function cancelBooking(id) {
  return request(`/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function getBookingsByDate(showDate) {
  return request("/reports/date", { query: { showDate } });
}

export function getBookingsByMovie(movieName) {
  return request("/reports/movie", { query: { movieName } });
}

export function getBookingsByCustomer(customerName) {
  return request("/reports/customer", { query: { customerName } });
}

export async function request(path, options = {}) {
  const { method = "GET", body, query } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const headers = {};
  const init = { method, headers, signal: controller.signal };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, query), init);
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new ApiError(TIMEOUT_MESSAGE, 0, null);
    }
    throw new ApiError(NETWORK_MESSAGE, 0, null);
  } finally {
    clearTimeout(timer);
  }

  let raw = "";
  try {
    raw = await response.text();
  } catch {
    if (!response.ok) {
      throw new ApiError(response.statusText || "Request failed", response.status, null);
    }
    return null;
  }

  const empty = raw.trim() === "";

  if (!response.ok) {
    let message = response.statusText || "Request failed";
    let fieldErrors = null;
    if (!empty) {
      try {
        const data = JSON.parse(raw);
        if (data && typeof data.message === "string" && data.message.trim()) {
          message = data.message;
        }
        fieldErrors = normalizeFieldErrors(data);
      } catch {
        message = response.statusText || message;
      }
    }
    throw new ApiError(message, response.status, fieldErrors);
  }

  if (response.status === 204 || empty) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError("The server returned an unexpected response.", response.status, null);
  }
}

function buildUrl(path, query) {
  const base = API_BASE_URL.replace(/\/+$/, "");
  const suffix = path ? `/${String(path).replace(/^\/+/, "")}` : "";
  const url = new URL(`${base}${suffix}`);
  if (query && typeof query === "object") {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      params.set(key, String(value));
    }
    url.search = params.toString();
  }
  return url;
}

function normalizeFieldErrors(data) {
  if (!data || typeof data !== "object") {
    return null;
  }
  for (const candidate of [data.fieldErrors, data.errors, data.violations]) {
    const normalized = coerceFieldErrors(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return null;
}

function coerceFieldErrors(raw) {
  if (!raw) {
    return null;
  }
  if (Array.isArray(raw)) {
    const map = {};
    for (const item of raw) {
      if (!item || typeof item !== "object") {
        continue;
      }
      const field = item.field || item.property || item.propertyPath || item.name;
      const message = item.message || item.defaultMessage || item.reason;
      if (!field || message == null) {
        continue;
      }
      assignFieldMessage(map, field, message);
    }
    return Object.keys(map).length ? map : null;
  }
  if (typeof raw === "object") {
    const map = {};
    for (const [field, value] of Object.entries(raw)) {
      if (value == null) {
        continue;
      }
      const message = Array.isArray(value) ? value.map(String).join("; ") : String(value);
      assignFieldMessage(map, field, message);
    }
    return Object.keys(map).length ? map : null;
  }
  return null;
}

function assignFieldMessage(map, field, message) {
  const key = String(field).split(".").filter(Boolean).pop();
  const text = String(message).trim();
  if (!key || !text) {
    return;
  }
  map[key] = map[key] ? `${map[key]}; ${text}` : text;
}
