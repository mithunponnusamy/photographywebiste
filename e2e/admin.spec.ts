import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

const email = process.env.SEED_ADMIN_EMAIL!;
const password = process.env.SEED_ADMIN_PASSWORD!;

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

const jpeg = (w: number, h: number, r: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: { r, g: 90, b: 160 } } }).jpeg().toBuffer();

test.describe("navigation", () => {
  test("desktop shows the sidebar, dashboard and stats", async ({ page }) => {
    await login(page);
    const side = page.getByRole("navigation", { name: "Admin", exact: true });
    await expect(side).toBeVisible();
    for (const name of ["Home", "Photos", "Upload", "Categories", "Users"]) await expect(side.getByRole("link", { name })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back");
    await expect(page.getByText("Live on site")).toBeVisible();
    await side.getByRole("link", { name: "Photos" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Photos" })).toBeVisible();
    await expect(side.getByRole("link", { name: "Photos" })).toHaveAttribute("aria-current", "page");
  });

  test.describe("mobile", () => {
    test.use({ viewport: { width: 390, height: 844 } });
    test("shows bottom tabs instead of the sidebar", async ({ page }) => {
      await login(page);
      await expect(page.getByRole("navigation", { name: "Admin tabs" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Admin", exact: true })).toBeHidden();
      await page.getByRole("navigation", { name: "Admin tabs" }).getByRole("link", { name: "Upload" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Upload photos" })).toBeVisible();
      // no horizontal scrolling on a phone
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });
});

test("every admin page passes WCAG A/AA checks", async ({ page }) => {
  await login(page);
  await page.goto("/admin/photos");
  const firstPhoto = await page.locator('a[aria-label^="Edit"]').first().getAttribute("href");
  const paths = ["/admin", "/admin/photos", "/admin/photos?status=DRAFT", "/admin/upload", "/admin/categories", "/admin/users", firstPhoto!];
  for (const path of paths) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
  }
});

test("upload → publish all → unpublish → delete, with feedback at every step", async ({ page, request }) => {
  page.on("dialog", (d) => d.accept());
  await login(page);

  await page.goto("/admin/upload");
  await page.locator('input[type="file"]').setInputFiles([
    { name: "x1.jpg", mimeType: "image/jpeg", buffer: await jpeg(777, 555, 200) },
    { name: "x2.jpg", mimeType: "image/jpeg", buffer: await jpeg(555, 777, 60) },
  ]);
  await expect(page.getByText("2 of 2 uploaded")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("2 photos uploaded as drafts.")).toBeVisible();

  await page.getByRole("button", { name: "Publish all 2" }).click();
  await expect(page.getByText("2 photos published — now live on the site.")).toBeVisible();
  await expect(page.getByText("Published! They're live on your site.")).toBeVisible();

  // Visible to visitors immediately (cache refreshed).
  const dims = async () => ((await (await request.get("/api/photos")).json()).photos as { width: number; height: number }[]).slice(0, 2).map((p) => `${p.width}x${p.height}`);
  expect((await dims()).sort()).toEqual(["555x777", "777x555"]);

  // Select the two newest in the grid and unpublish them.
  await page.goto("/admin/photos");
  const boxes = page.locator('input[name="ids"]');
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await expect(page.getByText("2 selected")).toBeVisible();
  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByText("2 photos moved back to drafts.")).toBeVisible();
  expect((await dims()).sort()).not.toEqual(["555x777", "777x555"]);

  // …and delete them.
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await page.getByRole("button", { name: "Delete selected photos" }).click();
  await expect(page.getByText("2 photos deleted.")).toBeVisible();
  await expect(page.getByText("2 selected")).toBeHidden();
});

test("empty selection and filters behave", async ({ page }) => {
  await login(page);
  await page.goto("/admin/photos?q=zzz-no-such-title");
  await expect(page.getByText("No photos match those filters")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.locator('input[name="ids"]').first()).toBeVisible();
  await page.getByRole("navigation", { name: "Filter by status" }).getByRole("link", { name: /^Live/ }).click();
  await expect(page).toHaveURL(/status=PUBLISHED/);
});

test("review flow: prev/next with arrow keys keeps the filters", async ({ page }) => {
  await login(page);
  await page.goto("/admin/photos?status=PUBLISHED");
  await page.locator('a[aria-label^="Edit"]').first().click();
  await expect(page).toHaveURL(/\/admin\/photos\/.+status=PUBLISHED/);
  const first = page.url();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.url()).not.toBe(first);
  await expect(page).toHaveURL(/status=PUBLISHED/);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => page.url()).toBe(first);
});
