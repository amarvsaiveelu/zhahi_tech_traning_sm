"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import StaffAttendance from "@/components/pages/staff/StaffAttendance";

export default function Page() {
  return <ProtectedPage><StaffAttendance /></ProtectedPage>;
}
