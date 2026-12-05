"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import LeaveManagement from "@/components/pages/students/LeaveManagement";

export default function Page() {
  return <ProtectedPage><LeaveManagement /></ProtectedPage>;
}
