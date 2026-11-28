import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { learnArticles } from "@/domain/learn-articles";

import { LearnRow } from "./LearnRow";

vi.mock("next/image", () => ({
  default: ({ src, alt }: ComponentProps<"img">) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

describe("learn row", () => {
  it("shows one card per article", () => {
    render(<LearnRow />);
    for (const article of learnArticles) {
      expect(screen.getByRole("heading", { name: article.title })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("button", { name: /Read article/ })).toHaveLength(4);
  });

  it("opens the article and runs its call to action", () => {
    const onSelect = vi.fn();
    render(<LearnRow action={{ label: "Create your vault", onSelect }} />);
    fireEvent.click(screen.getByRole("button", { name: /A second key that can't steal/ }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "A second key that can't steal." })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Create your vault" }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
