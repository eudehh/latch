"use client";

import { EyeIcon, XIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { CommandIcon, SearchIcon } from "@/components/latch/icons";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Button } from "@/components/ui/button";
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
    <form role="search" onSubmit={submit} className="flex w-full min-w-0 flex-col gap-2 xl:w-72">
      <InputGroup className="h-12 rounded-full border border-input bg-background pr-1 pl-2.5 xl:h-9 pointer-coarse:min-h-12">
        <InputGroupAddon className="gap-1.5 p-0 text-muted-foreground">
          {target ? <EyeIcon className="size-3.5" /> : <SearchIcon className="size-3" />}
        </InputGroupAddon>
        <InputGroupInput
          ref={input}
          className="h-full p-0 px-1 font-mono text-base placeholder:font-sans placeholder:text-muted-foreground xl:text-xs"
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
              className="flex size-8 items-center justify-center rounded-full bg-background text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:size-11"
              onClick={() => {
                setQuery("");
                router.push(base);
              }}
            >
              <XIcon className="size-3.5" />
            </button>
          </InputGroupAddon>
        ) : query === "" ? (
          <InputGroupAddon align="inline-end" className="hidden p-0 text-muted-foreground xl:flex">
            <div className="flex h-6 w-9.5 items-center justify-center gap-1 rounded-md bg-background p-1.5">
              <CommandIcon className="size-3" />
              <span className="text-xs leading-none">K</span>
            </div>
          </InputGroupAddon>
        ) : null}
        <InputGroupAddon align="inline-end" className="p-0">
          <Button type="submit" variant="ghost" size="icon-sm" aria-label="Look up vault">
            <SearchIcon aria-hidden className="size-3.5" />
          </Button>
        </InputGroupAddon>
      </InputGroup>
      {error ? (
        <p role="alert" className="text-xs text-emergency-ink">
          {error}
        </p>
      ) : null}
    </form>
  );
}
