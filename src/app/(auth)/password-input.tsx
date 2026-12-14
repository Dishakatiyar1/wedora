"use client";

import { useState } from "react";
import styles from "./auth.module.css";

type PasswordInputProps = {
  label: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
  minLength?: number;
  required?: boolean;
};

export default function PasswordInput({
  label,
  name,
  autoComplete,
  placeholder,
  minLength,
  required = true,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <label>
      {label}
      <span className={styles.passwordControl}>
        <input
          suppressHydrationWarning
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          minLength={minLength}
          required={required}
        />
        <button
          suppressHydrationWarning
          className={styles.passwordToggle}
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.3A10.8 10.8 0 0112 5c5.2 0 8.5 5 8.5 7a8.8 8.8 0 01-2.1 3.1M6.2 6.2C3.9 7.7 2.5 10.3 2.5 12c0 2 3.3 7 9.5 7 1 0 1.9-.2 2.7-.4" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path d="M2.5 12s3.3-7 9.5-7 9.5 7 9.5 7-3.3 7-9.5 7-9.5-7-9.5-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </span>
    </label>
  );
}
