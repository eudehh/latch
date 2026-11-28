import { ShellBoundary } from "@/boundary/ShellBoundary";

export default function OwnerLayout({ children }: LayoutProps<"/app">) {
  return <ShellBoundary>{children}</ShellBoundary>;
}
