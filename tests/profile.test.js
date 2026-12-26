import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, offer, matches } from "../src/profile.js";
import { readFile } from "node:fs/promises";

test("the quickstart sample matches the documented score", async () => {
  const bytes = await readFile("examples/observations.csv");
  const p = await assess(new File([bytes], "observations.csv"));
  assert.equal(p.score, 89);
  assert.equal(p.missing, 1);
  assert.equal(p.duplicates, 1);
});

test("message profiles omit content and private metrics from offers", async () => {
  const p = await assess(new File(["private text\nline two"], "message.txt"));
  assert.equal(p.lines, 2);
  assert.equal(p.characters, 21);
  assert(!JSON.stringify(p).includes("private text"));
  const listing = offer({ ...terms, ...p });
  assert(!("lines" in listing || "characters" in listing));
});

const csv = new File(['id,label\n1,"NY, USA"\n1,"NY, USA"\n2\n'], "cities.csv");
const terms = {
  version: 1,
  title: "Cities",
  license: "Research only",
  terms: "One project",
  contact: "seller@example.org",
  usdCents: 1200,
};
test("CSV respects quoted commas and counts duplicates, blanks and uneven rows", async () => {
  const p = await assess(csv);
  assert.deepEqual(
    [p.count, p.columns, p.duplicates, p.irregular, p.missing, p.score],
    [3, 2, 1, 1, 1, 72],
  );
  assert.equal(JSON.stringify(p).includes("NY"), false);
});
test("bad headers and invalid quoted records fail", async () => {
  for (const text of ["a,a\n1,2", " ,b\n1,2", 'a,b\n1,"2', "a,b\n"]) {
    await assert.rejects(assess(new File([text], "bad.csv")));
  }
});
test("offers omit filenames and private fields; delivery is byte-exact", async () => {
  const p = await assess(csv);
  const o = offer({ ...p, ...terms, secret: "private" });
  assert(!("name" in o || "secret" in o));
  assert(matches(o, p));
  assert(!matches(o, await assess(new File([csv, "\n"], "other.csv"))));
  for (const patch of [
    { version: 2 },
    { score: null },
    { usdCents: -5 },
    { hash: "abc" },
    { contact: "" },
    { terms: "x".repeat(801) },
  ])
    assert.throws(() => offer({ ...o, ...patch }));
});
test("media and messages can be verified without pretending to be tables", async () => {
  for (const name of ["photo.heic", "video.mp4", "message.txt", "voice.m4a"]) {
    const p = await assess(new File(["abc"], name));
    assert.equal(
      p.hash,
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    assert.equal(p.score, null);
    assert(matches(offer({ ...terms, ...p }), p));
  }
});
test("buyer walkthrough: sample offer, renamed copy and one-byte change", async () => {
  const bytes = await readFile("examples/observations.csv");
  const text = await readFile("examples/observations-offer.json", "utf8");
  const listing = offer(JSON.parse(text));
  const { title, contact, license, terms: usage, usdCents } = listing;
  const exported = offer({
    ...(await assess(new File([bytes], "observations.csv"))),
    version: 1,
    title,
    contact,
    license,
    terms: usage,
    usdCents,
  });
  assert.equal(JSON.stringify(exported, null, 2), text.trimEnd());
  const renamed = await assess(new File([bytes], "delivery-copy.csv"));
  assert(matches(listing, renamed));
  const edited = Buffer.from(bytes.toString().replace("North,19", "North,18"));
  assert.equal(edited.length, bytes.length);
  const changed = await assess(new File([edited], "observations.csv"));
  assert.deepEqual(
    [changed.count, changed.columns, changed.score, changed.bytes],
    [listing.count, listing.columns, listing.score, listing.bytes],
  );
  assert.notEqual(changed.hash, listing.hash);
  assert(!matches(listing, changed));
  assert.equal(listing.license, "Research only");
});
