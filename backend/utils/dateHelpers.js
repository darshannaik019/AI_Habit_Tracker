import {
  format,
  subDays,
  startOfWeek as fnsStartOfWeek,
  endOfWeek as fnsEndOfWeek,
  startOfMonth as fnsStartOfMonth,
  endOfMonth as fnsEndOfMonth,
  eachDayOfInterval,
  parseISO,
} from "date-fns";

// Base helpers
export const toDateKey = (date) => format(date, "yyyy-MM-dd");
export const todayKey = () => toDateKey(new Date());

// Timezone Support
export const timezoneSupport = (date = new Date(), tz = "") => {
  if (!tz) return new Date(date);
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    return new Date(formatter.format(new Date(date)));
  } catch (e) {
    console.error("Invalid timezone, falling back to local time:", tz);
    return new Date(date);
  }
};

// Required Date Helpers
export const today = (tz = "") => {
  return toDateKey(timezoneSupport(new Date(), tz));
};

export const yesterday = (tz = "") => {
  const localToday = timezoneSupport(new Date(), tz);
  return toDateKey(subDays(localToday, 1));
};

export const startOfWeek = (date = new Date(), tz = "") => {
  const d = timezoneSupport(date, tz);
  return toDateKey(fnsStartOfWeek(d, { weekStartsOn: 1 }));
};

export const endOfWeek = (date = new Date(), tz = "") => {
  const d = timezoneSupport(date, tz);
  return toDateKey(fnsEndOfWeek(d, { weekStartsOn: 1 }));
};

export const startOfMonth = (date = new Date(), tz = "") => {
  const d = timezoneSupport(date, tz);
  return toDateKey(fnsStartOfMonth(d));
};

export const endOfMonth = (date = new Date(), tz = "") => {
  const d = timezoneSupport(date, tz);
  return toDateKey(fnsEndOfMonth(d));
};

export const last7Days = (tz = "") => {
  const end = timezoneSupport(new Date(), tz);
  const start = subDays(end, 6);
  return eachDayOfInterval({ start, end }).map(toDateKey);
};

export const last30Days = (tz = "") => {
  const end = timezoneSupport(new Date(), tz);
  const start = subDays(end, 29);
  return eachDayOfInterval({ start, end }).map(toDateKey);
};

export const currentYear = (tz = "") => {
  const d = timezoneSupport(new Date(), tz);
  return d.getFullYear();
};

export const generateDateRange = (start, end) => {
  const startDate = typeof start === "string" ? parseISO(start) : start;
  const endDate = typeof end === "string" ? parseISO(end) : end;
  return eachDayOfInterval({ start: startDate, end: endDate }).map(toDateKey);
};

export const formatDate = (date, pattern = "yyyy-MM-dd") => {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, pattern);
};

// Existing and legacy support
export const last90Days = () => {
  const end = new Date();
  const start = subDays(end, 89);
  return eachDayOfInterval({ start, end }).map(toDateKey);
};

export const currentWeekKeys = () => {
  const now = new Date();
  const start = fnsStartOfWeek(now, { weekStartsOn: 1 });
  const end = fnsEndOfWeek(now, { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end }).map(toDateKey);
};

export const lastNDays = (n) => {
  const end = new Date();
  const start = subDays(end, n - 1);
  return eachDayOfInterval({ start, end }).map(toDateKey);
};

export const calcStreak = (sortedDateKeys, tz = "") => {
  // sortedDateKeys: newest first, unique
  if (!sortedDateKeys.length) {
    return {
      current: 0,
      longest: 0,
    };
  }

  const set = new Set(sortedDateKeys);
  const todayVal = today(tz);
  const yesterdayVal = yesterday(tz);

  let current = 0;
  let cursor = timezoneSupport(new Date(), tz);

  if (!set.has(todayVal) && !set.has(yesterdayVal)) {
    current = 0;
  } else {
    if (!set.has(todayVal)) {
      cursor = subDays(cursor, 1);
    }
    while (set.has(toDateKey(cursor))) {
      current += 1;
      cursor = subDays(cursor, 1);
    }
  }

  const sortedAsc = [...sortedDateKeys].sort();
  let longest = 0;
  let run = 0;
  let prev = null;

  for (const k of sortedAsc) {
    if (!prev) {
      run = 1;
    } else {
      const prevDate = new Date(prev);
      const currDate = new Date(k);
      const diffDays = Math.round((currDate - prevDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        run += 1;
      } else {
        run = 1;
      }
    }
    longest = Math.max(longest, run);
    prev = k;
  }

  return {
    current,
    longest,
  };
};