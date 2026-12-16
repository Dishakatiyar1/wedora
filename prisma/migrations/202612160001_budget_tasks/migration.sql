CREATE TYPE "ExpenseCategory" AS ENUM ('VENUE', 'CATERING', 'DECORATION', 'PHOTOGRAPHY', 'CLOTHING', 'JEWELLERY', 'MAKEUP', 'ENTERTAINMENT', 'MISCELLANEOUS');
CREATE TYPE "ExpensePaymentStatus" AS ENUM ('PENDING', 'PARTIALLY_PAID', 'PAID');
CREATE TYPE "TaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED');
CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

ALTER TABLE "WeddingWorkspace" ADD COLUMN "budgetLimit" DECIMAL(14,2);

CREATE TABLE "Expense" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "ExpenseCategory" NOT NULL DEFAULT 'MISCELLANEOUS',
    "description" TEXT,
    "estimatedAmount" DECIMAL(14,2),
    "actualAmount" DECIMAL(14,2),
    "amountPaid" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "paymentStatus" "ExpensePaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentDate" TIMESTAMP(3),
    "notes" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Expense_amounts_nonnegative_check" CHECK (
      ("estimatedAmount" IS NULL OR "estimatedAmount" >= 0) AND
      ("actualAmount" IS NULL OR "actualAmount" >= 0) AND
      "amountPaid" >= 0
    ),
    CONSTRAINT "Expense_payment_consistency_check" CHECK (
      ("paymentStatus" = 'PENDING' AND "amountPaid" = 0) OR
      ("paymentStatus" = 'PARTIALLY_PAID' AND "actualAmount" IS NOT NULL AND "amountPaid" > 0 AND "amountPaid" < "actualAmount") OR
      ("paymentStatus" = 'PAID' AND "actualAmount" IS NOT NULL AND "amountPaid" = "actualAmount")
    )
);

CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'PENDING',
    "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "dueDate" TIMESTAMP(3),
    "assignedMembershipId" TEXT,
    "createdById" TEXT NOT NULL,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Expense_workspaceId_archivedAt_createdAt_idx" ON "Expense"("workspaceId", "archivedAt", "createdAt");
CREATE INDEX "Expense_workspaceId_category_paymentStatus_idx" ON "Expense"("workspaceId", "category", "paymentStatus");
CREATE INDEX "Task_workspaceId_archivedAt_status_dueDate_idx" ON "Task"("workspaceId", "archivedAt", "status", "dueDate");
CREATE INDEX "Task_assignedMembershipId_status_dueDate_idx" ON "Task"("assignedMembershipId", "status", "dueDate");
CREATE INDEX "Task_workspaceId_priority_dueDate_idx" ON "Task"("workspaceId", "priority", "dueDate");

ALTER TABLE "Expense" ADD CONSTRAINT "Expense_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Task" ADD CONSTRAINT "Task_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "WeddingWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Task" ADD CONSTRAINT "Task_assignedMembershipId_fkey" FOREIGN KEY ("assignedMembershipId") REFERENCES "Membership"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Task" ADD CONSTRAINT "Task_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
