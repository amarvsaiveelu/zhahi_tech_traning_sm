import React, { useState, useEffect, useCallback } from 'react';
import AddCourseModal from './AddCourseModal';
import EditCourseModal from './EditCourseModal';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const CourseList = () => {
    const { user } = useAuth();
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedCourse, setSelectedCourse] = useState(null);
    const isSuperAdmin = user?.role?.name === 'SuperAdmin';

    const fetchCourses = useCallback(async () => {
        setLoading(true);
        try { const res = await api.get('/courses/'); setCourses(res.data); }
        catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchCourses(); }, [fetchCourses]);

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete course "${name}"?`)) return;
        try {
            await api.delete(`/courses/${id}`);
            fetchCourses();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to delete course');
        }
    };

    if (isModalOpen) {
        return <AddCourseModal open={isModalOpen} onClose={() => setIsModalOpen(false)} onSuccess={() => { setIsModalOpen(false); fetchCourses(); }} />;
    }
    if (isEditModalOpen) {
        return <EditCourseModal open={isEditModalOpen} onClose={() => { setIsEditModalOpen(false); setSelectedCourse(null); }} onSuccess={() => { setIsEditModalOpen(false); setSelectedCourse(null); fetchCourses(); }} course={selectedCourse} />;
    }

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Course Management</h2>
                    <p className="text-slate-500 text-sm">All training programs offered by the institute</p>
                </div>
                {isSuperAdmin && (
                    <button onClick={() => setIsModalOpen(true)}
                        className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md shadow-amber-200 transition hover:scale-105">
                        + Create Course
                    </button>
                )}
            </div>

            {loading ? (
                <div className="flex justify-center py-16 text-slate-400">Loading courses...</div>
            ) : courses.length === 0 ? (
                <div className="flex flex-col items-center py-20 gap-4">
                    <span className="text-6xl">📚</span>
                    <p className="text-xl font-semibold text-slate-700">No courses yet</p>
                    {isSuperAdmin && <p className="text-slate-400 text-sm">Click "Create Course" to add your first training program.</p>}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {courses.map(course => (
                        <div key={course.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 hover:shadow-md transition-shadow group">
                            <div className="flex items-start justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-xl">📚</div>
                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${course.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                                    {course.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                            <h3 className="font-bold text-slate-800 text-base mb-1">{course.name}</h3>
                            {course.description && <p className="text-slate-500 text-sm mb-3 line-clamp-2">{course.description}</p>}
                            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                <div className="flex flex-col gap-1 text-sm">
                                    <span className="text-slate-500">⏱ <span className="font-semibold text-slate-700">{course.duration_weeks}w</span></span>
                                    <span className="text-slate-500">💳 <span className="font-semibold text-slate-700">₹{course.fees?.toLocaleString()}</span></span>
                                    {course.offer_fees > 0 && (
                                        <span className="text-emerald-600 text-xs">Offer: -₹{course.offer_fees?.toLocaleString()}</span>
                                    )}
                                    {course.final_fees > 0 && course.final_fees !== course.fees && (
                                        <span className="text-indigo-600 font-bold text-xs">Final: ₹{course.final_fees?.toLocaleString()}</span>
                                    )}
                                </div>
                                {isSuperAdmin && (
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                        <button onClick={() => { setSelectedCourse(course); setIsEditModalOpen(true); }}
                                            className="p-1.5 rounded-lg text-blue-400 hover:bg-blue-50 hover:text-blue-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                        </button>
                                        <button onClick={() => handleDelete(course.id, course.name)}
                                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CourseList;
