import { Suspense } from "react";
import { AppShell, ShellCarregando } from "@/components/app-shell";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ShellCarregando />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
