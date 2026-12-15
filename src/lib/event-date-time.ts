type DateTimeParts = { year: number; month: number; day: number; hour: number; minute: number };

function partsAt(date: Date, timeZone: string): DateTimeParts {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day"), hour: value("hour"), minute: value("minute") };
}

function partsMatch(a: DateTimeParts, b: DateTimeParts) {
  return a.year === b.year && a.month === b.month && a.day === b.day && a.hour === b.hour && a.minute === b.minute;
}

function parseLocal(value: string): DateTimeParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute] = match.map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (candidate.getUTCFullYear() !== year || candidate.getUTCMonth() + 1 !== month || candidate.getUTCDate() !== day || candidate.getUTCHours() !== hour || candidate.getUTCMinutes() !== minute) return null;
  return { year, month, day, hour, minute };
}

/** Converts a datetime-local field value interpreted in the wedding's time zone to UTC. */
export function dateTimeLocalToIso(value: string, timeZone: string): string {
  const wanted = parseLocal(value);
  if (!wanted) throw new Error("Choose a valid date and time.");
  try {
    let timestamp = Date.UTC(wanted.year, wanted.month - 1, wanted.day, wanted.hour, wanted.minute);
    const wantedAsUtc = Date.UTC(wanted.year, wanted.month - 1, wanted.day, wanted.hour, wanted.minute);
    for (let attempt = 0; attempt < 4; attempt++) {
      const actual = partsAt(new Date(timestamp), timeZone);
      const actualAsUtc = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute);
      const difference = wantedAsUtc - actualAsUtc;
      if (difference === 0) break;
      timestamp += difference;
    }
    if (!partsMatch(partsAt(new Date(timestamp), timeZone), wanted)) throw new Error("This time does not exist in the wedding's time zone. Choose another time.");
    return new Date(timestamp).toISOString();
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("This time does not exist")) throw error;
    throw new Error("The wedding time zone is invalid. Update the wedding settings and try again.");
  }
}

/** Formats a stored timestamp as a datetime-local value in the wedding's time zone. */
export function dateToTimeZoneInputValue(value: string | Date, timeZone: string): string {
  try {
    const date = value instanceof Date ? value : new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    const parts = partsAt(date, timeZone);
    return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
  } catch {
    return "";
  }
}
