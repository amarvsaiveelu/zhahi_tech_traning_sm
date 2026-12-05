"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import StaffAttendanceReport from "@/components/pages/staff/StaffAttendanceReport";

export default function Page() {
  return <ProtectedPage><StaffAttendanceReport /></ProtectedPage>;
}
