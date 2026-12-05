"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import AIInsights from "@/components/pages/AIInsights";

export default function Page() {
  return <ProtectedPage><AIInsights /></ProtectedPage>;
}
