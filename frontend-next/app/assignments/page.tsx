"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import Tasks from "@/components/pages/Tasks";

export default function Page() {
  return <ProtectedPage><Tasks /></ProtectedPage>;
}
