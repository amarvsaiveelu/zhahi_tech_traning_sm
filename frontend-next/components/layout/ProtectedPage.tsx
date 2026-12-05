"use client";
import SidebarLayout from "../layouts/SidebarLayout";
import AppShell from "./AppShell";

export default function ProtectedPage({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <SidebarLayout>{children}</SidebarLayout>
    </AppShell>
  );
}
