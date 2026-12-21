import { createServerFn } from "@tanstack/react-start";
import {
  DEFAULT_AFFILIATE_STORE,
  sanitizeAffiliateStore,
  type AffiliatePlatform,
  type AffiliateStoreConfig,
} from "./types";

const DB_KEY = "affiliate_deals_v1";

async function getDb() {
  const { getSql } = await import("@/lib/db");
  const sql = await getSql();
  await sql.query(
    `create table if not exists auth_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now())`,
  );
  await sql.query(
    `create table if not exists affiliate_stats (product_id text primary key, clicks integer not null default 0, coupon_copies integer not null default 0, updated_at timestamptz not null default now())`,
  );
  return sql;
}

async function hasAdminPermission(): Promise<boolean> {
  try {
    const { getAdminAccess } = await import("@/lib/admin-auth");
    return Boolean(await getAdminAccess());
  } catch {
    return false;
  }
}

async function readStoreWithLiveStats(): Promise<AffiliateStoreConfig> {
  try {
    const sql = await getDb();
    const [cfgRows, statRows] = await Promise.all([
      sql.query<{ value: unknown }>(`select value from auth_settings where key = $1 limit 1`, [
        DB_KEY,
      ]),
      sql.query<{ product_id: string; clicks: number; coupon_copies: number }>(
        `select product_id, clicks, coupon_copies from affiliate_stats`,
      ),
    ]);

    const raw = cfgRows[0]?.value;
    const parsed = raw
      ? sanitizeAffiliateStore(typeof raw === "string" ? JSON.parse(raw) : raw)
      : structuredClone(DEFAULT_AFFILIATE_STORE);

    const statsMap = new Map<string, { clicks: number; couponCopies: number }>();
    for (const r of statRows) {
      statsMap.set(r.product_id, {
        clicks: Number(r.clicks) || 0,
        couponCopies: Number(r.coupon_copies) || 0,
      });
    }

    parsed.products = parsed.products.map((p) => {
      const st = statsMap.get(p.id);
      if (!st) return p;
      return {
        ...p,
        clicks: Math.max(p.clicks, st.clicks),
        couponCopies: Math.max(p.couponCopies, st.couponCopies),
      };
    });

    return parsed;
  } catch {
    return structuredClone(DEFAULT_AFFILIATE_STORE);
  }
}

/**
 * Public loader for `/deals` and `<AffiliateHomeSection />`.
 * Strictly enforces `enabled === false` privacy: if disabled and not an authenticated admin preview,
 * returns zero products (`products: []`) and `isPreview: false` so nothing leaks before activation!
 */
export const getPublicAffiliateStore = createServerFn({ method: "GET" })
  .inputValidator((input?: { preview?: boolean }) => ({
    preview: Boolean(input?.preview),
  }))
  .handler(
    async ({
      data,
    }): Promise<{
      enabled: boolean;
      isPreview: boolean;
      store: AffiliateStoreConfig;
    }> => {
      const store = await readStoreWithLiveStats();
      if (store.settings.enabled) {
        return {
          enabled: true,
          isPreview: false,
          store: {
            settings: store.settings,
            products: store.products.filter((p) => p.enabled),
          },
        };
      }

      // Disabled publicly — allow live preview ONLY if admin is logged in and requested ?preview=1
      if (data?.preview && (await hasAdminPermission())) {
        return {
          enabled: false,
          isPreview: true,
          store: {
            settings: store.settings,
            products: store.products.filter((p) => p.enabled),
          },
        };
      }

      return {
        enabled: false,
        isPreview: false,
        store: {
          settings: { ...store.settings, enabled: false },
          products: [],
        },
      };
    },
  );

/** Tracks product clicks & coupon code copies in PostgreSQL (`affiliate_stats`). */
export const trackAffiliateEvent = createServerFn({ method: "POST" })
  .inputValidator((input: { productId: string; event: "click" | "coupon" }) => ({
    productId: String(input?.productId ?? "")
      .trim()
      .slice(0, 40),
    event: input?.event === "coupon" ? ("coupon" as const) : ("click" as const),
  }))
  .handler(async ({ data }) => {
    if (!data.productId || !/^[a-zA-Z0-9_-]{3,40}$/.test(data.productId)) {
      return { ok: false };
    }
    try {
      const sql = await getDb();
      if (data.event === "coupon") {
        await sql.query(
          `insert into affiliate_stats (product_id, clicks, coupon_copies, updated_at)
           values ($1, 0, 1, now())
           on conflict (product_id) do update set coupon_copies = affiliate_stats.coupon_copies + 1, updated_at = now()`,
          [data.productId],
        );
      } else {
        await sql.query(
          `insert into affiliate_stats (product_id, clicks, coupon_copies, updated_at)
           values ($1, 1, 0, now())
           on conflict (product_id) do update set clicks = affiliate_stats.clicks + 1, updated_at = now()`,
          [data.productId],
        );
      }
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

/** Admin: load full store config + all draft/disabled products + live click counters. */
export const adminGetAffiliateStore = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ authed: boolean; store: AffiliateStoreConfig }> => {
    if (!(await hasAdminPermission())) {
      return { authed: false, store: structuredClone(DEFAULT_AFFILIATE_STORE) };
    }
    const store = await readStoreWithLiveStats();
    return { authed: true, store };
  },
);

/** Admin: save full store config & reset stats if requested. */
export const adminSaveAffiliateStore = createServerFn({ method: "POST" })
  .inputValidator((input: { store: unknown }) => ({
    store: sanitizeAffiliateStore(input?.store),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!(await hasAdminPermission())) return { ok: false };
    const sql = await getDb();
    await sql.query(
      `insert into auth_settings (key, value, updated_at) values ($1, $2::jsonb, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [DB_KEY, JSON.stringify(data.store)],
    );
    return { ok: true };
  });

/** Admin: reset click & coupon counters for one product or all products. */
export const adminResetAffiliateStats = createServerFn({ method: "POST" })
  .inputValidator((input?: { productId?: string }) => ({
    productId: String(input?.productId ?? "").trim(),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!(await hasAdminPermission())) return { ok: false };
    const sql = await getDb();
    if (data.productId) {
      await sql.query(`delete from affiliate_stats where product_id = $1`, [data.productId]);
    } else {
      await sql.query(`delete from affiliate_stats`);
    }
    return { ok: true };
  });

/**
 * Admin Smart Product URL Importer:
 * Fetches OpenGraph / JSON-LD metadata from a pasted SHEIN or AliExpress product URL!
 */
export const adminExtractAffiliateUrlMeta = createServerFn({ method: "POST" })
  .inputValidator((input: { url: string }) => ({
    url: String(input?.url ?? "")
      .trim()
      .slice(0, 600),
  }))
  .handler(
    async ({
      data,
    }): Promise<{
      ok: boolean;
      platform: AffiliatePlatform;
      title: string;
      imageUrl: string;
      priceIls?: number;
      resolvedUrl: string;
    }> => {
      const rawUrl = data.url;
      const guessPlatform: AffiliatePlatform = /shein/i.test(rawUrl) ? "shein" : "aliexpress";
      if (!(await hasAdminPermission()) || !/^https?:\/\//i.test(rawUrl)) {
        return {
          ok: false,
          platform: guessPlatform,
          title: "",
          imageUrl: "",
          resolvedUrl: rawUrl,
        };
      }

      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6500);
        const res = await fetch(rawUrl, {
          redirect: "follow",
          signal: ctrl.signal,
          headers: {
            "user-agent":
              "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
            "accept-language": "ar,en-US;q=0.9,en;q=0.8",
          },
        });
        clearTimeout(timer);
        const finalUrl = res.url || rawUrl;
        const platform: AffiliatePlatform = /shein/i.test(finalUrl) ? "shein" : guessPlatform;
        const html = (await res.text()).slice(0, 220_000);

        const pickMeta = (prop: string): string => {
          const re1 = new RegExp(
            `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
            "i",
          );
          const re2 = new RegExp(
            `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`,
            "i",
          );
          return (html.match(re1)?.[1] || html.match(re2)?.[1] || "").trim();
        };

        let title =
          pickMeta("og:title") ||
          pickMeta("twitter:title") ||
          (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "").trim();

        title = title
          .replace(/\s*\|\s*(SHEIN|AliExpress).*$/i, "")
          .replace(/-\s*AliExpress.*$/i, "")
          .replace(/&amp;/g, "&")
          .replace(/&quot;/g, '"')
          .trim()
          .slice(0, 150);

        let imageUrl = pickMeta("og:image") || pickMeta("twitter:image");
        if (imageUrl.startsWith("//")) imageUrl = `https:${imageUrl}`;

        const rawPriceStr =
          pickMeta("product:price:amount") ||
          pickMeta("og:price:amount") ||
          (html.match(/"price"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i)?.[1] ?? "");
        const rawCurrency = (
          pickMeta("product:price:currency") ||
          pickMeta("og:price:currency") ||
          "ILS"
        ).toUpperCase();

        let priceIls: number | undefined;
        const num = Number(rawPriceStr);
        if (Number.isFinite(num) && num > 0) {
          if (rawCurrency === "USD") priceIls = Math.max(5, Math.round(num * 3.65));
          else if (rawCurrency === "SAR" || rawCurrency === "AED")
            priceIls = Math.max(5, Math.round(num * 0.98));
          else priceIls = Math.max(5, Math.round(num));
        }

        return {
          ok: Boolean(title || imageUrl),
          platform,
          title,
          imageUrl,
          priceIls,
          resolvedUrl: finalUrl,
        };
      } catch {
        return {
          ok: false,
          platform: guessPlatform,
          title: "",
          imageUrl: "",
          resolvedUrl: rawUrl,
        };
      }
    },
  );
