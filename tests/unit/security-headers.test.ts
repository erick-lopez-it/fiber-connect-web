import assert from "node:assert/strict";
import { test } from "node:test";
import { contentSecurityPolicy } from "../../shared/config/security-headers.config";
import { serializeJsonLd } from "../../shared/utils/serialize-json-ld";

test("la CSP permite impresión con iframe propio, bloquea frames externos y restringe orígenes de imágenes y media", () => {
  const csp = contentSecurityPolicy(
    "https://api.fiberconnect.com.ar",
    false,
    true,
    "https://storage.fiberconnect.com.ar/assets",
  );
  const directives = Object.fromEntries(
    csp.split("; ").map((part) => {
      const [name, ...values] = part.split(" ");
      return [name, values];
    }),
  );

  assert.match(csp, /frame-src 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /img-src [^;]*https:\/\/cdn\.fiberconnect\.com\.ar/);
  assert.match(csp, /img-src [^;]*https:\/\/api\.fiberconnect\.com\.ar/);
  assert.match(csp, /img-src [^;]*https:\/\/storage\.fiberconnect\.com\.ar/);
  assert.match(csp, /media-src [^;]*https:\/\/cdn\.fiberconnect\.com\.ar/);
  assert.match(csp, /media-src [^;]*https:\/\/api\.fiberconnect\.com\.ar/);
  assert.match(csp, /media-src [^;]*https:\/\/storage\.fiberconnect\.com\.ar/);
  assert.equal(directives["img-src"]?.includes("https:"), false);
  assert.equal(directives["media-src"]?.includes("https:"), false);
  assert.match(csp, /connect-src 'self' https:\/\/api\.fiberconnect\.com\.ar/);
  assert.match(csp, /upgrade-insecure-requests/);
  assert.doesNotMatch(csp, /unsafe-eval/);

  const withInvalidStorage = contentSecurityPolicy(
    "https://api.fiberconnect.com.ar",
    false,
    true,
    "javascript:alert(1)",
  );
  assert.doesNotMatch(withInvalidStorage, /javascript:/);
});

test("la CSP omite upgrade-insecure-requests en desarrollo o sin HTTPS", () => {
  const dev = contentSecurityPolicy("http://localhost:4000", true, true);
  assert.match(dev, /'unsafe-eval'/);
  assert.match(dev, /ws: wss:/);
  assert.doesNotMatch(dev, /upgrade-insecure-requests/);

  const insecure = contentSecurityPolicy(
    "https://api.example.com",
    false,
    false,
  );
  assert.doesNotMatch(insecure, /upgrade-insecure-requests/);
});

test("serializeJsonLd escapa caracteres que rompen el script inline", () => {
  const serialized = serializeJsonLd({
    name: "</script><img src=x onerror=alert(1)>",
    amp: "a & b",
    separator: "\u2028\u2029",
  });
  assert.equal(serialized.includes("</script>"), false);
  assert.equal(serialized.includes("<img"), false);
  assert.equal(serialized.includes("&"), false);
  assert.equal(serialized.includes("\u2028"), false);
  assert.equal(serialized.includes("\u2029"), false);
  assert.deepEqual(JSON.parse(serialized), {
    name: "</script><img src=x onerror=alert(1)>",
    amp: "a & b",
    separator: "\u2028\u2029",
  });
});
