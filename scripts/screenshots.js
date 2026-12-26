import { chromium } from "playwright-core";
import { preview } from "vite";
import { mkdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1320, height: 910 },
  });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await mkdir("docs/images", { recursive: true });
  const shot = (name) =>
    page.screenshot({ path: `docs/images/${name}.png`, fullPage: true });
  const click = (name) => page.getByRole("button", { name }).first().click();
  await page.goto(server.resolvedUrls.local[0]);
  const samples = [
    "Coastal temperatures",
    "Harbor traffic",
    "Wind observations",
    "Tidal stations",
  ].map((title, k) => {
    const rows = ["station,date,hour,reading,unit,region"];
    for (let i = 0; i < [12840, 7360, 4120, 840][k]; i++) {
      rows.push(
        i % [37, 4, 85, 8][k] === 1
          ? rows.at(-1)
          : [
              i,
              "2026-02-01",
              i % 24,
              i % [8, 2, 24, 6][k] ? i % 31 : "",
              "C",
              i % 23 ? "North" : undefined,
            ]
              .slice(0, i % 23 ? 6 : 5)
              .join(","),
      );
    }
    return {
      name: `${title}.csv`,
      mimeType: "text/csv",
      buffer: Buffer.from(rows.join("\n")),
    };
  });
  samples[3] = {
    name: "Field notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Harbor visit\\nCalm water."),
  };
  const input = page.locator("input[type=file]");
  await input.setInputFiles(samples);
  await click("Create offer");
  await page.getByLabel("Price").fill("240");
  await page.getByLabel("Seller contact").fill("research@example.org");
  await page
    .getByLabel("Usage and delivery")
    .fill(
      "One research team, non-exclusive use for 12 months. No redistribution. Delivery by encrypted transfer after agreement.",
    );
  await page.getByRole("checkbox").check();
  await click("Save offer");
  await page.getByText("Export offer").waitFor();
  await shot("offers");
  const downloaded = page.waitForEvent("download");
  await click("Export offer");
  const data = await readFile(await (await downloaded).path());
  assert(!data.toString().includes("station,date"));
  await click("Verify delivery");
  await input.first().setInputFiles({
    name: "offer.json",
    mimeType: "application/json",
    buffer: data,
  });
  await page.getByText("Check file").waitFor();
  await input.last().setInputFiles(samples[1]);
  await page.getByText(/Mismatch/).waitFor();
  await input.last().setInputFiles(samples[0]);
  await page.getByText(/statistics match/).waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Create offer" }).waitFor();
  await page.mouse.move(0, 0);
  await shot("library");
  await input.setInputFiles({
    name: "Voice note.m4a",
    mimeType: "audio/mp4",
    buffer: Buffer.from("sample"),
  });
  await page.getByText(/Review content/).waitFor();
  await click("Create offer");
  assert.equal(await page.getByRole("checkbox").isChecked(), false);
  await click("Cancel");
  await input.setInputFiles("src-tauri/icons/32x32.png");
  await page.getByText(/32 × 32 pixels/).waitFor();
  await click("Create offer");
  await page.getByLabel("Price").fill("2.50");
  await page.getByLabel("Seller contact").fill("photos@example.org");
  await page.getByLabel("Usage and delivery").fill("Synthetic test fixture");
  await page.getByRole("checkbox").check();
  await click("Save offer");
  const photoDownload = page.waitForEvent("download");
  await click("Export offer");
  const imageOffer = await readFile(await (await photoDownload).path());
  assert.equal(JSON.parse(imageOffer).score, null);
  await click("Verify delivery");
  await input.first().setInputFiles({
    name: "photo.json",
    mimeType: "application/json",
    buffer: imageOffer,
  });
  await page.getByRole("heading", { name: "32x32" }).waitFor();
  await input.last().setInputFiles("src-tauri/icons/32x32.png");
  await page.getByText(/statistics match/).waitFor();
  // Exercise desktop approval UI with an in-memory stand-in for the native dialog.
  await page.evaluate(() => {
    window.isTauri = true;
    let waiting = true;
    window.__TAURI_INTERNALS__ = {
      invoke: async (cmd) => {
        if (cmd === "interfaces") return ["192.168.1.10"];
        if (cmd === "share") return "http://192.168.1.10:1234/example";
        if (cmd === "pending") return waiting ? ["message.txt", 5] : null;
        if (cmd === "decide") {
          waiting = false;
          return new TextEncoder().encode("hello").buffer;
        }
        if (cmd !== "stop") throw Error(cmd);
      },
    };
  });
  await click("Mobile");
  await click("Find network addresses");
  await click("Start session");
  await click("Approve & save");
  await page.getByText("Assessment saved to the library.").waitFor();
  await click("Stop session");
  await click("Library");
  await page.getByRole("heading", { name: "message.txt" }).waitFor();
  // Long names sharing a 40-character prefix stay distinguishable at 940 px.
  await page.setViewportSize({ width: 940, height: 910 });
  const prefix = "Synthetic harbor sensor export for pier ";
  const longNames = ["north basin.txt", "south basin.txt"].map(
    (s) => prefix + s,
  );
  await input.setInputFiles(
    longNames.map((name) => ({
      name,
      mimeType: "text/plain",
      buffer: Buffer.from(name),
    })),
  );
  const clipped = (el) => el.scrollWidth > el.clientWidth;
  for (const name of longNames) {
    const row = page.locator(".list button.grid", {
      has: page.locator(`.filename[title="${name}"]`),
    });
    const label = row.locator(".filename");
    assert.equal(await label.textContent(), name);
    assert(await label.evaluate(clipped));
    await row.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    assert(!(await label.evaluate(clipped)));
    await page.keyboard.press("Enter");
    const hero = page.locator(".summary .filename");
    assert.equal(await hero.getAttribute("title"), name);
    await row.evaluate((el) => el.blur());
    await page.mouse.move(0, 0);
    assert(await label.evaluate(clipped));
    await label.hover();
    assert(!(await label.evaluate(clipped)));
    await hero.focus();
    assert(!(await hero.evaluate(clipped)));
    await page.mouse.move(0, 0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(
    (await readFile("src-tauri/mobile.html", "utf8")).replace(
      "<article>\n<!--OFFER-->\n</article>",
      "",
    ),
  );
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await shot("mobile");
  assert.deepEqual(errors, []);
  console.log(
    "Import, offer, export, mismatch, verification, persistence and mobile layout passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
