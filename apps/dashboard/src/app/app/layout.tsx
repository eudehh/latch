import { ShellBoundary } from "@/boundary/ShellBoundary";
import { UnlockSplash } from "@/components/latch/UnlockSplash";

export default function OwnerLayout({ children }: LayoutProps<"/app">) {
  return (
    <>
      <UnlockSplash />
      <ShellBoundary>{children}</ShellBoundary>
    </>
  );
}
