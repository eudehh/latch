"use client";

import { CodeXml } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ProofCopyButton } from "./ProofCopyButton";
import { SampleBadge } from "./SampleBadge";
import styles from "./ProofCodeWindow.module.css";

const SDK_LINES = [
  'import { Latch } from "@latch/sdk";',
  "",
  "const latch = new Latch(connection);",
  "await latch.freeze(vault, guardian);",
  "",
  "// Guardian only, while frozen.",
  "// Rescue goes only to the registered safe address.",
  "await latch.rescue(vaultRef, guardian, safeDestination);",
];
const SDK_SNIPPET = SDK_LINES.join("\n");
const REVEAL_INTERVAL_MS = 160;
const KEYWORDS = new Set(["import", "from", "const", "new", "await"]);
const TOKEN_PATTERN = /\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*|\s+|[^\w\s]/g;

function tokenize(line: string) {
  return Array.from(line.matchAll(TOKEN_PATTERN), (match) => {
    const text = match[0];
    const offset = match.index;
    if (text.startsWith("//")) return { text, offset, kind: "comment" };
    if (/^["']/.test(text)) return { text, offset, kind: "string" };
    if (/^\d/.test(text)) return { text, offset, kind: "number" };
    if (KEYWORDS.has(text)) return { text, offset, kind: "keyword" };
    if (/^[A-Za-z_$]/.test(text)) {
      const kind = /^\s*\(/.test(line.slice(offset + text.length)) ? "function" : "identifier";
      return { text, offset, kind };
    }
    return { text, offset, kind: "punctuation" };
  });
}

const HIGHLIGHTED_LINES = SDK_LINES.map(tokenize);

export function ProofCodeWindow() {
  const windowRef = useRef<HTMLElement>(null);
  const [visibleLines, setVisibleLines] = useState<number | null>(null);

  useEffect(() => {
    const element = windowRef.current;
    if (!element || typeof IntersectionObserver === "undefined" || typeof window.matchMedia === "undefined") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    let timer: number | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (motion.matches || !entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      let revealed = 0;
      setVisibleLines(revealed);
      timer = window.setInterval(() => {
        revealed += 1;
        setVisibleLines(revealed);
        if (revealed === SDK_LINES.length) window.clearInterval(timer);
      }, REVEAL_INTERVAL_MS);
    });
    const handleMotionChange = () => {
      if (!motion.matches) return;
      observer.disconnect();
      window.clearInterval(timer);
      setVisibleLines(null);
    };
    observer.observe(element);
    motion.addEventListener("change", handleMotionChange);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      motion.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <figure ref={windowRef} className={styles.window} data-complete={visibleLines === null || visibleLines === SDK_LINES.length}>
      <figcaption className={styles.chrome}>
        <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
        <span className={styles.tab}><CodeXml aria-hidden="true" />freeze.ts</span>
        <span className={styles.language}>TypeScript</span>
      </figcaption>
      <div className={styles.toolbar}>
        <span className={styles.package}>@latch/sdk</span>
        <ProofCopyButton text={SDK_SNIPPET} />
      </div>
      <div className={styles.editor}>
        <div className={styles.gutter} aria-hidden="true">
          {SDK_LINES.map((_, index) => <span key={index}>{index + 1}</span>)}
        </div>
        <pre tabIndex={0} aria-label="Scrollable SDK example">
          <code aria-label="Illustrative TypeScript SDK code">
            {HIGHLIGHTED_LINES.map((tokens, index) => (
              <span key={index} className={styles.line} data-revealed={visibleLines === null || index < visibleLines}>
                {tokens.map((token) => <span key={token.offset} className={styles[token.kind]}>{token.text}</span>)}
                {index < SDK_LINES.length - 1 ? "\n" : <span className={styles.cursor} aria-hidden="true" />}
              </span>
            ))}
          </code>
        </pre>
      </div>
      <div className={styles.footer}><SampleBadge>Illustrative code</SampleBadge><span>No live transaction</span></div>
    </figure>
  );
}
