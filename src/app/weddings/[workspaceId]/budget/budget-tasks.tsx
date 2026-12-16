"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import styles from "./budget-tasks.module.css";

type ExpenseCategory = "VENUE" | "CATERING" | "DECORATION" | "PHOTOGRAPHY" | "CLOTHING" | "JEWELLERY" | "MAKEUP" | "ENTERTAINMENT" | "MISCELLANEOUS";
type ExpensePaymentStatus = "PENDING" | "PARTIALLY_PAID" | "PAID";
type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";
type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
const ExpenseCategory = { VENUE: "VENUE", CATERING: "CATERING", DECORATION: "DECORATION", PHOTOGRAPHY: "PHOTOGRAPHY", CLOTHING: "CLOTHING", JEWELLERY: "JEWELLERY", MAKEUP: "MAKEUP", ENTERTAINMENT: "ENTERTAINMENT", MISCELLANEOUS: "MISCELLANEOUS" } as const;
const ExpensePaymentStatus = { PENDING: "PENDING", PARTIALLY_PAID: "PARTIALLY_PAID", PAID: "PAID" } as const;
const TaskStatus = { PENDING: "PENDING", IN_PROGRESS: "IN_PROGRESS", COMPLETED: "COMPLETED" } as const;
const TaskPriority = { LOW: "LOW", MEDIUM: "MEDIUM", HIGH: "HIGH" } as const;

type Expense = { id: string; title: string; category: ExpenseCategory; description: string | null; estimatedAmount: string | null; actualAmount: string | null; amountPaid: string; paymentStatus: ExpensePaymentStatus; paymentDate: string | null; notes: string | null; workspaceVendor?: { id: string; name: string } | null; };
type Member = { id: string; role: "ADMIN" | "MANAGER"; user: { name: string; email: string } };
type Task = { id: string; title: string; description: string | null; status: TaskStatus; priority: TaskPriority; dueDate: string | null; assignedMembershipId: string | null; assignedTo: Member | null; };
type Summary = { currency: string; budgetLimit: string | null; estimatedTotal: string; actualTotal: string; amountPaid: string; remainingBudget: string | null; unpaidTotal: string; expenseCount: number; categories: { category: ExpenseCategory; count: number; estimatedAmount: string; actualAmount: string; amountPaid: string }[]; taskCounts: Record<TaskStatus, number> };
type ExpenseForm = { title: string; category: ExpenseCategory; description: string; estimatedAmount: string; actualAmount: string; amountPaid: string; paymentStatus: ExpensePaymentStatus; paymentDate: string; notes: string };
type TaskForm = { title: string; description: string; status: TaskStatus; priority: TaskPriority; dueDate: string; assignedMembershipId: string };
type Dialog = { kind: "budget" } | { kind: "expense"; value?: Expense } | { kind: "task"; value?: Task } | null;

const expenseCategories: { value: ExpenseCategory; label: string }[] = [
  { value: ExpenseCategory.VENUE, label: "Venue" }, { value: ExpenseCategory.CATERING, label: "Catering" }, { value: ExpenseCategory.DECORATION, label: "Decoration" }, { value: ExpenseCategory.PHOTOGRAPHY, label: "Photography" }, { value: ExpenseCategory.CLOTHING, label: "Clothing" }, { value: ExpenseCategory.JEWELLERY, label: "Jewellery" }, { value: ExpenseCategory.MAKEUP, label: "Makeup" }, { value: ExpenseCategory.ENTERTAINMENT, label: "Entertainment" }, { value: ExpenseCategory.MISCELLANEOUS, label: "Miscellaneous" },
];
const expenseLabels = Object.fromEntries(expenseCategories.map((item) => [item.value, item.label])) as Record<ExpenseCategory, string>;
const emptyExpense: ExpenseForm = { title: "", category: ExpenseCategory.MISCELLANEOUS, description: "", estimatedAmount: "", actualAmount: "", amountPaid: "0", paymentStatus: ExpensePaymentStatus.PENDING, paymentDate: "", notes: "" };
const emptyTask: TaskForm = { title: "", description: "", status: TaskStatus.PENDING, priority: TaskPriority.MEDIUM, dueDate: "", assignedMembershipId: "" };
const dateValue = (value: string | null) => value ? new Date(value).toISOString().slice(0, 10) : "";

async function readJson(response: Response) {
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error?.message || "We couldn't save your changes. Please try again.");
  return result;
}

export default function BudgetTasks({ workspaceId, currency, timeZone }: { workspaceId: string; currency: string; timeZone: string }) {
  const root = `/api/v1/workspaces/${encodeURIComponent(workspaceId)}`;
  const [tab, setTab] = useState<"overview" | "expenses" | "tasks">("overview");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [toast, setToast] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState("");
  const [budgetDraft, setBudgetDraft] = useState("");
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>(emptyExpense);
  const [taskForm, setTaskForm] = useState<TaskForm>(emptyTask);
  const [expenseQuery, setExpenseQuery] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("all");
  const [expensePayment, setExpensePayment] = useState("all");
  const [taskQuery, setTaskQuery] = useState("");
  const [taskStatus, setTaskStatus] = useState("all");
  const [taskAssignee, setTaskAssignee] = useState("all");
  const [taskDue, setTaskDue] = useState("all");

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [budgetResponse, summaryResponse, expenseResponse, taskResponse] = await Promise.all([
        fetch(`${root}/budget`, { cache: "no-store" }), fetch(`${root}/budget-summary`, { cache: "no-store" }), fetch(`${root}/expenses`, { cache: "no-store" }), fetch(`${root}/tasks`, { cache: "no-store" }),
      ]);
      const [budgetResult, summaryResult, expenseResult, taskResult] = await Promise.all([readJson(budgetResponse), readJson(summaryResponse), readJson(expenseResponse), readJson(taskResponse)]);
      setBudgetDraft(budgetResult.data.budgetLimit ?? "");
      setSummary(summaryResult.data);
      setExpenses(expenseResult.data);
      setTasks(taskResult.data);
      setMembers(taskResult.meta.members);
    } catch (error) { setLoadError(error instanceof Error ? error.message : "We couldn't load your planning data."); }
    finally { setLoading(false); }
  }, [root]);

  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3500); return () => window.clearTimeout(timer); }, [toast]);

  const todayParts = Object.fromEntries(new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((part) => [part.type, part.value]));
  const todayKey = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
  const nextWeekKey = new Date(Date.parse(`${todayKey}T00:00:00.000Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  const isOverdue = (task: Task) => task.status !== TaskStatus.COMPLETED && !!task.dueDate && dateValue(task.dueDate) < todayKey;

  const visibleExpenses = useMemo(() => expenses.filter((item) => (!expenseQuery || `${item.title} ${item.description || ""}`.toLocaleLowerCase().includes(expenseQuery.toLocaleLowerCase())) && (expenseCategory === "all" || item.category === expenseCategory) && (expensePayment === "all" || item.paymentStatus === expensePayment)), [expenses, expenseQuery, expenseCategory, expensePayment]);
  const visibleTasks = useMemo(() => tasks.filter((item) => {
    const dueKey = dateValue(item.dueDate);
    const matchesDue = taskDue === "all" || (taskDue === "overdue" ? item.status !== TaskStatus.COMPLETED && !!dueKey && dueKey < todayKey : taskDue === "upcoming" ? item.status !== TaskStatus.COMPLETED && !!dueKey && dueKey >= todayKey && dueKey <= nextWeekKey : taskDue === "no_date" ? !item.dueDate : true);
    return (!taskQuery || `${item.title} ${item.description || ""}`.toLocaleLowerCase().includes(taskQuery.toLocaleLowerCase())) && (taskStatus === "all" || item.status === taskStatus) && (taskAssignee === "all" || (taskAssignee === "unassigned" ? !item.assignedMembershipId : item.assignedMembershipId === taskAssignee)) && matchesDue;
  }), [tasks, taskQuery, taskStatus, taskAssignee, taskDue, todayKey, nextWeekKey]);
  const fmt = useCallback((value: string | null | undefined, fraction = 0) => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: fraction, minimumFractionDigits: fraction }).format(Number(value || 0)), [currency]);

  function openExpense(value?: Expense) {
    setActionError("");
    setExpenseForm(value ? { title: value.title, category: value.category, description: value.description || "", estimatedAmount: value.estimatedAmount || "", actualAmount: value.actualAmount || "", amountPaid: value.amountPaid || "0", paymentStatus: value.paymentStatus, paymentDate: dateValue(value.paymentDate), notes: value.notes || "" } : emptyExpense);
    setDialog({ kind: "expense", value });
  }

  function openTask(value?: Task) {
    setActionError("");
    setTaskForm(value ? { title: value.title, description: value.description || "", status: value.status, priority: value.priority, dueDate: dateValue(value.dueDate), assignedMembershipId: value.assignedMembershipId || "" } : emptyTask);
    setDialog({ kind: "task", value });
  }

  function openBudget() { setBudgetDraft(summary?.budgetLimit || ""); setActionError(""); setDialog({ kind: "budget" }); }

  async function saveBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setActionError("");
    try {
      const response = await fetch(`${root}/budget`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ budgetLimit: budgetDraft.trim() || null }) });
      await readJson(response); await load(); setDialog(null); setToast("Wedding budget saved.");
    } catch (error) { setActionError(error instanceof Error ? error.message : "We couldn't save your budget."); }
    finally { setSaving(false); }
  }

  async function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setActionError("");
    const editing = dialog?.kind === "expense" ? dialog.value : undefined;
    const body = { ...expenseForm, estimatedAmount: expenseForm.estimatedAmount || null, actualAmount: expenseForm.actualAmount || null, amountPaid: expenseForm.amountPaid || "0", paymentDate: expenseForm.paymentDate || null, description: expenseForm.description || null, notes: expenseForm.notes || null };
    try {
      const response = await fetch(editing ? `${root}/expenses/${encodeURIComponent(editing.id)}` : `${root}/expenses`, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      await readJson(response); await load(); setDialog(null); setToast(editing ? "Expense updated." : "Expense added.");
    } catch (error) { setActionError(error instanceof Error ? error.message : "We couldn't save this expense."); }
    finally { setSaving(false); }
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setActionError("");
    const editing = dialog?.kind === "task" ? dialog.value : undefined;
    const body = { ...taskForm, dueDate: taskForm.dueDate || null, assignedMembershipId: taskForm.assignedMembershipId || null, description: taskForm.description || null };
    try {
      const response = await fetch(editing ? `${root}/tasks/${encodeURIComponent(editing.id)}` : `${root}/tasks`, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      await readJson(response); await load(); setDialog(null); setToast(editing ? "Task updated." : "Task added.");
    } catch (error) { setActionError(error instanceof Error ? error.message : "We couldn't save this task."); }
    finally { setSaving(false); }
  }

  async function toggleTask(task: Task) {
    const nextStatus = task.status === TaskStatus.COMPLETED ? TaskStatus.PENDING : TaskStatus.COMPLETED;
    try {
      const response = await fetch(`${root}/tasks/${encodeURIComponent(task.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: task.title, description: task.description, status: nextStatus, priority: task.priority, dueDate: dateValue(task.dueDate) || null, assignedMembershipId: task.assignedMembershipId }) });
      await readJson(response); await load(); setToast(nextStatus === TaskStatus.COMPLETED ? "Task completed." : "Task reopened.");
    } catch (error) { setToast(error instanceof Error ? error.message : "We couldn't update this task."); }
  }

  async function archiveItem(kind: "expense" | "task", id: string, label: string) {
    if (!window.confirm(`Archive “${label}”? You can no longer edit it in this list.`)) return;
    setArchiving(id);
    try {
      const response = await fetch(`${root}/${kind === "expense" ? "expenses" : "tasks"}/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (response.status !== 204) await readJson(response);
      await load(); setToast(kind === "expense" ? "Expense archived." : "Task archived.");
    } catch (error) { setToast(error instanceof Error ? error.message : "We couldn't archive this item."); }
    finally { setArchiving(""); }
  }

  const overdueTasks = tasks.filter(isOverdue).length;
  const openTasks = tasks.filter((task) => task.status !== TaskStatus.COMPLETED).length;
  const completionRate = tasks.length ? Math.round((summary?.taskCounts.COMPLETED || 0) / tasks.length * 100) : 0;

  return <section className={styles.page} aria-labelledby="planning-title">
    <div className={styles.pageHeader}><div><p className={styles.eyebrow}>PLAN WITH CLARITY</p><h1 id="planning-title">Budget & tasks</h1><p className={styles.subtitle}>Keep wedding spending and shared to-dos in one calm place.</p></div><div className={styles.headerActions}><button type="button" className={styles.secondaryButton} onClick={openBudget}>Set budget</button><button type="button" className={styles.primaryButton} onClick={() => tab === "tasks" ? openTask() : openExpense()}><span aria-hidden="true">＋</span> {tab === "tasks" ? "Add task" : "Add expense"}</button></div></div>
    <div className={styles.tabs} role="tablist" aria-label="Budget and tasks sections">
      {(["overview", "expenses", "tasks"] as const).map((item) => <button key={item} id={`tab-${item}`} role="tab" aria-selected={tab === item} aria-controls={`panel-${item}`} className={tab === item ? styles.tabActive : ""} onClick={() => setTab(item)}>{item === "overview" ? "Overview" : item === "expenses" ? `Expenses${expenses.length ? ` · ${expenses.length}` : ""}` : `Tasks${openTasks ? ` · ${openTasks}` : ""}`}</button>)}
    </div>
    {toast && <p className={styles.toast} role="status" aria-live="polite">{toast}</p>}
    {loadError ? <div className={styles.stateBox} role="alert"><strong>Your planning details couldn’t load</strong><span>{loadError}</span><button type="button" className={styles.secondaryButton} onClick={() => { setLoading(true); void load(); }}>Try again</button></div> : loading ? <div className={styles.stateBox} role="status" aria-live="polite"><strong>Loading your wedding budget and tasks…</strong><span>Gathering totals and your team’s open work.</span></div> : !summary ? null : <>
      {tab === "overview" && <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className={styles.overview}>
        <section className={styles.summaryGrid} aria-label="Wedding budget summary">
          <article className={`${styles.metricCard} ${styles.metricBudget}`}><div><span className={styles.metricLabel}>Budget limit</span><button className={styles.inlineEdit} type="button" onClick={openBudget}>Edit</button></div><strong>{summary.budgetLimit ? fmt(summary.budgetLimit) : "Not set"}</strong><small>{summary.budgetLimit ? "Set for this wedding" : "Add a target to track spending"}</small></article>
          <article className={styles.metricCard}><span className={styles.metricLabel}>Estimated costs</span><strong>{fmt(summary.estimatedTotal)}</strong><small>{summary.expenseCount} {summary.expenseCount === 1 ? "expense" : "expenses"} recorded</small></article>
          <article className={styles.metricCard}><span className={styles.metricLabel}>Actual spending</span><strong>{fmt(summary.actualTotal)}</strong><small>{fmt(summary.amountPaid)} paid so far</small></article>
          <article className={styles.metricCard}><span className={styles.metricLabel}>Still to pay</span><strong>{fmt(summary.unpaidTotal)}</strong><small>{summary.budgetLimit ? `${fmt(summary.remainingBudget)} remaining in budget` : "Set a budget to see what remains"}</small></article>
        </section>
        <div className={styles.overviewGrid}>
          <article className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.panelEyebrow}>SPENDING PLAN</p><h2>By category</h2></div><button className={styles.textAction} type="button" onClick={() => setTab("expenses")}>All expenses <span aria-hidden="true">→</span></button></div>
            {summary.categories.length ? <div className={styles.categoryList}>{summary.categories.map((item) => { const max = Math.max(Number(summary.budgetLimit || 0), ...summary.categories.map((row) => Number(row.actualAmount)), 1); const amount = Number(item.actualAmount); return <div className={styles.categoryRow} key={item.category}><div><span>{expenseLabels[item.category]}</span><strong>{fmt(item.actualAmount)}</strong></div><div className={styles.barTrack}><span style={{ width: `${Math.min(100, amount / max * 100)}%` }} /></div><small>{item.count} {item.count === 1 ? "item" : "items"} · {fmt(item.estimatedAmount)} estimated</small></div>; })}</div> : <div className={styles.inlineEmpty}><span className={styles.emptyMark}>₹</span><strong>No expenses yet</strong><span>Add an expense to see how your budget is shaping up.</span><button type="button" className={styles.textAction} onClick={() => openExpense()}>Add first expense →</button></div>}
          </article>
          <article className={styles.panel}><div className={styles.panelHeading}><div><p className={styles.panelEyebrow}>SHARED CHECKLIST</p><h2>Task progress</h2></div><button className={styles.textAction} type="button" onClick={() => setTab("tasks")}>Open tasks <span aria-hidden="true">→</span></button></div>
            <div className={styles.taskProgress}><div className={styles.progressRing} style={{ "--progress": `${completionRate}%` } as React.CSSProperties}><span>{completionRate}%</span></div><div><strong>{summary.taskCounts.COMPLETED} of {tasks.length} done</strong><small>{openTasks} open · {overdueTasks} overdue</small></div></div>
            <div className={styles.taskStats}><span><i className={styles.dotPending} /> To do <strong>{summary.taskCounts.PENDING}</strong></span><span><i className={styles.dotDoing} /> In progress <strong>{summary.taskCounts.IN_PROGRESS}</strong></span><span><i className={styles.dotDone} /> Completed <strong>{summary.taskCounts.COMPLETED}</strong></span></div>
            {tasks.length === 0 ? <div className={styles.inlineEmpty}><strong>No tasks yet</strong><span>Share the planning with your wedding team.</span><button type="button" className={styles.textAction} onClick={() => openTask()}>Create a task →</button></div> : <button type="button" className={styles.secondaryButton} onClick={() => { setTab("tasks"); setTaskStatus("PENDING"); }}>View open tasks</button>}
          </article>
        </div>
        <div className={styles.bottomActions}><span><strong>{summary.currency}</strong> · Amounts use your wedding currency. Only active expenses count toward totals.</span><button type="button" className={styles.textAction} onClick={() => openTask()}>＋ Add a team task</button></div>
      </div>}

      {tab === "expenses" && <div id="panel-expenses" role="tabpanel" aria-labelledby="tab-expenses" className={styles.listPanel}>
        <div className={styles.listSummary}><div><p className={styles.panelEyebrow}>WEDDING SPENDING</p><h2>{expenses.length} {expenses.length === 1 ? "expense" : "expenses"}</h2></div><div className={styles.listTotals}><span>Estimated <strong>{fmt(summary.estimatedTotal)}</strong></span><span>Actual <strong>{fmt(summary.actualTotal)}</strong></span><span>Unpaid <strong>{fmt(summary.unpaidTotal)}</strong></span></div></div>
        <div className={styles.filters}><label className={styles.searchBox}><span aria-hidden="true">⌕</span><input type="search" value={expenseQuery} onChange={(event) => setExpenseQuery(event.target.value)} placeholder="Search expenses" aria-label="Search expenses" /></label><label className={styles.filterLabel}>Category<select value={expenseCategory} onChange={(event) => setExpenseCategory(event.target.value)}><option value="all">All categories</option>{expenseCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className={styles.filterLabel}>Payment<select value={expensePayment} onChange={(event) => setExpensePayment(event.target.value)}><option value="all">All statuses</option><option value="PENDING">Pending</option><option value="PARTIALLY_PAID">Partially paid</option><option value="PAID">Paid</option></select></label></div>
        {visibleExpenses.length ? <div className={styles.expenseList}>{visibleExpenses.map((expense) => <article className={styles.expenseRow} key={expense.id}><div className={styles.expenseGlyph} aria-hidden="true">₹</div><div className={styles.expenseMain}><div className={styles.expenseTitle}><h3>{expense.title}</h3><span className={`${styles.paymentPill} ${styles[`payment_${expense.paymentStatus}`]}`}>{expense.paymentStatus === "PARTIALLY_PAID" ? "Partially paid" : expense.paymentStatus === "PAID" ? "Paid" : "Pending"}</span></div><p>{expenseLabels[expense.category]}{expense.workspaceVendor ? ` · ${expense.workspaceVendor.name}` : ""}{expense.description ? ` · ${expense.description}` : ""}</p><small>Estimated {fmt(expense.estimatedAmount, 2)} · Paid {fmt(expense.amountPaid, 2)}{expense.paymentDate ? ` · ${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(expense.paymentDate))}` : ""}</small></div><div className={styles.expenseAmounts}><strong>{fmt(expense.actualAmount, 2)}</strong><small>actual</small></div><div className={styles.rowActions}><button type="button" onClick={() => openExpense(expense)}>Edit</button><button type="button" disabled={archiving === expense.id} onClick={() => void archiveItem("expense", expense.id, expense.title)}>{archiving === expense.id ? "Archiving…" : "Archive"}</button></div></article>)}</div> : <div className={styles.listEmpty}><span className={styles.emptyMark}>₹</span><h3>{expenses.length ? "No expenses match your filters" : "Start with your first expense"}</h3><p>{expenses.length ? "Adjust your search or category and payment filters." : "Add the venue, catering, outfits, or any other wedding cost. Estimates and payments stay together."}</p>{expenses.length ? <button type="button" className={styles.textAction} onClick={() => { setExpenseQuery(""); setExpenseCategory("all"); setExpensePayment("all"); }}>Clear filters</button> : <button type="button" className={styles.primaryButton} onClick={() => openExpense()}>＋ Add an expense</button>}</div>}
      </div>}

      {tab === "tasks" && <div id="panel-tasks" role="tabpanel" aria-labelledby="tab-tasks" className={styles.listPanel}>
        <div className={styles.listSummary}><div><p className={styles.panelEyebrow}>PLAN TOGETHER</p><h2>Wedding checklist</h2><p className={styles.listDescription}>{openTasks} open · {summary.taskCounts.COMPLETED} completed{overdueTasks ? ` · ${overdueTasks} overdue` : ""}</p></div><button type="button" className={styles.primaryButton} onClick={() => openTask()}>＋ Add task</button></div>
        <div className={styles.filters}><label className={styles.searchBox}><span aria-hidden="true">⌕</span><input type="search" value={taskQuery} onChange={(event) => setTaskQuery(event.target.value)} placeholder="Search tasks" aria-label="Search tasks" /></label><label className={styles.filterLabel}>Status<select value={taskStatus} onChange={(event) => setTaskStatus(event.target.value)}><option value="all">All statuses</option><option value="PENDING">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></label><label className={styles.filterLabel}>Assigned to<select value={taskAssignee} onChange={(event) => setTaskAssignee(event.target.value)}><option value="all">Everyone</option><option value="unassigned">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.user.name || member.user.email}</option>)}</select></label><label className={styles.filterLabel}>Due<select value={taskDue} onChange={(event) => setTaskDue(event.target.value)}><option value="all">Any date</option><option value="overdue">Overdue</option><option value="upcoming">Next 7 days</option><option value="no_date">No due date</option></select></label></div>
        {visibleTasks.length ? <div className={styles.taskList}>{visibleTasks.map((task) => { const overdue = isOverdue(task); return <article className={`${styles.taskRow} ${task.status === "COMPLETED" ? styles.taskComplete : ""}`} key={task.id}><button type="button" className={`${styles.checkTask} ${task.status === "COMPLETED" ? styles.checked : ""}`} aria-label={task.status === "COMPLETED" ? `Reopen ${task.title}` : `Complete ${task.title}`} onClick={() => void toggleTask(task)}>{task.status === "COMPLETED" ? "✓" : ""}</button><div className={styles.taskMain}><div className={styles.taskTitle}><h3>{task.title}</h3><span className={`${styles.priority} ${styles[`priority_${task.priority}`]}`}>{task.priority.toLowerCase()}</span><span className={`${styles.taskStatus} ${styles[`status_${task.status}`]}`}>{task.status === "IN_PROGRESS" ? "In progress" : task.status === "COMPLETED" ? "Completed" : "To do"}</span></div>{task.description && <p>{task.description}</p>}<div className={styles.taskMeta}><span>{task.assignedTo ? `Assigned to ${task.assignedTo.user.name || task.assignedTo.user.email}` : "Unassigned"}</span>{task.dueDate && <span className={overdue ? styles.overdue : ""}>{overdue ? "Overdue · " : "Due "}{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(task.dueDate))}</span>}</div></div><div className={styles.rowActions}><button type="button" onClick={() => openTask(task)}>Edit</button><button type="button" disabled={archiving === task.id} onClick={() => void archiveItem("task", task.id, task.title)}>{archiving === task.id ? "Archiving…" : "Archive"}</button></div></article>; })}</div> : <div className={styles.listEmpty}><span className={styles.emptyMark}>✓</span><h3>{tasks.length ? "No tasks match these filters" : "Nothing on the checklist yet"}</h3><p>{tasks.length ? "Choose a different status or teammate, or clear your search." : "Add a task and choose who will take this on. Your whole wedding team can stay in sync."}</p>{tasks.length ? <button type="button" className={styles.textAction} onClick={() => { setTaskQuery(""); setTaskStatus("all"); setTaskAssignee("all"); setTaskDue("all"); }}>Clear filters</button> : <button type="button" className={styles.primaryButton} onClick={() => openTask()}>＋ Create the first task</button>}</div>}
      </div>}
    </>}

    {dialog && <div className={styles.modalBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialog(null); }}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="form-title">
      <header className={styles.modalHeader}><div><p className={styles.panelEyebrow}>{dialog.kind === "expense" ? "WEDDING SPENDING" : dialog.kind === "task" ? "SHARED PLANNING" : "YOUR WEDDING TARGET"}</p><h2 id="form-title">{dialog.kind === "expense" ? dialog.value ? "Edit expense" : "Add expense" : dialog.kind === "task" ? dialog.value ? "Edit task" : "Add task" : "Set your budget"}</h2><p>{dialog.kind === "expense" ? "Keep estimate, final cost, and payment status together." : dialog.kind === "task" ? "Decide what needs doing and who will take the lead." : "You can adjust this target as your plans take shape."}</p></div><button type="button" className={styles.closeButton} aria-label="Close" onClick={() => setDialog(null)} disabled={saving}>×</button></header>
      {dialog.kind === "budget" ? <form className={styles.form} onSubmit={saveBudget}><label>Wedding budget <span>{currency}</span><input autoFocus type="number" min="0" step="0.01" max="999999999999.99" value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} placeholder="e.g. 1200000" /><small>Leave blank to remove the budget target. This will not remove any expense records.</small></label>{actionError && <p className={styles.formError} role="alert">{actionError}</p>}<footer className={styles.formActions}><button type="button" className={styles.secondaryButton} onClick={() => setDialog(null)} disabled={saving}>Cancel</button><button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? "Saving…" : "Save budget"}</button></footer></form> : dialog.kind === "expense" ? <form className={styles.form} onSubmit={saveExpense}>
        <label>Expense name <span>*</span><input autoFocus required maxLength={140} value={expenseForm.title} onChange={(event) => setExpenseForm({ ...expenseForm, title: event.target.value })} placeholder="e.g. Garden venue" /></label><div className={styles.formGrid}><label>Category<select value={expenseForm.category} onChange={(event) => setExpenseForm({ ...expenseForm, category: event.target.value as ExpenseCategory })}>{expenseCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>Payment status<select value={expenseForm.paymentStatus} onChange={(event) => setExpenseForm({ ...expenseForm, paymentStatus: event.target.value as ExpensePaymentStatus, amountPaid: event.target.value === "PAID" ? expenseForm.actualAmount : event.target.value === "PENDING" ? "0" : expenseForm.amountPaid })}><option value="PENDING">Pending</option><option value="PARTIALLY_PAID">Partially paid</option><option value="PAID">Paid</option></select></label></div>
        <div className={styles.formGrid}><label>Estimated amount <span>{currency}</span><input type="number" min="0" step="0.01" value={expenseForm.estimatedAmount} onChange={(event) => setExpenseForm({ ...expenseForm, estimatedAmount: event.target.value })} placeholder="Optional" /></label><label>Actual amount <span>{currency}</span><input type="number" min="0" step="0.01" value={expenseForm.actualAmount} onChange={(event) => setExpenseForm({ ...expenseForm, actualAmount: event.target.value, amountPaid: expenseForm.paymentStatus === "PAID" ? event.target.value : expenseForm.amountPaid })} placeholder="Optional" /></label></div>
        <div className={styles.formGrid}><label>Amount paid <span>{currency}</span><input type="number" min="0" step="0.01" value={expenseForm.amountPaid} onChange={(event) => setExpenseForm({ ...expenseForm, amountPaid: event.target.value })} disabled={expenseForm.paymentStatus === "PAID" || expenseForm.paymentStatus === "PENDING"} /><small>Must be below actual cost for a partial payment.</small></label><label>Payment date<input type="date" value={expenseForm.paymentDate} onChange={(event) => setExpenseForm({ ...expenseForm, paymentDate: event.target.value })} /></label></div>
        <label>Description <small>(optional)</small><textarea rows={2} maxLength={1000} value={expenseForm.description} onChange={(event) => setExpenseForm({ ...expenseForm, description: event.target.value })} placeholder="Vendor, package, or what this covers" /></label><label>Notes <small>(optional)</small><textarea rows={2} maxLength={2000} value={expenseForm.notes} onChange={(event) => setExpenseForm({ ...expenseForm, notes: event.target.value })} placeholder="Payment reference or details to remember" /></label>
        {actionError && <p className={styles.formError} role="alert">{actionError}</p>}<footer className={styles.formActions}><button type="button" className={styles.secondaryButton} onClick={() => setDialog(null)} disabled={saving}>Cancel</button><button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? "Saving…" : dialog.value ? "Save changes" : "Add expense"}</button></footer>
      </form> : <form className={styles.form} onSubmit={saveTask}>
        <label>Task name <span>*</span><input autoFocus required maxLength={160} value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} placeholder="e.g. Confirm the caterer menu" /></label><label>Details <small>(optional)</small><textarea rows={2} maxLength={2000} value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} placeholder="Add context for the person taking this on." /></label>
        <div className={styles.formGrid}><label>Assigned to<select value={taskForm.assignedMembershipId} onChange={(event) => setTaskForm({ ...taskForm, assignedMembershipId: event.target.value })}><option value="">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.user.name || member.user.email} · {member.role === "ADMIN" ? "Admin" : "Manager"}</option>)}</select></label><label>Due date<input type="date" value={taskForm.dueDate} onChange={(event) => setTaskForm({ ...taskForm, dueDate: event.target.value })} /></label></div>
        <div className={styles.formGrid}><label>Priority<select value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value as TaskPriority })}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label><label>Status<select value={taskForm.status} onChange={(event) => setTaskForm({ ...taskForm, status: event.target.value as TaskStatus })}><option value="PENDING">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></label></div>
        {actionError && <p className={styles.formError} role="alert">{actionError}</p>}<footer className={styles.formActions}><button type="button" className={styles.secondaryButton} onClick={() => setDialog(null)} disabled={saving}>Cancel</button><button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? "Saving…" : dialog.value ? "Save changes" : "Create task"}</button></footer>
      </form>}
    </section></div>}
  </section>;
}
