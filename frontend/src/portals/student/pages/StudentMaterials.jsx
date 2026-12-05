import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const StudentMaterials = () => {
    const [materials, setMaterials] = useState([]);
    const [accessStatus, setAccessStatus] = useState('LOCKED'); // 'LOCKED' | 'PENDING' | 'APPROVED'
    const [loading, setLoading] = useState(true);
    const [requesting, setRequesting] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    const fetchMaterials = async () => {
        try {
            const res = await api.get('/student-portal/materials');
            if (Array.isArray(res.data)) {
                setMaterials(res.data);
            } else {
                setMaterials(res.data.materials || []);
                setAccessStatus(res.data.resource_access_status || 'LOCKED');
            }
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMaterials();
    }, []);

    const handleRequestAccess = async () => {
        setRequesting(true);
        try {
            await api.post('/student-portal/materials/request-access');
            setAccessStatus('PENDING');
            setMessage({
                text: 'Access request sent successfully! Admin, HR, and Trainers have been notified to verify and approve your access.',
                type: 'success'
            });
        } catch (err) {
            setMessage({
                text: err.response?.data?.detail || 'Failed to submit access request.',
                type: 'error'
            });
        } finally {
            setRequesting(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-xs text-slate-400">Loading learning materials...</div>;

    const isApproved = accessStatus === 'APPROVED';
    const isPending = accessStatus === 'PENDING';

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <span>Learning Materials & Handouts</span>
                        {isApproved && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                ✓ Verified Access
                            </span>
                        )}
                        {isPending && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                ⏳ Verification Pending
                            </span>
                        )}
                        {!isApproved && !isPending && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                🔒 Approval Required
                            </span>
                        )}
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">Trainer-uploaded lecture slides, PDF manuals, and reference video walkthroughs</p>
                </div>

                {!isApproved && (
                    <button
                        onClick={handleRequestAccess}
                        disabled={isPending || requesting}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-xs transition flex items-center gap-2 cursor-pointer ${
                            isPending
                                ? 'bg-amber-100 text-amber-800 border border-amber-200 cursor-not-allowed opacity-80'
                                : 'bg-[#0B192C] hover:bg-blue-900 text-white'
                        }`}
                    >
                        <span>{isPending ? '⏳' : '🔑'}</span>
                        <span>{isPending ? 'Access Request Pending' : (requesting ? 'Submitting...' : 'Request Material Access')}</span>
                    </button>
                )}
            </div>

            {/* Notification Banner */}
            {message.text && (
                <div className={`p-3.5 rounded-xl text-xs font-medium flex items-center justify-between ${
                    message.type === 'success'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border border-rose-200 text-rose-900'
                }`}>
                    <span>{message.text}</span>
                    <button onClick={() => setMessage({ text: '', type: '' })} className="font-bold">✕</button>
                </div>
            )}

            {/* Access Gate Status Banner */}
            {!isApproved && (
                <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3.5 ${
                    isPending
                        ? 'bg-amber-50/70 border-amber-200/80 text-amber-900'
                        : 'bg-blue-50/60 border-blue-200/80 text-blue-900'
                }`}>
                    <span className="text-2xl mt-0.5">{isPending ? '⏳' : '🛡️'}</span>
                    <div className="flex-1">
                        <p className="font-bold text-sm mb-0.5">
                            {isPending
                                ? 'Material Access Under Verification'
                                : 'Verified Academic Clearance Required'}
                        </p>
                        <p className="leading-relaxed opacity-90">
                            {isPending
                                ? 'Your request has been dispatched to Academic Admin, HR, and Course Trainers. Once verified, all learning materials will unlock automatically.'
                                : 'Course materials, architectural guides, and source downloads require enrollment verification from HR and Trainers. Click "Read Resource" or "Request Material Access" to notify coordinators.'}
                        </p>
                    </div>
                </div>
            )}

            {/* Materials Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {materials.map((m) => (
                    <div key={m.id} className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                    m.type === 'PDF' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                    m.type === 'VIDEO_LINK' ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                                }`}>
                                    {m.type.replace('_', ' ')}
                                </span>
                                <span className="text-[11px] text-slate-400 font-medium">{m.file_size}</span>
                            </div>
                            <h3 className="text-sm font-bold text-slate-800 mb-1">{m.title}</h3>
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{m.description}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-[11px] text-slate-400">Added: {m.created_at}</span>
                            
                            {isApproved ? (
                                <a
                                    href={m.file_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-3.5 py-1.5 rounded-lg bg-[#0B192C] hover:bg-blue-900 text-white text-xs font-semibold transition no-underline flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                    <span>📥</span> <span>Read / Download</span>
                                </a>
                            ) : (
                                <button
                                    onClick={handleRequestAccess}
                                    disabled={isPending || requesting}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                                        isPending
                                            ? 'bg-amber-100 text-amber-800 cursor-not-allowed opacity-80'
                                            : 'bg-slate-100 hover:bg-[#0B192C] hover:text-white text-slate-800'
                                    }`}
                                >
                                    <span>{isPending ? '⏳' : '🔒'}</span>
                                    <span>{isPending ? 'Awaiting Approval' : 'Read Resource (Request Access)'}</span>
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StudentMaterials;
