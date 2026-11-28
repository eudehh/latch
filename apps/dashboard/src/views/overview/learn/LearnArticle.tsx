import Image from "next/image";

import { Modal } from "@/components/latch/Modal";
import { Button } from "@/components/ui/button";
import type { LearnArticle as Article } from "@/domain/learn-articles";

export interface LearnAction {
  label: string;
  onSelect: () => void;
}

export function LearnArticle({ article, action, onClose }: { article: Article; action?: LearnAction; onClose: () => void }) {
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={article.title}
      description={article.dek}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {action ? (
            <Button
              onClick={() => {
                onClose();
                action.onSelect();
              }}
            >
              {action.label}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="relative aspect-[3/2] overflow-hidden rounded-xl border border-border">
        <Image src={article.cover.src} alt={article.cover.alt} fill sizes="(min-width: 640px) 36rem, 100vw" className="object-cover" />
      </div>
      <p className="font-mono text-[0.68rem] tracking-[0.12em] text-indigo uppercase">
        {article.kicker} · Read · {article.readMinutes} min
      </p>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground">
        {article.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </Modal>
  );
}
