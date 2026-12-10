import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/lib/permissions";

// Edge-safe config (no DB / bcrypt imports) — shared with middleware.
export const authConfig = {
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      if (pathname === "/admin/login") {
        // Logged-in users have no reason to see the login page.
        return auth?.user ? Response.redirect(new URL("/admin", request.nextUrl)) : true;
      }
      return !!auth?.user;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      return session;
    },
  },
} satisfies NextAuthConfig;
