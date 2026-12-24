import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentProfile = () => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/student-portal/profile');
                setProfile(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading student profile...</div>;
    if (!profile) return <div className="p-8 text-center text-slate-500">Profile record unavailable.</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-100">
                    {profile.photo_url && !imgError ? (
                        <img
                            src={profile.photo_url}
                            alt={profile.name}
                            onError={() => setImgError(true)}
                            className="w-24 h-24 rounded-3xl object-cover shadow-lg shadow-teal-600/20 border-2 border-teal-100"
                        />
                    ) : (
                        <div className="w-24 h-24 rounded-3xl bg-teal-600 text-white flex items-center justify-center text-4xl font-extrabold shadow-lg shadow-teal-600/30">
                            {profile.name?.[0] || 'S'}
                        </div>
                    )}
                    <div className="text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                            <h2 className="text-2xl font-bold text-slate-900">{profile.name}</h2>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
                                {profile.student_id}
                            </span>
                        </div>
                        <p className="text-slate-500 text-sm">{profile.email} • {profile.mobile_no}</p>
                        <p className="text-teal-700 font-semibold text-xs mt-1">Status: {profile.status}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
                    <div>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Academic Enrollment</h3>
                        <div className="space-y-2.5 text-xs text-slate-600">
                            <p><strong className="text-slate-800">Course Enrolled:</strong> {profile.course_name}</p>
                            <p><strong className="text-slate-800">Batch Code:</strong> {profile.batch}</p>
                            <p><strong className="text-slate-800">Class Mode:</strong> {profile.mode}</p>
                            <p><strong className="text-slate-800">Class Timing:</strong> {profile.time || '10:00 AM - 01:00 PM'}</p>
                            <p><strong className="text-slate-800">Joining Date:</strong> {profile.joining_date}</p>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Educational Background</h3>
                        <div className="space-y-2.5 text-xs text-slate-600">
                            <p><strong className="text-slate-800">Highest Qualification:</strong> {profile.qualification}</p>
                            <p><strong className="text-slate-800">Institute / College:</strong> {profile.institute_name}</p>
                            <p><strong className="text-slate-800">Year of Completion:</strong> {profile.year_of_completion || '2025'}</p>
                            <p><strong className="text-slate-800">Date of Birth:</strong> {profile.date_of_birth}</p>
                            <p><strong className="text-slate-800">Address:</strong> {profile.address}</p>
                        </div>
                    </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-slate-400">
                        Certificate ID: <span className="font-mono font-semibold text-slate-700">{profile.certificate_no}</span>
                    </div>
                    <span className="text-xs text-teal-600 font-semibold bg-teal-50 px-3 py-1.5 rounded-xl">
                        Profile Verified by Academy
                    </span>
                </div>
            </div>
        </div>
    );
};

export default StudentProfile;
