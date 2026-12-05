"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import Reports from "@/components/pages/Reports";

export default function Page() {
  return <ProtectedPage><Reports /></ProtectedPage>;
}
