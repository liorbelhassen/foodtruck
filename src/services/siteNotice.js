import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { ensureAnonymousAuth } from "./auth";

const siteNoticeRef = doc(db, "siteNotice", "current");
const ISRAEL_TZ = "Asia/Jerusalem";

export const NOTICE_REASONS = [
  {
    key: "closed",
    label: "סגור היום",
    defaultMessage: "היום הפודטראק לא פעיל עקב אירוע ביישוב. נחזור לפעילות מחר.",
    blocksOrdering: true,
  },
  {
    key: "delay",
    label: "עיכוב במשלוחים",
    defaultMessage: "עקב עומס גבוה היום, ייתכן עיכוב של כ-20 דקות במשלוחים. תודה על הסבלנות!",
    blocksOrdering: false,
  },
  {
    key: "hours",
    label: "משלוחים בשעות מסוימות",
    defaultMessage: "היום המשלוחים פעילים בשעות מסוימות בלבד. איסוף עצמי כרגיל.",
    blocksOrdering: false,
  },
  {
    key: "other",
    label: "אחר",
    defaultMessage: "",
    blocksOrdering: false,
  },
];

export const NOTICE_TTLS = [
  { key: "24h", label: "24 שעות" },
  { key: "weekend", label: "עד סוף השבוע" },
  { key: "permanent", label: "קבוע" },
];

export function getReasonMeta(reasonKey) {
  return NOTICE_REASONS.find((r) => r.key === reasonKey) || NOTICE_REASONS[NOTICE_REASONS.length - 1];
}

function getIsraelDateParts(ms) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: ISRAEL_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = {};
  for (const part of formatter.formatToParts(new Date(ms))) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: parts.weekday,
    hour: parts.hour,
    minute: parts.minute,
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

function israelEndOfDayMs(year, month, day) {
  // Approximate UTC for 23:59:59, then correct for Israel UTC+2 / UTC+3 offset.
  let guess = Date.UTC(year, month - 1, day, 21, 59, 59, 999);
  for (let i = 0; i < 3; i += 1) {
    const p = getIsraelDateParts(guess);
    const targetUtc = Date.UTC(year, month - 1, day, 23, 59, 59);
    const currentLocalAsUtc = Date.UTC(p.year, p.month - 1, p.day, Number(p.hour), Number(p.minute), 59);
    const diff = targetUtc - currentLocalAsUtc;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

const WEEKDAY_TO_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function computeNoticeExpiresAt(ttl, nowMs = Date.now()) {
  if (ttl === "permanent") return null;
  if (ttl === "weekend") {
    const p = getIsraelDateParts(nowMs);
    const dayIndex = WEEKDAY_TO_INDEX[p.weekday] ?? 0;
    const daysUntilSaturday = 6 - dayIndex;
    const sat = new Date(Date.UTC(p.year, p.month - 1, p.day + daysUntilSaturday));
    return israelEndOfDayMs(sat.getUTCFullYear(), sat.getUTCMonth() + 1, sat.getUTCDate());
  }
  return nowMs + 24 * 60 * 60 * 1000;
}

export function isNoticeActive(notice, nowMs = Date.now()) {
  if (!notice || notice.active !== true) return false;
  if (!String(notice.message || "").trim()) return false;
  if (notice.expiresAt == null) return true;
  return Number(notice.expiresAt) > nowMs;
}

export function formatNoticeExpiry(expiresAt, nowMs = Date.now()) {
  if (expiresAt == null) return "קבוע (ללא הגבלת זמן)";
  const target = getIsraelDateParts(expiresAt);
  const today = getIsraelDateParts(nowMs);
  const tomorrowDate = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
  const tomorrowKey = `${tomorrowDate.getUTCFullYear()}-${String(tomorrowDate.getUTCMonth() + 1).padStart(2, "0")}-${String(tomorrowDate.getUTCDate()).padStart(2, "0")}`;
  const timeStr = `${target.hour}:${target.minute}`;

  if (target.dateKey === today.dateKey) return `היום ${timeStr}`;
  if (target.dateKey === tomorrowKey) return `מחר ${timeStr}`;

  const weekdayHe = new Intl.DateTimeFormat("he-IL", {
    timeZone: ISRAEL_TZ,
    weekday: "long",
  }).format(new Date(expiresAt));
  return `${weekdayHe} ${String(target.day).padStart(2, "0")}/${String(target.month).padStart(2, "0")} ${timeStr}`;
}

export function subscribeToSiteNotice(callback) {
  return onSnapshot(
    siteNoticeRef,
    (snap) => {
      callback(snap.exists() ? snap.data() : null);
    },
    (error) => {
      console.error("Site notice subscription failed:", error);
      callback(null);
    }
  );
}

export function resolveNoticeExpiresAt({ ttl = "24h", preserveExpiresAt, nowMs = Date.now() }) {
  if (preserveExpiresAt === null && ttl === "permanent") return null;
  if (typeof preserveExpiresAt === "number" && preserveExpiresAt > nowMs) return preserveExpiresAt;
  return computeNoticeExpiresAt(ttl, nowMs);
}

export async function publishSiteNoticeInFirebase({
  reason = "closed",
  message = "",
  ttl = "24h",
  preserveExpiresAt,
}) {
  const trimmed = String(message || "").trim();
  if (!trimmed) throw new Error("יש להזין נוסח הודעה");
  await ensureAnonymousAuth();
  const now = Date.now();
  await setDoc(siteNoticeRef, {
    active: true,
    reason,
    message: trimmed,
    ttl,
    expiresAt: resolveNoticeExpiresAt({ ttl, preserveExpiresAt, nowMs: now }),
    updatedAt: now,
  });
}

export async function clearSiteNoticeInFirebase() {
  await ensureAnonymousAuth();
  await setDoc(siteNoticeRef, {
    active: false,
    updatedAt: Date.now(),
  });
}
