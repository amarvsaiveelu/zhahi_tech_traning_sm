"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import Dashboard from "@/components/pages/Dashboard";

export default function Page() {
  return <ProtectedPage><Dashboard /></ProtectedPage>;
}
