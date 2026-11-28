"use client";

import { EyeIcon, XIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { CommandIcon, SearchIcon } from "@/components/latch/icons";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { parseAddress } from "@/domain/viewer";
import { useWatchTarget } from "@/queries/hooks";

/** Loads any vault by its address or its owner's address, with no wallet. */
export function WatchSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const target = useWatchTarget();
  const [query, setQuery] = useState(target?.address ?? "");
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const base = pathname.startsWith("/app") ? pathname : "/app";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const address = parseAddress(query);
    if (!address) {
      setError("Enter a vault or owner address.");
      return;
    }
    setError(null);
    router.push(`${base}?vault=${address}`);
  }

  return (
    <form role="search" onSubmit={submit} className="relative flex items-center gap-2">
      <InputGroup className="h-9 w-80 shrink-0 rounded-full border border-input bg-background py-1 pr-2 pl-2.5">
        <InputGroupAddon className="gap-1.5 p-0 text-muted-foreground">
          {target ? <EyeIcon className="size-3.5" /> : <SearchIcon className="size-3" />}
        </InputGroupAddon>
        <InputGroupInput
          ref={input}
          className="h-full p-0 px-1 font-mono text-xs placeholder:font-sans placeholder:text-muted-foreground"
          aria-label="Watch a vault by vault or owner address"
          aria-invalid={error ? true : undefined}
          placeholder="Watch a vault or owner address"
          value={query}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
        />
        {target ? (
          <InputGroupAddon align="inline-end" className="p-0">
            <button
              type="button"
              aria-label="Stop watching"
              className="flex size-6 items-center justify-center rounded-md bg-background text-muted-foreground hover:text-foreground"
              onClick={() => {
                setQuery("");
                router.push(base);
              }}
            >
              <XIcon className="size-3.5" />
            </button>
          </InputGroupAddon>
        ) : query === "" ? (
          <InputGroupAddon align="inline-end" className="p-0 text-muted-foreground">
            <div className="flex h-6 w-9.5 items-center justify-center gap-1 rounded-md bg-background p-1.5">
              <CommandIcon className="size-3" />
              <span className="text-xs leading-none">K</span>
            </div>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      {error ? (
        <p role="alert" className="absolute top-full right-0 mt-1 text-xs text-emergency-ink">
          {error}
        </p>
      ) : null}
    </form>
  );
}
