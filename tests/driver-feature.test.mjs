import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";

const listRoute = "src/app/owner/drivers/page.tsx";
const detailRoute = "src/app/owner/drivers/[id]/page.tsx";

assert.ok(existsSync(listRoute), "/owner/drivers route must exist");
assert.ok(existsSync(detailRoute), "/owner/drivers/[id] profile route must exist");

const listSource = readFileSync(listRoute, "utf8");
const detailSource = readFileSync(detailRoute, "utf8");
const calculationsSource = readFileSync("src/lib/data/calculations.ts", "utf8");
const navigationSource = readFileSync("src/lib/navigation.ts", "utf8");

assert.match(listSource, /Driver onboarding/i, "driver list page should expose onboarding copy");
assert.match(listSource, /leaderboard/i, "driver list page should expose leaderboard content");
assert.match(listSource, /REQ-drivers-001/, "driver list page should reference the driver requirement");
assert.match(listSource, /OwnerDriversClient/, "driver list page should wire the interactive owner driver client");

assert.match(detailSource, /Driver profile/i, "driver profile page should expose profile copy");
assert.match(detailSource, /behavior summary/i, "driver profile should expose behavior summary content");
assert.match(detailSource, /trip and incident history/i, "driver profile should expose trip and incident history content");
assert.match(detailSource, /REQ-drivers-001/, "driver profile page should reference the driver requirement");

assert.match(calculationsSource, /calculateDriverScore/, "driver score calculation must remain in calculations.ts");
assert.match(calculationsSource, /rankDriversByScore/, "driver ranking helper must remain in calculations.ts");
assert.match(navigationSource, /href: "\/owner\/drivers"/, "owner navigation must link to the drivers route");
