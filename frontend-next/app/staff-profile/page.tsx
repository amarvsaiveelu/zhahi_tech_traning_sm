"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import StaffProfile from "@/components/pages/staff/StaffProfile";

export default function Page() {
  return <ProtectedPage><StaffProfile /></ProtectedPage>;
}
