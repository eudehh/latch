// Must be the FIRST import of any entry that loads Solana code: ES modules run
// their imports before their own body, so setting Buffer inline is too late.
import { Buffer } from "buffer";

globalThis.Buffer ??= Buffer;
