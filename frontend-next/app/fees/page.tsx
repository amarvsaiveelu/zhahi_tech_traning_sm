"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import FeeManagement from "@/components/pages/students/FeeManagement";

export default function Page() {
  return <ProtectedPage><FeeManagement /></ProtectedPage>;
}
