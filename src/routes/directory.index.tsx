import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { DirectoryProRow } from "@/components/DirectoryProCard";
import { GuideCard } from "@/components/guide";
import { guides } from "@/data/guides";
import { OsmCredit } from "@/components/osm-credit";
import { Shell } from "@/components/shell";
import { getApprovedEntries } from "@/lib/directory/api";
import { categoryOrder, osmEntries } from "@/lib/directory/types";
import { breadcrumbLd, seo } from "@/lib/seo";
import { tr, trv } from "@/lib/i18n/core";
import { useSiteSettings } from "@/lib/site-settings/context";
import { parseDirectoryHub } from "@/lib/site-settings/types";

export const Route = createFileRoute("/directory/")({
  head: () =>
    seo({
      title: tr("دليل رهط: محلات ومطاعم وخدمات في رهط · رهط بوست"),
      description:
        tr("دليل رهط للأعمال والخدمات: مطاعم ومقاهي، بقالات، عيادات وصحة، مدارس، مساجد، ورش وسيارات وغيرها في مدينة رهط بالنقب، مع العنوان والخريطة."),
      path: "/directory",
      keywords: [
        "دليل رهط",
        "محلات رهط",
        "مطاعم رهط",
        "صيدليات رهط",
        "عيادات رهط",
        "مدارس رهط",
        "مساجد رهط",
      ],
      jsonLd: [breadcrumbLd([{ name: tr("دليل رهط"), path: "/directory" }])],
    }),
  loader: () => getApprovedEntries(),
  staleTime: 60_000,
  component: DirectoryPage,
});

function DirectoryPage() {
  const approved = Route.useLoaderData();
  const hub = parseDirectoryHub(useSiteSettings().quickLinks);
  const all = useMemo(() => {
    const hidden = new Set(hub.hiddenCategories);
    return [...approved.entries, ...osmEntries()].filter((item) => !hidden.has(item.category));
  }, [approved.entries, hub.hiddenCategories]);

  const cats = useMemo(
    () => [tr("الكل"), ...categoryOrder.filter((c) => all.some((e) => e.category === c))],
    [all],
  );

  const [q, setQ] = useState("");
  const [cat, setCat] = useState("الكل");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [withPhoneOnly, setWithPhoneOnly] = useState(false);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return all.filter((item) => {
      const hay = [item.name, item.altName, item.category, item.address, item.area]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return (
        (!query || hay.includes(query)) &&
        (cat === "الكل" || item.category === cat) &&
        (!verifiedOnly || item.verified) &&
        (!withPhoneOnly || Boolean(item.phone))
      );
    });
  }, [all, q, cat, verifiedOnly, withPhoneOnly]);

  return (
    <Shell>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-ink sm:text-2xl">{trv(hub.title)}</h1>
          <p className="text-xs font-bold text-muted">
            {trv(all.length)} {tr("مكاناً ونشاطاً في رهط والنقب")}
          </p>
        </div>
        <Link
          to="/submit"
          search={{ mode: "نشاط" }}
          className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-ink shadow-2xs transition hover:brightness-95"
        >
          <Plus className="size-4" />
          <span>{tr("أضف نشاطك")}</span>
        </Link>
      </div>

      {/* Compact 2-column Service Guides (Health, Buses, etc.) */}
      {guides.length > 0 ? (
        <ul className="mb-3 grid gap-2.5 sm:grid-cols-2" aria-label={tr("أدلة الخدمات")}>
          {guides.map((g) => (
            <li key={g.slug}>
              <GuideCard guide={g} />
            </li>
          ))}
        </ul>
      ) : null}

      {/* Search Bar */}
      <label className="search-field mb-3 block">
        <span className="sr-only">{tr("بحث في الدليل")}</span>
        <Search className="size-5" aria-hidden />
        <input
          type="search"
          className="field"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder={tr("ابحث عن محل، مطعم، عيادة أو حي...")}
        />
      </label>

      {/* Quick Filter Pills */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setVerifiedOnly((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold transition ${
            verifiedOnly
              ? "bg-primary text-ink shadow-2xs"
              : "border border-line bg-paper text-muted hover:text-ink"
          }`}
        >
          <BadgeCheck className="size-3.5" />
          <span>{tr("موثّق فقط")}</span>
        </button>

        <button
          type="button"
          onClick={() => setWithPhoneOnly((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold transition ${
            withPhoneOnly
              ? "bg-primary text-ink shadow-2xs"
              : "border border-line bg-paper text-muted hover:text-ink"
          }`}
        >
          <span>📞</span>
          <span>{tr("تواصل مباشر")}</span>
        </button>

        <span className="ms-auto text-[11px] font-bold text-muted">
          {trv(list.length)} {tr("نتيجة")}
        </span>
      </div>

      {/* Horizontal Category Chips */}
      <div className="scroll-row -mx-4 mb-3 px-4 pb-1" role="group" aria-label={tr("التصنيفات")}>
        {cats.map((item) => (
          <button
            key={item}
            type="button"
            className="tile"
            aria-pressed={item === cat}
            onClick={() => setCat(item)}
          >
            <span className="tile-icon">
              <CategoryIcon category={item} className="size-7" />
            </span>
            {trv(item)}
          </button>
        ))}
      </div>

      {/* Directory Pro List (Option #3 style with Location + WhatsApp + Call) */}
      {list.length === 0 ? (
        <p className="stamp p-4 text-center text-sm font-bold text-muted">
          {verifiedOnly && approved.entries.length === 0
            ? tr("لا توجد نشاطات موثّقة بعد. أضف نشاطك ليظهر هنا بعد المراجعة.")
            : tr("لا يوجد نشاط يطابق البحث حالياً.")}
        </p>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {list.map((item) => (
            <li key={item.slug}>
              <DirectoryProRow item={item} />
            </li>
          ))}
        </ul>
      )}

      {!approved.ok ? (
        <p className="mt-3 text-sm font-semibold">{tr("تعذّر تحميل النشاطات الموثّقة الآن.")}</p>
      ) : null}
      <OsmCredit />
    </Shell>
  );
}
