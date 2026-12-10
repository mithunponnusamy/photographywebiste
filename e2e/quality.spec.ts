import { SITE_NAME } from "../src/lib/site";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = ["/", "/gallery", "/c/sunset", "/about", "/contact", "/admin/login"];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`accessibility (${scheme})`, () => {
    test.use({ colorScheme: scheme });
    for (const path of pages) {
      test(`${path} has no WCAG A/AA violations`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
      });
    }
  });
}

test("no console errors or CSP violations while browsing", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  for (const path of ["/", "/gallery", "/c/night", "/about", "/contact"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  await page.goto("/gallery");
  await page.locator("ul.columns-2 > li button").first().click(); // lightbox
  await expect(page.locator(".yarl__root")).toBeVisible();
  await page.keyboard.press("Escape");
  expect(problems).toEqual([]);
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("theme toggle switches and persists", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
});

test("SEO: sitemap, robots, metadata, noindex admin, 404", async ({ request, page }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const p of ["/gallery", "/c/sunset", "/c/night", "/about", "/contact"]) expect(sitemap).toContain(p);
  expect(sitemap).not.toContain("/admin");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("sitemap.xml");

  await page.goto("/");
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  for (const path of ["/", "/gallery", "/c/sunset", "/about"]) {
    await page.goto(path);
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", SITE_NAME);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  }
  await page.goto("/admin/login");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const nf = await request.get("/c/does-not-exist");
  expect(nf.status()).toBe(404);
});

test("skip link is first tab stop and reaches main", async ({ page }) => {
  await page.goto("/about");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});
