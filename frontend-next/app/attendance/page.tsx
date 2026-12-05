"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import Attendance from "@/components/pages/Attendance";

export default function Page() {
  return <ProtectedPage><Attendance /></ProtectedPage>;
}
