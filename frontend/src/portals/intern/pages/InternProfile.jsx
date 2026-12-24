import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternProfile = () => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get('/intern-portal/profile');
                setProfile(res.data);
            } catch {
                // silent
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    if (loading) return <div className="p-8 text-center text-slate-400">Loading intern profile...</div>;
    if (!profile) return <div className="p-8 text-center text-slate-500">Profile data unavailable.</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-100">
                    {profile.photo_url && !imgError ? (
                        <img
                            src={profile.photo_url}
                            alt={profile.name}
                            onError={() => setImgError(true)}
                            className="w-24 h-24 rounded-3xl object-cover shadow-lg shadow-indigo-600/20 border-2 border-indigo-100"
                        />
                    ) : (
                        <div className="w-24 h-24 rounded-3xl bg-indigo-600 text-white flex items-center justify-center text-4xl font-extrabold shadow-lg shadow-indigo-600/30">
                            {profile.name?.[0] || 'I'}
                        </div>
                    )}
                    <div className="text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                            <h2 className="text-2xl font-bold text-slate-900">{profile.name}</h2>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
                                {profile.intern_id}
                            </span>
                        </div>
                        <p className="text-slate-500 text-sm">{profile.email} • {profile.mobile_no}</p>
                        <p className="text-indigo-700 font-semibold text-xs mt-1">Status: {profile.status}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
                    <div>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Internship Engagement</h3>
                        <div className="space-y-2.5 text-xs text-slate-600">
                            <p><strong className="text-slate-800">Program:</strong> {profile.program_title}</p>
                            <p><strong className="text-slate-800">Department:</strong> {profile.department}</p>
                            <p><strong className="text-slate-800">Engagement Type:</strong> {profile.internship_type}</p>
                            <p><strong className="text-slate-800">Duration:</strong> {profile.duration}</p>
                            <p><strong className="text-slate-800">Term:</strong> {profile.start_date} to {profile.end_date}</p>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Assigned Mentorship</h3>
                        <div className="space-y-2.5 text-xs text-slate-600">
                            <p><strong className="text-slate-800">Primary Mentor:</strong> {profile.mentor_name}</p>
                            <p><strong className="text-slate-800">Mentor Email:</strong> {profile.mentor_email}</p>
                            <p><strong className="text-slate-800">Office Location:</strong> R&D Lab - Block B, 2nd Floor</p>
                            <p><strong className="text-slate-800">Reporting:</strong> Daily Standup (10:00 AM)</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InternProfile;
