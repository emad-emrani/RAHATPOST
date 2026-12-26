import { createFileRoute, Link } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import { Lock, LogIn, ShieldX } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { adminLogin, adminLogout } from "@/lib/directory/api";
import { tr } from "@/lib/i18n/core";
import { adminGate, adminWhoami } from "@/lib/team/api";
import { AdminDashboard } from "@/pages/AdminDashboard";
import { callAdminServerRpc } from "@/services/api";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: tr("لوحة التحكم الإدارية · رهط بوست") },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: () => adminGate(),
  server: {
    middleware: [
      createMiddleware().server(async ({ next }) => {
        try {
          const { getRequest, setCookie } = await import("@tanstack/react-start/server");
          const req = getRequest();
          const rpcAction = req?.headers?.get("x-rp-admin-action");
          if (rpcAction && req) {
            const rawPayload = req.headers.get("x-rp-admin-payload") ?? "";
            const data = rawPayload
              ? (JSON.parse(Buffer.from(rawPayload, "base64").toString("utf8")) as Record<
                  string,
                  unknown
                >)
              : {};

            if (rpcAction === "ping-health") {
              const result = await next();
              const headers = new Headers((result as { response?: Response }).response?.headers);
              headers.set("content-type", "application/json; charset=utf-8");
              headers.set("cache-control", "no-store");
              return {
                ...result,
                response: new Response(JSON.stringify({ ok: true, ts: Date.now() }), {
                  status: 200,
                  headers,
                }),
              } as typeof result;
            }

            const { getSql } = await import("@/lib/db");
            const sql = await getSql();
            await sql.query(
              `create table if not exists auth_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now())`,
            );

            const verifyBetterAuthPassword = async (
              hash: string,
              plain: string,
            ): Promise<boolean> => {
              try {
                const { auth } = await import("@/lib/auth/server");
                const ctx = await auth.$context;
                if (ctx?.password?.verify) {
                  return await ctx.password.verify({ hash, password: plain });
                }
              } catch {
                /* fallback */
              }
              try {
                const cryptoMod = (await import("better-auth/crypto")) as {
                  verifyPassword?: (args: { hash: string; password: string }) => Promise<boolean>;
                };
                if (cryptoMod.verifyPassword) {
                  return await cryptoMod.verifyPassword({ hash, password: plain });
                }
              } catch {
                /* ignore */
              }
              return false;
            };

            let rpcRes: Record<string, unknown> = { ok: false, message: "طلب غير معروف." };
            let cookieHeaderToSet = "";

            if (rpcAction === "owner-login") {
              const password = String(data.password ?? "").trim();
              const remember = Boolean(data.remember);
              if (password.length < 4) {
                rpcRes = { ok: false, message: "أدخل كلمة المرور." };
              } else {
                const { ADMIN_COOKIE, checkPassword, issueSession, REMEMBER_MS } = await import(
                  "@/lib/directory/auth.server"
                );
                const { masterEmails } = await import("@/lib/admin-auth");
                const mEmail = (masterEmails()[0] || "amad.wwf@gmail.com").toLowerCase();

                const rows = await sql.query<{ value: unknown }>(
                  `select value from auth_settings where key = 'owner_password' limit 1`,
                );
                const rawVal = rows[0]?.value;
                const savedObj = (typeof rawVal === "string" ? JSON.parse(rawVal) : rawVal) as
                  | { password?: string }
                  | undefined;
                const savedCustomPw = savedObj?.password?.trim();

                let matched = false;
                if (savedCustomPw) {
                  matched = password === savedCustomPw;
                } else if (checkPassword(password)) {
                  matched = true;
                } else {
                  const masterAcc = await sql.query<{ password: string | null }>(
                    `select a."password" from "account" a join "user" u on u."id" = a."userId"
                     where lower(u."email") = $1 and a."providerId" = 'credential' limit 1`,
                    [mEmail],
                  );
                  if (masterAcc[0]?.password) {
                    matched = await verifyBetterAuthPassword(masterAcc[0].password, password);
                  } else if (
                    (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.trim().length < 8) &&
                    password.length >= 8
                  ) {
                    await sql.query(
                      `insert into auth_settings (key, value, updated_at) values ('owner_password', $1::jsonb, now())
                       on conflict (key) do update set value = excluded.value, updated_at = now()`,
                      [JSON.stringify({ password, updatedAt: new Date().toISOString() })],
                    );
                    matched = true;
                  }
                }

                if (!matched) {
                  rpcRes = { ok: false, message: "كلمة المرور غير صحيحة." };
                } else {
                  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.trim().length < 8) {
                    process.env.ADMIN_PASSWORD = (
                      process.env.BETTER_AUTH_SECRET || "rahatpost-owner-secret-key"
                    ).slice(0, 32);
                  }
                  const tok = remember ? issueSession(REMEMBER_MS) : issueSession();
                  setCookie(ADMIN_COOKIE, tok, {
                    httpOnly: true,
                    secure: Boolean(process.env.VERCEL),
                    sameSite: "strict",
                    path: "/",
                    ...(remember ? { maxAge: REMEMBER_MS / 1000 } : {}),
                  });
                  const maxAgePart = remember
                    ? `; Max-Age=${Math.floor(REMEMBER_MS / 1000)}`
                    : "";
                  const securePart = process.env.VERCEL ? "; Secure" : "";
                  cookieHeaderToSet = `${ADMIN_COOKIE}=${tok}; Path=/; HttpOnly; SameSite=Strict${securePart}${maxAgePart}`;
                  rpcRes = { ok: true };
                }
              }
            } else {
              const { getAdminAccess } = await import("@/lib/admin-auth");
              const access = await getAdminAccess();
              if (!access) {
                rpcRes = { ok: false, authed: false, message: "يلزم تسجيل الدخول." };
              } else if (rpcAction === "admin-live-analytics") {
                const { queryLiveAnalyticsSnapshot } = await import("@/lib/analytics/live.server");
                const snapshot = await queryLiveAnalyticsSnapshot(String(data.range ?? "today"));
                rpcRes = { ok: true, snapshot };
              } else if (rpcAction === "admin-dashboard-load") {
                const stRows = await sql.query<{ value: unknown }>(
                  `select value from auth_settings where key = 'rahat_admin_v3' limit 1`,
                );
                const adsRows = await sql.query<{ value: unknown }>(
                  `select value from auth_settings where key = 'ads_txt_content' limit 1`,
                );
                const rawState = stRows[0]?.value;
                const parsedState =
                  typeof rawState === "string" ? JSON.parse(rawState) : rawState ?? null;
                const rawAds = adsRows[0]?.value;
                const parsedAds =
                  typeof rawAds === "string"
                    ? rawAds
                    : (rawAds as { content?: string } | undefined)?.content ?? "";
                rpcRes = { ok: true, state: parsedState, adsTxt: parsedAds };
              } else if (rpcAction === "admin-dashboard-save") {
                if (data.state && typeof data.state === "object") {
                  await sql.query(
                    `insert into auth_settings (key, value, updated_at) values ('rahat_admin_v3', $1::jsonb, now())
                     on conflict (key) do update set value = excluded.value, updated_at = now()`,
                    [JSON.stringify(data.state)],
                  );
                }
                if (typeof data.adsTxt === "string" && data.adsTxt.trim()) {
                  await sql.query(
                    `insert into auth_settings (key, value, updated_at) values ('ads_txt_content', $1::jsonb, now())
                     on conflict (key) do update set value = excluded.value, updated_at = now()`,
                    [JSON.stringify({ content: data.adsTxt.trim(), updatedAt: new Date().toISOString() })],
                  );
                  try {
                    const fsMod = await import("node:fs/promises");
                    const pathMod = await import("node:path");
                    const txtOut = data.adsTxt.trim() + "\n";
                    await fsMod.writeFile(pathMod.join(process.cwd(), "public", "ads.txt"), txtOut, "utf8");
                    await fsMod.writeFile(pathMod.join(process.cwd(), "public", "app-ads.txt"), txtOut, "utf8");
                    await fsMod.writeFile(pathMod.join(process.cwd(), "app-ads.txt"), txtOut, "utf8");
                  } catch {
                    /* serverless read-only fs keeps DB copy safely */
                  }
                }
                rpcRes = { ok: true, message: "تم حفظ البيانات في خادم رهط بوست." };
              } else if (rpcAction === "send-article-push") {
                try {
                  const { sendToTopic } = await import("@/lib/push/send.server");
                  const title = String(data.title ?? "").slice(0, 120);
                  const body = String(data.body ?? "").slice(0, 180);
                  if (title) {
                    await sendToTopic("news", { title, body, url: "/news", tag: `news-${Date.now()}` });
                  }
                  rpcRes = { ok: true };
                } catch {
                  rpcRes = { ok: false };
                }
              } else if (rpcAction === "change-owner-password") {
                if (access.level !== "owner") {
                  rpcRes = { ok: false, message: "متاح للمدير العام فقط." };
                } else {
                  const newPassword = String(data.newPassword ?? "").trim();
                  if (newPassword.length < 8) {
                    rpcRes = { ok: false, message: "الرقم السري يجب أن يكون 8 أحرف على الأقل." };
                  } else {
                    await sql.query(
                      `insert into auth_settings (key, value, updated_at) values ('owner_password', $1::jsonb, now())
                       on conflict (key) do update set value = excluded.value, updated_at = now()`,
                      [JSON.stringify({ password: newPassword, updatedAt: new Date().toISOString() })],
                    );
                    rpcRes = { ok: true, message: "تم تغيير الرقم السري بنجاح." };
                  }
                }
              }
            }

            const result = await next();
            const headers = new Headers((result as { response?: Response }).response?.headers);
            headers.set("content-type", "application/json; charset=utf-8");
            headers.set("cache-control", "no-store");
            if (cookieHeaderToSet) headers.append("set-cookie", cookieHeaderToSet);
            return {
              ...result,
              response: new Response(JSON.stringify(rpcRes), { status: 200, headers }),
            } as typeof result;
          }
        } catch (err) {
          console.error("[admin-middleware]", err);
        }
        return next();
      }),
    ],
  },
  component: AdminRouteScreen,
});

function AdminRouteScreen() {
  const { denied } = Route.useLoaderData();
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    adminWhoami()
      .then((res) => {
        if (!alive) return;
        setAuthed(Boolean(res.level));
      })
      .catch(() => {
        if (alive) setAuthed(false);
      })
      .finally(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (denied) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4 text-[#0F172A]"
      >
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldX className="size-6" />
          </span>
          <h1 className="mt-3 text-base font-black">غير مصرّح بالدخول</h1>
          <p className="mt-1 text-xs font-medium text-slate-500">
            هذا الحساب لا يملك صلاحية الوصول إلى لوحة تحكم رهط بوست.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A]"
          >
            العودة إلى الصفحة الرئيسية
          </Link>
        </div>
      </div>
    );
  }

  if (checking) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-[#0F172A]"
      >
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-2xs">
          <span className="size-3 animate-ping rounded-full bg-[#EAB308]" />
          <span className="text-xs font-extrabold">جاري التحقق من جلسة الإدارة…</span>
        </div>
      </div>
    );
  }

  if (!authed) {
    const handleLogin = async (e: FormEvent) => {
      e.preventDefault();
      if (!password.trim()) return;
      setSubmitting(true);
      setError("");
      try {
        const rpc = await callAdminServerRpc<{ ok?: boolean; message?: string }>("owner-login", {
          password: password.trim(),
          remember,
        }).catch(() => null);

        if (rpc?.ok) {
          setAuthed(true);
          return;
        }

        const direct = await adminLogin({ data: { password: password.trim(), remember } });
        if (direct.ok) {
          setAuthed(true);
          return;
        }
        setError(rpc?.message || direct.message || "كلمة المرور غير صحيحة.");
      } catch {
        setError("تعذّر الاتصال بالخادم. حاول مرة أخرى.");
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4 text-[#0F172A]"
      >
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-2xl bg-[#FACC15] text-base font-black text-[#0F172A] shadow-xs">
              ر.ب
            </div>
            <div>
              <h1 className="text-lg font-black text-[#0F172A]">لوحة تحكم رهط بوست</h1>
              <p className="text-xs font-medium text-slate-500">
                الإصدار الاحترافي السريع · إدارة الموقع والتطبيق
              </p>
            </div>
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#0F172A]">
                الرقم السري للإدارة
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="أدخل كلمة مرور المدير..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pr-10 pl-3.5 text-sm font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-600">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="size-4 rounded border-slate-300 accent-[#EAB308]"
              />
              <span>تذكّر جلسة الدخول لمدة 30 يوماً</span>
            </label>

            {error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !password.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FACC15] py-3 text-sm font-black text-[#0F172A] shadow-xs transition hover:bg-[#EAB308] disabled:opacity-55"
            >
              <LogIn className="size-4.5" />
              <span>{submitting ? "جاري الدخول..." : "دخول إلى لوحة التحكم"}</span>
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <Link to="/" className="text-xs font-extrabold text-slate-500 hover:text-[#0F172A]">
              ← العودة إلى واجهة موقع رهط بوست
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminDashboard
      onLogout={async () => {
        await adminLogout().catch(() => null);
        setAuthed(false);
      }}
    />
  );
}
