import { CONTACT_EMAIL, SITE_NAME, SOCIALS } from "@/lib/site";

export const metadata = { title: "Contact", description: `Get in touch with ${SITE_NAME}.` };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-14">
      <h1 className="text-4xl font-extrabold tracking-tight">Get in touch</h1>
      <p className="text-lg text-neutral-700 dark:text-neutral-300">
        Questions, collaborations, or want to use one of the photographs? I&apos;d love to hear from you.
      </p>
      <div className="flex flex-wrap gap-3">
        {CONTACT_EMAIL ? (
          <a href={`mailto:${CONTACT_EMAIL}`} className="rounded-full bg-gradient-to-r from-orange-600 to-pink-600 px-6 py-3 font-semibold text-white shadow transition hover:scale-105">
            Email me
          </a>
        ) : (
          <p className="rounded-xl border border-dashed border-neutral-300 px-4 py-3 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            Contact details coming soon.
          </p>
        )}
        {SOCIALS.map((s) => (
          <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-neutral-300 px-6 py-3 font-semibold hover:border-pink-500 dark:border-neutral-700">
            {s.label}
          </a>
        ))}
      </div>
    </div>
  );
}
