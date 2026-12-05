"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import StudentList from "@/components/pages/students/StudentList";

export default function Page() {
  return <ProtectedPage><StudentList /></ProtectedPage>;
}
