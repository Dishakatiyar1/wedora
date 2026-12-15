import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const smtp = vi.hoisted(() => ({ sendMail: vi.fn(), close: vi.fn() }));
const createTransport = vi.hoisted(() => vi.fn(() => smtp));

vi.mock("nodemailer", () => ({ default: { createTransport } }));

import { escapeHtml, sendTransactionalEmail } from "./email";

const message = {
  to: "person@example.com",
  subject: "Reset password",
  text: "Reset link",
  html: "<p>Reset link</p>",
};

describe("email helpers", () => {
  afterEach(() => vi.unstubAllGlobals());

  beforeEach(() => {
    process.env.EMAIL_PROVIDER = "gmail";
    process.env.GMAIL_USER = "sender@gmail.com";
    process.env.GMAIL_APP_PASSWORD = "abcd efgh ijkl mnop";
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM_ADDRESS;
    smtp.sendMail.mockResolvedValue({ messageId: "test-id" });
  });

  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<b title="x">'&</b>`)).toBe("&lt;b title=&quot;x&quot;&gt;&#39;&amp;&lt;/b&gt;");
  });

  it("sends Gmail mail using a normalized App Password and the authenticated sender", async () => {
    const result = await sendTransactionalEmail(message);

    expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: "sender@gmail.com", pass: "abcdefghijklmnop" },
    }));
    expect(smtp.sendMail).toHaveBeenCalledWith(expect.objectContaining({
      from: "Wedora <sender@gmail.com>",
      to: message.to,
      subject: message.subject,
    }));
    expect(smtp.close).toHaveBeenCalledOnce();
    expect(result.providerMessageId).toBe("test-id");
  });

  it("fails before connecting when the Gmail App Password is missing", async () => {
    process.env.GMAIL_APP_PASSWORD = "";
    await expect(sendTransactionalEmail(message)).rejects.toThrow(/Google App Password/i);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("closes the SMTP transport when Gmail rejects delivery", async () => {
    smtp.sendMail.mockRejectedValueOnce(new Error("Invalid login"));
    await expect(sendTransactionalEmail(message)).rejects.toThrow("Invalid login");
    expect(smtp.close).toHaveBeenCalledOnce();
  });

  it("rejects unsupported email providers", async () => {
    process.env.EMAIL_PROVIDER = "unknown";
    await expect(sendTransactionalEmail(message)).rejects.toThrow(/EMAIL_PROVIDER/i);
  });

  it("rejects malformed Resend keys without making a network request", async () => {
    process.env.EMAIL_PROVIDER = "resend";
    process.env.RESEND_API_KEY = "not-a-resend-key";
    process.env.EMAIL_FROM_ADDRESS = "Wedora <auth@example.com>";
    await expect(sendTransactionalEmail(message)).rejects.toThrow(/beginning with re_/i);
  });

  it("sends through Resend when explicitly selected", async () => {
    process.env.EMAIL_PROVIDER = "resend";
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM_ADDRESS = "Wedora <auth@example.com>";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: "resend-test-id" }) });
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendTransactionalEmail(message);

    expect(fetchMock).toHaveBeenCalledWith("https://api.resend.com/emails", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ Authorization: "Bearer re_test_key" }),
      body: expect.stringContaining(message.to),
    }));
    expect(result.providerMessageId).toBe("resend-test-id");
  });

  it("includes Resend's rejection reason in the server error", async () => {
    process.env.EMAIL_PROVIDER = "resend";
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM_ADDRESS = "Wedora <auth@example.com>";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ message: "The sender domain is not verified." }),
    }));

    await expect(sendTransactionalEmail(message)).rejects.toThrow(/HTTP 403.*sender domain is not verified/i);
  });
});
