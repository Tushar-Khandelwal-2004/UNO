import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, expect, type Browser, type Page } from "@playwright/test";
import { io, type Socket } from "socket.io-client";
import { createDeck, type Card } from "@uno/game-engine";
import type { PublicRoom } from "@uno/protocol";
import { createRealtimeServer } from "../apps/realtime/src/server.ts";

const webUrl = process.env.WEB_URL ?? "http://localhost:3000";
const realtimePort = Number(process.env.UI_PROOF_REALTIME_PORT ?? 4000);
const unoOnly = process.argv.includes("--uno-only");
const output = path.resolve(process.env.UI_PROOF_OUTPUT ?? (unoOnly ? "artifacts/uno-catch-proof" : "artifacts/uno-ui-proof/current"));
const viewports = [
  { width: 1920, height: 880 }, { width: 1366, height: 650 },
  { width: 1280, height: 720 }, { width: 1024, height: 768 },
  { width: 768, height: 1024 }, { width: 640, height: 360 },
  { width: 360, height: 640 },
].filter(({ width, height }) => !process.env.UI_PROOF_VIEWPORT || process.env.UI_PROOF_VIEWPORT.split(",").includes(`${width}x${height}`));

const runtime = createRealtimeServer({
  reactionDurationMs: unoOnly ? 2500 : 90_000,
  reactionCooldownMs: 0,
  webOrigin: new URL(webUrl).origin,
  setTimeout: (callback, delay) => setTimeout(callback, delay).unref(),
});
type Viewport = (typeof viewports)[number];
const rows: string[] = [];
const measurements: unknown[] = [];
const ids = Array.from({ length: 8 }, (_, index) => `proof-player-${index + 1}`);
const names = ["Alex", "Blair", "Casey", "Devon", "Ellis", "Frankie", "Gale", "Harper"];

async function send(socket: Socket, event: string, data?: object): Promise<PublicRoom> {
  const response = data === undefined
    ? await socket.timeout(5000).emitWithAck(event)
    : await socket.timeout(5000).emitWithAck(event, data);
  assert(response.ok, `${event}: ${response.message}`);
  return response.room;
}

async function join(id: string, name: string, code: string) {
  const socket = io(`http://localhost:${realtimePort}`, { auth: { guestId: id }, transports: ["websocket"], reconnection: false });
  try {
    await send(socket, "room:join", { roomCode: code, displayName: name });
    return socket;
  } catch (error) {
    socket.close();
    throw error;
  }
}

async function newRoom(browser: Browser, viewport: Viewport, fakeClock = false, hostName = names[0]!) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  if (fakeClock) await page.clock.install();
  await page.addInitScript("globalThis.__name = (fn) => fn;");
  page.on("pageerror", (error) => console.error("[browser]", error));
  await page.addInitScript((id) => localStorage.setItem("uno-guest-id", id), ids[0]);
  await page.goto(webUrl);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.getByLabel("Your name").fill(hostName);
  await page.getByRole("button", { name: "Create room", exact: true }).click();
  await expect(page.locator('[data-screen="lobby"]')).toBeVisible();
  return { page, context, code: new URL(page.url()).pathname.split("/").at(-1)! };
}

const viewportName = ({ width, height }: Viewport) => `${width}x${height}`;

async function capture(page: Page, viewport: Viewport, filename: string, screen: string, playerCount: number, cards?: number) {
  await page.setViewportSize(viewport);
  await expect(page.locator("main")).toHaveAttribute("data-players", String(playerCount));
  if (cards !== undefined) await expect(page.locator("main")).toHaveAttribute("data-hand-size", String(cards));
  await page.waitForTimeout(350);
  if (cards !== undefined) {
    // Removing a player can change the discard. The new card is in flight until it lands.
    await expect(page.locator('[data-layout-role="discard-pile"] [data-card-surface]')).toBeVisible();
  }
  const metrics = await page.evaluate(() => {
    const rect = (element: Element) => {
      const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
      return { left, top, right, bottom, width, height, x: (left + right) / 2, y: (top + bottom) / 2 };
    };
    const collect = (selector: string) => [...document.querySelectorAll(selector)].filter((node) => node.getClientRects().length).map(rect);
    const one = (selector: string) => collect(selector)[0];
    const table = one('[data-layout-role="table"]');
    const seats = collect("[data-seat-id]").sort((a, b) => Math.atan2(a.y - table!.y, a.x - table!.x) - Math.atan2(b.y - table!.y, b.x - table!.x));
    function collision(a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) {
      return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    }
    const boxes = [
      ["top", one('[data-layout-role="top-bar"]')],
      ["hand", one('[data-layout-role="hand-section"]')],
      ["actions", one('[data-layout-role="action-section"]')],
      ["draw", one("[data-card-top]")],
      ["discard", one('[data-layout-role="discard-pile"]')],
      ["chip", one('[data-layout-role="color-chip"]')],
      ["status", one('[data-layout-role="status-line"]')],
      ["chat", one('[data-testid="chat-button"]')],
      ["lobby-footer", one('[data-layout-role="lobby-footer"]')],
      ...collect('[data-layout-role="reaction-bubble"]').map((bubble, i) => [`bubble-${i}`, bubble] as const),
      ...collect('[data-layout-role="uno-missed"]').map((badge, i) => [`uno-missed-${i}`, badge] as const),
      ...seats.map((seat, i) => [`seat-${i}`, seat] as const),
      ...collect('[data-player-row]').map((row, i) => [`player-${i}`, row] as const),
      ...collect('[aria-label="Room rules"] label').map((row, i) => [`rule-${i}`, row] as const),
    ].filter((entry): entry is [string, ReturnType<typeof rect>] => Boolean(entry[1]));
    const overlaps = boxes.flatMap(([name, box], i) => boxes.slice(i + 1).filter(([, other]) => collision(box, other)).map(([other]) => `${name}/${other}`));
    const outside = boxes.filter(([, box]) => box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1).map(([name]) => name);
    const scroll = [document.scrollingElement, ...document.querySelectorAll("main, main *")].some((node) => {
      if (!node) return false;
      const style = getComputedStyle(node);
      const scrolls = (overflow: string) => node === document.scrollingElement || /auto|scroll/.test(overflow);
      return (scrolls(style.overflowY) && node.scrollHeight > node.clientHeight + 1) || (scrolls(style.overflowX) && node.scrollWidth > node.clientWidth + 1);
    });
    const hand = collect('[data-layout-role="hand-zone"] [data-card-surface]');
    const draw = one("[data-card-top]");
    const discard = one('[data-layout-role="discard-pile"] [data-card-surface]');
    const sizes = [draw, discard, ...hand].filter(Boolean).map((box) => [Number(box!.width.toFixed(3)), Number(box!.height.toFixed(3))]);
    const center = one('[data-testid="my-seat"]');
    const distances = seats.map(({ x, y }, index) => Math.hypot(x - seats[(index + 1) % seats.length]!.x, y - seats[(index + 1) % seats.length]!.y));
    const shell = document.querySelector("main")!;
    return { overlaps, outside, scroll, sizes, seats, distances, hand: hand.length, center, table, shell: [getComputedStyle(shell).position, shell.clientHeight, innerHeight] };
  }).catch((error) => { throw new Error(`${filename}: ${error}`); });
  const directory = path.join(output, viewportName(viewport));
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: path.join(directory, filename), timeout: 8000 });
  assert.deepEqual(metrics.shell, ["fixed", viewport.height, viewport.height]);
  assert.equal(metrics.scroll, false, `${filename}: scrolling`);
  assert.deepEqual(metrics.outside, [], `${filename}: out of bounds`);
  assert.deepEqual(metrics.overlaps, [], `${filename} at ${viewportName(viewport)}: overlaps`);
  if (cards !== undefined) {
    assert.equal(metrics.hand, cards);
    assert.equal(metrics.sizes.length, cards + 2);
    const [width, height] = metrics.sizes[0]!;
    assert(metrics.sizes.every(([w, h]) => Math.abs(width! - w!) <= 1 && Math.abs(height! - h!) <= 1), `Unequal cards: ${JSON.stringify(metrics.sizes)}`);
    assert.equal(metrics.seats.length, playerCount);
    assert(metrics.center && metrics.table && Math.abs(metrics.center.x - metrics.table.x) <= 1 && metrics.center.y > metrics.table.y);
    const ratio = Math.max(...metrics.distances) / Math.min(...metrics.distances);
    assert(ratio <= 2.15, `Uneven seat spacing: ${ratio}`);
    measurements.push({ viewport: viewportName(viewport), filename, cards, sizes: metrics.sizes, seats: metrics.seats.map(({ x, y }) => [x, y]), neighbourDistances: metrics.distances, ratio });
    console.log("[size]", viewportName(viewport), filename, `draw/discard/${cards} hand cards = ${width}×${height}px`);
    console.log("[seats]", viewportName(viewport), filename, JSON.stringify({ centers: metrics.seats.map(({ x, y }) => [Math.round(x), Math.round(y)]), neighbourDistances: metrics.distances.map(Math.round), ratio: ratio.toFixed(2) }));
  }
  rows.push(`| ${viewportName(viewport)} | ${screen} | ${playerCount} | ${cards ?? "—"} | 0 | none | ${viewportName(viewport)}/${filename} |`);
}

async function animation(page: Page, viewport: Viewport, count: number) {
  const directory = path.join(output, viewportName(viewport));
  await mkdir(directory, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const composites: { timestamp: number; data: string }[] = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    if (metadata.timestamp !== undefined) composites.push({ timestamp: metadata.timestamp * 1000, data });
    void cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => undefined);
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 1 });
  const frames: { ms: number; elapsed: number; timestamp: number; counts: number[]; hand: number; flights: { id: string; x: number; y: number }[]; screenshotOffset?: number }[] = [];
  await page.exposeBinding("recordDeal", (_, frame: (typeof frames)[number]) => {
    frames.push(frame);
  });
  await page.evaluate(() => {
    const capture = (ms: number, elapsed: number) => {
      const main = document.querySelector("main")!;
      const counts = [...main.querySelectorAll<HTMLElement>("[data-seat-id]")].map((node) => Number(node.dataset.presentedCount));
      const flights = [...main.querySelectorAll<HTMLElement>("[data-animation-flight]")].map((node) => {
        const { left, top } = node.getBoundingClientRect();
        return { id: node.dataset.animationFlight, x: Math.round(left), y: Math.round(top) };
      });
      void (window as Window & { recordDeal: (sample: object) => Promise<void> }).recordDeal({ ms, elapsed: Math.round(elapsed), timestamp: performance.timeOrigin + performance.now(), hand: Number(main.dataset.handSize), counts, flights });
    };
    const observer = new MutationObserver(() => {
      if (document.querySelector("main")?.dataset.animationPhase !== "dealing") return;
      observer.disconnect();
      const start = performance.now();
      const times = [300, 700, 1200, 1800];
      capture(0, 0);
      const step = () => {
        const elapsed = performance.now() - start;
        while (times.length && elapsed >= times[0]!) capture(times.shift()!, elapsed);
        if (times.length) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    observer.observe(document.body, { subtree: true, attributes: true, childList: true });
  });
  await page.getByRole("button", { name: /Start game/ }).click();
  await expect.poll(() => frames.length, { timeout: 15_000 }).toBe(5);
  await expect(page.locator("main")).toHaveAttribute("data-animation-phase", "ready");
  await cdp.send("Page.stopScreencast");
  const signatures = new Set<string>();
  for (const frame of frames) {
    const image = composites.filter(({ timestamp }) => timestamp >= frames[0]!.timestamp)
      .reduce<(typeof composites)[number] | undefined>((best, candidate) => !best || Math.abs(candidate.timestamp - frame.timestamp) < Math.abs(best.timestamp - frame.timestamp) ? candidate : best, undefined);
    assert(image, `No composited image for ${frame.ms}ms`);
    frame.screenshotOffset = Math.round(image.timestamp - frame.timestamp);
    assert(Math.abs(frame.screenshotOffset) <= 160, `Composited image missed ${frame.ms}ms by ${frame.screenshotOffset}ms`);
    assert(!signatures.has(image.data), `Duplicate screenshot at ${frame.ms}ms`);
    signatures.add(image.data);
    await writeFile(path.join(directory, `deal-${count}p-${frame.ms}ms.jpg`), Buffer.from(image.data, "base64"));
  }
  console.log("[deal]", count, JSON.stringify(frames));
  assert.equal(frames[0]!.hand, 0);
  assert.deepEqual(frames[0]!.counts, Array(count).fill(0));
  assert.equal(frames[4]!.hand, 7);
  assert.deepEqual(frames[4]!.counts, Array(count).fill(7));
  const positions = frames.slice(1, 4).map(({ flights }) => flights.map(({ x, y }) => `${x},${y}`).join(";"));
  assert(positions.every(Boolean) && new Set(positions).size > 1, JSON.stringify(frames));
  measurements.push({ playerCount: count, viewport: viewportName(viewport), frames });
}

async function timerProof(browser: Browser) {
  const { page, context, code } = await newRoom(browser, viewports[0]!, true);
  const peer = await join(ids[1]!, names[1]!, code);
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("main")).toHaveAttribute("data-players", "2");
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 300));
    await page.getByRole("button", { name: /Start game/ }).evaluate((button) => (button as HTMLButtonElement).click());
    const timer = page.getByTestId("turn-countdown");
    await expect(timer).toHaveText("30s");
    let previous = 30;
    for (const seconds of [20, 10, 9, 4, 0]) {
      await page.clock.runFor((previous - seconds) * 1000);
      const label = await timer.innerText();
      assert.equal(label, `${seconds}s`);
      if (seconds === 9 || seconds === 4) {
        const status = page.locator('[data-layout-role="status-line"]');
        await expect(status).toHaveClass(seconds === 9 ? /text-uno-accent/ : /text-red-300/);
      }
      previous = seconds;
    }
    const state = runtime.rooms.get(code)!.game!;
    state.currentPlayerIndex = 1;
    state.drewThisTurn = true;
    await send(peer, "game:pass");
    await page.clock.runFor(250);
    await expect(timer).toHaveText("30s");
    const fakeClock = ["30s", "20s", "10s", "9s yellow", "4s red", "0s", "30s after turn change"];
    console.log("[timer] Fake browser clock:", fakeClock.join(" → "));
    measurements.push({ fakeClock });
  } finally {
    peer.close();
    await context.close();
  }
}

async function lobby(browser: Browser) {
  const { page, context, code } = await newRoom(browser, viewports[0]!);
  const peers: Socket[] = [];
  try {
    for (const viewport of viewports) {
      await page.getByRole("button", { name: "Players", exact: true }).click();
      await capture(page, viewport, "lobby-1p.png", "lobby", 1);
      await page.getByRole("button", { name: "Rules", exact: true }).click();
      await capture(page, viewport, "lobby-1p-rules.png", "lobby rules", 1);
    }
    for (let index = 1; index < 8; index++) peers.push(await join(ids[index]!, names[index]!, code));
    await page.getByRole("button", { name: "Rules", exact: true }).click();
    await page.getByLabel("Starting hand size").selectOption("9");
    await expect.poll(() => runtime.rooms.get(code)?.settings.startingHand).toBe(9);
    for (const viewport of viewports) {
      await capture(page, viewport, "lobby-8p-rules.png", "lobby rules", 8);
      await page.getByRole("button", { name: "Players", exact: true }).click();
      await page.locator(`[data-player-row="${ids[1]}"]`).click();
      await expect(page.getByRole("button", { name: "Make host", exact: true })).toBeVisible();
      await capture(page, viewport, "lobby-8p-menu.png", "lobby menu", 8);
      await page.getByRole("button", { name: "Rules", exact: true }).click();
    }
  } finally {
    peers.forEach((socket) => socket.close());
    await context.close();
  }
}

async function game(browser: Browser, playerCount: number) {
  const viewport = viewports[0]!;
  const { page, context, code } = await newRoom(browser, viewport);
  const peers: Socket[] = [];
  try {
    for (let index = 1; index < playerCount; index++) peers.push(await join(ids[index]!, names[index]!, code));
    await expect(page.locator("main")).toHaveAttribute("data-players", String(playerCount));
    await page.getByRole("button", { name: "Rules", exact: true }).click();
    await page.getByLabel("Turn timer").selectOption("60");
    await expect.poll(() => runtime.rooms.get(code)?.settings.turnSeconds).toBe(60);
    await page.getByRole("button", { name: "Players", exact: true }).click();
    if (playerCount === 2) {
      await animation(page, viewport, playerCount);
    } else {
      await page.getByRole("button", { name: /Start game/ }).click();
      await expect(page.locator("main")).toHaveAttribute("data-hand-size", "7");
      await expect(page.locator("main")).toHaveAttribute("data-animation-phase", "ready");
    }
    const room = runtime.rooms.get(code)!;
    const state = room.game!;
    // Arrange specific hands using real cards, then use a real play to open the missed UNO state.
    const deck = createDeck(3000);
    const fixtureHand = Array.from({ length: 25 }, (_, index) => deck[(index * 31 + 4) % deck.length]!);
    state.players[0]!.hand = fixtureHand.slice(0, 7);
    const runner = state.players[1]!;
    const play: Card = { id: "proof-red-8", kind: "number", color: "red", value: 8 };
    runner.hand = [play, { id: "proof-blue-4", kind: "number", color: "blue", value: 4 }];
    state.currentPlayerIndex = 1;
    state.currentColor = "red";
    state.drewThisTurn = false;
    await send(peers[0]!, "game:play", { cardId: play.id });
    await send(peers[0]!, "player:reaction", { messageId: "😭" });
    await expect(page.getByText("UNO missed", { exact: true })).toBeVisible();
    await expect(page.getByLabel("😭", { exact: true })).toBeVisible();
    for (const handSize of [7, 15, 25]) {
      if (handSize !== 7) {
        state.players[0]!.hand = fixtureHand.slice(0, handSize);
        await send(peers[0]!, "player:reaction", { messageId: "😭" });
      }
      for (const size of viewports) {
        await expect(page.getByText("UNO missed", { exact: true })).toBeVisible();
        await expect(page.getByLabel("😭", { exact: true })).toBeVisible();
        await capture(page, size, `game-${playerCount}p-hand-${handSize}.png`, "game", playerCount, handSize);
      }
    }
    if (playerCount === 8) {
      for (const remaining of [7, 6, 5, 4, 3]) {
        const name = names[remaining]!;
        await page.getByRole("button", { name: `Manage ${name}` }).click();
        await page.getByRole("button", { name: "Kick", exact: true }).first().click();
        await page.getByRole("dialog", { name: "Confirm kick" }).getByRole("button", { name: "Kick", exact: true }).click();
        for (const size of viewports) await capture(page, size, `seats-${remaining}p.png`, "game seats", remaining, 25);
      }
    }
  } finally {
    peers.forEach((socket) => socket.close());
    await context.close();
  }
}

async function wildCatchProof(host: Page, catcher: Page, directory: string) {
  await catcher.emulateMedia({ reducedMotion: "no-preference" });
  const captureOpponent = (stage: string) => catcher.screenshot({
    path: path.join(directory, `wild-${stage}.png`),
    style: '[data-layout-role="top-bar"] { visibility: hidden; }',
  });
  const card = host.locator('[data-layout-role="hand-zone"] [data-card-id="catch-proof-play"]');
  const button = catcher.getByTestId("call-uno");
  const picker = host.getByRole("dialog", { name: "What color is next?" });
  await expect(card).toHaveAttribute("data-card-legal", "true");
  await expect(catcher.getByRole("img", { name: "😄" })).toBeHidden();
  const earlyCatch = catcher.evaluate(() => new Promise<boolean>(resolve => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[data-testid="uno-offender-name"]')) return;
      observer.disconnect();
      resolve(!document.querySelector('[data-layout-role="discard-pile"] [data-card-id="catch-proof-play"]'));
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }));
  for (const choice of ["Cancel", "Blue"]) {
    await card.click();
    await card.click();
    await expect(picker).toBeVisible();
    await expect(button).toHaveText("Call UNO");
    await expect(button).toBeDisabled();
    await expect(catcher.getByText("UNO missed")).toHaveCount(0);
    if (choice === "Blue") await captureOpponent("choosing");
    await picker.getByRole("button", { name: choice }).click();
    await expect(picker).toBeHidden();
  }
  await expect(button).toBeEnabled();
  await expect(button).toHaveAccessibleName(/did not call UNO/);
  assert.equal(await earlyCatch, false, "Catch appeared before the Wild landed");
  await expect(catcher.getByTitle("Current color: blue")).toBeVisible();
  await captureOpponent("catch");
  await button.click();
  await expect(host.locator("main")).toHaveAttribute("data-hand-size", "5");
}

async function catchProof(browser: Browser, viewport: Viewport, wild = false) {
  const hostName = "Alexandria Longname";
  const { page: host, context, code } = await newRoom(browser, viewport, false, hostName);
  const contexts = [context];
  const directory = path.join(output, viewportName(viewport));
  await mkdir(directory, { recursive: true });

  try {
    const peers: Page[] = [];
    for (const index of wild ? [1] : [1, 2]) {
      const peerContext = await browser.newContext({ viewport, reducedMotion: "reduce" });
      contexts.push(peerContext);
      await peerContext.addInitScript(({ id, roomCode, name }) => {
        localStorage.setItem("uno-guest-id", id);
        localStorage.setItem(`uno-name:${roomCode}`, name);
      }, { id: ids[index]!, roomCode: code, name: names[index]! });
      const page = await peerContext.newPage();
      await page.goto(`${webUrl}/room/${code}`);
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      peers.push(page);
    }

    await host.emulateMedia({ reducedMotion: "reduce" });
    await expect(host.locator("main")).toHaveAttribute("data-players", String(peers.length + 1));
    await host.getByRole("button", { name: "Rules", exact: true }).click();
    await host.getByLabel("Turn timer").selectOption("0");
    await expect.poll(() => runtime.rooms.get(code)?.settings.turnSeconds).toBe(0);
    await host.getByRole("button", { name: "Players", exact: true }).click();
    await host.getByRole("button", { name: /Start game/ }).click();
    for (const page of [host, ...peers]) {
      await expect(page.locator("main")).toHaveAttribute("data-screen", "game");
      await expect(page.locator("main")).toHaveAttribute("data-hand-size", "7");
    }

    const game = runtime.rooms.get(code)!.game!;
    game.players[0]!.hand = [
      wild ? { id: "catch-proof-play", color: "wild", kind: "wild" } : { id: "catch-proof-play", color: "red", kind: "number", value: 7 },
      { id: "catch-proof-keep", color: "blue", kind: "number", value: 2 },
    ];
    game.currentColor = "red";
    game.discardPile = [{ id: "catch-proof-top", color: "red", kind: "number", value: 5 }];
    await peers[0]!.getByTestId("chat-button").click();
    if (!wild) await peers[1]!.emulateMedia({ reducedMotion: "no-preference" });
    await peers[0]!.getByRole("button", { name: "😄", exact: true }).click();
    if (wild) {
      await wildCatchProof(host, peers[0]!, directory);
      return;
    }
    const burst = peers[1]!.getByRole("img", { name: "😄" });
    await expect(burst.locator("span")).toHaveCount(10);
    await expect.poll(() => burst.evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(10);
    await expect(host.getByRole("img", { name: "😄" }).locator("span:visible")).toHaveCount(1);
    await peers[1]!.emulateMedia({ reducedMotion: "reduce" });
    await peers[0]!.getByTestId("chat-button").click();
    const input = peers[0]!.getByLabel("Message", { exact: true });
    await input.fill("x".repeat(81));
    await expect(input).toHaveValue("x".repeat(80));
    await input.fill("Great turn!");
    await peers[0]!.getByRole("button", { name: "Send", exact: true }).click();
    await expect(host.getByRole("log")).toContainText("Great turn!");
    const sender = peers[0]!;
    const compact = viewport.width < 1024 || viewport.height < 480;
    await expect(input).toBeVisible({ visible: !compact });
    if (compact) await sender.getByTestId("chat-button").click();
    const feed = sender.getByRole("log", { name: "Live chat" });
    await expect(sender.getByLabel("Table chat", { exact: true })).not.toContainText("Great turn!");
    const post = (n: number) => runtime.io.to(code).emit("chat:message", {
      playerId: ids[2], displayName: names[2], text: "Turn " + n,
    });
    for (let n = 2; n <= 8; n++) post(n);
    await expect(feed.locator("p").last()).toHaveText("Casey Turn 8");
    const atBottom = () => feed.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight < 2);
    await expect.poll(atBottom).toBe(true);
    await feed.evaluate(el => el.scrollTop = 0);
    await expect(feed.locator("p").first()).toBeInViewport();
    post(9);
    await expect(feed.locator("p").last()).toHaveText("Casey Turn 9");
    await expect(feed.locator("p").first()).toBeInViewport();
    await feed.evaluate(el => el.scrollTop = el.scrollHeight);
    await expect.poll(atBottom).toBe(true);
    post(10);
    await expect(feed.locator("p").last()).toHaveText("Casey Turn 10");
    await expect.poll(atBottom).toBe(true);
    for (const size of viewports) {
      await sender.setViewportSize(size);
      await expect(feed).toBeInViewport({ ratio: 1 });
      const box = await feed.boundingBox();
      assert(box && box.y < 70 && size.width - box.x - box.width <= 16);
      assert.equal(await feed.evaluate(el => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)), 5);
      await expect(sender.getByRole("button", { name: "Send", exact: true })).toBeInViewport({ ratio: 1 });
      await expect(sender.getByLabel("Close chat")).toBeInViewport({ ratio: 1 });
    }
    await sender.setViewportSize(viewport);
    await sender.screenshot({ path: path.join(directory, "chat.png") });
    await feed.evaluate(el => el.scrollTop = (el.scrollHeight - el.clientHeight) / 2);
    await expect.poll(atBottom).toBe(false);
    await input.fill("Back to live");
    await input.press("Enter");
    await expect(feed.locator("p").last()).toHaveText("Blair Back to live");
    await expect.poll(atBottom).toBe(true);
    await expect(input).toBeVisible({ visible: !compact });
    if (!compact) await sender.getByLabel("Close chat").click();
    const hostButton = host.getByTestId("call-uno");
    await expect(hostButton).toBeEnabled();
    await expect(hostButton).toHaveText("Call UNO");
    await expect(host.getByLabel("😄", { exact: true })).toHaveCount(0);
    const normal = await hostButton.boundingBox();
    assert(normal);
    assert(normal.height >= 44);
    await host.screenshot({ path: path.join(directory, "normal.png") });

    const [catcher, other] = peers as [Page, Page];
    const catchButton = catcher.getByTestId("call-uno");
    const beforeCatch = await catchButton.boundingBox();
    assert(beforeCatch);
    const card = host.locator('[data-layout-role="hand-zone"] [data-card-id="catch-proof-play"]');
    await expect(card).toHaveAttribute("data-card-legal", "true");
    if (compact) {
      await card.press("Enter");
      await card.press("Enter");
    } else {
      await host.getByTestId("chat-button").click();
      const draft = host.getByLabel("Message", { exact: true });
      await expect(draft).toBeFocused();
      await host.keyboard.type("My turn");
      await host.keyboard.press("ArrowLeft");
      await card.click();
      await card.click();
      await expect(draft).toBeFocused();
      await host.keyboard.type("!");
      await expect(draft).toHaveValue("My tur!n");
      await host.keyboard.press("Tab");
      await host.getByRole("button", { name: "Send", exact: true }).click();
      await host.keyboard.type("Next message");
      await expect(host.getByRole("log").locator("p").last()).toContainText("My tur!n");
      await expect(draft).toHaveValue("Next message");
      await expect(draft).toBeFocused();
      await host.keyboard.press("Escape");
      await expect(draft).toBeHidden();
    }
    await expect(hostButton).toHaveText("Call UNO now");
    await expect(host.getByTestId("my-seat").getByText("UNO missed", { exact: true })).toBeVisible();
    await expect(catchButton).toBeEnabled();
    await expect(catchButton).toHaveAccessibleName(`${hostName} did not call UNO`);
    await expect(other.getByTestId("call-uno")).toBeEnabled();
    await expect(catcher.getByText("UNO missed", { exact: true })).toBeVisible();
    await host.screenshot({ path: path.join(directory, "offender.png") });
    await catcher.screenshot({ path: path.join(directory, "catcher.png") });

    const urgent = await hostButton.boundingBox();
    const catchBox = await catchButton.boundingBox();
    assert.deepEqual(urgent, normal);
    assert.deepEqual(catchBox, beforeCatch);
    assert.deepEqual([catchBox?.width, catchBox?.height], [normal.width, normal.height]);
    for (const page of [host, ...peers]) {
      const layout = await page.getByTestId("call-uno").evaluate((button) => ({
        labelFits: button.scrollWidth <= button.clientWidth,
        noVerticalScroll: document.documentElement.scrollHeight === innerHeight && document.body.scrollHeight <= innerHeight,
      }));
      assert.deepEqual(layout, { labelFits: true, noVerticalScroll: true });
    }
    if (viewport.width === 360) {
      assert(await catcher.getByTestId("uno-offender-name").evaluate((name) => (
        name.scrollWidth > name.clientWidth && getComputedStyle(name).textOverflow === "ellipsis"
      )), "Long names must visibly truncate at 360px");
    }
    await catchButton.click();
    await expect(host.locator("main")).toHaveAttribute("data-hand-size", "5");
    await expect(host.getByTestId("my-seat").getByText("+4", { exact: true })).toBeVisible();
    await expect(host.getByText("UNO missed", { exact: true })).toHaveCount(0);
    await expect(catchButton).toHaveText("Call UNO");
    const result = { viewport: viewportName(viewport), width: normal.width, height: normal.height, unchangedPosition: true, labelFits: true, noVerticalScroll: true, caughtCards: 5 };
    measurements.push(result);
    console.log("[uno catch proof]", JSON.stringify(result));
  } finally {
    await Promise.all(contexts.map((entry) => entry.close()));
  }
}

async function landingProof(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  try {
    await page.goto(webUrl);
    await expect(page.getByLabel("Your name")).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Create room" })).toBeInViewport({ ratio: 1 });
    await page.getByRole("link", { name: "Join by code" }).click();
    await expect(page.getByRole("textbox", { name: "Room code", exact: true })).toBeFocused();
    await page.getByRole("link", { name: "New room" }).click();
    await expect(page.getByLabel("Your name")).toBeFocused();

    await page.getByRole("link", { name: "play against bots", exact: true }).click();
    await page.getByRole("link", { name: "Start a bot room" }).click();
    await expect(page.getByLabel("Your name")).toBeFocused();
    await page.getByLabel("Your name").fill("Practice");
    await page.getByRole("button", { name: "Create room" }).click();
    await page.getByLabel("Bot level").selectOption("Moderate");
    await page.getByRole("button", { name: "Add bot" }).click();
    await expect(page.getByText("Bot · Moderate")).toBeVisible();
    await page.getByRole("button", { name: "Start game" }).click();
    await expect(page.locator("main")).toHaveAttribute("data-screen", "game");
    await expect(page.locator("main")).toHaveAttribute("data-players", "2");
  } finally {
    await page.close();
  }
}

async function inviteProof(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(`${webUrl}/room/oABCDE`);
    const input = page.locator('input[name="roomCode"]');
    await expect(input).toHaveValue("0ABCDE");
    await input.fill("oFGHJK");
    await expect(input).toHaveValue("0FGHJK");
    for (const invite of ["/room/OABCDE", "/?room=oABCDE"]) {
      await input.fill("");
      await input.evaluate((field, url) => {
        const clipboardData = new DataTransfer();
        clipboardData.setData("text/plain", url);
        field.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
      }, webUrl + invite);
      await expect(input).toHaveValue("0ABCDE");
    }
    await expect(page.locator("#house-rules .arcade-rule-row")).toHaveCount(6);
    await expect(page.locator("#house-rules aside")).toHaveCount(0);
  } finally {
    await page.close();
  }
}

async function resultProof(browser: Browser) {
  const { page, context, code } = await newRoom(browser, { width: 1280, height: 720 });
  const guest = await join(ids[1]!, names[1]!, code);
  try {
    await page.getByRole("button", { name: /Start game/ }).click();
    await expect(page.locator("main")).toHaveAttribute("data-screen", "game");
    const game = runtime.rooms.get(code)!.game!;
    const menu = page.getByRole("button", { name: "Open room settings" });
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(page.getByText("Draw until playable", { exact: true })).toBeVisible();
    await expect(page.getByText("Seven and zero", { exact: true })).toBeVisible();
    await menu.click();
    game.currentColor = "red";
    game.players[0]!.hand = [{ id: "held", color: "red", kind: "skip" }];
    game.drawPile = [{ id: "drawn", color: "red", kind: "number", value: 1 }];
    await page.reload();
    await expect(page.locator('[data-layout-role="hand-zone"] [data-card-id="held"]')).toHaveAttribute("data-card-legal", "true");
    await page.getByTestId("draw-action").click();
    const legal = page.locator('[data-layout-role="hand-zone"] [data-card-legal="true"]');
    await expect(legal).toHaveCount(1);
    await expect(legal).toHaveAttribute("data-card-id", "drawn");
    await page.getByTestId("draw-action").click();
    await expect.poll(() => game.currentPlayerIndex).toBe(1);
    game.players[1]!.hand = [
      { id: "plus-two", color: "red", kind: "draw2" },
      { id: "last", color: "red", kind: "number", value: 5 },
    ];
    await send(guest, "game:play", { cardId: "plus-two" });
    await expect(page.getByText("Alex draws 2", { exact: true })).toBeVisible();
    await expect(page.getByText("Alex is skipped", { exact: true })).toBeVisible();
    await page.waitForTimeout(1000);
    await expect(page.getByText("Alex is skipped", { exact: true })).toBeVisible();
    await send(guest, "game:play", { cardId: "last" });
    const result = page.getByRole("dialog", { name: "You lost" });
    await expect(result).toContainText("Blair took the round.");
    await result.getByText("Play again").click();
    await expect(result).toBeHidden();
    await page.reload();
    await expect(page.locator("main")).toHaveAttribute("data-screen", "lobby");
    await expect(result).toBeHidden();
  } finally {
    guest.close();
    await context.close();
  }
}

async function run() {
  assert(viewports.length, "Unknown proof viewport");
  await mkdir(output, { recursive: true });
  await runtime.start(realtimePort, "0.0.0.0");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.UI_PROOF_CHROMIUM });
  try {
    if (unoOnly) {
      for (const viewport of viewports.filter(({ width }) => width === 1280 || width === 360)) {
        await catchProof(browser, viewport, true);
        await catchProof(browser, viewport);
      }
      await writeFile(path.join(output, "measurements.json"), `${JSON.stringify(measurements, null, 2)}
`);
      return;
    }
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(`${webUrl}/proof/cards`);
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.locator("[data-card-proof]")).toBeVisible();
    await page.screenshot({ path: path.join(output, "cards-all-types-64-80-96.png"), fullPage: true });
    await page.close();
    await landingProof(browser);
    await inviteProof(browser);
    await resultProof(browser);
    await timerProof(browser);
    await lobby(browser);
    for (const count of [2, 4, 8]) await game(browser, count);
    const table = ["| Viewport | Screen | Players | Hand size | Overlaps | Scroll | Screenshot |", "|---|---|---:|---:|---:|---|---|", ...rows].join("\n");
    await writeFile(path.join(output, "results.md"), `${table}\n`);
    await writeFile(path.join(output, "measurements.json"), `${JSON.stringify(measurements, null, 2)}\n`);
    console.log(table);
  } finally {
    await browser.close();
    await runtime.close();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
