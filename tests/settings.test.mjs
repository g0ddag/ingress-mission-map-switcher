import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const context = {};
runInNewContext(readFileSync(new URL("../settings.js", import.meta.url), "utf8"), context);
const { normalize, providerCredentials, sources } = context.missionBasemapSettings;
const plain = value => JSON.parse(JSON.stringify(value));

test("missing settings select Google Maps with the offset fix on", () => {
  assert.deepEqual(plain(normalize()), { source: "google", fixGoogleOffset: true });
});

test("sources removed in 1.3.0 fall back to Google Maps", () => {
  for (const source of ["baidu", "custom"]) {
    assert.equal(normalize({ source, custom: { template: "https://t.example/{z}/{x}/{y}.png" } }).source, "google");
    assert.equal(Object.hasOwn(sources, source), false);
  }
});

test("the offset fix stays off once switched off", () => {
  assert.deepEqual(plain(normalize({ source: "gaode", fixGoogleOffset: false })), { source: "gaode", fixGoogleOffset: false });
});

test("only Amap credentials are accepted", () => {
  assert.deepEqual(plain(providerCredentials("amap", { key: "abc", securityCode: "def" })), { key: "abc", securityCode: "def" });
  assert.equal(providerCredentials("amap", { key: "abc" }), null);
  assert.equal(providerCredentials("baidu", { key: "abc" }), null);
});
