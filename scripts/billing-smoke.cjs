// Node 24 smoke test for the mobile API clients. Only reads demo billing data.
// Use the local Docker API. Never pass production credentials to this script.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
let token;
global.__DEV__ = true;
// Load the same TypeScript functions as Metro, replacing only device storage.
require.extensions[".ts"] = (mod, filename) => {
  if (filename === require.resolve("../src/lib/auth.ts")) {
    mod.exports = { getToken: async () => token };
    return;
  }
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  mod._compile(outputText, filename);
};
const { api, apiBaseUrl } = require("../src/lib/api");
const { getProperties } = require("../src/lib/landlordProperties");
const { getCycles } = require("../src/lib/billingCycles");
const { getCycleReadings, buildPreview } = require("../src/lib/landlordBilling");
const { GetTenantBills, GetTenantBill } = require("../src/lib/TenantBills");

async function login(email, password) {
  token = undefined;
  token = (await api("/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) })).access_token;
  assert.ok(token);
}

async function check() {
  const url = new URL(apiBaseUrl());
  assert.ok(require("node:os").networkInterfaces && Object.values(require("node:os").networkInterfaces())
    .flat().some((entry) => entry.address === url.hostname), "Expected this computer's local IP");
  console.log("Checking", url.origin);
  assert.equal((await api("/health/db")).database, "ok");
  for (const role of ["landlord", "tenant"]) {
    await login(role + "@demo.local", "demo12345");
    assert.equal((await api("/v1/me")).role, role.toUpperCase());
    const bills = await GetTenantBills();
    console.log(role, "visible bills", bills.length);
    if (bills.length) assert.equal((await GetTenantBill(bills[0].id)).id, bills[0].id);
    if (role === "tenant") continue;
    const props = await getProperties();
    const prop = props.find((p) => p.name === "Demo Boarding House");
    assert.ok(prop, "Seed the demo property first");
    const cycles = await getCycles(prop.id);
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
    const active = cycles.find((c) => c.start_date <= today && c.end_date >= today);
    assert.ok(active, "Prepare a cycle covering today");
    const data = await getCycleReadings(active);
    console.log(data.start_date, data.end_date, data.units.map((u) =>
      [u.unit_name, u.previous_kwh, u.current_kwh, u.bill_status]));
    assert.ok(data.units.length, "Assign a tenant and a submeter");
    const terms = { landlordRate: "12.50", providerRate: "", overheads: [], dueDate: "2099-01-01" };
    const preview = (current) => buildPreview(data, data.units[0], terms, { previous: "1000", current });
    assert.equal(preview("1120").total, 1500);
    assert.equal(preview("1000.002").total, 0.03);
    assert.equal(preview("999"), null);
  }
  console.log("Billing checks passed. No bills sent.");
}
if (require.main === module) check().catch((error) => { console.error(error); process.exitCode = 1; });
module.exports = { login };
