"use client";

import { useState } from "react";

import { learnArticles } from "@/domain/learn-articles";

import { LearnArticle, type LearnAction } from "./LearnArticle";
import { LearnCard } from "./LearnCard";

export function LearnRow({ action }: { action?: LearnAction }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = learnArticles.find((article) => article.id === openId);
  return (
    <section aria-labelledby="learn-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="learn-heading" className="text-lg font-medium">
          Why Latch
        </h2>
        <p className="text-sm text-muted-foreground">Four short reads on what a vault does when a key goes wrong.</p>
      </div>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pt-1 pb-2 md:grid md:grid-cols-2 md:overflow-visible xl:grid-cols-4">
        {learnArticles.map((article) => (
          <LearnCard key={article.id} article={article} onOpen={() => setOpenId(article.id)} />
        ))}
      </div>
      {open ? <LearnArticle article={open} action={action} onClose={() => setOpenId(null)} /> : null}
    </section>
  );
}
