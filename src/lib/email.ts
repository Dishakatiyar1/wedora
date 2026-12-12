import "server-only";
import nodemailer from "nodemailer";

type TransactionalEmail = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}
export async function sendTransactionalEmail(email: TransactionalEmail) {
  const provider = process.env.EMAIL_PROVIDER ?? "gmail";
  if (provider === "gmail") {
    const user = process.env.GMAIL_USER?.trim();
    const password = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
    if (!user || !password) {
      throw new Error("Add GMAIL_USER and a Google App Password in .env. A normal Gmail password will not work.");
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass: password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 10_000,
    });
    try {
      await transporter.sendMail({
        from: `Wedora <${user}>`,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
      });
    } finally {
      transporter.close();
    }
    return;
  }

  if (provider !== "resend") {
    throw new Error("EMAIL_PROVIDER must be either gmail or resend.");
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM_ADDRESS;

  if (!apiKey || !from) {
    throw new Error("RESEND_API_KEY and EMAIL_FROM_ADDRESS must be configured.");
  }
  if (!apiKey.startsWith("re_")) {
    throw new Error("RESEND_API_KEY does not look like a Resend API key. Create a Resend API key beginning with re_ and update .env.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      html: email.html,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const responseBody = await response.text();
    let providerMessage = "";
    try {
      const parsed: unknown = JSON.parse(responseBody);
      if (parsed && typeof parsed === "object" && "message" in parsed && typeof parsed.message === "string") {
        providerMessage = parsed.message;
      }
    } catch {
      providerMessage = responseBody.slice(0, 300);
    }
    throw new Error(`Resend rejected the email request (HTTP ${response.status})${providerMessage ? `: ${providerMessage}` : "."}`);
  }
}
