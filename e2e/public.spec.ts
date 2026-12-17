import { expect, test } from "@playwright/test";

test("public page fits the viewport and opens the preview", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /the wedding you imagine/i })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("link", { name: /see the product preview/i }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole("heading", { name: /mira.*kabir/i })).toBeVisible();
  await page.getByRole("link", { name: "Guests", exact: true }).click();
  await expect(page).toHaveURL(/#guests$/);
  await expect(page.getByRole("heading", { name: /186 guests/i })).toBeVisible();
});

test("account screens and recovery navigation work", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { name: /sign in to wedora/i })).toBeVisible();
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: /reset your password/i })).toBeVisible();
  await page.getByRole("link", { name: "Back to sign in" }).click();
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByLabel("Your name")).toBeVisible();
});

test("private routes redirect and invalid invitations explain the issue", async ({ page }) => {
  await page.goto("/weddings");
  await expect(page).toHaveURL(/\/sign-in\?returnTo=/);
  await page.goto("/invitations/accept");
  await expect(page.getByRole("heading", { name: /invitation isn’t active/i })).toBeVisible();
});

test("mobile navigation opens sign-in", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile menu only");
  await page.goto("/");
  await page.getByLabel("Open navigation menu").click();
  await page.getByRole("link", { name: "Sign in", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: /sign in to wedora/i })).toBeVisible();
});
