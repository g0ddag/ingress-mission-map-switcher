/*
Gaode road tiles based on IITC-CE basemap-gaode by johnd0e.
The approximate offset coverage polygon and GCJ-02 transform are adapted
from IITC-CE fix-china-map-offset by modos189 and PRCoords (CC0 1.0).
https://github.com/IITC-CE/ingress-intel-total-conversion
https://github.com/Artoria2e5/PRCoords

ISC License

Copyright © 2018-2020 Ingress Intel Total Conversion - Community Edition ("IITC-CE")
Copyright © 2013-2018 Ingress Intel Total Conversion ("IITC")
Copyright © 2013 Stefan Breunig

Permission to use, copy, modify, and/or distribute this software for
any purpose with or without fee is hereby granted, provided that the
above copyright notice and this permission notice appear in all
copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL
WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE
AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL
DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA
OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
*/

globalThis.missionGaodeTiles = (() => {
  const worldSize = 256;
  const radians = Math.PI / 180;
  const mercatorLimit = 85.0511287798066;
  const ellipsoidRadius = 6378245;
  const eccentricitySquared = 0.006693421622965943;
  // Approximate imagery coverage, including the Shenzhen/Hong Kong edge.
  const offsetRegion = [
    [114.433722, 22.064310],
    [114.009458, 22.182105],
    [113.599275, 22.121763],
    [113.583463, 22.176002],
    [113.530900, 22.175318],
    [113.529542, 22.210608],
    [113.613377, 22.227435],
    [113.938514, 22.483714],
    [114.043449, 22.500274],
    [114.138506, 22.550640],
    [114.222984, 22.550960],
    [114.366803, 22.524255],
    [115.254019, 20.235733],
    [121.456316, 26.504442],
    [123.417261, 30.355685],
    [124.289197, 39.761103],
    [126.880509, 41.774504],
    [127.887261, 41.370015],
    [128.214602, 41.965359],
    [129.698745, 42.452788],
    [130.766139, 42.668534],
    [131.282487, 45.037051],
    [133.142361, 44.842986],
    [134.882453, 48.370596],
    [132.235531, 47.785403],
    [130.980075, 47.804860],
    [130.659026, 48.968383],
    [127.860252, 50.043973],
    [125.284310, 53.667091],
    [120.619316, 53.100485],
    [119.403751, 50.105903],
    [117.070862, 49.690388],
    [115.586019, 47.995542],
    [118.599613, 47.927785],
    [118.260771, 46.707335],
    [113.534759, 44.735134],
    [112.093739, 45.001999],
    [111.431259, 43.489381],
    [105.206324, 41.809510],
    [96.485703, 42.778692],
    [94.167961, 44.991668],
    [91.130430, 45.192938],
    [90.694601, 47.754437],
    [87.356293, 49.232005],
    [85.375791, 48.263928],
    [85.876055, 47.109272],
    [82.935423, 47.285727],
    [81.929808, 45.506317],
    [79.919457, 45.108122],
    [79.841455, 42.178752],
    [73.334917, 40.076332],
    [73.241805, 39.062331],
    [79.031902, 34.206413],
    [78.738395, 31.578004],
    [80.715812, 30.453822],
    [81.821692, 30.585965],
    [85.501663, 28.208463],
    [92.096061, 27.754241],
    [94.699781, 29.357171],
    [96.079442, 29.429559],
    [98.910308, 27.140660],
    [97.404057, 24.494701],
    [99.400021, 23.168966],
    [100.697449, 21.475914],
    [102.976870, 22.616482],
    [105.476997, 23.244292],
    [108.565621, 20.907735],
    [107.730505, 18.193406],
    [110.669856, 17.754550],
  ];

  function insideOffsetRegion(lat, lng) {
    if (lat < 17.754 || lat > 55.8271 || lng < 72.004 || lng > 137.8347) return false;
    let inside = false;
    let previous = offsetRegion.at(-1);
    for (const point of offsetRegion) {
      const [x, y] = point;
      const [lastX, lastY] = previous;
      if ((y > lat) !== (lastY > lat) && lng < x + (lastX - x) * (lat - y) / (lastY - y)) {
        inside = !inside;
      }
      previous = point;
    }
    return inside;
  }

  function offset(lat, lng) {
    const x = lng - 105;
    const y = lat - 35;
    const wave = (a, b, c) => (a * Math.sin(b * Math.PI) + c) * (20 / 3);
    const common = wave(2, 6 * x, 2 * Math.sin(2 * x * Math.PI));
    const root = Math.sqrt(Math.abs(x));
    const latMeters = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * root + common
      + wave(2, y, 4 * Math.sin(y * Math.PI / 3))
      + wave(16, y / 12, 32 * Math.sin(y * Math.PI / 30));
    const lngMeters = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * root + common
      + wave(2, x, 4 * Math.sin(x * Math.PI / 3))
      + wave(15, x / 12, 30 * Math.sin(x * Math.PI / 30));
    const latitude = lat * radians;
    const curvature = 1 - eccentricitySquared * Math.sin(latitude) ** 2;
    const latMetersPerDegree = radians * ellipsoidRadius * (1 - eccentricitySquared) / curvature ** 1.5;
    const lngMetersPerDegree = radians * ellipsoidRadius * Math.cos(latitude) / Math.sqrt(curvature);
    return { lat: latMeters / latMetersPerDegree, lng: lngMeters / lngMetersPerDegree };
  }

  function wrapLongitude(lng) {
    return ((lng + 180) % 360 + 360) % 360 - 180;
  }

  // Google Maps keeps WGS-84 centers, bounds and markers. Only its world
  // pixel projection uses the coordinate offset expected by the tiles.
  function createProjection(maps) {
    return {
      fromLatLngToPoint(position, point = new maps.Point(0, 0)) {
        let lat = position.lat();
        let lng = position.lng();
        const wrapped = wrapLongitude(lng);
        if (insideOffsetRegion(lat, wrapped)) {
          const delta = offset(lat, wrapped);
          lat += delta.lat;
          lng += delta.lng;
        }
        lat = Math.max(-mercatorLimit, Math.min(mercatorLimit, lat));
        point.x = worldSize * (0.5 + lng / 360);
        point.y = worldSize * (0.5 - Math.asinh(Math.tan(lat * radians)) / (2 * Math.PI));
        return point;
      },

      fromPointToLatLng(point, noClampNoWrap) {
        const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * point.y / worldSize))) / radians;
        const lng = 360 * (point.x / worldSize - 0.5);
        const wrapped = wrapLongitude(lng);
        // Include a margin for points shifted just beyond the offset polygon.
        if (lat < 17.73 || lat > 55.85 || wrapped < 71.98 || wrapped > 137.86) {
          return new maps.LatLng(lat, lng, noClampNoWrap);
        }
        let guessLat = lat;
        let guessLng = wrapped;
        for (let iteration = 0; iteration < 4; iteration++) {
          const delta = offset(guessLat, guessLng);
          guessLat = lat - delta.lat;
          guessLng = wrapped - delta.lng;
        }
        if (insideOffsetRegion(guessLat, guessLng)) {
          return new maps.LatLng(guessLat, lng + guessLng - wrapped, noClampNoWrap);
        }
        return new maps.LatLng(lat, lng, noClampNoWrap);
      },
    };
  }

  return {
    template: "https://wprd01.is.autonavi.com/appmaptile?style=7&x={x}&y={y}&z={z}&lang=zh_cn",
    credit: "© AutoNavi",
    creditUrl: "https://www.amap.com/",
    minZoom: 3,
    maxZoom: 20,
    createProjection,
  };
})();
