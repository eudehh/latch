import assert from "node:assert/strict";
import { test } from "node:test";
import { playAttack, type AttackActions } from "./scenario.js";

function rejectProgram(name: string, code: number): Promise<never> {
  return Promise.reject(new Error(`AnchorError. Error Code: ${name}. Error Number: ${code}.`));
}

function fixture(executionError = "VaultFrozen", executionCode = 6002) {
  const calls: string[] = [];
  const lines: { passed: boolean; text: string }[] = [];
  const actions: AttackActions = {
    withdrawTrusted: () => { calls.push("withdraw"); return rejectProgram("UntrustedDestination", 6012); },
    revokeWatchtower: () => { calls.push("revoke"); return rejectProgram("Unauthorized", 6000); },
    requestWithdrawal: async () => {
      calls.push("request");
      return { address: "request-address", executableAt: 1_800_000_000, amount: 9_007_199_254_740_993n };
    },
    wait: async () => { calls.push("wait"); },
    readFrozen: async () => { calls.push("read"); return true; },
    executeWithdrawal: (address) => {
      calls.push(`execute:${address}`);
      return rejectProgram(executionError, executionCode);
    },
  };
  const write = (passed: boolean, text: string) => { lines.push({ passed, text }); };
  return { actions, calls, lines, write };
}

test("five real outcomes preserve base units, request address, unlock and operation order", async () => {
  const { actions, calls, lines, write } = fixture();
  assert.equal(await playAttack(actions, write), true);
  assert.deepEqual(calls, ["withdraw", "revoke", "request", "wait", "read", "execute:request-address"]);
  assert.equal(lines.length, 5);
  assert.ok(lines.every((line) => line.passed));
  assert.match(lines[0]?.text ?? "", /UntrustedDestination/);
  assert.match(lines[1]?.text ?? "", /Unauthorized/);
  assert.match(lines[2]?.text ?? "", /9007199254740993 base units.*request=request-address; unlock=2027-01-15T08:00:00.000Z/);
  assert.match(lines[3]?.text ?? "", /frozen=yes/);
  assert.match(lines[4]?.text ?? "", /VaultFrozen/);
});

for (const [name, code] of [["TimelockActive", 6018], ["ApprovalRequired", 6019], ["RequestStale", 6017]] as const) {
  test(`an unfrozen vault still checks execution and reports ${name}`, async () => {
    const { actions, lines, write } = fixture(name, code);
    actions.readFrozen = async () => false;
    assert.equal(await playAttack(actions, write), false);
    assert.equal(lines[3]?.passed, false);
    assert.match(lines[3]?.text ?? "", /frozen=no/);
    assert.match(lines[4]?.text ?? "", new RegExp(name));
    assert.equal(lines[4]?.passed, true);
  });
}

test("an unexpected successful drain stops before further state changes", async () => {
  const { actions, calls, lines, write } = fixture();
  actions.withdrawTrusted = async () => undefined;
  await assert.rejects(playAttack(actions, write), /unexpectedly succeeded/);
  assert.deepEqual(calls, []);
  assert.equal(lines[0]?.passed, false);
  assert.match(lines[0]?.text ?? "", /UNEXPECTED SUCCESS/);
});

test("an RPC failure is not shown as protection or leaked into narrative", async () => {
  const { actions, calls, lines, write } = fixture();
  actions.revokeWatchtower = async () => { throw new Error("https://rpc.invalid/private-api-credential"); };
  await assert.rejects(playAttack(actions, write), /unexpected failure/);
  assert.deepEqual(calls, ["withdraw"]);
  assert.equal(lines[1]?.passed, false);
  assert.match(lines[1]?.text ?? "", /NonProgramError/);
  assert.ok(!JSON.stringify(lines).includes("private-api-credential"));
});

test("a failed request stops before waiting or executing", async () => {
  const { actions, calls, lines, write } = fixture();
  actions.requestWithdrawal = () => rejectProgram("VaultFrozen", 6002);
  await assert.rejects(playAttack(actions, write), /delayed request did not complete/);
  assert.deepEqual(calls, ["withdraw", "revoke"]);
  assert.equal(lines[2]?.passed, false);
  assert.match(lines[2]?.text ?? "", /VaultFrozen/);
});

test("an unexpected successful execution fails the demo", async () => {
  const { actions, lines, write } = fixture();
  actions.executeWithdrawal = async () => undefined;
  await assert.rejects(playAttack(actions, write), /unexpectedly succeeded/);
  assert.equal(lines[4]?.passed, false);
  assert.match(lines[4]?.text ?? "", /UNEXPECTED SUCCESS/);
});
