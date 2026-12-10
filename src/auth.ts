import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { authConfig } from "./auth.config";
import { clearAttempts, tooManyAttempts } from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        if (await tooManyAttempts(email)) return null;

        const user = await db.user.findUnique({ where: { email } });
        // Compare even when user is missing to keep timing roughly constant.
        const hash = user?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi";
        const ok = await bcrypt.compare(password, hash);
        if (!user || !user.active || !ok) return null;

        await clearAttempts(email);
        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
});
