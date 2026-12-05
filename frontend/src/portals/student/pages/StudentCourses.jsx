import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentCourses = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const res = await api.get('/student-portal/courses');
                setCourses(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchCourses();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading courses...</div>;

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">My Enrolled Courses</h1>
                <p className="text-xs text-slate-500">Track syllabus modules, learning milestones, and module progress</p>
            </div>

            <div className="space-y-6">
                {courses.map((course) => (
                    <div key={course.id} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                                        {course.is_enrolled ? 'Currently Enrolled' : 'Available Course'}
                                    </span>
                                    <span className="text-xs text-slate-400">Duration: {course.duration_weeks} Weeks</span>
                                </div>
                                <h2 className="text-xl font-extrabold text-slate-900">{course.name}</h2>
                                <p className="text-xs text-slate-500 mt-1 max-w-2xl">{course.description}</p>
                            </div>

                            <div className="text-right">
                                <span className="text-xs text-slate-400 block mb-1">Course Progress</span>
                                <span className="text-2xl font-extrabold text-teal-700">{course.progress}%</span>
                            </div>
                        </div>

                        {/* Modules Progress */}
                        <div className="mt-6">
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Course Modules & Objectives</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                {course.modules.map((m) => (
                                    <div
                                        key={m.module_number}
                                        className={`p-3.5 rounded-2xl border ${
                                            m.status === 'COMPLETED'
                                                ? 'bg-emerald-50/60 border-emerald-200/80'
                                                : m.status === 'IN_PROGRESS'
                                                ? 'bg-teal-50/60 border-teal-300 ring-2 ring-teal-500/20'
                                                : 'bg-slate-50 border-slate-200/60 opacity-70'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-[11px] font-bold text-slate-500">Module {m.module_number}</span>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                m.status === 'COMPLETED' ? 'bg-emerald-200/80 text-emerald-900' :
                                                m.status === 'IN_PROGRESS' ? 'bg-teal-200 text-teal-900' : 'bg-slate-200 text-slate-700'
                                            }`}>
                                                {m.status.replace('_', ' ')}
                                            </span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-800">{m.title}</p>
                                        <p className="text-[10px] text-slate-400 mt-1">{m.duration}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StudentCourses;
