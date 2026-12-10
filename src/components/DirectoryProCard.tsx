import { Link } from "@tanstack/react-router";
import { BadgeCheck, ChevronLeft, Compass, MapPin, MessageCircle, Phone } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { tr, trv } from "@/lib/i18n/core";
import { mediaUrl } from "@/lib/media/types";
import type { DirectoryEntry } from "@/lib/directory/types";

function formatWhatsAppPhone(raw?: string): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return null;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("972")) return digits;
  if (digits.startsWith("0")) return `972${digits.slice(1)}`;
  return digits;
}

function buildMapsUrl(item: DirectoryEntry): string {
  if (typeof item.lat === "number" && typeof item.lon === "number") {
    return `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lon}`;
  }
  const q = [item.name, item.address || item.area, "رهط"].filter(Boolean).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function DirectoryProRow({
  item,
  compact = false,
}: {
  item: DirectoryEntry;
  compact?: boolean;
}) {
  const waPhone = formatWhatsAppPhone(item.phone);
  const telHref = item.phone ? `tel:${item.phone.replace(/[^\d+]/g, "")}` : null;
  const mapsUrl = buildMapsUrl(item);
  const subtitleParts = [item.address || item.area, trv(item.category)].filter(Boolean);

  return (
    <div
      className={`group flex items-center gap-2.5 transition ${
        compact
          ? "py-2.5 first:pt-1 last:pb-1"
          : "stamp rounded-2xl border border-line bg-paper p-3 hover:border-primary/60"
      }`}
    >
      {/* Clickable Business Info + Thumbnail */}
      <Link
        to="/directory/$slug"
        params={{ slug: item.slug }}
        className="flex min-w-0 flex-1 items-center gap-2.5"
      >
        {item.photo ? (
          <img
            src={mediaUrl(item.photo)}
            alt={tr("صورة {0}", item.name)}
            className="size-13 shrink-0 rounded-2xl border border-line/70 object-cover shadow-2xs"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-ink ring-1 ring-primary/30">
            <CategoryIcon category={item.category} className="size-6" />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate text-sm font-extrabold leading-snug text-ink group-hover:text-primary-ink">
              {trv(item.name)}
            </span>
            {item.verified ? (
              <BadgeCheck
                className="size-4 shrink-0 text-[#D97706]"
                aria-label={tr("نشاط موثّق")}
              />
            ) : null}
          </div>

          <div className="mt-0.5 truncate text-[11px] font-bold text-muted">
            {subtitleParts.join(" • ")}
          </div>

          {item.openingHours ? (
            <div className="mt-0.5 flex items-center gap-1 text-[10px] font-extrabold text-[#15803D]">
              <span className="size-1.5 rounded-full bg-[#22C55E]" />
              <span className="truncate">{trv(item.openingHours)}</span>
            </div>
          ) : item.verified ? (
            <div className="mt-0.5 flex items-center gap-1 text-[10px] font-extrabold text-[#15803D]">
              <span className="size-1.5 rounded-full bg-[#22C55E]" />
              <span>{tr("نشاط موثّق في رهط")}</span>
            </div>
          ) : null}
        </div>
      </Link>

      {/* Quick Circular Action Buttons: Location + WhatsApp + Call */}
      <div className="flex shrink-0 items-center gap-1.5">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={tr("الموقع على الخريطة")}
          aria-label={tr("الموقع على الخريطة: {0}", item.name)}
          className="grid size-8 place-items-center rounded-full border border-primary/50 bg-primary-soft text-primary-ink shadow-2xs transition hover:bg-primary hover:text-ink"
        >
          <MapPin className="size-4" />
        </a>

        {waPhone ? (
          <a
            href={`https://wa.me/${waPhone}`}
            target="_blank"
            rel="noopener noreferrer"
            title={tr("مراسلة عبر واتساب")}
            aria-label={tr("واتساب: {0}", item.name)}
            className="grid size-8 place-items-center rounded-full bg-[#22C55E] text-white shadow-2xs transition hover:bg-[#16A34A]"
          >
            <MessageCircle className="size-4" />
          </a>
        ) : null}

        {telHref ? (
          <a
            href={telHref}
            title={tr("اتصال مباشر")}
            aria-label={tr("اتصال: {0}", item.name)}
            className="grid size-8 place-items-center rounded-full bg-primary text-ink shadow-2xs transition hover:brightness-95"
          >
            <Phone className="size-4" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function DirectoryHomeCompactWidget({
  title,
  places,
}: {
  title: string;
  places: DirectoryEntry[];
}) {
  if (!places.length) return null;

  // Prioritize verified entries with photos/phones first
  const sorted = [...places]
    .sort((a, b) => {
      const scoreA = (a.verified ? 4 : 0) + (a.photo ? 2 : 0) + (a.phone ? 1 : 0);
      const scoreB = (b.verified ? 4 : 0) + (b.photo ? 2 : 0) + (b.phone ? 1 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 5);

  return (
    <section className="stamp px-3 py-2.5" aria-label={trv(title)}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-ink">
            <Compass className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold leading-tight text-ink">{trv(title)}</h2>
            <p className="text-[10px] font-bold text-muted">{tr("متميز وموصى به في رهط")}</p>
          </div>
        </div>

        <Link
          to="/directory"
          className="inline-flex items-center gap-0.5 rounded-xl bg-primary-soft px-2.5 py-1 text-xs font-extrabold text-primary-ink transition hover:bg-primary hover:text-ink"
        >
          <span>{tr("عرض الكل")}</span>
          <ChevronLeft className="size-3.5" />
        </Link>
      </div>

      <div className="divide-y divide-line/60">
        {sorted.map((place) => (
          <DirectoryProRow key={place.slug} item={place} compact />
        ))}
      </div>
    </section>
  );
}
