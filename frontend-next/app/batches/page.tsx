"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import BatchList from "@/components/pages/batches/BatchList";

export default function Page() {
  return <ProtectedPage><BatchList /></ProtectedPage>;
}
