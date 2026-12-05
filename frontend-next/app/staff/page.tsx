"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import StaffList from "@/components/pages/staff/StaffList";

export default function Page() {
  return <ProtectedPage><StaffList /></ProtectedPage>;
}
