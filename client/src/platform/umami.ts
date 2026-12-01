const analyticsEvents = [
  "connect_with_spotify",
  "select_albums",
  "select_artists",
  "download_collection",
] as const;
type AnalyticsEvent = (typeof analyticsEvents)[number];
const publicPaths = ["/", "/collection", "/legal"];

type UmamiOptions = {
  scriptUrl: string;
  websiteId: string;
  siteOrigin: string;
};

declare global {
  interface Window {
    umami?: { track: (event: AnalyticsEvent) => Promise<void> };
    spoticulumUmamiBeforeSend?: (
      type: string,
      payload: Record<string, unknown>,
    ) => Record<string, unknown> | null;
  }
}

export function installUmami({
  scriptUrl,
  websiteId,
  siteOrigin,
}: UmamiOptions): void {
  const scriptId = "umami-tracker";
  if (document.getElementById(scriptId)) return;

  window.spoticulumUmamiBeforeSend = (type, payload) => {
    if (type !== "event" || typeof payload.url !== "string") return null;

    const name = analyticsEvents.find((event) => event === payload.name);
    if (payload.name !== undefined && !name) return null;

    const origin = window.location.origin;
    let url: URL;
    try {
      url = new URL(payload.url, origin);
    } catch {
      return null;
    }

    const path = url.pathname.toLowerCase().replace(/\/+$/, "") || "/";
    if (url.origin !== origin || !publicPaths.includes(path)) return null;

    // Rebuild the payload so tracker defaults and future fields stay local.
    return {
      website: websiteId,
      url: siteOrigin + path,
      ...(name ? { name } : {}),
    };
  };

  const script = document.createElement("script");
  script.id = scriptId;
  script.async = true;
  script.src = scriptUrl;
  script.dataset.websiteId = websiteId;
  script.dataset.excludeSearch = "true";
  script.dataset.excludeHash = "true";
  script.dataset.beforeSend = "spoticulumUmamiBeforeSend";
  document.head.append(script);
}

export async function trackEvent(event: AnalyticsEvent): Promise<void> {
  try {
    await window.umami?.track(event);
  } catch {
    // Analytics failures must never interrupt the interaction.
  }
}
