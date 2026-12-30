import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma, isDatabaseConfigured } from "@/lib/prisma/client";
import { verifyPassword } from "@/lib/auth/password";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { loginSchema } from "@/lib/validation/auth-schemas";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-fitos.session-token"
          : "fitos.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [
    Credentials({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!isDatabaseConfigured()) {
          return null;
        }

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.trim().toLowerCase();
        const rl = checkRateLimit(`login:${email}`, 12, 15 * 60 * 1000);
        if (!rl.allowed) {
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true, name: true, email: true, passwordHash: true, image: true },
          });
          if (!user || !user.passwordHash) {
            return null;
          }

          const valid = await verifyPassword(parsed.data.password, user.passwordHash);
          if (!valid) {
            return null;
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});
