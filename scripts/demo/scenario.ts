import { parseVetoError, VetoError, type VetoErrorName } from "@veto/sdk";

export class DemoError extends Error {}

export interface AttackActions {
  withdrawTrusted(): Promise<unknown>;
  revokeWatchtower(): Promise<unknown>;
  requestWithdrawal(): Promise<{ address: string; executableAt: number; amount: bigint }>;
  readFrozen(): Promise<boolean>;
  executeWithdrawal(request: string): Promise<unknown>;
  wait(): Promise<void>;
}

export function report(passed: boolean, message: string): void {
  const color = process.stdout.isTTY && process.env.NO_COLOR === undefined;
  const line = `${passed ? "✓" : "✕"} ${message}`;
  console.log(color ? `\u001b[${passed ? 32 : 31}m${line}\u001b[0m` : line);
}

export async function playAttack(
  actions: AttackActions,
  write: typeof report = report,
): Promise<boolean> {
  await expectBlocked("1/5 withdraw_trusted: drain to attacker", ["UntrustedDestination"], actions.withdrawTrusted, write);
  await expectBlocked("2/5 revoke_watchtower: owner signs as guardian", ["Unauthorized"], actions.revokeWatchtower, write);

  let request: Awaited<ReturnType<AttackActions["requestWithdrawal"]>>;
  try {
    request = await actions.requestWithdrawal();
  } catch (error) {
    write(false, `3/5 request_withdrawal: ${errorName(error)}`);
    throw new DemoError("Stopped: the delayed request did not complete; no execution attempted.");
  }
  write(true, `3/5 request_withdrawal: ${request.amount} base units reserved; request=${request.address}; unlock=${new Date(request.executableAt * 1_000).toISOString()}`);

  await actions.wait();
  const frozen = await actions.readFrozen();
  write(frozen, `4/5 watchtower window after 5s: frozen=${frozen ? "yes" : "no"}${frozen ? " (on-chain state; actor not attributed)" : " (no freeze observed; checking timelock/approval)"}`);

  await expectBlocked(
    "5/5 execute_withdrawal: try to collect",
    ["VaultFrozen", "TimelockActive", "ApprovalRequired", "RequestStale"],
    () => actions.executeWithdrawal(request.address),
    write,
  );
  return frozen;
}

async function expectBlocked(
  label: string,
  expected: readonly VetoErrorName[],
  attempt: () => Promise<unknown>,
  write: typeof report,
): Promise<void> {
  try {
    await attempt();
  } catch (error) {
    const name = errorName(error);
    const matched = expected.some((allowed) => allowed === name);
    write(matched, `${label} → ${name}${matched ? " (blocked on-chain)" : ` (expected ${expected.join(" / ")})`}`);
    if (!matched) throw new DemoError("Stopped: an unexpected failure is not evidence of protection.");
    return;
  }
  write(false, `${label} → UNEXPECTED SUCCESS`);
  throw new DemoError("Stopped: an attack transaction unexpectedly succeeded. Inspect the vault before retrying.");
}

function errorName(error: unknown): string {
  const parsed = error instanceof VetoError ? error : parseVetoError(error);
  return parsed?.errorName ?? "NonProgramError";
}
