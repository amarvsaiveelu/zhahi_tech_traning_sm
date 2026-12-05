"use client";
import ProtectedPage from "@/components/layout/ProtectedPage";
import CourseList from "@/components/pages/courses/CourseList";

export default function Page() {
  return <ProtectedPage><CourseList /></ProtectedPage>;
}
