import { describe, expect, it } from "vitest";
import { dateTimeLocalToIso, dateToTimeZoneInputValue } from "./event-date-time";
import { parseEventWriteData } from "./event-validation";
import { parseExpenseWrite, parseMoney, parseTaskWrite } from "./planning-validation";
import { parseVendorWrite } from "./vendor-validation";
import { parseAnnouncement } from "./website-announcement";

describe("event dates", () => {
  it("round trips a local time in the wedding zone", () => {
    const iso = dateTimeLocalToIso("2027-02-16T10:30", "Asia/Kolkata");
    expect(iso).toBe("2027-02-16T05:00:00.000Z");
    expect(dateToTimeZoneInputValue(iso, "Asia/Kolkata")).toBe("2027-02-16T10:30");
  });
  it("rejects invalid dates, zones and skipped daylight saving times", () => {
    expect(() => dateTimeLocalToIso("2027-02-30T10:30", "Asia/Kolkata")).toThrow();
    expect(() => dateTimeLocalToIso("2027-02-16T10:30", "Invalid/Zone")).toThrow();
    expect(() => dateTimeLocalToIso("2027-03-14T02:30", "America/New_York")).toThrow(/does not exist/);
    expect(dateToTimeZoneInputValue("bad", "Asia/Kolkata")).toBe("");
  });
});

describe("event validation", () => {
  it("accepts omitted optional details", () => {
    expect(parseEventWriteData({ name: "  Wedding   ceremony ", startsAt: "2027-02-16T05:00:00Z" })).toMatchObject({
      data: { name: "Wedding ceremony", description: null, endsAt: null, startsAt: new Date("2027-02-16T05:00:00Z") },
    });
  });
  it.each(["2027-02-30T05:00:00Z", "2027-02-16T05:00:00", "invalid"])("rejects invalid timestamp %s", (startsAt) => {
    expect(parseEventWriteData({ name: "Wedding", startsAt }).error).toBeTruthy();
  });
  it("rejects reversed times and unsupported fields", () => {
    expect(parseEventWriteData({ name: "Wedding", startsAt: "2027-02-16T05:00:00Z", endsAt: "2027-02-16T04:00:00Z" }).error).toMatch(/after/);
    expect(parseEventWriteData({ name: "Wedding", unexpected: true }, true).error).toMatch(/unsupported/);
  });
});

describe("planning validation", () => {
  it.each([-1, "1.234", "1e9", Infinity, "9999999999999"])("rejects invalid money %s", (amount) => {
    expect(parseMoney(amount, "Amount").error).toBeTruthy();
  });
  it("accepts exact decimal amounts and validates payment status", () => {
    expect(parseMoney("123.45", "Amount")).toEqual({ value: "123.45" });
    const expense = { title: "Venue", category: "VENUE", paymentStatus: "PAID", actualAmount: "100", amountPaid: "90" };
    expect(parseExpenseWrite(expense).error).toMatch(/same amount/);
    expect(parseExpenseWrite({ ...expense, amountPaid: "100" }).data).toBeTruthy();
    expect(parseExpenseWrite({ ...expense, paymentStatus: "PARTIALLY_PAID", amountPaid: "100" }).error).toMatch(/partial payment/);
  });
  it("supports unassigned tasks and rejects impossible due dates", () => {
    const task = { title: "Book venue", status: "PENDING", priority: "HIGH" };
    expect(parseTaskWrite(task).data).toMatchObject({ assignedMembershipId: null, dueDate: null });
    expect(parseTaskWrite({ ...task, dueDate: "2027-02-30" }).error).toMatch(/valid date/);
  });
  it("rejects unsafe vendor links and invalid announcements", () => {
    expect(parseVendorWrite({ name: "Venue", category: "VENUE", status: "BOOKED", favorite: true, website: "javascript:alert(1)" }).error).toMatch(/http/);
    expect(parseAnnouncement({ title: "Hello", body: "", visible: true }).error).toBeTruthy();
    expect(parseAnnouncement({ title: " Hello ", body: " Welcome ", visible: true }).data).toEqual({ title: "Hello", body: "Welcome", visible: true });
  });
});
