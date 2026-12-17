type AuthContext = "sign-up" | "sign-in" | "forgot-password" | "reset-password";

export function authErrorMessage(error: unknown, context: AuthContext) {
  if (error && typeof error === "object" && "code" in error && error.code === "EMAIL_NOT_VERIFIED") {
    return "Verify your email to sign in. We’ve requested a new verification link; check your inbox and spam folder.";
  }
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : error && typeof error === "object" && "message" in error
          ? String(error.message)
          : "";
  const message = rawMessage.toLowerCase();
  const status = error && typeof error === "object" && "status" in error
    ? Number(error.status)
    : error && typeof error === "object" && "statusCode" in error
      ? Number(error.statusCode)
      : Number.NaN;

  if (status >= 500) {
    return "Wedora’s account service is temporarily unavailable. Please try again shortly.";
  }

  if (/\b(enotfound|eai_again|econnrefused|p1001|p1002)\b|database server.*unavailable|can.t reach database server|could not connect to (?:the )?database/.test(message)) {
    return "Wedora can’t reach its database right now. Check your network connection and try again.";
  }
  if (/failed to fetch|fetch failed|network|load failed|timed? ?out|connection/.test(message)) {
    return "We couldn’t reach Wedora. Check your internet connection and try again.";
  }
  if (/rate.?limit|too many requests|too many attempts/.test(message)) {
    return "There have been too many attempts. Please wait a few minutes and try again.";
  }
  if (/resend_api_key.*(not look like|not configured|must be configured)|invalid.*resend.*api key|api key.*invalid/.test(message)) {
    return "Reset email is not configured yet: add a valid Resend API key from the Resend dashboard to .env, then restart the app.";
  }
  if (/gmail rejected.*reset email/.test(message)) {
    return "Gmail rejected the reset email. Check the App Password in .env and the SMTP error in your dev-server terminal.";
  }
  if (/gmail_user|gmail_app_password|google app password|gmail rejected/.test(message)) {
    return "Gmail could not send the reset email. Set GMAIL_USER and a Google App Password in .env, then restart the app.";
  }
  if (/resend is not configured|resend_api_key.*email_from_address/.test(message)) {
    return "Resend is not configured. Add a valid RESEND_API_KEY and EMAIL_FROM_ADDRESS to .env, then restart the app.";
  }
  if (/domain.*not verified|verify a domain|only send testing emails|own email address/.test(message)) {
    return "Resend rejected the sender. Verify a domain in Resend and use an address on that domain, or test with onboarding@resend.dev and the email on your Resend account.";
  }
  if (/email.*(not found|doesn.t exist|no account)|no account.*email|couldn.t find an account|email[_ -]*not[_ -]*found/.test(message)) {
    return "We couldn’t find an account with that email. Check the address or create an account.";
  }
  if (/could not be delivered|email service|resend|delivery failed/.test(message)) {
    return "Your email was verified, but we couldn’t send the reset link. Please try again shortly.";
  }
  if (/already exists|already registered|user already|email already|duplicate/.test(message)) {
    return context === "sign-up"
      ? "An account already uses this email. Sign in or reset your password instead."
      : "We couldn’t complete that request. Check the details and try again.";
  }
  if (
    context === "sign-in" &&
    /invalid email or password|invalid credentials|invalid.?password|incorrect password|wrong password|user not found|unauthorized/.test(message)
  ) {
    return "That email and password don’t match. Check them or reset your password.";
  }
  if (/invalid.?email|email.*invalid format|invalid.*email format|email address.*invalid/.test(message)) {
    return "Enter a valid email address and try again.";
  }
  if (/password.*(short|length)|too short|minimum.*password|password.*minimum|at least.*characters|password.*8 characters/.test(message)) {
    return "Choose a password with at least 8 characters.";
  }
  if (/invalid.?token|token.*(expired|invalid)|expired.*token/.test(message)) {
    return "This reset link is invalid or has expired. Request a new password reset link.";
  }
  if (/database|prisma|internal server|server error|\b500\b|\b503\b/.test(message)) {
    return "We couldn’t complete your request right now. Please try again shortly.";
  }

  switch (context) {
    case "sign-up":
      return "We couldn’t create your account. Check your details and try again.";
    case "sign-in":
      return "We couldn’t sign you in. Check your details and try again.";
    case "forgot-password":
      return "We couldn’t send the reset request. Please try again shortly.";
    case "reset-password":
      return "We couldn’t update your password. Request a fresh reset link and try again.";
  }
}
