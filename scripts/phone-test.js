import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const url = process.argv[2];
assert.equal(new URL(url).hostname, "127.0.0.1");
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await phone.goto(url);
  await phone.locator("input[type=file]").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: await (
      await import("node:fs/promises")
    ).readFile("icons/32x32.png"),
  });
  await phone.getByRole("button", { name: "Send file to desktop" }).click();
  await phone.getByText(/Approve and save/).waitFor();
  await phone.goto(url);
  await phone
    .locator("textarea")
    .fill("Second item must wait for desktop approval");
  await phone.getByRole("button", { name: "Send message" }).click();
  await phone.getByText(/Desktop approval pending/).waitFor();
} finally {
  await browser.close();
}
