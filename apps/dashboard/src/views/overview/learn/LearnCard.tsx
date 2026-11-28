import Image from "next/image";

import type { LearnArticle } from "@/domain/learn-articles";

export function LearnCard({ article, onOpen }: { article: LearnArticle; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${article.title} Read article`}
      className="group flex w-[78%] shrink-0 snap-start flex-col gap-3 rounded-xl text-left outline-none transition-transform duration-300 ease-out hover:-translate-y-1 focus-visible:ring-3 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-[46%] md:w-auto"
    >
      <div className="relative aspect-[3/2] overflow-hidden rounded-xl border border-border bg-card">
        <Image
          src={article.cover.src}
          alt={article.cover.alt}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 80vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="absolute inset-x-0 top-0 flex flex-col gap-1.5 bg-gradient-to-b from-white via-white/80 to-transparent p-4 pb-10">
          <span className="font-mono text-[0.68rem] tracking-[0.12em] text-indigo uppercase">{article.kicker}</span>
          <h3 className="text-xl leading-[1.15] font-medium tracking-[-0.03em] text-foreground">{article.title}</h3>
        </div>
      </div>
      <div className="flex flex-col gap-1 px-1">
        <p className="text-sm text-muted-foreground">{article.dek}</p>
        <p className="font-mono text-xs text-muted-foreground/80">Read · {article.readMinutes} min</p>
      </div>
    </button>
  );
}
