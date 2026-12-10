import { expect, test } from "@playwright/test";
import sharp from "sharp";

const email = process.env.SEED_ADMIN_EMAIL!;
const password = process.env.SEED_ADMIN_PASSWORD!;

const jpeg = (w: number, h: number, r: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: { r, g: 100, b: 200 } } }).jpeg().toBuffer();

test.describe("public gallery", () => {
  test("infinite scroll loads the next page", async ({ page }) => {
    await page.goto("/gallery");
    const items = page.locator("ul.columns-2 > li");
    const first = await items.count();
    test.skip(first < 24, "needs more than one page of published photos");
    await page.mouse.wheel(0, 20000);
    await expect.poll(() => items.count(), { timeout: 10_000 }).toBeGreaterThan(first);
  });

  test("lightbox opens, navigates and closes", async ({ page }) => {
    await page.goto("/gallery");
    await page.locator("ul.columns-2 > li button").first().click();
    const dialog = page.locator(".yarl__root");
    await expect(dialog).toBeVisible();
    const slides = page.locator(".yarl__slide_current img");
    const before = await slides.first().getAttribute("src");
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => page.locator(".yarl__slide_current img").first().getAttribute("src")).not.toBe(before);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("category chip filters the grid", async ({ page }) => {
    await page.goto("/gallery");
    await page.getByRole("link", { name: /^Aesthetic/ }).click();
    await expect(page).toHaveURL(/\/c\/aesthetic/);
    await expect(page.getByRole("heading", { name: "Aesthetic" })).toBeVisible();
  });
});

test.describe("admin upload", () => {
  test("login, upload several photos (one invalid), review drafts", async ({ page }) => {
    await page.goto("/admin/upload");
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/photos?status=DRAFT");
    const draftsBefore = await page.locator('input[name="ids"]').count();

    await page.goto("/admin/upload");
    await page.locator('input[type="file"]').setInputFiles([
      { name: "a.jpg", mimeType: "image/jpeg", buffer: await jpeg(3000, 2000, 240) },
      { name: "b.jpg", mimeType: "image/jpeg", buffer: await jpeg(1200, 1800, 120) },
      { name: "c.jpg", mimeType: "image/jpeg", buffer: await jpeg(900, 900, 30) },
      { name: "bad.jpg", mimeType: "image/jpeg", buffer: Buffer.from("definitely not an image") },
    ]);

    await expect(page.getByText("3 of 4 uploaded · 1 failed")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: /Retry/ })).toBeVisible();
    await page.getByRole("link", { name: /Review 3 drafts/ }).click();
    await expect(page).toHaveURL(/status=DRAFT/);
    await expect(page.locator('input[name="ids"]')).toHaveCount(draftsBefore + 3);

    // Clean up: remove the 3 drafts this test created (the newest three).
    page.on("dialog", (d) => d.accept());
    for (let i = 0; i < 3; i++) await page.locator('input[name="ids"]').nth(i).check();
    await page.getByRole("button", { name: "Delete selected photos" }).click();
    await expect(page.getByText("3 photos deleted.")).toBeVisible();
  });
});
