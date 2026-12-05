import React, { useState, useEffect } from 'react';
import api from '../../../services/api';

const InternResources = () => {
    const [resources, setResources] = useState([]);
    const [accessStatus, setAccessStatus] = useState('LOCKED'); // 'LOCKED' | 'PENDING' | 'APPROVED'
    const [loading, setLoading] = useState(true);
    const [requesting, setRequesting] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    const fetchResources = async () => {
        try {
            const res = await api.get('/intern-portal/resources');
            if (Array.isArray(res.data)) {
                setResources(res.data);
            } else {
                setResources(res.data.resources || []);
                setAccessStatus(res.data.resource_access_status || 'LOCKED');
            }
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchResources();
    }, []);

    const handleRequestAccess = async () => {
        setRequesting(true);
        try {
            await api.post('/intern-portal/resources/request-access');
            setAccessStatus('PENDING');
            setMessage({
                text: 'Engineering resource access request submitted! Your Mentors, HR, and Admin have been notified.',
                type: 'success'
            });
        } catch (err) {
            setMessage({
                text: err.response?.data?.detail || 'Failed to submit resource access request.',
                type: 'error'
            });
        } finally {
            setRequesting(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-xs text-slate-400">Loading engineering resources...</div>;

    const isApproved = accessStatus === 'APPROVED';
    const isPending = accessStatus === 'PENDING';

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <span>Engineering Learning Resources</span>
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
                    <p className="text-xs text-slate-500 mt-0.5">Internal handbooks, architecture cheat sheets, and recommended technical references</p>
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
                        <span>{isPending ? 'Access Request Pending' : (requesting ? 'Submitting...' : 'Request Resource Access')}</span>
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
                                ? 'Engineering Resource Access Under Verification'
                                : 'Internal Lab Clearance Required'}
                        </p>
                        <p className="leading-relaxed opacity-90">
                            {isPending
                                ? 'Your request has been dispatched to your Technical Mentor, HR, and Admin. Once authorized, all production repositories and handbooks will unlock.'
                                : 'Internal engineering guidelines, architectural documentation, and production manuals require verified clearance. Click "Read Resource" or "Request Resource Access" to submit your request.'}
                        </p>
                    </div>
                </div>
            )}

            {/* Resources Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resources.map((r, i) => (
                    <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
                        <div>
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                                {r.category}
                            </span>
                            <h3 className="text-sm font-bold text-slate-900 mt-2.5 mb-1">{r.title}</h3>
                            <p className="text-xs text-slate-500 leading-relaxed">{r.description}</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                            {isApproved ? (
                                <a
                                    href={r.link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-3.5 py-1.5 rounded-lg bg-[#0B192C] hover:bg-blue-900 text-white text-xs font-semibold no-underline flex items-center gap-1.5 shadow-xs cursor-pointer"
                                >
                                    <span>📖</span> <span>Read Resource →</span>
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

export default InternResources;
