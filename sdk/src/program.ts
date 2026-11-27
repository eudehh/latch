import { Program, type Provider } from "@anchor-lang/core";
import type { Connection } from "@solana/web3.js";

import type { Veto as VetoIdl } from "./idl/veto.js";
import idl from "./idl/veto.json" with { type: "json" };

export type VetoProgram = Program<VetoIdl>;

/**
 * An Anchor Program bound to a connection only — no wallet. We use Anchor
 * purely as a coder (build instructions, decode accounts); signing is
 * always done by the caller's wallet, which keeps the SDK wallet-agnostic.
 */
export function createProgram(connection: Connection): VetoProgram {
  const provider = { connection } as Provider;
  return new Program(idl as unknown as VetoIdl, provider);
}
