import { test, expect } from "@playwright/test";

test("loads the configured Umami script on home and legal pages", async ({
  page,
}) => {
  let scriptRequests = 0;
  await page.route("https://analytics.ahmeto.com/**", (route) => {
    if (route.request().url().endsWith("/script.js")) scriptRequests += 1;
    return route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "",
    });
  });

  for (const path of ["/", "/legal"]) {
    await page.goto(path);
    const script = page.locator(
      'script[src="https://analytics.ahmeto.com/script.js"]',
    );
    await expect(script).toHaveCount(1);
    await expect(script).toHaveAttribute("async", "");
    await expect(script).toHaveAttribute(
      "data-website-id",
      "4b0a1c99-6fd2-474d-a7d2-b77b33df9cf2",
    );
    await expect(script).toHaveAttribute("data-exclude-search", "true");
    await expect(script).toHaveAttribute("data-exclude-hash", "true");
    await expect(script).toHaveAttribute(
      "data-before-send",
      "spoticulumUmamiBeforeSend",
    );
  }
  await expect.poll(() => scriptRequests).toBe(2);
});

test("allows only public page URLs and known click names in Umami payloads", async ({
  page,
}) => {
  await page.route("https://analytics.ahmeto.com/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.goto("/");

  const payloads = await page.evaluate(() => {
    const filter = window.spoticulumUmamiBeforeSend;
    if (!filter) throw new Error("Missing Umami payload filter");

    const payload = {
      website: "unexpected-website-id",
      url: location.origin + "/collection/?code=oauth-code#access_token=secret",
      hostname: "private-host.example",
      title: "Spoticulum of Test Listener",
      referrer: "https://example.com/users/listener@example.com",
      id: "spotify-user-id",
      data: { email: "listener@example.com", token: "spotify-token" },
      ip: "192.0.2.1",
      screen: "1920x1080",
      language: "en-US",
      userAgent: "browser details",
      futureField: "unknown metadata",
    };

    return {
      pageview: filter("event", payload),
      click: filter("event", { ...payload, name: "select_artists" }),
      identify: filter("identify", payload),
      performance: filter("performance", payload),
      unknownEvent: filter("event", {
        ...payload,
        name: "listener@example.com",
      }),
      unknownPath: filter("event", {
        ...payload,
        url: "/users/spotify-user-id",
      }),
      externalUrl: filter("event", { ...payload, url: "https://example.com/" }),
      malformedUrl: filter("event", { ...payload, url: "https://[" }),
    };
  });

  const expected = {
    website: "4b0a1c99-6fd2-474d-a7d2-b77b33df9cf2",
    url: "https://spoticulum.ahmeto.com/collection",
  };
  expect(payloads).toEqual({
    pageview: expected,
    click: { ...expected, name: "select_artists" },
    identify: null,
    performance: null,
    unknownEvent: null,
    unknownPath: null,
    externalUrl: null,
    malformedUrl: null,
  });
});
