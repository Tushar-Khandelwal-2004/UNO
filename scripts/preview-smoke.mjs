import { chromium, expect } from "@playwright/test";

const url = process.env.PREVIEW_URL;
const backend = process.env.NEXT_PUBLIC_REALTIME_URL;
if (!url || !backend) throw new Error("Provide the preview frontend and realtime URLs");
const socketOrigin = new URL(backend).origin.replace(/^https:/, "wss:");
const browser = await chromium.launch();
try {
  const host = await browser.newPage();
  const guest = await browser.newPage({ viewport: { width: 390, height: 844 } });
  for (const page of [host, guest]) {
    page.setDefaultTimeout(15000);
    page.on("pageerror", error => console.error(error.message));
  }
  await host.goto(url);
  await expect(host).toHaveURL(new URL(url).href);
  await host.getByLabel("Your name").fill("Preview host");
  const connection = host.waitForEvent("websocket", ws => ws.url().startsWith(socketOrigin + "/rooms/new?"));
  await host.getByRole("button", { name: "Create room", exact: true }).click();
  await connection;
  await expect(host.locator("main")).toHaveAttribute("data-screen", "lobby", { timeout: 15000 });
  const code = new URL(host.url()).pathname.split("/").at(-1);
  await guest.goto(url + "/?room=" + code);
  await guest.getByLabel("Your name").fill("Preview guest");
  await guest.getByRole("button", { name: "Join room", exact: true }).click();
  await expect(host.locator("main")).toHaveAttribute("data-players", "2", { timeout: 15000 });
  await host.getByRole("button", { name: /Start game/ }).click();
  for (const page of [host, guest]) {
    await expect(page.locator("main")).toHaveAttribute("data-screen", "game", { timeout: 15000 });
  }
  console.log("Two independent players joined and started a game on " + url);
} finally {
  await browser.close();
}
