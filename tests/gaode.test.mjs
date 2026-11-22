import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const context = {};
runInNewContext(readFileSync(new URL("../gaode.js", import.meta.url), "utf8"), context);

class Point {
  constructor(x, y) {
    Object.assign(this, { x, y });
  }
}

class LatLng {
  constructor(lat, lng) {
    this.lat = () => lat;
    this.lng = () => lng;
  }
}

const projection = context.missionGaodeTiles.createProjection({ Point, LatLng });

// Independent Web Mercator reference for coordinates in the tile provider's datum.
function worldPoint(lat, lng) {
  const sin = Math.sin(lat * Math.PI / 180);
  return new Point(128 + lng * 256 / 360, 128 - Math.log((1 + sin) / (1 - sin)) * 64 / Math.PI);
}

for (const { name, wgs, tileCoordinate } of [
  { name: "Beijing", wgs: [39.9087, 116.3974], tileCoordinate: [39.91010347718817, 116.403643552757] },
  { name: "Shenzhen", wgs: [22.5431, 114.0579], tileCoordinate: [22.54038281422246, 114.06301399856547] },
  { name: "Hong Kong Central", wgs: [22.2819, 114.1587], tileCoordinate: [22.2819, 114.1587] },
  { name: "western hemisphere", wgs: [40.7128, -74.006], tileCoordinate: [40.7128, -74.006] },
]) {
  test(`${name} projects to the expected tile pixels and back`, () => {
    // Beijing and Shenzhen tile coordinates are from IITC-CE's offset transform.
    const expected = worldPoint(...tileCoordinate);
    const point = new Point();
    assert.equal(projection.fromLatLngToPoint(new LatLng(...wgs), point), point);
    assert.ok(Math.abs(point.x - expected.x) < 1e-9);
    assert.ok(Math.abs(point.y - expected.y) < 1e-9);
    const result = projection.fromPointToLatLng(point);
    assert.ok(Math.abs(result.lat() - wgs[0]) < 1e-8);
    assert.ok(Math.abs(result.lng() - wgs[1]) < 1e-8);
  });
}

test("an unwrapped copy of Beijing uses the same offset", () => {
  const base = projection.fromLatLngToPoint(new LatLng(39.9087, 116.3974));
  const copy = projection.fromLatLngToPoint(new LatLng(39.9087, 476.3974));
  assert.ok(Math.abs(copy.x - base.x - 256) < 1e-9);
  assert.ok(Math.abs(copy.y - base.y) < 1e-9);
  assert.ok(Math.abs(projection.fromPointToLatLng(copy, true).lng() - 476.3974) < 1e-8);
});
