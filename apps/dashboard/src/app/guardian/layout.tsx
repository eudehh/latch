import { ShellBoundary } from "@/boundary/ShellBoundary";

export default function GuardianLayout({ children }: LayoutProps<"/guardian">) {
  return <ShellBoundary>{children}</ShellBoundary>;
}
