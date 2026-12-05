import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import CompleteRegistration from './pages/admissions/CompleteRegistration';
import AdmissionsManagement from './pages/admissions/AdmissionsManagement';
import CounselingManagement from './pages/counseling/CounselingManagement';
import Login from './pages/Login';
import StudentLogin from './pages/StudentLogin';
import InternLogin from './pages/InternLogin';
import Dashboard from './pages/Dashboard';
import StudentList from './pages/students/StudentList';
import StaffList from './pages/staff/StaffList';
import CourseList from './pages/courses/CourseList';
import BatchList from './pages/batches/BatchList';
import Attendance from './pages/Attendance';
import Tasks from './pages/Tasks';
import Reports from './pages/Reports';
import AIInsights from './pages/AIInsights';
import FeeManagement from './pages/students/FeeManagement';
import StaffAttendance from './pages/staff/StaffAttendance';
import StaffAttendanceReport from './pages/staff/StaffAttendanceReport';
import StaffProfile from './pages/staff/StaffProfile';
import LeaveManagement from './pages/students/LeaveManagement';
import InternshipManagement from './pages/internships/InternshipManagement';
import ApprovalsManagement from './pages/ApprovalsManagement';
import SidebarLayout from './layouts/SidebarLayout';

// Student Portal Layout & Pages
import StudentLayout from './portals/student/layouts/StudentLayout';
import StudentDashboard from './portals/student/pages/StudentDashboard';
import StudentProfile from './portals/student/pages/StudentProfile';
import StudentCourses from './portals/student/pages/StudentCourses';
import StudentBatch from './portals/student/pages/StudentBatch';
import StudentTimetable from './portals/student/pages/StudentTimetable';
import StudentAttendance from './portals/student/pages/StudentAttendance';
import StudentMaterials from './portals/student/pages/StudentMaterials';
import StudentAssignments from './portals/student/pages/StudentAssignments';
import StudentProjects from './portals/student/pages/StudentProjects';
import StudentAssessments from './portals/student/pages/StudentAssessments';
import StudentCertificates from './portals/student/pages/StudentCertificates';
import StudentPlacements from './portals/student/pages/StudentPlacements';
import StudentFees from './portals/student/pages/StudentFees';
import StudentPayments from './portals/student/pages/StudentPayments';
import StudentLeaves from './portals/student/pages/StudentLeaves';
import StudentNotifications from './portals/student/pages/StudentNotifications';
import StudentSupport from './portals/student/pages/StudentSupport';
import StudentChangePassword from './portals/student/pages/StudentChangePassword';
import StudentRecordings from './portals/student/pages/StudentRecordings';

// Intern Portal Layout & Pages
import InternLayout from './portals/intern/layouts/InternLayout';
import InternDashboard from './portals/intern/pages/InternDashboard';
import InternProfile from './portals/intern/pages/InternProfile';
import InternshipDetails from './portals/intern/pages/InternshipDetails';
import InternMentor from './portals/intern/pages/InternMentor';
import InternTasks from './portals/intern/pages/InternTasks';
import InternProjects from './portals/intern/pages/InternProjects';
import InternDailyReports from './portals/intern/pages/InternDailyReports';
import InternWeeklyReports from './portals/intern/pages/InternWeeklyReports';
import InternResources from './portals/intern/pages/InternResources';
import InternAttendance from './portals/intern/pages/InternAttendance';
import InternEvaluation from './portals/intern/pages/InternEvaluation';
import InternMeetings from './portals/intern/pages/InternMeetings';
import InternFeedback from './portals/intern/pages/InternFeedback';
import InternCertificate from './portals/intern/pages/InternCertificate';
import InternNotifications from './portals/intern/pages/InternNotifications';
import InternSupport from './portals/intern/pages/InternSupport';
import InternChangePassword from './portals/intern/pages/InternChangePassword';

// HR Portal Layout & Pages
import HRLayout from './portals/hr/layouts/HRLayout';
import HRPlacements from './portals/hr/pages/HRPlacements';
import HRRecordings from './portals/hr/pages/HRRecordings';

// Loading Spinner
const Spinner = () => (
    <div className="flex items-center justify-center min-h-screen bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-4">
            <img src="/logo.png" alt="Logo" className="w-12 h-12 rounded-2xl object-contain shadow-xl animate-pulse bg-white p-1" />
            <p className="text-slate-500 text-sm animate-pulse">Loading Zhahi Tech Training...</p>
        </div>
    </div>
);

// Protected Admin / Staff Layout Route
const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <Spinner />;
    if (!user) return <Navigate to="/login" replace />;
    
    // Prevent Students, Interns, and HR from accessing Admin / Staff ERP root
    if (user.role?.name === 'Student') {
        return <Navigate to="/student/dashboard" replace />;
    }
    if (user.role?.name === 'Intern') {
        return <Navigate to="/intern/dashboard" replace />;
    }
    if (user.role?.name === 'HR') {
        return <Navigate to="/hr/placements" replace />;
    }

    return (
        <SidebarLayout>
            {children || <Outlet />}
        </SidebarLayout>
    );
};

// Protected Student Portal Layout Route
const StudentRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <Spinner />;
    if (!user) return <Navigate to="/login" replace />;

    // Interns and HR cannot access Student Portal
    if (user.role?.name === 'Intern') {
        return <Navigate to="/intern/dashboard" replace />;
    }
    if (user.role?.name === 'HR') {
        return <Navigate to="/hr/placements" replace />;
    }

    return (
        <StudentLayout>
            {children || <Outlet />}
        </StudentLayout>
    );
};

// Protected Intern Portal Layout Route
const InternRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <Spinner />;
    if (!user) return <Navigate to="/login" replace />;

    // Students and HR cannot access Intern Portal
    if (user.role?.name === 'Student') {
        return <Navigate to="/student/dashboard" replace />;
    }
    if (user.role?.name === 'HR') {
        return <Navigate to="/hr/placements" replace />;
    }

    return (
        <InternLayout>
            {children || <Outlet />}
        </InternLayout>
    );
};

// Protected HR Portal Layout Route
const HRRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <Spinner />;
    if (!user) return <Navigate to="/login" replace />;

    // Students and Interns strictly cannot access HR Portal
    if (user.role?.name === 'Student') {
        return <Navigate to="/student/dashboard" replace />;
    }
    if (user.role?.name === 'Intern') {
        return <Navigate to="/intern/dashboard" replace />;
    }

    return (
        <HRLayout>
            {children || <Outlet />}
        </HRLayout>
    );
};

// Public Route (Login pages)
const PublicRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <Spinner />;
    if (user) {
        if (user.role?.name === 'Student') return <Navigate to="/student/dashboard" replace />;
        if (user.role?.name === 'Intern') return <Navigate to="/intern/dashboard" replace />;
        if (user.role?.name === 'HR') return <Navigate to="/hr/placements" replace />;
        return <Navigate to="/dashboard" replace />;
    }
    return children;
};

function AppRoutes() {
    return (
        <Routes>
            {/* 1. Official Zhahi Tech Public Landing Page at root */}
            <Route path="/" element={<LandingPage />} />

            {/* 2. Public Onboarding & Document/Payment Submission Link */}
            <Route path="/admission/complete/:token" element={<CompleteRegistration />} />

            {/* 3. Single Unified Login for ALL users (Students, Interns, HR, Staff, Admin) */}
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/student/login" element={<Navigate to="/login" replace />} />
            <Route path="/intern/login" element={<Navigate to="/login" replace />} />
            <Route path="/hr/login" element={<Navigate to="/login" replace />} />

            {/* 4. Admin & Staff Portal Routes */}
            <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/admin/dashboard" element={<Dashboard />} />
                <Route path="/staff/dashboard" element={<Dashboard />} />
                <Route path="/admissions" element={<AdmissionsManagement />} />
                <Route path="/counseling" element={<CounselingManagement />} />
                <Route path="/admin/counseling" element={<CounselingManagement />} />
                <Route path="/students" element={<StudentList />} />
                <Route path="/internships" element={<InternshipManagement />} />
                <Route path="/staff" element={<StaffList />} />
                <Route path="/courses" element={<CourseList />} />
                <Route path="/batches" element={<BatchList />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/assignments" element={<Tasks />} />
                <Route path="/fees" element={<FeeManagement />} />
                <Route path="/staff-attendance" element={<StaffAttendance />} />
                <Route path="/staff-attendance-report" element={<StaffAttendanceReport />} />
                <Route path="/staff-profile" element={<StaffProfile />} />
                <Route path="/leaves" element={<LeaveManagement />} />
                <Route path="/ai-insights" element={<AIInsights />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/admin/placements" element={<HRPlacements isAdminView={true} />} />
                <Route path="/placements" element={<HRPlacements isAdminView={true} />} />
                <Route path="/admin/approvals" element={<ApprovalsManagement />} />
                <Route path="/approvals" element={<ApprovalsManagement />} />
                <Route path="/admin/recordings" element={<HRRecordings />} />
                <Route path="/recordings" element={<HRRecordings />} />
            </Route>

            {/* 5. Dedicated Student Portal Routes */}
            <Route element={<StudentRoute />}>
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/student/profile" element={<StudentProfile />} />
                <Route path="/student/courses" element={<StudentCourses />} />
                <Route path="/student/recordings" element={<StudentRecordings />} />
                <Route path="/student/batch" element={<StudentBatch />} />
                <Route path="/student/timetable" element={<StudentTimetable />} />
                <Route path="/student/attendance" element={<StudentAttendance />} />
                <Route path="/student/materials" element={<StudentMaterials />} />
                <Route path="/student/assignments" element={<StudentAssignments />} />
                <Route path="/student/projects" element={<StudentProjects />} />
                <Route path="/student/assessments" element={<StudentAssessments />} />
                <Route path="/student/certificates" element={<StudentCertificates />} />
                <Route path="/student/placements" element={<StudentPlacements />} />
                <Route path="/student/fees" element={<StudentFees />} />
                <Route path="/student/payments" element={<StudentPayments />} />
                <Route path="/student/leaves" element={<StudentLeaves />} />
                <Route path="/student/notifications" element={<StudentNotifications />} />
                <Route path="/student/support" element={<StudentSupport />} />
                <Route path="/student/change-password" element={<StudentChangePassword />} />
            </Route>

            {/* 6. Dedicated Intern Portal Routes (Strictly NO Placement Support) */}
            <Route element={<InternRoute />}>
                <Route path="/intern/dashboard" element={<InternDashboard />} />
                <Route path="/intern/profile" element={<InternProfile />} />
                <Route path="/intern/details" element={<InternshipDetails />} />
                <Route path="/intern/mentor" element={<InternMentor />} />
                <Route path="/intern/tasks" element={<InternTasks />} />
                <Route path="/intern/projects" element={<InternProjects />} />
                <Route path="/intern/daily-reports" element={<InternDailyReports />} />
                <Route path="/intern/weekly-reports" element={<InternWeeklyReports />} />
                <Route path="/intern/resources" element={<InternResources />} />
                <Route path="/intern/attendance" element={<InternAttendance />} />
                <Route path="/intern/evaluation" element={<InternEvaluation />} />
                <Route path="/intern/meetings" element={<InternMeetings />} />
                <Route path="/intern/feedback" element={<InternFeedback />} />
                <Route path="/intern/certificate" element={<InternCertificate />} />
                <Route path="/intern/notifications" element={<InternNotifications />} />
                <Route path="/intern/support" element={<InternSupport />} />
                <Route path="/intern/change-password" element={<InternChangePassword />} />
            </Route>

            {/* 7. Dedicated HR Portal Routes */}
            <Route element={<HRRoute />}>
                <Route path="/hr" element={<Navigate to="/hr/placements" replace />} />
                <Route path="/hr/dashboard" element={<HRPlacements />} />
                <Route path="/hr/recordings" element={<HRRecordings />} />
                <Route path="/hr/placements" element={<HRPlacements />} />
                <Route path="/hr/students" element={<StudentList />} />
                <Route path="/hr/internships" element={<InternshipManagement />} />
                <Route path="/hr/counseling" element={<CounselingManagement />} />
                <Route path="/hr/jobs" element={<HRPlacements />} />
                <Route path="/hr/applicants" element={<HRPlacements />} />
                <Route path="/hr/placed" element={<HRPlacements />} />
                <Route path="/hr/approvals" element={<ApprovalsManagement />} />
                <Route path="/hr/change-password" element={<StudentChangePassword />} />
            </Route>

            {/* Redirects & Catch-all */}
            <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
            <Route path="/intern" element={<Navigate to="/intern/dashboard" replace />} />
            <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <AuthProvider>
            <Router>
                <AppRoutes />
            </Router>
        </AuthProvider>
    );
}

export default App;
