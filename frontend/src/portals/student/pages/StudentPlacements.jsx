import React, { useState, useEffect, useCallback } from 'react';
import api from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import {
    Briefcase,
    Search,
    Building2,
    MapPin,
    Calendar,
    Phone,
    Mail,
    ExternalLink,
    FileText,
    Globe,
    CheckCircle2,
    Clock,
    Award,
    Star,
    X,
    User,
    Send
} from 'lucide-react';

const StudentPlacements = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('browse'); // 'browse' | 'my-applications'
    const [jobs, setJobs] = useState([]);
    const [myApplications, setMyApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedJob, setSelectedJob] = useState(null);
    const [applyModalOpen, setApplyModalOpen] = useState(false);
    const [jobToApply, setJobToApply] = useState(null);
    
    // Application form
    const [applyForm, setApplyForm] = useState({
        resume_url: '',
        portfolio_url: '',
        notes: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [msg, setMsg] = useState({ text: '', type: '' });

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [jobsRes, appsRes] = await Promise.all([
                api.get('/placements/jobs?status=OPEN'),
                api.get('/placements/my-applications')
            ]);
            setJobs(jobsRes.data || []);
            setMyApplications(appsRes.data || []);
        } catch (err) {
            console.error('Failed to load placement data', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleApplySubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post('/placements/apply', {
                job_id: jobToApply.id,
                ...applyForm,
            });
            setMsg({ text: `Application submitted successfully for ${jobToApply.role_title}!`, type: 'success' });
            setApplyModalOpen(false);
            setApplyForm({ resume_url: '', portfolio_url: '', notes: '' });
            fetchData();
            setTimeout(() => setMsg({ text: '', type: '' }), 5000);
        } catch (err) {
            const detail = err.response?.data?.detail || 'Failed to submit application';
            alert(typeof detail === 'string' ? detail : 'Error submitting application');
        } finally {
            setSubmitting(false);
        }
    };

    const appliedJobIds = new Set(myApplications.map(a => a.job_id));

    const filteredJobs = jobs.filter(j => 
        j.company_name?.toLowerCase().includes(search.toLowerCase()) ||
        j.role_title?.toLowerCase().includes(search.toLowerCase()) ||
        (j.skills_required && j.skills_required.some(s => s.toLowerCase().includes(search.toLowerCase())))
    );

    const getStatusBadge = (status) => {
        switch (status) {
            case 'SELECTED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        Selected / Placed
                    </span>
                );
            case 'INTERVIEW_SCHEDULED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        <Calendar className="w-3.5 h-3.5 text-blue-600" />
                        Interview Scheduled
                    </span>
                );
            case 'SHORTLISTED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <Star className="w-3.5 h-3.5 text-indigo-600" />
                        Shortlisted
                    </span>
                );
            case 'REJECTED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-600 border border-slate-200">
                        <X className="w-3.5 h-3.5 text-slate-500" />
                        Archived
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Applied / In Review
                    </span>
                );
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-xl bg-blue-900 text-white flex items-center justify-center">
                            <Briefcase className="w-5 h-5 text-white" />
                        </span>
                        Placement Support
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">Explore campus drives, full-time career opportunities, and track your hiring pipeline</p>
                </div>
                <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
                    <button
                        onClick={() => setActiveTab('browse')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            activeTab === 'browse'
                                ? 'bg-white text-blue-950 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        Available Jobs ({jobs.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('my-applications')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            activeTab === 'my-applications'
                                ? 'bg-white text-blue-950 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        My Applications ({myApplications.length})
                    </button>
                </div>
            </div>

            {msg.text && (
                <div className={`p-4 rounded-xl text-xs font-semibold border ${
                    msg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-800 border-red-200'
                }`}>
                    {msg.text}
                </div>
            )}

            {/* TAB 1: BROWSE JOBS */}
            {activeTab === 'browse' && (
                <div className="space-y-4">
                    {/* Search & Filter Bar */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by role, company, or skill (e.g. React, Python)..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-blue-800 focus:ring-1 focus:ring-blue-800 transition"
                            />
                        </div>
                    </div>

                    {loading ? (
                        <div className="py-16 text-center text-xs text-slate-400">Loading placement opportunities...</div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200/90 p-8">
                            <Building2 className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                            <h3 className="text-sm font-bold text-slate-700 mt-2">No Openings Match Your Query</h3>
                            <p className="text-xs text-slate-400 mt-1">Check back soon! New placement drives are uploaded regularly by the HR team.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {filteredJobs.map((job) => {
                                const hasApplied = appliedJobIds.has(job.id);
                                return (
                                    <div
                                        key={job.id}
                                        className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-blue-900/30 transition flex flex-col justify-between"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-start gap-3">
                                                    {/* Company Logo or First 2 Letters */}
                                                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm overflow-hidden shrink-0 shadow-xs">
                                                        {job.company_logo_url || job.company_logo ? (
                                                            <img
                                                                src={job.company_logo_url || job.company_logo}
                                                                alt={job.company_name}
                                                                className="w-full h-full object-contain p-1"
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                    if (e.target.parentElement) {
                                                                        e.target.parentElement.innerText = job.company_name?.slice(0, 2).toUpperCase() || 'CO';
                                                                    }
                                                                }}
                                                            />
                                                        ) : (
                                                            <span className="font-bold text-slate-700 tracking-wider">
                                                                {job.company_name?.slice(0, 2).toUpperCase() || 'CO'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-100">
                                                            {job.job_type}
                                                        </span>
                                                        <h3 className="text-base font-bold text-slate-900 mt-1">{job.role_title}</h3>
                                                        <p className="text-xs font-medium text-slate-600 flex items-center gap-1.5 mt-0.5">
                                                            <span className="font-semibold text-blue-950">{job.company_name}</span>
                                                            {job.location && (
                                                                <span className="text-slate-400 flex items-center gap-0.5 ml-1">
                                                                    · <MapPin className="w-3 h-3 text-slate-400" /> {job.location}
                                                                </span>
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                {job.package_lpa && (
                                                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 shrink-0">
                                                        {job.package_lpa}
                                                    </span>
                                                )}
                                            </div>

                                            {job.company_profile && (
                                                <p className="text-xs text-slate-500 mt-3 line-clamp-2 leading-relaxed">
                                                    {job.company_profile}
                                                </p>
                                            )}

                                            {/* Skills Tags */}
                                            {job.skills_required && job.skills_required.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5 mt-3.5">
                                                    {job.skills_required.map((s, idx) => (
                                                        <span key={idx} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/60">
                                                            {s}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            {job.eligibility_criteria && (
                                                <p className="text-[11px] text-slate-400 mt-3 flex items-center gap-1">
                                                    <span className="font-semibold text-slate-600">Eligibility:</span> {job.eligibility_criteria}
                                                </p>
                                            )}
                                        </div>

                                        <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                                            <div className="text-[10px] text-slate-400">
                                                {job.deadline ? `Deadline: ${job.deadline.split('T')[0]}` : 'Open Application'}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => setSelectedJob(job)}
                                                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition cursor-pointer"
                                                >
                                                    View Details
                                                </button>
                                                {hasApplied ? (
                                                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs cursor-default">
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                        Applied
                                                    </span>
                                                ) : (
                                                    <button
                                                        onClick={() => {
                                                            setJobToApply(job);
                                                            setApplyModalOpen(true);
                                                        }}
                                                        className="px-4 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs transition shadow-xs cursor-pointer"
                                                    >
                                                        Apply Now
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: MY APPLICATIONS */}
            {activeTab === 'my-applications' && (
                <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
                    {myApplications.length === 0 ? (
                        <div className="py-16 text-center">
                            <FileText className="w-12 h-12 mx-auto text-slate-300 mb-2" />
                            <h3 className="text-sm font-bold text-slate-700 mt-2">No Job Applications Yet</h3>
                            <p className="text-xs text-slate-400 mt-1">Switch to the "Available Jobs" tab and apply for suitable placement openings.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-slate-50 text-slate-500 border-b border-slate-200/80 font-semibold">
                                        <th className="p-3.5 pl-5">Company &amp; Role</th>
                                        <th className="p-3.5">Salary / Package</th>
                                        <th className="p-3.5">Applied Date</th>
                                        <th className="p-3.5">Hiring Status</th>
                                        <th className="p-3.5 pr-5">Interview / Notes</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {myApplications.map((app) => (
                                        <tr key={app.id} className="hover:bg-slate-50/70 transition">
                                            <td className="p-3.5 pl-5">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs overflow-hidden shrink-0">
                                                        {app.company_logo_url || app.company_logo ? (
                                                            <img
                                                                src={app.company_logo_url || app.company_logo}
                                                                alt={app.company_name}
                                                                className="w-full h-full object-contain p-0.5"
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                    if (e.target.parentElement) {
                                                                        e.target.parentElement.innerText = app.company_name?.slice(0, 2).toUpperCase() || 'CO';
                                                                    }
                                                                }}
                                                            />
                                                        ) : (
                                                            <span className="font-bold text-slate-700 text-[11px]">
                                                                {app.company_name?.slice(0, 2).toUpperCase() || 'CO'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-900">{app.role_title}</p>
                                                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                                                            {app.company_name}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-3.5 font-semibold text-slate-700">
                                                {app.package_lpa || 'As per norms'}
                                            </td>
                                            <td className="p-3.5 text-slate-500">
                                                {new Date(app.applied_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            </td>
                                            <td className="p-3.5">
                                                {getStatusBadge(app.status)}
                                            </td>
                                            <td className="p-3.5 pr-5 text-slate-600">
                                                {app.interview_scheduled_at ? (
                                                    <p className="font-bold text-blue-900 flex items-center gap-1">
                                                        <Calendar className="w-3.5 h-3.5 text-blue-700" />
                                                        {new Date(app.interview_scheduled_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                    </p>
                                                ) : (
                                                    <span className="text-slate-400 text-[11px]">{app.hr_notes || 'Under HR review'}</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* DETAILS MODAL */}
            {selectedJob && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs">
                    <div className="bg-white rounded-none max-w-2xl w-full h-[100dvh] flex flex-col overflow-hidden border-x border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                        <div className="shrink-0 flex items-start justify-between border-b border-slate-100 p-6 pb-4">
                            <div className="flex items-start gap-3.5">
                                <div className="w-13 h-13 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-base overflow-hidden shrink-0 shadow-xs">
                                    {selectedJob.company_logo_url || selectedJob.company_logo ? (
                                        <img
                                            src={selectedJob.company_logo_url || selectedJob.company_logo}
                                            alt={selectedJob.company_name}
                                            className="w-full h-full object-contain p-1.5"
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                                if (e.target.parentElement) {
                                                    e.target.parentElement.innerText = selectedJob.company_name?.slice(0, 2).toUpperCase() || 'CO';
                                                }
                                            }}
                                        />
                                    ) : (
                                        <span className="font-bold text-slate-700 tracking-wider text-base">
                                            {selectedJob.company_name?.slice(0, 2).toUpperCase() || 'CO'}
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-900">
                                        {selectedJob.job_type}
                                    </span>
                                    <h2 className="text-xl font-bold text-slate-900 mt-1">{selectedJob.role_title}</h2>
                                    <p className="text-xs font-semibold text-slate-600 flex items-center gap-1 mt-1">
                                        <span className="font-bold text-[#0B192C]">{selectedJob.company_name}</span>
                                        {selectedJob.location && <span>· {selectedJob.location}</span>}
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedJob(null)} className="p-2 text-slate-400 hover:text-slate-600 text-sm cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 pt-4 space-y-4 flex-1 overflow-y-auto">

                        {selectedJob.package_lpa && (
                            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
                                <span className="font-semibold text-emerald-900">Compensation / CTC:</span>
                                <span className="font-bold text-emerald-700">{selectedJob.package_lpa}</span>
                            </div>
                        )}

                        {selectedJob.company_profile && (
                            <div>
                                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">Company Profile</h4>
                                <p className="text-xs text-slate-600 leading-relaxed">{selectedJob.company_profile}</p>
                            </div>
                        )}

                        {selectedJob.responsibilities && (
                            <div>
                                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">Key Responsibilities</h4>
                                <div className="text-xs text-slate-600 whitespace-pre-line leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                                    {selectedJob.responsibilities}
                                </div>
                            </div>
                        )}

                        {selectedJob.skills_required && selectedJob.skills_required.length > 0 && (
                            <div>
                                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Required Technical Skills</h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedJob.skills_required.map((s, idx) => (
                                        <span key={idx} className="text-xs font-medium px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-100">
                                            {s}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Contact info & Application link */}
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                            <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">HR Contact &amp; Official Link</h4>
                            {selectedJob.contact_person && (
                                <p className="text-slate-600 flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5 text-slate-400" />
                                    <span><b>Contact Person:</b> {selectedJob.contact_person}</span>
                                </p>
                            )}
                            {selectedJob.contact_phone && (
                                <p className="text-slate-600 flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                                    <span><b>Contact Phone:</b> <a href={`tel:${selectedJob.contact_phone}`} className="text-blue-900 font-semibold underline">{selectedJob.contact_phone}</a></span>
                                </p>
                            )}
                            {selectedJob.contact_email && (
                                <p className="text-slate-600 flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                                    <span><b>HR Email:</b> <a href={`mailto:${selectedJob.contact_email}`} className="text-blue-900 font-semibold underline">{selectedJob.contact_email}</a></span>
                                </p>
                            )}
                            {selectedJob.application_url && (
                                <p className="text-slate-600 pt-1 flex items-center gap-1.5">
                                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span><b>External Career Portal:</b> <a href={selectedJob.application_url} target="_blank" rel="noreferrer" className="text-blue-900 font-semibold underline break-all">{selectedJob.application_url}</a></span>
                                </p>
                            )}
                        </div>

                        </div>

                        <div className="shrink-0 flex items-center justify-end gap-2 p-4 px-6 bg-slate-50 border-t border-slate-100">
                            <button onClick={() => setSelectedJob(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">
                                Close
                            </button>
                            {!appliedJobIds.has(selectedJob.id) && (
                                <button
                                    onClick={() => {
                                        setJobToApply(selectedJob);
                                        setSelectedJob(null);
                                        setApplyModalOpen(true);
                                    }}
                                    className="px-5 py-2 rounded-xl bg-[#0B192C] hover:bg-blue-900 text-white font-bold text-xs cursor-pointer shadow-xs"
                                >
                                    Apply for this Job
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* APPLY MODAL */}
            {applyModalOpen && jobToApply && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/60 backdrop-blur-xs">
                    <div className="bg-white rounded-none max-w-lg w-full h-[100dvh] flex flex-col overflow-hidden border-x border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                        <div className="shrink-0 border-b border-slate-100 p-6 pb-4 flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs overflow-hidden shrink-0 shadow-xs">
                                    {jobToApply.company_logo_url || jobToApply.company_logo ? (
                                        <img
                                            src={jobToApply.company_logo_url || jobToApply.company_logo}
                                            alt={jobToApply.company_name}
                                            className="w-full h-full object-contain p-1"
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                                if (e.target.parentElement) {
                                                    e.target.parentElement.innerText = jobToApply.company_name?.slice(0, 2).toUpperCase() || 'CO';
                                                }
                                            }}
                                        />
                                    ) : (
                                        <span className="font-bold text-slate-700 tracking-wider">
                                            {jobToApply.company_name?.slice(0, 2).toUpperCase() || 'CO'}
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900 leading-tight">Apply for Position</h2>
                                    <p className="text-xs text-slate-500">{jobToApply.role_title} at <span className="font-semibold text-slate-700">{jobToApply.company_name}</span></p>
                                </div>
                            </div>
                            <button onClick={() => setApplyModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleApplySubmit} className="space-y-4 text-xs flex-1 overflow-y-auto p-6 pt-4">
                            <div>
                                <label className="font-semibold text-slate-700 block mb-1">Resume / CV Link (Google Drive / LinkedIn / Cloudflare) <span className="text-red-500">*</span></label>
                                <input
                                    type="url"
                                    required
                                    placeholder="https://drive.google.com/your-resume-link"
                                    value={applyForm.resume_url}
                                    onChange={(e) => setApplyForm({ ...applyForm, resume_url: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-800"
                                />
                            </div>

                            <div>
                                <label className="font-semibold text-slate-700 block mb-1">GitHub / Portfolio / Project URL</label>
                                <input
                                    type="url"
                                    placeholder="https://github.com/your-username"
                                    value={applyForm.portfolio_url}
                                    onChange={(e) => setApplyForm({ ...applyForm, portfolio_url: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-800"
                                />
                            </div>

                            <div>
                                <label className="font-semibold text-slate-700 block mb-1">Cover Note / Remarks for HR</label>
                                <textarea
                                    rows="3"
                                    placeholder="Brief summary of your training, relevant skills, and why you are suitable..."
                                    value={applyForm.notes}
                                    onChange={(e) => setApplyForm({ ...applyForm, notes: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-800"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setApplyModalOpen(false)}
                                    className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold disabled:opacity-60 cursor-pointer"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>{submitting ? 'Submitting...' : 'Confirm Application'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentPlacements;
