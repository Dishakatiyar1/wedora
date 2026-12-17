export type EventWriteData = {
  name?: string;
  description?: string | null;
  startsAt?: Date;
  endsAt?: Date | null;
  venue?: string | null;
  location?: string | null;
  instructions?: string | null;
};

export type EventValidationResult = { data: EventWriteData; error?: never } | { error: string; data?: never };
type ValueResult<T> = { value: T; error?: never } | { error: string; value?: never };

const limits = { name: 100, description: 2000, venue: 160, location: 300, instructions: 2000 } as const;

function optionalText(value: unknown, field: keyof typeof limits, label: string): ValueResult<string | null> {
  if (value === undefined || value === null || value === "") return { value: null };
  if (typeof value !== "string") return { error: `${label} must be text.` };
  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length > limits[field]) return { error: `${label} must be ${limits[field]} characters or fewer.` };
  return { value: normalized || null };
}

function timestamp(value: unknown, label: string): ValueResult<Date> {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    return { error: `Choose a valid ${label} including its time zone.` };
  }
  const calendarDate = value.slice(0, 10);
  const day = new Date(`${calendarDate}T00:00:00.000Z`);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== calendarDate) return { error: `Choose a valid ${label}.` };
  const result = new Date(value);
  if (!Number.isFinite(result.getTime())) return { error: `Choose a valid ${label}.` };
  return { value: result };
}

export function parseEventWriteData(value: unknown, partial = false): EventValidationResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "Event details are required." };
  const input = value as Record<string, unknown>;
  const allowed = new Set(["name", "description", "startsAt", "endsAt", "venue", "location", "instructions"]);
  if (Object.keys(input).some((key) => !allowed.has(key))) return { error: "Event details include an unsupported field." };
  const data: EventWriteData = {};

  if (input.name !== undefined || !partial) {
    if (typeof input.name !== "string") return { error: "Enter an event name." };
    const name = input.name.trim().replace(/\s+/g, " ");
    if (!name) return { error: "Enter an event name." };
    if (name.length > limits.name) return { error: `Event name must be ${limits.name} characters or fewer.` };
    data.name = name;
  }

  for (const [field, label] of [["description", "Description"], ["venue", "Venue name"], ["location", "Venue address"], ["instructions", "Additional instructions"]] as const) {
    if (input[field] === undefined && partial) continue;
    const result = optionalText(input[field], field, label);
    if (result.error) return { error: result.error };
    data[field] = result.value;
  }

  if (input.startsAt !== undefined || !partial) {
    const result = timestamp(input.startsAt, "start date and time");
    if (result.error) return { error: result.error };
    data.startsAt = result.value;
  }

  if (input.endsAt !== undefined || !partial) {
    if (input.endsAt === undefined || input.endsAt === null || input.endsAt === "") data.endsAt = null;
    else {
      const result = timestamp(input.endsAt, "end date and time");
      if (result.error) return { error: result.error };
      data.endsAt = result.value;
    }
  }

  if (!Object.keys(data).length) return { error: "Update at least one event detail." };
  if (data.startsAt && data.endsAt && data.endsAt <= data.startsAt) return { error: "The end time must be after the start time." };
  return { data };
}
