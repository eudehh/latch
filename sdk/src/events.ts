//! Typed decoding of program events from transaction logs. This is the
//! contract the Watchtower consumes, so it lives in the SDK and is shared.

import { BorshCoder, EventParser, convertIdlToCamelCase, type IdlEvents } from "@anchor-lang/core";
import type { PublicKey } from "@solana/web3.js";

import { VETO_PROGRAM_ID } from "./constants.js";
import type { Veto as VetoIdl } from "./idl/veto.js";
import idl from "./idl/veto.json" with { type: "json" };

type RawEvents = IdlEvents<VetoIdl>;
export type VetoEventName = keyof RawEvents & string;

/** Discriminated union: `switch (e.name)` narrows `e.data`. */
export type VetoEvent = {
  [K in VetoEventName]: { name: K; data: RawEvents[K] };
}[VetoEventName];

// Same camelCase conversion `Program` applies, so decoded field names
// (`destinationTrusted`) match the generated TS types. A raw-IDL coder would
// yield snake_case keys at runtime and silently read `undefined`.
const coder = new BorshCoder(convertIdlToCamelCase(idl as unknown as VetoIdl));

/** Decodes all Veto events from a transaction's log messages (CPI-safe: only this program's logs). */
export function parseEvents(logs: readonly string[], programId: PublicKey = VETO_PROGRAM_ID): VetoEvent[] {
  const parser = new EventParser(programId, coder);
  const out: VetoEvent[] = [];
  for (const ev of parser.parseLogs([...logs])) {
    out.push({ name: lowerFirst(ev.name), data: ev.data } as VetoEvent);
  }
  return out;
}

// Anchor's TS types key events camelCase ("withdrawalRequested") but the parser
// may report the IDL name ("WithdrawalRequested"); normalise to the type keys.
function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
