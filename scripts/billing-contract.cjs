// Offline request contract checks. The smoke harness loads the same TS clients as the app.
const assert = require("node:assert/strict");
process.env.EXPO_PUBLIC_API_URL = "https://billing.invalid";
require("./billing-smoke.cjs");
const { closeCycle, recordMainBill } = require("../src/lib/billingCycles");
const { refreshDrafts, issueBills, buildPreview } = require("../src/lib/landlordBilling");
const { CanSubmitProof } = require("../src/lib/TenantBills");

const requests = [];
global.fetch = async (url, init) => {
  requests.push([init.method, new URL(url).pathname, init.body && JSON.parse(init.body)]);
  return Response.json([]);
};

async function check() {
  await closeCycle("cycle");
  await recordMainBill("cycle", "1200.50", "100.125");
  await refreshDrafts("cycle");
  const data = { start_date: "2026-06-01", reading_date: "2026-06-30" };
  const terms = { landlordRate: "12.50", providerRate: "", overheads: [], dueDate: "2026-07-10" };
  const first = { unit_id: "room", assignment_id: "a", period_end: "2026-06-12", bill_status: "DRAFT" };
  const second = { unit_id: "room", assignment_id: "b", period_start: "2026-06-13", bill_status: "DRAFT" };
  const reading = { previous: "100", current: "120" };
  assert.equal(buildPreview(data, { ...first, bill_status: "PENDING_READING" }, terms, reading), null);
  const bills = [
    buildPreview(data, first, terms, reading),
    buildPreview(data, second, terms, { previous: "120", current: "150" }),
  ];
  assert.equal(bills[0].endDate, first.period_end);
  assert.equal(bills[1].startDate, second.period_start);
  await issueBills("cycle", bills);
  assert.deepEqual(requests.map(([method, path]) => [method, path]), [
    ["POST", "/v1/billing-periods/cycle/close"],
    ["PUT", "/v1/billing-periods/cycle/main-bill"],
    ["POST", "/v1/billing-periods/cycle/drafts"],
    ["POST", "/v1/billing-periods/cycle/bills"],
  ]);
  assert.deepEqual(requests[1][2], { main_bill_amount: "1200.50", main_meter_kwh: "100.125" });
  assert.deepEqual(requests[3][2].bills, [
    { unit_id: "room", assignment_id: "a", previous_kwh: "100", current_kwh: "120" },
    { unit_id: "room", assignment_id: "b", previous_kwh: "120", current_kwh: "150" },
  ]);
  assert.ok(CanSubmitProof({ status: "OVERDUE", is_latest_version: true }));
  assert.ok(!CanSubmitProof({ status: "OVERDUE", is_latest_version: false }));
  console.log("Offline billing request checks passed.");
}
check().catch(error => { console.error(error); process.exitCode = 1; });
