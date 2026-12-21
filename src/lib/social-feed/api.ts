import { createServerFn } from "@tanstack/react-start";
import {
  DEFAULT_SOCIAL_FEED_STORE,
  parseSocialProfileInput,
  sanitizeSocialFeedStore,
  type SocialFeedSettings,
  type SocialFeedStoreConfig,
  type SocialPlatform,
  type SocialPostItem,
  type SocialProfile,
} from "./types";

const DB_KEY = "social_posts_feed_v1";

async function getDb() {
  const { getSql } = await import("@/lib/db");
  const sql = await getSql();
  await sql.query(
    `create table if not exists auth_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now())`,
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

async function readSocialStore(): Promise<SocialFeedStoreConfig> {
  try {
    const sql = await getDb();
    const rows = await sql.query<{ value: unknown }>(
      `select value from auth_settings where key = $1 limit 1`,
      [DB_KEY],
    );
    const raw = rows[0]?.value;
    if (!raw) return structuredClone(DEFAULT_SOCIAL_FEED_STORE);
    return sanitizeSocialFeedStore(typeof raw === "string" ? JSON.parse(raw) : raw);
  } catch {
    return structuredClone(DEFAULT_SOCIAL_FEED_STORE);
  }
}

async function writeSocialStore(store: SocialFeedStoreConfig): Promise<void> {
  const clean = sanitizeSocialFeedStore(store);
  const sql = await getDb();
  await sql.query(
    `insert into auth_settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [DB_KEY, JSON.stringify(clean)],
  );
}

function decodeHtmlEntities(input: string): string {
  return String(input ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, "$1")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    });
}

function stripHtmlToPlain(html: string): string {
  const withBreaks = String(html ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n");
  const stripped = decodeHtmlEntities(withBreaks)
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
  return stripped.slice(0, 620);
}

function shortHash(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

async function fetchTextWithTimeout(
  url: string,
  timeoutMs = 6000,
  headers?: Record<string, string>,
): Promise<{ ok: boolean; status: number; text: string; finalUrl: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8",
        "accept-language": "ar,en-US;q=0.9,en;q=0.8,he;q=0.7",
        ...(headers ?? {}),
      },
    });
    clearTimeout(timer);
    const text = (await res.text()).slice(0, 450_000);
    return { ok: res.ok, status: res.status, text, finalUrl: res.url || url };
  } catch {
    clearTimeout(timer);
    return { ok: false, status: 0, text: "", finalUrl: url };
  }
}

/**
 * Parses standard RSS 2.0 / Atom XML or JSONFeed into normalized SocialPostItem[]
 */
function parseFeedPayloadToPosts(
  payload: string,
  profile: SocialProfile,
): { posts: SocialPostItem[]; discoveredAvatar?: string; discoveredName?: string } {
  const posts: SocialPostItem[] = [];
  const trimmed = payload.trim();
  if (!trimmed) return { posts };

  // Check JSONFeed (v1)
  if (trimmed.startsWith("{")) {
    try {
      const jf = JSON.parse(trimmed) as {
        title?: string;
        icon?: string;
        avatar?: string;
        items?: Array<{
          id?: string;
          url?: string;
          title?: string;
          content_text?: string;
          content_html?: string;
          summary?: string;
          image?: string;
          date_published?: string;
        }>;
      };
      if (Array.isArray(jf.items)) {
        for (const it of jf.items.slice(0, profile.maxPosts || 6)) {
          const rawHtml = it.content_html || "";
          const imgMatch = rawHtml.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] || "";
          const content = stripHtmlToPlain(it.content_text || rawHtml || it.summary || it.title || "");
          const imageUrl = (it.image || imgMatch || "").replace(/^\/\//, "https://");
          if (!content && !imageUrl) continue;
          const postUrl = it.url || profile.profileUrl;
          const pubMs = it.date_published ? Date.parse(it.date_published) : NaN;
          posts.push({
            id: `sp-${profile.platform}-${shortHash(`${profile.id}:${it.id || postUrl}:${content.slice(0, 40)}`)}`,
            profileId: profile.id,
            platform: profile.platform,
            authorName: profile.displayName,
            authorHandle: profile.handle,
            authorAvatar: profile.avatarUrl || jf.icon || jf.avatar || "",
            verified: profile.verified,
            content,
            imageUrl,
            postUrl,
            publishedAt: Number.isFinite(pubMs) ? new Date(pubMs).toISOString() : new Date().toISOString(),
            likesCount: 0,
            commentsCount: 0,
            sharesCount: 0,
            pinned: false,
            enabled: true,
            isManual: false,
          });
        }
        return {
          posts,
          discoveredAvatar: jf.icon || jf.avatar,
          discoveredName: jf.title ? stripHtmlToPlain(jf.title).slice(0, 80) : undefined,
        };
      }
    } catch {
      /* fall through to XML */
    }
  }

  // RSS 2.0 (<item>) or Atom (<entry>)
  const channelImg =
    trimmed.match(/<image>\s*[\s\S]*?<url>([^<]+)<\/url>[\s\S]*?<\/image>/i)?.[1]?.trim() || "";
  const channelTitle =
    trimmed
      .match(/<channel>[\s\S]*?<title>([\s\S]*?)<\/title>/i)?.[1]
      ?.replace(/RSS.*$/i, "")
      .trim() || "";

  const itemBlocks =
    trimmed.match(/<item[\s>][\s\S]*?<\/item>/gi) ??
    trimmed.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ??
    [];

  for (const block of itemBlocks.slice(0, profile.maxPosts || 6)) {
    const pickTag = (tag: string) =>
      block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1]?.trim() ?? "";

    const rawTitle = pickTag("title");
    const rawDesc = pickTag("content:encoded") || pickTag("description") || pickTag("content") || pickTag("summary");
    let link =
      pickTag("link") ||
      block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1]?.trim() ||
      profile.profileUrl;
    link = decodeHtmlEntities(link).trim();
    // Rewrite nitter/xcancel links back to canonical x.com so users open the real X post!
    if (profile.platform === "x") {
      link = link.replace(/^https?:\/\/(?:xcancel\.com|nitter\.[^/]+)\//i, "https://x.com/");
    }

    let imageUrl =
      block.match(/<media:content[^>]+url=["']([^"']+)["']/i)?.[1] ||
      block.match(/<enclosure[^>]+url=["']([^"']+)["']/i)?.[1] ||
      block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)?.[1] ||
      decodeHtmlEntities(rawDesc).match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ||
      "";
    imageUrl = decodeHtmlEntities(imageUrl).replace(/^\/\//, "https://").trim();
    if (/emoji|1x1|pixel|avatar_small/i.test(imageUrl)) imageUrl = "";

    const textCandidate = stripHtmlToPlain(rawDesc || rawTitle);
    const content = (textCandidate || stripHtmlToPlain(rawTitle))
      .replace(/^RT by @[A-Za-z0-9_]+:\s*/i, "")
      .trim();
    if (!content && !imageUrl) continue;

    const rawDate = pickTag("pubDate") || pickTag("published") || pickTag("updated") || pickTag("dc:date");
    const parsedMs = rawDate ? Date.parse(decodeHtmlEntities(rawDate)) : NaN;

    posts.push({
      id: `sp-${profile.platform}-${shortHash(`${profile.id}:${link}:${content.slice(0, 48)}`)}`,
      profileId: profile.id,
      platform: profile.platform,
      authorName: profile.displayName,
      authorHandle: profile.handle,
      authorAvatar: profile.avatarUrl || decodeHtmlEntities(channelImg),
      verified: profile.verified,
      content,
      imageUrl,
      postUrl: link || profile.profileUrl,
      publishedAt: Number.isFinite(parsedMs) ? new Date(parsedMs).toISOString() : new Date().toISOString(),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      pinned: false,
      enabled: true,
      isManual: false,
    });
  }

  return {
    posts,
    discoveredAvatar: channelImg ? decodeHtmlEntities(channelImg) : undefined,
    discoveredName: channelTitle ? stripHtmlToPlain(channelTitle).slice(0, 80) : undefined,
  };
}

/**
 * Strategy A for X (Twitter): Official X Syndication Embedded Timeline endpoint (`syndication.twitter.com`)
 */
async function fetchXProfileViaSyndication(profile: SocialProfile, handleSlug: string): Promise<{
  posts: SocialPostItem[];
  discoveredAvatar?: string;
  discoveredName?: string;
  discoveredVerified?: boolean;
}> {
  const cleanHandle = handleSlug.replace(/^@+/, "").trim();
  if (!cleanHandle) return { posts: [] };

  const url = `https://syndication.twitter.com/srv/timeline-profile/screen-name/${encodeURIComponent(cleanHandle)}?dnt=true&lang=ar`;
  const res = await fetchTextWithTimeout(url, 6500, {
    referer: "https://platform.twitter.com/",
  });
  if (!res.ok || !res.text) return { posts: [] };

  const nextMatch = res.text.match(
    /<script\s+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!nextMatch?.[1]) return { posts: [] };

  try {
    const json = JSON.parse(nextMatch[1]) as {
      props?: {
        pageProps?: {
          timeline?: {
            entries?: Array<{
              type?: string;
              content?: {
                tweet?: {
                  id_str?: string;
                  full_text?: string;
                  text?: string;
                  created_at?: string;
                  favorite_count?: number;
                  reply_count?: number;
                  retweet_count?: number;
                  permalink?: string;
                  user?: {
                    name?: string;
                    screen_name?: string;
                    profile_image_url_https?: string;
                    verified?: boolean;
                    is_blue_verified?: boolean;
                  };
                  entities?: {
                    media?: Array<{ media_url_https?: string; type?: string }>;
                  };
                  extended_entities?: {
                    media?: Array<{ media_url_https?: string; type?: string }>;
                  };
                };
              };
            }>;
          };
        };
      };
    };

    const entries = json.props?.pageProps?.timeline?.entries ?? [];
    const posts: SocialPostItem[] = [];
    let discoveredAvatar: string | undefined;
    let discoveredName: string | undefined;
    let discoveredVerified: boolean | undefined;

    for (const entry of entries) {
      const tw = entry?.content?.tweet;
      if (!tw) continue;
      const rawText = (tw.full_text || tw.text || "")
        .replace(/https:\/\/t\.co\/[A-Za-z0-9]+/g, "")
        .trim();
      const mediaArr = tw.extended_entities?.media ?? tw.entities?.media ?? [];
      const photoUrl = mediaArr[0]?.media_url_https || "";
      if (!rawText && !photoUrl) continue;

      const uName = tw.user?.name?.trim();
      const uScreen = tw.user?.screen_name?.trim() || cleanHandle;
      const uAvatar = (tw.user?.profile_image_url_https || "").replace("_normal.", "_400x400.");
      if (!discoveredAvatar && uAvatar) discoveredAvatar = uAvatar;
      if (!discoveredName && uName) discoveredName = uName;
      if (discoveredVerified === undefined && (tw.user?.is_blue_verified || tw.user?.verified)) {
        discoveredVerified = true;
      }

      const idStr = tw.id_str || shortHash(rawText);
      const postUrl = tw.permalink
        ? `https://x.com${tw.permalink}`
        : `https://x.com/${uScreen}/status/${idStr}`;
      const createdMs = tw.created_at ? Date.parse(tw.created_at) : NaN;

      posts.push({
        id: `sp-x-${idStr}`,
        profileId: profile.id,
        platform: "x",
        authorName: profile.displayName || uName || `@${uScreen}`,
        authorHandle: profile.handle || `@${uScreen}`,
        authorAvatar: profile.avatarUrl || uAvatar,
        verified: profile.verified || Boolean(tw.user?.is_blue_verified || tw.user?.verified),
        content: decodeHtmlEntities(rawText).slice(0, 600),
        imageUrl: photoUrl,
        postUrl,
        publishedAt: Number.isFinite(createdMs)
          ? new Date(createdMs).toISOString()
          : new Date().toISOString(),
        likesCount: Number(tw.favorite_count) || 0,
        commentsCount: Number(tw.reply_count) || 0,
        sharesCount: Number(tw.retweet_count) || 0,
        pinned: false,
        enabled: true,
        isManual: false,
      });

      if (posts.length >= (profile.maxPosts || 6)) break;
    }

    return { posts, discoveredAvatar, discoveredName, discoveredVerified };
  } catch {
    return { posts: [] };
  }
}

/**
 * Strategy B for Facebook Pages: Official Facebook Page Timeline Plugin HTML (`facebook.com/plugins/page.php`)
 */
async function fetchFacebookPageViaPlugin(profile: SocialProfile): Promise<{
  posts: SocialPostItem[];
  discoveredAvatar?: string;
  discoveredName?: string;
}> {
  const pluginUrl = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
    profile.profileUrl,
  )}&tabs=timeline&width=500&height=800&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=false`;

  const res = await fetchTextWithTimeout(pluginUrl, 6800, {
    referer: "https://rahatpost.com/",
  });
  if (!res.ok || !res.text) return { posts: [] };

  const html = res.text;
  const discoveredName =
    decodeHtmlEntities(
      html.match(/class=["'][^"']*_1dro[^"']*["'][^>]*>[\s\S]*?<a[^>]*>([^<]+)<\/a>/i)?.[1] ||
        html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ||
        "",
    )
      .replace(/\s*[-|]\s*Facebook.*$/i, "")
      .trim() || undefined;

  const avatarCandidate =
    decodeHtmlEntities(
      html.match(/<img[^>]+class=["'][^"']*(?:_1drn|profpic|img)[^"']*["'][^>]+src=["']([^"']+scontent[^"']+)["']/i)?.[1] ||
        "",
    ) || undefined;

  const posts: SocialPostItem[] = [];
  // Extract story blocks rendered inside the Page Timeline Plugin (`userContentWrapper` / `_5pcr` / `userContent`)
  const storyChunks = html.split(/class=["'][^"']*(?:userContentWrapper|_5pcr|_4-u2)[^"']*["']/i).slice(1);

  for (const chunk of storyChunks) {
    const msgMatches = Array.from(
      chunk.matchAll(/<div[^>]+class=["'][^"']*userContent[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi),
    );
    const pMatches = Array.from(chunk.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi));
    const rawMsg =
      msgMatches.map((m) => stripHtmlToPlain(m[1])).join(" ").trim() ||
      pMatches.map((m) => stripHtmlToPlain(m[1])).join(" ").trim();

    // Find full post photo (scontent) excluding tiny icons/avatars
    const imgMatches = Array.from(
      chunk.matchAll(/<img[^>]+src=["']([^"']+scontent[^"']+)["'][^>]*>/gi),
    );
    let postImg = "";
    for (const im of imgMatches) {
      const tag = im[0];
      const src = decodeHtmlEntities(im[1]);
      if (/p50x50|s50x50|p40x40|cp0|emoji/i.test(src) || /width=["'](?:16|20|24|32|40|50)["']/i.test(tag)) {
        continue;
      }
      postImg = src;
      break;
    }

    if (!rawMsg && !postImg) continue;

    const utime = Number(chunk.match(/data-utime=["'](\d{9,12})["']/i)?.[1] || 0);
    const hrefRel =
      chunk.match(/href=["']([^"']*(?:\/posts\/|\/photos\/|\/videos\/|story_fbid=)[^"']*)["']/i)?.[1] || "";
    const postUrl = hrefRel
      ? decodeHtmlEntities(hrefRel.startsWith("http") ? hrefRel : `https://www.facebook.com${hrefRel}`)
      : profile.profileUrl;

    posts.push({
      id: `sp-fb-${shortHash(`${profile.id}:${utime || postUrl}:${rawMsg.slice(0, 48)}`)}`,
      profileId: profile.id,
      platform: "facebook",
      authorName: profile.displayName || discoveredName || "صفحة فيسبوك",
      authorHandle: profile.handle,
      authorAvatar: profile.avatarUrl || avatarCandidate || "",
      verified: profile.verified,
      content: rawMsg.slice(0, 600),
      imageUrl: postImg,
      postUrl,
      publishedAt: utime > 0 ? new Date(utime * 1000).toISOString() : new Date().toISOString(),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      pinned: false,
      enabled: true,
      isManual: false,
    });

    if (posts.length >= (profile.maxPosts || 6)) break;
  }

  return { posts, discoveredAvatar: avatarCandidate, discoveredName };
}

/**
 * Multi-layer fetcher for a single SocialProfile (Facebook or X).
 */
async function syncOneProfile(profile: SocialProfile): Promise<{
  updatedProfile: SocialProfile;
  fetchedPosts: SocialPostItem[];
}> {
  const parsed = parseSocialProfileInput(profile.profileUrl || profile.handle, profile.platform);
  let posts: SocialPostItem[] = [];
  let discoveredAvatar = profile.avatarUrl;
  let discoveredName = profile.displayName;
  let syncStatus: SocialProfile["lastSyncStatus"] = "idle";
  let syncMsg = "";

  // Layer 1: Explicit Custom RSS / Direct RSS URL
  const rssTarget = profile.customRssUrl || (parsed.isDirectRss ? profile.profileUrl : "");
  if (rssTarget) {
    const res = await fetchTextWithTimeout(rssTarget, 6500);
    if (res.ok && res.text) {
      const feedOut = parseFeedPayloadToPosts(res.text, profile);
      posts = feedOut.posts;
      if (!discoveredAvatar && feedOut.discoveredAvatar) discoveredAvatar = feedOut.discoveredAvatar;
      if (feedOut.discoveredName && (!discoveredName || discoveredName === "صفحة فيسبوك" || discoveredName === "حساب X")) {
        discoveredName = feedOut.discoveredName;
      }
      if (posts.length > 0) {
        syncStatus = "ok";
        syncMsg = `تم جلب ${posts.length} منشورات عبر رابط التغذية المباشر`;
      }
    }
  }

  // Layer 2: Platform-native timelines
  if (posts.length === 0 && profile.platform === "x") {
    const slug = parsed.slug || profile.handle.replace(/^@+/, "");
    const synd = await fetchXProfileViaSyndication(profile, slug);
    if (synd.posts.length > 0) {
      posts = synd.posts;
      if (!discoveredAvatar && synd.discoveredAvatar) discoveredAvatar = synd.discoveredAvatar;
      if (synd.discoveredName && (!discoveredName || discoveredName === slug || discoveredName === "حساب X")) {
        discoveredName = synd.discoveredName;
      }
      syncStatus = "ok";
      syncMsg = `تم جلب ${posts.length} منشورات حديثة من X تلقائياً`;
    } else if (slug) {
      // Fallback to public X RSS mirrors
      const mirrors = [
        `https://xcancel.com/${encodeURIComponent(slug)}/rss`,
        `https://nitter.privacydev.net/${encodeURIComponent(slug)}/rss`,
        `https://nitter.poast.org/${encodeURIComponent(slug)}/rss`,
      ];
      for (const mUrl of mirrors) {
        const mRes = await fetchTextWithTimeout(mUrl, 5000);
        if (mRes.ok && mRes.text && /<item[\s>]/i.test(mRes.text)) {
          const feedOut = parseFeedPayloadToPosts(mRes.text, profile);
          if (feedOut.posts.length > 0) {
            posts = feedOut.posts;
            if (!discoveredAvatar && feedOut.discoveredAvatar) discoveredAvatar = feedOut.discoveredAvatar;
            syncStatus = "ok";
            syncMsg = `تم جلب ${posts.length} منشورات من X عبر مرآة التغذية`;
            break;
          }
        }
      }
    }
  }

  if (posts.length === 0 && profile.platform === "facebook") {
    const fbPlug = await fetchFacebookPageViaPlugin(profile);
    if (fbPlug.discoveredAvatar && !discoveredAvatar) discoveredAvatar = fbPlug.discoveredAvatar;
    if (
      fbPlug.discoveredName &&
      (!discoveredName || discoveredName === parsed.slug || discoveredName === "صفحة فيسبوك")
    ) {
      discoveredName = fbPlug.discoveredName;
    }
    if (fbPlug.posts.length > 0) {
      posts = fbPlug.posts;
      syncStatus = "ok";
      syncMsg = `تم جلب ${posts.length} منشورات من صفحة فيسبوك تلقائياً`;
    } else if (parsed.slug) {
      // Try OpenRSS public Facebook feed mirror + OpenGraph page metadata
      const openRssRes = await fetchTextWithTimeout(
        `https://openrss.org/www.facebook.com/${encodeURIComponent(parsed.slug)}`,
        5000,
      );
      if (openRssRes.ok && /<item[\s>]|<entry[\s>]/i.test(openRssRes.text)) {
        const feedOut = parseFeedPayloadToPosts(openRssRes.text, profile);
        if (feedOut.posts.length > 0) {
          posts = feedOut.posts;
          syncStatus = "ok";
          syncMsg = `تم جلب ${posts.length} منشورات عامة من فيسبوك`;
        }
      }

      if (posts.length === 0) {
        const ogRes = await fetchTextWithTimeout(profile.profileUrl, 5500);
        if (ogRes.ok && ogRes.text) {
          const pickMeta = (prop: string) =>
            ogRes.text.match(
              new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, "i"),
            )?.[1] ||
            ogRes.text.match(
              new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, "i"),
            )?.[1] ||
            "";
          const ogTitle = decodeHtmlEntities(pickMeta("og:title"))
            .replace(/\s*[-|]\s*Facebook.*$/i, "")
            .trim();
          const ogImg = decodeHtmlEntities(pickMeta("og:image")).trim();
          const ogDesc = decodeHtmlEntities(pickMeta("og:description")).trim();
          if (ogTitle && (!discoveredName || discoveredName === parsed.slug || discoveredName === "صفحة فيسبوك")) {
            discoveredName = ogTitle.slice(0, 80);
          }
          if (ogImg && !discoveredAvatar) discoveredAvatar = ogImg;
          if (ogDesc && ogDesc.length > 25 && !/log in|تسجيل الدخول/i.test(ogDesc)) {
            posts.push({
              id: `sp-fb-og-${shortHash(`${profile.id}:${ogDesc.slice(0, 60)}`)}`,
              profileId: profile.id,
              platform: "facebook",
              authorName: discoveredName || profile.displayName,
              authorHandle: profile.handle,
              authorAvatar: discoveredAvatar || "",
              verified: profile.verified,
              content: ogDesc.slice(0, 500),
              imageUrl: ogImg,
              postUrl: profile.profileUrl,
              publishedAt: new Date().toISOString(),
              likesCount: 0,
              commentsCount: 0,
              sharesCount: 0,
              pinned: false,
              enabled: true,
              isManual: false,
            });
          }
        }
      }
    }
  }

  if (posts.length === 0) {
    syncStatus = "partial";
    syncMsg =
      profile.platform === "facebook"
        ? "تم ربط الصفحة — إذا كانت الصفحة تقيد الجلب المباشر، الصق رابط منشور مباشر بالأسفل أو أضف رابط RSS"
        : "تم ربط الحساب — لم يُعثر على منشورات عامة جديدة حالياً، يمكنك أيضاً لصق رابط تغريدة مباشرة بالأسفل";
  }

  // Stamp latest author displayName & avatar onto fetched posts
  const finalPosts = posts.map((p) => ({
    ...p,
    authorName: discoveredName || p.authorName,
    authorAvatar: discoveredAvatar || p.authorAvatar,
  }));

  const updatedProfile: SocialProfile = {
    ...profile,
    displayName: discoveredName || profile.displayName,
    avatarUrl: discoveredAvatar || profile.avatarUrl,
    lastSyncAt: new Date().toISOString(),
    lastSyncStatus: syncStatus,
    lastSyncMessage: syncMsg,
    fetchedCount: finalPosts.length > 0 ? finalPosts.length : profile.fetchedCount,
  };

  return { updatedProfile, fetchedPosts: finalPosts };
}

/**
 * Merges newly fetched profile posts with existing manual/pinned/cached posts cleanly without duplicates.
 */
function mergeSyncedPosts(
  existingPosts: SocialPostItem[],
  syncedProfileIds: Set<string>,
  newlyFetched: SocialPostItem[],
): SocialPostItem[] {
  // Preserve manual posts, pinned posts, and posts from profiles NOT synced in this pass
  const preserved = existingPosts.filter(
    (p) => p.isManual || p.pinned || !syncedProfileIds.has(p.profileId),
  );

  // If a synced profile returned 0 posts on a transient network hiccup, preserve its previous cached posts!
  const fetchedByProfile = new Map<string, number>();
  for (const np of newlyFetched) {
    fetchedByProfile.set(np.profileId, (fetchedByProfile.get(np.profileId) ?? 0) + 1);
  }
  const fallbackCached = existingPosts.filter(
    (p) =>
      !p.isManual &&
      !p.pinned &&
      syncedProfileIds.has(p.profileId) &&
      (fetchedByProfile.get(p.profileId) ?? 0) === 0,
  );

  const combined = [...newlyFetched, ...preserved, ...fallbackCached];
  const seenKeys = new Set<string>();
  const deduped: SocialPostItem[] = [];

  for (const item of combined) {
    const key = `${item.platform}:${item.postUrl}:${item.content.slice(0, 55)}`;
    if (seenKeys.has(item.id) || seenKeys.has(key)) continue;
    seenKeys.add(item.id);
    seenKeys.add(key);
    deduped.push(item);
  }

  // Sort: pinned first, then newest publishedAt first
  deduped.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0);
  });

  return deduped.slice(0, 100);
}

/**
 * Public loader for `<SocialPostsHomeSlider />`.
 * STRICTLY enforces `enabled === false` privacy: returns zero posts unless enabled OR authenticated admin preview (`?socialPreview=1`).
 */
export const getPublicSocialFeed = createServerFn({ method: "GET" })
  .inputValidator((input?: { preview?: boolean }) => ({
    preview: Boolean(input?.preview),
  }))
  .handler(
    async ({
      data,
    }): Promise<{
      enabled: boolean;
      isPreview: boolean;
      settings: SocialFeedSettings;
      posts: SocialPostItem[];
    }> => {
      let store = await readSocialStore();
      const isPubliclyActive = store.settings.enabled && store.settings.showOnHome;
      const isAdminPreview = !isPubliclyActive && Boolean(data?.preview) && (await hasAdminPermission());

      if (!isPubliclyActive && !isAdminPreview) {
        return {
          enabled: false,
          isPreview: false,
          settings: { ...store.settings, enabled: false },
          posts: [],
        };
      }

      // Background auto-sync check when autoFetchEnabled is true and cache is older than refreshIntervalMin
      if (store.settings.autoFetchEnabled && store.profiles.some((p) => p.enabled)) {
        const lastMs = store.lastGlobalSyncAt ? Date.parse(store.lastGlobalSyncAt) : 0;
        const intervalMs = Math.max(5, store.settings.refreshIntervalMin || 15) * 60_000;
        if (!lastMs || Date.now() - lastMs >= intervalMs) {
          // Non-blocking background sync so SSR/CSR stays fast!
          void (async () => {
            try {
              const activeProfiles = store.profiles.filter((p) => p.enabled);
              const results = await Promise.all(activeProfiles.map((p) => syncOneProfile(p)));
              const updatedMap = new Map(results.map((r) => [r.updatedProfile.id, r.updatedProfile]));
              const allNew = results.flatMap((r) => r.fetchedPosts);
              const nextStore: SocialFeedStoreConfig = {
                ...store,
                profiles: store.profiles.map((p) => updatedMap.get(p.id) ?? p),
                posts: mergeSyncedPosts(
                  store.posts,
                  new Set(activeProfiles.map((p) => p.id)),
                  allNew,
                ),
                lastGlobalSyncAt: new Date().toISOString(),
              };
              await writeSocialStore(nextStore);
            } catch {
              /* ignore background refresh error */
            }
          })();
        }
      }

      const activeProfileIds = new Set(store.profiles.filter((p) => p.enabled).map((p) => p.id));
      const visiblePosts = store.posts
        .filter((p) => p.enabled && (p.isManual || activeProfileIds.size === 0 || activeProfileIds.has(p.profileId)))
        .slice(0, store.settings.maxSlidesOnHome || 10);

      return {
        enabled: isPubliclyActive,
        isPreview: isAdminPreview,
        settings: store.settings,
        posts: visiblePosts,
      };
    },
  );

/** Admin: read full social feed config (including hidden/draft profiles & posts). */
export const adminGetSocialFeed = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ authed: boolean; store: SocialFeedStoreConfig }> => {
    if (!(await hasAdminPermission())) {
      return { authed: false, store: structuredClone(DEFAULT_SOCIAL_FEED_STORE) };
    }
    const store = await readSocialStore();
    return { authed: true, store };
  },
);

/** Admin: save full social feed config to PostgreSQL (`social_posts_feed_v1`). */
export const adminSaveSocialFeed = createServerFn({ method: "POST" })
  .inputValidator((input: { store: unknown }) => ({
    store: sanitizeSocialFeedStore(input?.store),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; store: SocialFeedStoreConfig }> => {
    if (!(await hasAdminPermission())) {
      return { ok: false, store: structuredClone(DEFAULT_SOCIAL_FEED_STORE) };
    }
    await writeSocialStore(data.store);
    return { ok: true, store: data.store };
  });

/**
 * Admin: On-demand sync for one profile (`profileId`) or all enabled profiles, persisting updated posts immediately!
 */
export const adminSyncSocialProfiles = createServerFn({ method: "POST" })
  .inputValidator((input: { store: unknown; profileId?: string }) => ({
    store: sanitizeSocialFeedStore(input?.store),
    profileId: String(input?.profileId ?? "").trim(),
  }))
  .handler(
    async ({
      data,
    }): Promise<{
      ok: boolean;
      fetchedTotal: number;
      store: SocialFeedStoreConfig;
    }> => {
      if (!(await hasAdminPermission())) {
        return { ok: false, fetchedTotal: 0, store: data.store };
      }

      const targets = data.profileId
        ? data.store.profiles.filter((p) => p.id === data.profileId)
        : data.store.profiles.filter((p) => p.enabled);

      if (targets.length === 0) {
        await writeSocialStore(data.store);
        return { ok: true, fetchedTotal: 0, store: data.store };
      }

      const results = await Promise.all(targets.map((p) => syncOneProfile(p)));
      const updatedMap = new Map(results.map((r) => [r.updatedProfile.id, r.updatedProfile]));
      const newlyFetched = results.flatMap((r) => r.fetchedPosts);

      // Remove untouched initial demo placeholders once real posts are fetched!
      const cleanedExisting =
        newlyFetched.length > 0
          ? data.store.posts.filter((p) => p.id !== "spost-fb-101" && p.id !== "spost-x-102")
          : data.store.posts;

      const nextStore: SocialFeedStoreConfig = sanitizeSocialFeedStore({
        ...data.store,
        profiles: data.store.profiles.map((p) => updatedMap.get(p.id) ?? p),
        posts: mergeSyncedPosts(
          cleanedExisting,
          new Set(targets.map((t) => t.id)),
          newlyFetched,
        ),
        lastGlobalSyncAt: new Date().toISOString(),
      });

      await writeSocialStore(nextStore);
      return {
        ok: true,
        fetchedTotal: newlyFetched.length,
        store: nextStore,
      };
    },
  );

/**
 * Admin: Import a single direct Facebook or X post URL (`x.com/.../status/...` or `facebook.com/.../posts/...`)
 * using FxTwitter JSON API / Twitter oEmbed / Facebook Post Plugin & OpenGraph metadata!
 */
export const adminImportSingleSocialPost = createServerFn({ method: "POST" })
  .inputValidator((input: { postUrl: string; profileId?: string }) => ({
    postUrl: String(input?.postUrl ?? "").trim().slice(0, 600),
    profileId: String(input?.profileId ?? "").trim().slice(0, 48),
  }))
  .handler(
    async ({
      data,
    }): Promise<{
      ok: boolean;
      post?: SocialPostItem;
      message: string;
    }> => {
      if (!(await hasAdminPermission()) || !/^https?:\/\//i.test(data.postUrl)) {
        return { ok: false, message: "يرجى إدخال رابط منشور صحيح يبدأ بـ https://" };
      }

      const url = data.postUrl;
      const platform: SocialPlatform = /(?:x\.com|twitter\.com|fxtwitter|vxtwitter)/i.test(url)
        ? "x"
        : "facebook";

      // 1. X / Twitter single status URL -> FxTwitter public API + oEmbed fallback
      if (platform === "x") {
        const stMatch = url.match(/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)/i);
        if (stMatch) {
          const [, screenName, statusId] = stMatch;
          const fxRes = await fetchTextWithTimeout(
            `https://api.fxtwitter.com/${encodeURIComponent(screenName)}/status/${encodeURIComponent(statusId)}`,
            6000,
          );
          if (fxRes.ok && fxRes.text.startsWith("{")) {
            try {
              const fx = JSON.parse(fxRes.text) as {
                tweet?: {
                  text?: string;
                  created_timestamp?: number;
                  likes?: number;
                  replies?: number;
                  retweets?: number;
                  author?: {
                    name?: string;
                    screen_name?: string;
                    avatar_url?: string;
                  };
                  media?: {
                    photos?: Array<{ url?: string }>;
                    videos?: Array<{ thumbnail_url?: string }>;
                  };
                };
              };
              if (fx.tweet) {
                const tw = fx.tweet;
                const photo =
                  tw.media?.photos?.[0]?.url || tw.media?.videos?.[0]?.thumbnail_url || "";
                const post: SocialPostItem = {
                  id: `sp-x-${statusId}`,
                  profileId: data.profileId || "manual",
                  platform: "x",
                  authorName: tw.author?.name || screenName,
                  authorHandle: `@${tw.author?.screen_name || screenName}`,
                  authorAvatar: tw.author?.avatar_url || "",
                  verified: true,
                  content: (tw.text || "").slice(0, 600),
                  imageUrl: photo,
                  postUrl: `https://x.com/${screenName}/status/${statusId}`,
                  publishedAt: tw.created_timestamp
                    ? new Date(tw.created_timestamp * 1000).toISOString()
                    : new Date().toISOString(),
                  likesCount: Number(tw.likes) || 0,
                  commentsCount: Number(tw.replies) || 0,
                  sharesCount: Number(tw.retweets) || 0,
                  pinned: false,
                  enabled: true,
                  isManual: true,
                };
                return { ok: true, post, message: "تم استيراد تغريدة X بنجاح" };
              }
            } catch {
              /* fallback to oEmbed */
            }
          }

          const oeRes = await fetchTextWithTimeout(
            `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`,
            5500,
          );
          if (oeRes.ok && oeRes.text.startsWith("{")) {
            try {
              const oe = JSON.parse(oeRes.text) as { author_name?: string; html?: string };
              const text = stripHtmlToPlain(oe.html || "");
              if (text) {
                return {
                  ok: true,
                  post: {
                    id: `sp-x-${statusId}`,
                    profileId: data.profileId || "manual",
                    platform: "x",
                    authorName: oe.author_name || screenName,
                    authorHandle: `@${screenName}`,
                    authorAvatar: "",
                    verified: true,
                    content: text.slice(0, 600),
                    imageUrl: "",
                    postUrl: `https://x.com/${screenName}/status/${statusId}`,
                    publishedAt: new Date().toISOString(),
                    likesCount: 0,
                    commentsCount: 0,
                    sharesCount: 0,
                    pinned: false,
                    enabled: true,
                    isManual: true,
                  },
                  message: "تم استيراد نص المنشور من X بنجاح",
                };
              }
            } catch {
              /* ignore */
            }
          }
        }
      }

      // 2. Facebook post URL or general OpenGraph extraction
      const ogRes = await fetchTextWithTimeout(url, 6500);
      if (ogRes.ok && ogRes.text) {
        const pickMeta = (prop: string) =>
          ogRes.text.match(
            new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, "i"),
          )?.[1] ||
          ogRes.text.match(
            new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, "i"),
          )?.[1] ||
          "";

        const rawTitle = decodeHtmlEntities(pickMeta("og:title") || pickMeta("twitter:title"))
          .replace(/\s*\|\s*Facebook.*$/i, "")
          .trim();
        const rawDesc = decodeHtmlEntities(
          pickMeta("og:description") || pickMeta("twitter:description"),
        ).trim();
        const rawImg = decodeHtmlEntities(pickMeta("og:image") || pickMeta("twitter:image")).trim();

        const content = (rawDesc || rawTitle).slice(0, 600);
        if (content || rawImg) {
          const parsedProf = parseSocialProfileInput(url, platform);
          return {
            ok: true,
            post: {
              id: `sp-${platform}-${shortHash(`${url}:${Date.now()}`)}`,
              profileId: data.profileId || "manual",
              platform,
              authorName: rawTitle.slice(0, 75) || parsedProf.inferredDisplayName,
              authorHandle: parsedProf.handle,
              authorAvatar: "",
              verified: true,
              content: content || "منشور مميز عبر منصات التواصل الاجتماعي",
              imageUrl: rawImg,
              postUrl: ogRes.finalUrl || url,
              publishedAt: new Date().toISOString(),
              likesCount: 0,
              commentsCount: 0,
              sharesCount: 0,
              pinned: false,
              enabled: true,
              isManual: true,
            },
            message: "تم استيراد بيانات المنشور بنجاح",
          };
        }
      }

      return {
        ok: false,
        message: "تعذر قراءة المنشور تلقائياً (قد يكون خاصاً) — يمكنك إضافته يدوياً في ثوانٍ من زر منشور جديد",
      };
    },
  );
