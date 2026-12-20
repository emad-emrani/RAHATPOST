import { getSql } from "@/lib/db";
import { DEFAULT_SETTINGS, sanitizeSettings, syncHomeOrderToSliderCfg, type SiteSettings } from "./types";

let lastGoodCache: SiteSettings | null = null;
let healChecked = false;

const MOBILE_ADMOB_UNIT_NUMS = new Set(["8546954170", "5439951244", "6123987410", "7291846321", "6300978111"]);

function healHomepageSettings(s: SiteSettings): SiteSettings {
  const seenHome = new Set<string>();
  const cleanHome = s.home
    .filter((h) => {
      if (seenHome.has(h.id)) return false;
      seenHome.add(h.id);
      return true;
    })
    .map((h) => (h.id === "buses" || h.id === "directory" ? { ...h, visible: true } : h));

  const builtinAr = new Set([
    "الأخبار المحلية", "آخر الأخبار", "الأخبار", "أخبار إسرائيل", "المشهد الإسرائيلي",
    "رياضة", "الرياضة", "أخبار تقنية", "تقنية", "الطقس", "الباصات", "باصات", "الدليل", "دليل المحلات", "حراج", "حراج رهط"
  ]);

  let ql = (s.quickLinks ?? []).filter(
    (q) => !(q.id.startsWith("sec") && builtinAr.has((q.title ?? "").trim())),
  );

  const dirIdx = ql.findIndex((q) => q.id === "dirhubcfg");
  if (dirIdx !== -1) {
    const parts = (ql[dirIdx].subtitle ?? "")
      .split("|")
      .filter((p) => p && p !== "home:0" && p !== "home:1");
    parts.unshift("home:1");
    ql[dirIdx] = { ...ql[dirIdx], subtitle: parts.join("|") };
  }

  ql = syncHomeOrderToSliderCfg(ql, cleanHome);
  const sIdx = ql.findIndex((q) => q.id === "slidercfg");
  if (sIdx !== -1 && ql[sIdx].url?.startsWith("/__hord?")) {
    const seenTok = new Set<string>();
    const dedupTokens: string[] = [];
    for (const tok of ql[sIdx].url.slice(8).split("|").filter(Boolean)) {
      const colon = tok.lastIndexOf(":");
      const key = (colon > 0 ? tok.slice(0, colon) : tok).trim();
      const normKey = key.toLowerCase().replace(/%20/g, " ");
      if (!normKey || seenTok.has(normKey)) continue;
      seenTok.add(normKey);
      if (key === "buses" || key === "directory") {
        dedupTokens.push(`${key}:1`);
      } else {
        dedupTokens.push(tok);
      }
    }
    ql[sIdx] = { ...ql[sIdx], url: ("/__hord?" + dedupTokens.join("|")).slice(0, 1200) };
  }

  // Remove mobile AdMob unit IDs from web AdSense manual slots so no unfilled blank box renders!
  const cleanGoogle = {
    ...s.google,
    slots: (s.google.slots ?? []).filter((sl) => !MOBILE_ADMOB_UNIT_NUMS.has(String(sl.slot ?? "").trim())),
  };

  return { ...s, google: cleanGoogle, home: cleanHome, quickLinks: ql };
}

export async function loadSettings(): Promise<SiteSettings> {
  try {
    const sql = await getSql();
    const rows = await sql<{ data: unknown }>`select data from site_settings where id = 1`;
    const raw = rows[0]?.data;
    let value = raw
      ? sanitizeSettings(typeof raw === "string" ? JSON.parse(raw) : raw)
      : DEFAULT_SETTINGS;

    // Always strip mobile AdMob unit IDs from web AdSense slots in memory
    if (value.google.slots.some((sl) => MOBILE_ADMOB_UNIT_NUMS.has(String(sl.slot).trim()))) {
      value = {
        ...value,
        google: {
          ...value.google,
          slots: value.google.slots.filter((sl) => !MOBILE_ADMOB_UNIT_NUMS.has(String(sl.slot).trim())),
        },
      };
    }

    if (!healChecked) {
      healChecked = true;
      try {
        await sql.query(
          `create table if not exists auth_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now())`,
        );
        const hRows = await sql.query<{ value: unknown }>(
          `select value from auth_settings where key = 'home_healed_v3_2' limit 1`,
        );
        if (hRows.length === 0) {
          value = healHomepageSettings(value);
          await sql`insert into site_settings (id, data) values (1, ${JSON.stringify(value)}::jsonb)
            on conflict (id) do update set data = excluded.data, updated_at = now()`;
          await sql.query(
            `insert into auth_settings (key, value, updated_at) values ('home_healed_v3_2', '{"done":true}'::jsonb, now())
             on conflict (key) do update set value = excluded.value, updated_at = now()`,
          );
        }
      } catch {
        value = healHomepageSettings(value);
      }
    }

    lastGoodCache = value;
    return value;
  } catch (error) {
    console.error("[settings] load failed", error);
    return lastGoodCache ?? DEFAULT_SETTINGS;
  }
}

export async function saveSettings(s: SiteSettings): Promise<void> {
  const sql = await getSql();
  await sql`insert into site_settings (id, data) values (1, ${JSON.stringify(s)}::jsonb)
    on conflict (id) do update set data = excluded.data, updated_at = now()`;
  lastGoodCache = s;
}

export async function resetSettings(): Promise<void> {
  const sql = await getSql();
  await sql`delete from site_settings where id = 1`;
  lastGoodCache = null;
}
