// ── Branding & content: edit these to make the site yours ──────────────────
export const SITE_NAME = "Golden Hour";
export const SITE_TAGLINE = "Moments I caught on my phone — sunsets, street light and everything in between.";

export const ABOUT_HEADING = "Hi, I'm the person behind the lens.";
export const ABOUT_PARAGRAPHS = [
  "I take photos on my phone — mostly at golden hour, sometimes in the rain, always when something catches my eye.",
  "This site is a small, curated corner of those moments. No filters-for-the-sake-of-filters, just things I found beautiful enough to stop for.",
  "Have a favourite? Want to use a photo? Get in touch — I'm always happy to chat.",
];

// Optional: set in .env (public). Leave empty to hide the email button.
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
export const SOCIALS: { label: string; href: string }[] = [
  // { label: "Instagram", href: "https://instagram.com/yourname" },
];

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
