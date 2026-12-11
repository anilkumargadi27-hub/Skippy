import { chromium } from "playwright";
import binary from "@sparticuz/chromium";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: binary.args,
  executablePath: await binary.executablePath(),
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.setDefaultTimeout(3500);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
const go = (path) =>
  page.goto((process.env.BASE_URL || "http://127.0.0.1:8041") + path);
const click = (text) =>
  page.getByRole("button", { name: text, exact: true }).click();
const fill = (k, v) => page.locator("[name=" + k + "]").fill(v);
const see = (t) => page.getByText(t, { exact: false }).first().waitFor();
const shot = (name) =>
  page.screenshot({ path: "../screenshots/" + name + ".png", fullPage: true });
try {
  await go("/");
  await see("Send a parcel");
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await shot("mobile");
  await page.setViewportSize({ width: 1280, height: 900 });
  await shot("home");
  await page.setViewportSize({ width: 390, height: 844 });
  await go("/chat");
  await click("Maximum weight");
  await see("Source · FAQ 3");
  await click("Insurance?");
  await see("Request human help");
  await shot("chat");
  await page.getByText("Request human help (demo)").click();
  await click("Create demo request");
  await see("Demo ticket");
  await go("/book");
  for (const person of ["Sender", "Receiver"]) {
    for (const [key, v] of Object.entries({
      name: "Test User",
      phone: "9000000000",
      address: person === "Sender" ? "Sample Tirupati" : "Sample Hyderabad",
      pin: person === "Sender" ? "517501" : "500034",
    }))
      await fill(person + key, v);
  }
  await fill(
    "pickup",
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  await click("Continue");
  for (const k of ["length", "width", "height", "weight"]) await fill(k, "12");
  await see("exceeds");
  assert(await page.getByText("Continue").isDisabled());
  await fill("weight", "1.2");
  await click("Continue");
  await see("Express • ₹199");
  await page.getByText("Express • ₹199").click();
  await click("Continue");
  await click("Simulate payment ₹199");
  await see("Private ID");
  await page.reload();
  await see("Private ID");
  await click("Track");
  await see("Private ID");
  await click("Cancel");
  await see("Cancelled");
  assert.deepEqual(errors, []);
  console.log("Browser flow passed");
} finally {
  await browser.close();
}
