// Offline request contract checks. The smoke harness loads the same TS clients as the app.
const assert = require("node:assert/strict");
process.env.EXPO_PUBLIC_API_URL = "https://billing.invalid";
require("./billing-smoke.cjs");
const { closeCycle, recordMainBill, latestCycle, orderCycleChoices } = require("../src/lib/billingCycles");
const { refreshDrafts, issueBills, buildPreview, correctedReadingError, finalizedBillId } = require("../src/lib/landlordBilling");
const { CanSubmitProof } = require("../src/lib/TenantBills");

const requests = [];
global.fetch = async (url, init) => {
  requests.push([init.method, new URL(url).pathname, init.body && JSON.parse(init.body)]);
  return Response.json([]);
};

async function checkExport() {
  let canPreview = true;
  let canShare = true;
  const opened = [];
  class File {
    uri = "file:///cache/test.pdf";
    create() {}
    write() {}
    static async canPreview() { return canPreview; }
    static async preview() { opened.push("preview"); }
  }
  require.cache[require.resolve("expo-file-system")] = { exports: { File, Paths: { cache: "" } } };
  require.cache[require.resolve("expo/fetch")] = { exports: { fetch: async () => new Response("%PDF") } };
  require.cache[require.resolve("expo-sharing")] = { exports: {
    isAvailableAsync: async () => canShare,
    shareAsync: async () => opened.push("share"),
  } };
  const { exportBill } = require("../src/lib/billExport");
  const bill = { id: "bill", version: 1, unit_name: "Room" };
  assert.equal(await exportBill(bill, "download"), "preview");
  canPreview = false;
  assert.equal(await exportBill(bill, "download"), "save-menu");
  assert.equal(await exportBill(bill, "share"), "share");
  canShare = false;
  await assert.rejects(exportBill(bill, "download"), /cannot open or share/);
  assert.deepEqual(opened, ["preview", "share", "share"]);
}

async function check() {
  await checkExport();
  for (const bill_status of ["NOT_SENT", "DRAFT", "PENDING_READING"]) {
    assert.equal(finalizedBillId({ bill_status, bill_id: "draft-id" }), null);
  }
  assert.equal(finalizedBillId({ bill_status: "SENT", bill_id: "sent-id" }), "sent-id");
  for (const invalid of ["", " ", "text", "1e3", "-1", "100.1234", "99.999", "1000000000"]) {
    assert.ok(correctedReadingError(invalid, "100.000"), invalid);
  }
  assert.equal(correctedReadingError("100", "100.000"), undefined);
  assert.equal(correctedReadingError("100.001", "100.000"), undefined);
  assert.ok(correctedReadingError("100", null));

  const cycles = ["05", "08", "06", "04", "07"].map(month => ({
    id: month, start_date: "2026-" + month + "-01", end_date: "2026-" + month + "-28",
  }));
  for (const input of [cycles, [...cycles].reverse()]) {
    assert.deepEqual(orderCycleChoices(input, "2026-06-10").map(c => c.id), ["06", "07", "08", "05", "04"]);
    assert.equal(latestCycle(input).end_date, "2026-08-28");
  }
  assert.equal(latestCycle([]), undefined);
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
