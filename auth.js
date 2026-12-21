import NextAuth, { CredentialsSignin } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/app/lib/server/db";
import { audit } from "@/app/lib/server/audit";
import { rateLimit } from "@/app/lib/server/rateLimit";
import { ensureCustomerProfile, loadAuthUser } from "@/app/lib/server/users";

class Locked extends CredentialsSignin { code = "locked"; }
class Unverified extends CredentialsSignin { code = "unverified"; }
class Limited extends CredentialsSignin { code = "rate_limited"; }

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

export const googleConfigured = () => Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

const providers = [
  Credentials({
    credentials: { email: {}, password: {} },
    async authorize(raw) {
      const parsed = z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200) }).safeParse(raw);
      if (!parsed.success) return null;
      const email = parsed.data.email.toLowerCase();
      if (!rateLimit(`login:${email}`, { limit: 10, windowMs: 15 * 60000 }).ok) throw new Limited();

      const user = await db.user.findUnique({ where: { email } });
      // Same response for unknown email and wrong password.
      if (!user || !user.passwordHash || user.deletedAt) { await bcrypt.compare("x", "$2a$12$CwTycUXWue0Thq9StjUM0uJ8tkKqFSKQ6hzlQd0YLp3m6V9Q4p1yS"); return null; }
      if (user.lockedUntil && user.lockedUntil > new Date()) throw new Locked();
      const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!ok) {
        const fails = user.failedLogins + 1;
        await db.user.update({ where: { id: user.id }, data: { failedLogins: fails >= MAX_FAILS ? 0 : fails, lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MINUTES * 60000) : null } });
        if (fails >= MAX_FAILS) await audit(user.id, "auth.locked", "User", user.id);
        return null;
      }
      if (!user.emailVerified) throw new Unverified();
      if (user.status !== "ACTIVE") return null;
      await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
      return { id: user.id, email: user.email, name: user.name, image: user.image };
    },
  }),
];
if (googleConfigured()) providers.unshift(Google({ allowDangerousEmailAccountLinking: true }));

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt", maxAge: 7 * 24 * 3600, updateAge: 3600 },
  trustHost: true,
  pages: { signIn: "/login", error: "/login" },
  providers,
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.provider === "google") {
        // Only Google-verified addresses may sign in or link to an existing account.
        if (!profile?.email_verified) return false;
        const existing = user?.id ? await db.user.findUnique({ where: { id: user.id } }) : await db.user.findUnique({ where: { email: profile.email.toLowerCase() } });
        if (existing && (existing.status !== "ACTIVE" || existing.deletedAt)) return "/login?error=suspended";
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      if (!token.uid) return null;
      const u = await loadAuthUser(token.uid);
      if (!u || u.status !== "ACTIVE" || u.deletedAt) return null;
      if (user?.id) token.sv = u.sessionVersion;
      if (token.sv !== u.sessionVersion) return null; // revoked
      token.name = u.name;
      token.picture = u.image;
      token.roles = u.roles;
      token.perms = u.permissions;
      return token;
    },
    async session({ session, token }) {
      session.user = { id: token.uid, name: token.name, email: token.email, image: token.picture, roles: token.roles || [], permissions: token.perms || [] };
      return session;
    },
  },
  events: {
    // New Google users become CUSTOMER accounts. Google never grants staff roles.
    async createUser({ user }) {
      await db.user.update({ where: { id: user.id }, data: { emailVerified: user.emailVerified || new Date() } });
      await ensureCustomerProfile(user.id);
      await audit(user.id, "user.register", "User", user.id, { method: "google" });
    },
    async signIn({ user, account, profile }) {
      if (account?.provider === "google" && profile?.picture && user?.id) {
        await db.user.update({ where: { id: user.id }, data: { image: profile.picture, emailVerified: new Date() } }).catch(() => {});
      }
      if (user?.id) await audit(user.id, "auth.login", "User", user.id, { provider: account?.provider || "credentials" });
    },
    async signOut(message) {
      const id = message?.token?.uid;
      if (id) await audit(id, "auth.logout", "User", id);
    },
  },
});
