import type { NextAuthConfig } from "next-auth";

const isProd = process.env.NODE_ENV === "production";

export const authConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  // Yerel geliştirmede aynı localhost üzerindeki diğer NextAuth projeleriyle (örn. DernekteBugün) çerez çakışmasını önler;
  // canlı (production) ortamında varsayılan güvenli çerez adları korunarak mevcut kullanıcı oturumları etkilenmez.
  ...(isProd
    ? {}
    : {
        cookies: {
          sessionToken: {
            name: "alltripx-dev.session-token",
            options: {
              httpOnly: true,
              sameSite: "lax" as const,
              path: "/",
              secure: false,
            },
          },
          csrfToken: {
            name: "alltripx-dev.csrf-token",
            options: {
              httpOnly: true,
              sameSite: "lax" as const,
              path: "/",
              secure: false,
            },
          },
          callbackUrl: {
            name: "alltripx-dev.callback-url",
            options: {
              httpOnly: true,
              sameSite: "lax" as const,
              path: "/",
              secure: false,
            },
          },
        },
      }),
  session: {
    strategy: "jwt",
    maxAge: 2 * 60 * 60, // 2 saat (7.200 saniye)
    updateAge: 15 * 60,  // 15 dakika aktif gezindikçe süreyi yeniler
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isProtected =
        nextUrl.pathname.startsWith("/dashboard") ||
        nextUrl.pathname.startsWith("/feed") ||
        nextUrl.pathname.startsWith("/match") ||
        nextUrl.pathname.startsWith("/messages") ||
        nextUrl.pathname.startsWith("/profile") ||
        nextUrl.pathname.startsWith("/passport") ||
        nextUrl.pathname.startsWith("/rewards");
      const isOnChangePassword = nextUrl.pathname === "/change-password";

      if (isProtected) {
        if (isLoggedIn) {
          if (auth?.user?.forcePasswordChange) {
            return Response.redirect(new URL("/change-password", nextUrl));
          }
          return true;
        }
        return false; // Yetkisiz kullanıcıyı /login sayfasına yönlendir
      } else if (isLoggedIn) {
        if (auth?.user?.forcePasswordChange && !isOnChangePassword) {
          return Response.redirect(new URL("/change-password", nextUrl));
        }
        // Giriş yapmış kullanıcıyı /login veya /register sayfasından /dashboard'a yönlendir
        if (nextUrl.pathname === "/login" || nextUrl.pathname === "/register") {
          return Response.redirect(new URL("/dashboard", nextUrl));
        }
      }
      return true;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
