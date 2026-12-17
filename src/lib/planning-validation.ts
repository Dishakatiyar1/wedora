import { ExpenseCategory, ExpensePaymentStatus, TaskPriority, TaskStatus } from "@/generated/prisma/client";

type RecordBody = Record<string, unknown>;
const objectBody = (value: unknown): RecordBody | null => value && typeof value === "object" && !Array.isArray(value) ? value as RecordBody : null;
const categories = new Set(Object.values(ExpenseCategory));
const paymentStatuses = new Set(Object.values(ExpensePaymentStatus));
const taskStatuses = new Set(Object.values(TaskStatus));
const priorities = new Set(Object.values(TaskPriority));

export function parseMoney(value: unknown, field: string, optional = true): { value?: string | null; error?: string } {
  if (value === null || value === "") return optional ? { value: null } : { error: `${field} is required.` };
  if (value === undefined) return optional ? {} : { error: `${field} is required.` };
  const raw = typeof value === "number" && Number.isFinite(value) ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(raw)) return { error: `${field} must be a non-negative amount with up to two decimal places.` };
  return { value: raw };
}

function parseDate(value: unknown, field: string): { value?: Date | null; error?: string } {
  if (value === null || value === "") return { value: null };
  if (value === undefined) return {};
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return { error: `${field} must be a valid date.` };
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return { error: `${field} must be a valid date.` };
  return { value: parsed };
}

export function parseExpenseWrite(value: unknown, partial = false) {
  const body = objectBody(value);
  if (!body) return { error: "Expense details are required." } as const;
  const data: RecordBody = {};
  const title = typeof body.title === "string" ? body.title.trim().replace(/\s+/g, " ") : "";
  if (!partial || body.title !== undefined) {
    if (!title || title.length > 140) return { error: "Enter an expense name up to 140 characters." } as const;
    data.title = title;
  }
  if (!partial || body.category !== undefined) {
    if (typeof body.category !== "string" || !categories.has(body.category as ExpenseCategory)) return { error: "Choose a valid expense category." } as const;
    data.category = body.category;
  }
  for (const key of ["description", "notes"] as const) {
    if (body[key] !== undefined) {
      const text = typeof body[key] === "string" ? body[key].trim() : "";
      if (text.length > (key === "description" ? 1000 : 2000)) return { error: `${key === "description" ? "Description" : "Notes"} is too long.` } as const;
      data[key] = text || null;
    } else if (!partial) data[key] = null;
  }
  for (const key of ["estimatedAmount", "actualAmount", "amountPaid"] as const) {
    if (body[key] !== undefined || !partial) {
      const result = parseMoney(body[key], key === "estimatedAmount" ? "Estimated amount" : key === "actualAmount" ? "Actual amount" : "Amount paid", key !== "amountPaid");
      if (result.error) return { error: result.error } as const;
      data[key] = result.value ?? (key === "amountPaid" ? "0" : null);
    }
  }
  if (!partial || body.paymentStatus !== undefined) {
    if (typeof body.paymentStatus !== "string" || !paymentStatuses.has(body.paymentStatus as ExpensePaymentStatus)) return { error: "Choose a valid payment status." } as const;
    data.paymentStatus = body.paymentStatus;
  }
  if (body.paymentDate !== undefined || !partial) {
    const result = parseDate(body.paymentDate, "Payment date");
    if (result.error) return { error: result.error } as const;
    data.paymentDate = result.value ?? null;
  }

  const paymentStatus = (data.paymentStatus ?? body.paymentStatus) as ExpensePaymentStatus | undefined;
  const actualAmount = data.actualAmount !== undefined ? data.actualAmount : body.actualAmount;
  const amountPaid = data.amountPaid !== undefined ? String(data.amountPaid) : body.amountPaid !== undefined ? String(body.amountPaid) : "0";
  if (paymentStatus === ExpensePaymentStatus.PAID && (!actualAmount || Number(amountPaid) !== Number(actualAmount))) return { error: "For a paid expense, enter an actual amount and set amount paid to the same amount." } as const;
  if (paymentStatus === ExpensePaymentStatus.PARTIALLY_PAID && (!(Number(amountPaid) > 0) || !actualAmount || Number(amountPaid) >= Number(actualAmount))) return { error: "A partial payment must be greater than zero and less than the actual amount." } as const;
  if (paymentStatus === ExpensePaymentStatus.PENDING && Number(amountPaid) !== 0) return { error: "A pending expense cannot have an amount paid." } as const;
  if (actualAmount && Number(amountPaid) > Number(actualAmount)) return { error: "Amount paid cannot exceed the actual amount." } as const;
  return { data } as const;
}

export function parseTaskWrite(value: unknown, partial = false) {
  const body = objectBody(value);
  if (!body) return { error: "Task details are required." } as const;
  const data: RecordBody = {};
  if (!partial || body.title !== undefined) {
    const title = typeof body.title === "string" ? body.title.trim().replace(/\s+/g, " ") : "";
    if (!title || title.length > 160) return { error: "Enter a task name up to 160 characters." } as const;
    data.title = title;
  }
  if (body.description !== undefined || !partial) {
    const description = typeof body.description === "string" ? body.description.trim() : "";
    if (description.length > 2000) return { error: "Task description must be 2,000 characters or fewer." } as const;
    data.description = description || null;
  }
  if (!partial || body.status !== undefined) {
    if (typeof body.status !== "string" || !taskStatuses.has(body.status as TaskStatus)) return { error: "Choose a valid task status." } as const;
    data.status = body.status;
  }
  if (!partial || body.priority !== undefined) {
    if (typeof body.priority !== "string" || !priorities.has(body.priority as TaskPriority)) return { error: "Choose a valid task priority." } as const;
    data.priority = body.priority;
  }
  if (body.dueDate !== undefined || !partial) {
    const result = parseDate(body.dueDate, "Due date");
    if (result.error) return { error: result.error } as const;
    data.dueDate = result.value ?? null;
  }
  if (body.assignedMembershipId !== undefined || !partial) {
    if (body.assignedMembershipId !== undefined && body.assignedMembershipId !== null && body.assignedMembershipId !== "" && typeof body.assignedMembershipId !== "string") return { error: "Choose a wedding team member or leave the task unassigned." } as const;
    data.assignedMembershipId = typeof body.assignedMembershipId === "string" && body.assignedMembershipId ? body.assignedMembershipId : null;
  }
  return { data } as const;
}
