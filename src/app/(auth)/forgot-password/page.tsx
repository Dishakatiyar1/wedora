import type { Metadata } from "next";
import AuthForm from "../auth-form";
export const metadata: Metadata = { title: "Reset password | Wedora", robots: { index: false } };
export default function ForgotPasswordPage() { return <AuthForm mode="forgot-password" />; }
