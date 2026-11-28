const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TEXT_FIELDS = ["customerName", "movieName"];
const COLLATOR = new Intl.Collator(undefined, { sensitivity: "base" });

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isIsoDate(value) {
  const match = ISO_DATE_PATTERN.exec(String(value ?? ""));
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
}

export function formatShowDate(iso) {
  const match = ISO_DATE_PATTERN.exec(String(iso ?? ""));
  if (!match) {
    return iso == null ? "" : String(iso);
  }
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) {
    return String(iso);
  }
  return `${match[3]} ${MONTHS[monthIndex]} ${match[1]}`;
}

export function toApiTime(value) {
  const text = String(value ?? "").trim();
  const match = /^(\d{2}):(\d{2})/.exec(text);
  return match ? `${match[1]}:${match[2]}` : text;
}

export function formatShowTime(value) {
  const apiTime = toApiTime(value);
  const match = TIME_PATTERN.exec(apiTime);
  if (!match) {
    return apiTime;
  }
  let hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${suffix}`;
}

export function formatMoney(amount) {
  const value = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(value)) {
    return "—";
  }
  return moneyFormatter.format(value);
}

export function formatCount(value) {
  return new Intl.NumberFormat("en-IN").format(value);
}

export function bookingCountLabel(count) {
  const noun = count === 1 ? "booking" : "bookings";
  return `${formatCount(count)} ${noun} found`;
}

export function validateBookingFields(values) {
  const errors = {};
  const customerName = String(values.customerName ?? "").trim();
  const movieName = String(values.movieName ?? "").trim();
  const showDate = String(values.showDate ?? "").trim();
  const rawTime = String(values.showTime ?? "").trim();
  const showTime = toApiTime(rawTime);
  const seatsText = String(values.seatsBooked ?? "").trim();

  if (!customerName) {
    errors.customerName = "Customer name is required.";
  } else if (customerName.length > 100) {
    errors.customerName = "Customer name must be at most 100 characters.";
  }

  if (!movieName) {
    errors.movieName = "Movie name is required.";
  } else if (movieName.length > 100) {
    errors.movieName = "Movie name must be at most 100 characters.";
  }

  if (!showDate) {
    errors.showDate = "Show date is required.";
  } else if (!isIsoDate(showDate) || showDate < todayIso()) {
    errors.showDate = "Show date must be today or a future date.";
  }

  if (!rawTime) {
    errors.showTime = "Show time is required.";
  } else if (!TIME_PATTERN.test(showTime)) {
    errors.showTime = "Show time must be in 24-hour HH:mm format.";
  }

  if (!seatsText) {
    errors.seatsBooked = "Seats booked is required.";
  } else if (!/^\d+$/.test(seatsText) || Number(seatsText) < 1) {
    errors.seatsBooked = "Seats booked must be a whole number of at least 1.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    payload: {
      customerName,
      movieName,
      showDate,
      showTime,
      seatsBooked: Number(seatsText)
    }
  };
}

export function sortBookings(bookings, key, direction) {
  const sign = direction === "asc" ? 1 : -1;
  return [...bookings].sort((left, right) => sign * compareField(left, right, key));
}

function compareField(left, right, key) {
  const leftValue = sortValue(left, key);
  const rightValue = sortValue(right, key);
  if (typeof leftValue === "number" && typeof rightValue === "number") {
    return leftValue - rightValue;
  }
  return COLLATOR.compare(String(leftValue), String(rightValue));
}

function sortValue(booking, key) {
  if (key === "bookingId" || key === "seatsBooked" || key === "totalAmount") {
    const numeric = Number(booking?.[key]);
    return Number.isFinite(numeric) ? numeric : 0;
  }
  if (key === "showDate") {
    const match = ISO_DATE_PATTERN.exec(String(booking?.showDate ?? ""));
    if (!match) {
      return 0;
    }
    return Number(match[1]) * 10000 + Number(match[2]) * 100 + Number(match[3]);
  }
  if (key === "showTime") {
    return toApiTime(booking?.showTime ?? "");
  }
  return String(booking?.[key] ?? "");
}

export function fieldNames() {
  return ["customerName", "movieName", "showDate", "showTime", "seatsBooked"];
}

export function isTextField(name) {
  return TEXT_FIELDS.includes(name);
}
