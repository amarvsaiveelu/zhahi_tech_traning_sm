import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../../services/api';
import {
    Plus,
    Search,
    Briefcase,
    Building2,
    MapPin,
    Calendar,
    Phone,
    Mail,
    Globe,
    ExternalLink,
    Edit3,
    Trash2,
    Lock,
    Unlock,
    CheckCircle2,
    Clock,
    Award,
    Users,
    Megaphone,
    X,
    FileText,
    Star,
    MessageSquare,
    GraduationCap,
    Upload,
    ImageIcon,
} from 'lucide-react';

const HRPlacements = ({ isAdminView = false }) => {
    const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' | 'applications' | 'placed'
    const [jobs, setJobs] = useState([]);
    const [applications, setApplications] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedJobFilter, setSelectedJobFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    // Job Modal state
    const [jobModalOpen, setJobModalOpen] = useState(false);
    const [editingJob, setEditingJob] = useState(null);
    const [jobForm, setJobForm] = useState({
        company_name: '',
        company_logo_url: '',
        company_website: '',
        company_profile: '',
        role_title: '',
        job_type: 'Full-time',
        work_mode: 'On-site',
        location: '',
        package_lpa: '',
        eligibility_criteria: '',
        responsibilities: '',
        skills_required_str: '',
        application_url: '',
        contact_person: '',
        contact_phone: '',
        contact_email: '',
        deadline: '',
        status: 'OPEN',
    });
    const [savingJob, setSavingJob] = useState(false);

    // Logo upload state
    const [logoUploading, setLogoUploading] = useState(false);
    const [logoPreview, setLogoPreview] = useState(null); // local blob preview
    const logoInputRef = useRef(null);

    // Application Status Modal
    const [appModalOpen, setAppModalOpen] = useState(false);
    const [selectedApp, setSelectedApp] = useState(null);
    const [appStatusForm, setAppStatusForm] = useState({
        status: 'APPLIED',
        interview_scheduled_at: '',
        hr_notes: '',
    });
    const [updatingApp, setUpdatingApp] = useState(false);

    // Toast message
    const [feedback, setFeedback] = useState({ text: '', type: '' });

    const showFeedback = (text, type = 'success') => {
        setFeedback({ text, type });
        setTimeout(() => setFeedback({ text: '', type: '' }), 4000);
    };

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [jobsRes, appsRes, statsRes] = await Promise.all([
                api.get('/placements/jobs'),
                api.get('/placements/applications'),
                api.get('/placements/stats').catch(() => ({ data: null }))
            ]);
            setJobs(jobsRes.data || []);
            setApplications(appsRes.data || []);
            setStats(statsRes.data || null);
        } catch (err) {
            console.error('Failed to load placements data', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Handle company logo file upload
    const handleLogoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        // Show local preview immediately
        setLogoPreview(URL.createObjectURL(file));
        setLogoUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await api.post('/placements/upload-logo', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setJobForm(prev => ({ ...prev, company_logo_url: res.data.file_url }));
            showFeedback('Company logo uploaded successfully!', 'success');
        } catch (err) {
            showFeedback('Logo upload failed. Please try again or use a URL.', 'error');
            setLogoPreview(null);
        } finally {
            setLogoUploading(false);
        }
    };

    // Handle Open Create Modal
    const handleOpenCreateModal = () => {
        setEditingJob(null);
        setJobForm({
            company_name: '',
            company_logo_url: '',
            company_website: '',
            company_profile: '',
            role_title: '',
            job_type: 'Full-time',
            work_mode: 'On-site',
            location: 'Chennai / Remote',
            package_lpa: '',
            eligibility_criteria: 'All Final Year & Graduate Students',
            responsibilities: '',
            skills_required_str: '',
            application_url: '',
            contact_person: '',
            contact_phone: '',
            contact_email: '',
            deadline: '',
            status: 'OPEN',
        });
        setLogoPreview(null);
        setJobModalOpen(true);
    };

    // Handle Open Edit Modal
    const handleOpenEditModal = (job) => {
        setEditingJob(job);
        setJobForm({
            company_name: job.company_name || '',
            company_logo_url: job.company_logo_url || '',
            company_website: job.company_website || '',
            company_profile: job.company_profile || '',
            role_title: job.role_title || '',
            job_type: job.job_type || 'Full-time',
            work_mode: job.work_mode || 'On-site',
            location: job.location || '',
            package_lpa: job.package_lpa || '',
            eligibility_criteria: job.eligibility_criteria || '',
            responsibilities: job.responsibilities || '',
            skills_required_str: (job.skills_required || []).join(', '),
            application_url: job.application_url || '',
            contact_person: job.contact_person || '',
            contact_phone: job.contact_phone || '',
            contact_email: job.contact_email || '',
            deadline: job.deadline ? job.deadline.split('T')[0] : '',
            status: job.status || 'OPEN',
        });
        // Show existing logo as preview
        setLogoPreview(job.company_logo_url || null);
        setJobModalOpen(true);
    };

    // Handle Save / Update Job
    const handleSaveJob = async (e) => {
        e.preventDefault();
        setSavingJob(true);
        const payload = {
            company_name: jobForm.company_name,
            company_logo_url: jobForm.company_logo_url || null,
            company_website: jobForm.company_website || null,
            company_profile: jobForm.company_profile || null,
            role_title: jobForm.role_title,
            job_type: jobForm.job_type,
            work_mode: jobForm.work_mode,
            location: jobForm.location || null,
            package_lpa: jobForm.package_lpa || null,
            eligibility_criteria: jobForm.eligibility_criteria || null,
            responsibilities: jobForm.responsibilities || null,
            skills_required: jobForm.skills_required_str
                ? jobForm.skills_required_str.split(',').map(s => s.trim()).filter(Boolean)
                : [],
            application_url: jobForm.application_url || null,
            contact_person: jobForm.contact_person || null,
            contact_phone: jobForm.contact_phone || null,
            contact_email: jobForm.contact_email || null,
            deadline: jobForm.deadline ? new Date(jobForm.deadline).toISOString() : null,
            status: jobForm.status,
        };

        try {
            if (editingJob) {
                await api.put(`/placements/jobs/${editingJob.id}`, payload);
                showFeedback(`Job opportunity for ${payload.company_name} updated successfully!`);
            } else {
                await api.post('/placements/jobs', payload);
                showFeedback(`New placement opportunity posted! Eligible students & staff have been notified.`);
            }
            setJobModalOpen(false);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to save job posting');
        } finally {
            setSavingJob(false);
        }
    };

    // Toggle job status
    const handleToggleJobStatus = async (job) => {
        const nextStatus = job.status === 'OPEN' ? 'CLOSED' : 'OPEN';
        try {
            await api.put(`/placements/jobs/${job.id}`, { status: nextStatus });
            showFeedback(`Job drive is now ${nextStatus}!`);
            fetchData();
        } catch (err) {
            alert('Failed to update job status');
        }
    };

    // Delete job
    const handleDeleteJob = async (jobId, companyName) => {
        if (!window.confirm(`Are you sure you want to delete the job opening for ${companyName}?`)) return;
        try {
            await api.delete(`/placements/jobs/${jobId}`);
            showFeedback(`Job opening removed.`);
            fetchData();
        } catch (err) {
            alert('Failed to delete job posting');
        }
    };

    // Open Application Status Modal
    const handleOpenAppStatusModal = (app) => {
        setSelectedApp(app);
        setAppStatusForm({
            status: app.status || 'APPLIED',
            interview_scheduled_at: app.interview_scheduled_at ? app.interview_scheduled_at.slice(0, 16) : '',
            hr_notes: app.hr_notes || '',
        });
        setAppModalOpen(true);
    };

    // Handle Save Application Status
    const handleSaveAppStatus = async (e) => {
        e.preventDefault();
        setUpdatingApp(true);
        try {
            await api.put(`/placements/applications/${selectedApp.id}/status`, {
                status: appStatusForm.status,
                interview_scheduled_at: appStatusForm.interview_scheduled_at ? new Date(appStatusForm.interview_scheduled_at).toISOString() : null,
                hr_notes: appStatusForm.hr_notes || null,
            });
            showFeedback(`Candidate status updated to ${appStatusForm.status}!`);
            setAppModalOpen(false);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to update candidate status');
        } finally {
            setUpdatingApp(false);
        }
    };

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
                        Interview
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
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                        <X className="w-3.5 h-3.5 text-slate-500" />
                        Archived
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Applied
                    </span>
                );
        }
    };

    const filteredJobs = jobs.filter(j => 
        j.company_name?.toLowerCase().includes(search.toLowerCase()) ||
        j.role_title?.toLowerCase().includes(search.toLowerCase()) ||
        j.location?.toLowerCase().includes(search.toLowerCase())
    );

    const filteredApplications = applications.filter(a => {
        const matchesSearch = !search || 
            a.student_name?.toLowerCase().includes(search.toLowerCase()) ||
            a.company_name?.toLowerCase().includes(search.toLowerCase()) ||
            a.role_title?.toLowerCase().includes(search.toLowerCase()) ||
            a.roll_number?.toLowerCase().includes(search.toLowerCase());
        const matchesJob = !selectedJobFilter || a.job_id === selectedJobFilter;
        const matchesStatus = !statusFilter || a.status === statusFilter;
        return matchesSearch && matchesJob && matchesStatus;
    });

    const placedStudents = applications.filter(a => a.status === 'SELECTED');

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header & Page Title */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200">
                            <Briefcase className="w-3.5 h-3.5 text-blue-800" />
                            {isAdminView ? 'Administration & Placement Cell' : 'Corporate Relations & HR'}
                        </span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <span>Placement Support Management</span>
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Post company job drives, track student applications, schedule interviews, and celebrate hires
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        onClick={handleOpenCreateModal}
                        className="px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-blue-900 text-white text-xs font-semibold shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Post Job Opportunity</span>
                    </button>
                </div>
            </div>

            {/* Notification alert */}
            {feedback.text && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium flex items-center justify-between">
                    <span>{feedback.text}</span>
                    <button onClick={() => setFeedback({ text: '', type: '' })} className="text-blue-700 hover:text-blue-900 cursor-pointer">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Overview Metric Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Active Job Drives</p>
                    <p className="text-2xl font-bold text-[#0B192C] mt-1">
                        {jobs.filter(j => j.status === 'OPEN').length}
                        <span className="text-xs font-normal text-slate-400 ml-1.5">/ {jobs.length} total</span>
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Total Applicants</p>
                    <p className="text-2xl font-bold text-blue-700 mt-1">
                        {applications.length}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Interviews Scheduled</p>
                    <p className="text-2xl font-bold text-amber-600 mt-1">
                        {applications.filter(a => a.status === 'INTERVIEW_SCHEDULED').length}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Placed / Offers Given</p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">
                        {placedStudents.length}
                    </p>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
                <button
                    onClick={() => setActiveTab('jobs')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'jobs'
                            ? 'bg-[#0B192C] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <Megaphone className="w-4 h-4" />
                    <span>Job Drives &amp; Openings ({jobs.length})</span>
                </button>
                <button
                    onClick={() => setActiveTab('applications')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'applications'
                            ? 'bg-[#0B192C] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <Users className="w-4 h-4" />
                    <span>Candidate Applications ({applications.length})</span>
                </button>
                <button
                    onClick={() => setActiveTab('placed')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'placed'
                            ? 'bg-[#0B192C] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <GraduationCap className="w-4 h-4" />
                    <span>Placed Students ({placedStudents.length})</span>
                </button>
            </div>

            {/* TAB 1: JOB DRIVES */}
            {activeTab === 'jobs' && (
                <div className="space-y-4">
                    {/* Search bar */}
                    <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by company, role title, or location..."
                                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-600 bg-white"
                            />
                        </div>
                    </div>

                    {loading ? (
                        <div className="p-12 text-center text-xs text-slate-400">Loading placement jobs...</div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
                            <Building2 className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                            <p className="text-slate-700 font-semibold text-sm">No job opportunities found</p>
                            <p className="text-slate-400 text-xs mt-1">Click "Post Job Opportunity" to upload the first campus drive</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredJobs.map((job) => (
                                <div key={job.id} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all">
                                    <div>
                                        <div className="flex items-start justify-between gap-3 mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm overflow-hidden shrink-0 shadow-xs">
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
                                                    <h3 className="font-bold text-slate-900 text-sm leading-tight">{job.role_title}</h3>
                                                    <p className="text-xs font-medium text-blue-700 mt-0.5">{job.company_name}</p>
                                                </div>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                job.status === 'OPEN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'
                                            }`}>
                                                {job.status}
                                            </span>
                                        </div>

                                        {/* Key details */}
                                        <div className="space-y-1.5 py-3 border-y border-slate-100 text-xs text-slate-600">
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-400">Package / CTC:</span>
                                                <span className="font-semibold text-slate-900">{job.package_lpa || 'Competitive'}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-400">Work Mode:</span>
                                                <span className="font-medium text-slate-700">{job.work_mode} • {job.job_type}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-400">Location:</span>
                                                <span className="truncate max-w-[170px] text-right font-medium text-slate-700">{job.location || 'Pan India'}</span>
                                            </div>
                                            {job.contact_phone && (
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-400">HR Contact:</span>
                                                    <span className="text-slate-700">{job.contact_person || 'HR'} ({job.contact_phone})</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Skills Preview */}
                                        {job.skills_required && job.skills_required.length > 0 && (
                                            <div className="mt-3 flex flex-wrap gap-1">
                                                {job.skills_required.slice(0, 4).map((s, idx) => (
                                                    <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium">
                                                        {s}
                                                    </span>
                                                ))}
                                                {job.skills_required.length > 4 && (
                                                    <span className="px-1.5 py-0.5 text-slate-400 text-[10px]">+{job.skills_required.length - 4}</span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Action buttons */}
                                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                                        <button
                                            onClick={() => {
                                                setSelectedJobFilter(job.id);
                                                setActiveTab('applications');
                                            }}
                                            className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                                        >
                                            View Applicants ({applications.filter(a => a.job_id === job.id).length})
                                        </button>

                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={() => handleToggleJobStatus(job)}
                                                title={job.status === 'OPEN' ? 'Close Drive' : 'Reopen Drive'}
                                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"
                                            >
                                                {job.status === 'OPEN' ? <Lock className="w-4 h-4 text-slate-600" /> : <Unlock className="w-4 h-4 text-emerald-600" />}
                                            </button>
                                            <button
                                                onClick={() => handleOpenEditModal(job)}
                                                title="Edit Job Posting"
                                                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                                            >
                                                <Edit3 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteJob(job.id, job.company_name)}
                                                title="Delete Job"
                                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: CANDIDATE APPLICATIONS (ATS) */}
            {activeTab === 'applications' && (
                <div className="space-y-4">
                    {/* Filters */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by student name, roll number, or company..."
                                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-600 bg-white"
                            />
                        </div>
                        <select
                            value={selectedJobFilter}
                            onChange={(e) => setSelectedJobFilter(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        >
                            <option value="">All Job Drives</option>
                            {jobs.map(j => (
                                <option key={j.id} value={j.id}>{j.company_name} - {j.role_title}</option>
                            ))}
                        </select>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        >
                            <option value="">All Statuses</option>
                            <option value="APPLIED">Applied</option>
                            <option value="SHORTLISTED">Shortlisted</option>
                            <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
                            <option value="SELECTED">Selected / Placed</option>
                            <option value="REJECTED">Archived / Rejected</option>
                        </select>
                    </div>

                    {loading ? (
                        <div className="p-12 text-center text-xs text-slate-400">Loading student applications...</div>
                    ) : filteredApplications.length === 0 ? (
                        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
                            <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                            <p className="text-slate-700 font-semibold text-sm">No applications found</p>
                            <p className="text-slate-400 text-xs mt-1">Applications submitted by students will appear in this pipeline</p>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                                        <tr>
                                            <th className="py-3 px-4">Student</th>
                                            <th className="py-3 px-4">Company &amp; Role</th>
                                            <th className="py-3 px-4">Applied Date</th>
                                            <th className="py-3 px-4">Status</th>
                                            <th className="py-3 px-4">Portfolio / Links</th>
                                            <th className="py-3 px-4">Interview / Notes</th>
                                            <th className="py-3 px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredApplications.map((app) => (
                                            <tr key={app.id} className="hover:bg-slate-50/70 transition">
                                                <td className="py-3.5 px-4">
                                                    <p className="font-bold text-slate-900">{app.student_name}</p>
                                                    <p className="text-[11px] text-slate-500">{app.student_email || '—'}</p>
                                                    {app.roll_number && (
                                                        <span className="text-[10px] text-slate-400 font-mono">Roll: {app.roll_number}</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <p className="font-semibold text-slate-900">{app.company_name}</p>
                                                    <p className="text-blue-700">{app.role_title}</p>
                                                </td>
                                                <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                                                    {app.applied_at ? new Date(app.applied_at).toLocaleDateString() : '—'}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    {getStatusBadge(app.status)}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-2">
                                                        {app.resume_url ? (
                                                            <a
                                                                href={app.resume_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-[11px] no-underline"
                                                            >
                                                                <FileText className="w-3.5 h-3.5" />
                                                                Resume
                                                            </a>
                                                        ) : (
                                                            <span className="text-slate-400 text-[11px]">No Resume</span>
                                                        )}
                                                        {app.portfolio_url && (
                                                            <a
                                                                href={app.portfolio_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 text-[11px] no-underline"
                                                            >
                                                                <Globe className="w-3.5 h-3.5" />
                                                                Portfolio
                                                            </a>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 max-w-[200px]">
                                                    {app.interview_scheduled_at && (
                                                        <p className="text-[11px] text-blue-800 font-medium truncate flex items-center gap-1">
                                                            <Calendar className="w-3 h-3 text-blue-600 shrink-0" />
                                                            {new Date(app.interview_scheduled_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                                        </p>
                                                    )}
                                                    {app.hr_notes && (
                                                        <p className="text-[10px] text-slate-500 truncate flex items-center gap-1 mt-0.5" title={app.hr_notes}>
                                                            <MessageSquare className="w-3 h-3 text-slate-400 shrink-0" />
                                                            {app.hr_notes}
                                                        </p>
                                                    )}
                                                    {!app.interview_scheduled_at && !app.hr_notes && (
                                                        <span className="text-slate-300 text-[11px]">—</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <button
                                                        onClick={() => handleOpenAppStatusModal(app)}
                                                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-[#0B192C] hover:text-white text-slate-800 text-[11px] font-semibold transition cursor-pointer"
                                                    >
                                                        Update Status
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 3: PLACED STUDENTS SHOWCASE */}
            {activeTab === 'placed' && (
                <div className="space-y-4">
                    {placedStudents.length === 0 ? (
                        <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
                            <GraduationCap className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                            <p className="text-slate-700 font-semibold text-sm">No placed students yet</p>
                            <p className="text-slate-400 text-xs mt-1">When students are marked as "Selected / Placed" in the pipeline, their offers will appear here</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {placedStudents.map(student => (
                                <div key={student.id} className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-xs relative overflow-hidden">
                                    <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                                        Placed
                                    </div>
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
                                            <GraduationCap className="w-6 h-6 text-emerald-700" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-900 text-sm">{student.student_name}</h3>
                                            <p className="text-xs text-slate-500">{student.student_email}</p>
                                        </div>
                                    </div>
                                    <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 text-xs space-y-1">
                                        <p className="font-bold text-slate-900">{student.company_name}</p>
                                        <p className="text-emerald-800 font-medium">{student.role_title}</p>
                                        {student.hr_notes && (
                                            <p className="text-[11px] text-slate-600 italic mt-1 pt-1 border-t border-emerald-200/60">
                                                "{student.hr_notes}"
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* CREATE / EDIT JOB MODAL */}
            {jobModalOpen && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-black/60 backdrop-blur-xs">
                    <div className="bg-white rounded-none border-x border-slate-200 shadow-2xl w-full max-w-3xl h-[100dvh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="shrink-0 px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
                            <h2 className="font-bold text-sm tracking-wide flex items-center gap-2">
                                <span>{editingJob ? 'Edit Job Posting' : 'Post Placement Drive Opportunity'}</span>
                            </h2>
                            <button
                                onClick={() => setJobModalOpen(false)}
                                className="text-slate-400 hover:text-white text-lg font-bold cursor-pointer transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form id="job-posting-form" onSubmit={handleSaveJob} className="p-6 space-y-4 flex-1 overflow-y-auto">

                            {/* Company Logo Upload + Company Name + Role Title */}
                            <div className="flex flex-col sm:flex-row gap-4 items-start">
                                {/* Logo Upload Widget */}
                                <div className="shrink-0">
                                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                        Company Logo <span className="text-slate-400 font-normal">(Optional)</span>
                                    </label>
                                    <div
                                        onClick={() => logoInputRef.current?.click()}
                                        className={`relative w-24 h-24 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden group
                                            ${logoUploading ? 'border-blue-400 bg-blue-50' : 'border-slate-300 hover:border-blue-400 hover:bg-blue-50 bg-slate-50'}`}
                                        title="Click to upload company logo"
                                    >
                                        {logoUploading ? (
                                            <div className="flex flex-col items-center gap-1">
                                                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                                <span className="text-[9px] text-blue-600 font-medium">Uploading…</span>
                                            </div>
                                        ) : logoPreview ? (
                                            <>
                                                <img
                                                    src={logoPreview}
                                                    alt="Company Logo Preview"
                                                    className="w-full h-full object-contain p-2"
                                                />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-2xl">
                                                    <span className="text-white text-[9px] font-semibold flex items-center gap-1">
                                                        <Upload className="w-3 h-3" /> Change
                                                    </span>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="flex flex-col items-center gap-1 text-slate-400 group-hover:text-blue-500 transition-colors">
                                                <ImageIcon className="w-7 h-7" />
                                                <span className="text-[9px] font-semibold leading-tight text-center">Upload<br/>Logo</span>
                                            </div>
                                        )}
                                    </div>
                                    <input
                                        ref={logoInputRef}
                                        type="file"
                                        accept=".png,.jpg,.jpeg,.svg,.webp,.gif"
                                        className="hidden"
                                        onChange={handleLogoUpload}
                                    />
                                    {/* Optional: paste URL as fallback */}
                                    <input
                                        type="url"
                                        value={jobForm.company_logo_url}
                                        onChange={e => {
                                            setJobForm({ ...jobForm, company_logo_url: e.target.value });
                                            setLogoPreview(e.target.value || null);
                                        }}
                                        placeholder="or paste logo URL"
                                        className="mt-1.5 w-24 px-2 py-1 rounded-lg border border-slate-200 text-[9px] focus:ring-1 focus:ring-blue-500 outline-none text-slate-600 placeholder:text-slate-300"
                                    />
                                </div>

                                {/* Company Name + Role Title */}
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={jobForm.company_name}
                                            onChange={e => setJobForm({ ...jobForm, company_name: e.target.value })}
                                            placeholder="e.g. Google, Zoho, TCS, Infosys"
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Role / Job Title *</label>
                                        <input
                                            type="text"
                                            required
                                            value={jobForm.role_title}
                                            onChange={e => setJobForm({ ...jobForm, role_title: e.target.value })}
                                            placeholder="e.g. Associate Software Engineer"
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Job Type</label>
                                    <select
                                        value={jobForm.job_type}
                                        onChange={e => setJobForm({ ...jobForm, job_type: e.target.value })}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs bg-white"
                                    >
                                        <option value="Full-time">Full-time</option>
                                        <option value="Internship + PPO">Internship + PPO</option>
                                        <option value="Contract">Contract</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Work Mode</label>
                                    <select
                                        value={jobForm.work_mode}
                                        onChange={e => setJobForm({ ...jobForm, work_mode: e.target.value })}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs bg-white"
                                    >
                                        <option value="On-site">On-site</option>
                                        <option value="Remote">Remote</option>
                                        <option value="Hybrid">Hybrid</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Package / CTC</label>
                                    <input
                                        type="text"
                                        value={jobForm.package_lpa}
                                        onChange={e => setJobForm({ ...jobForm, package_lpa: e.target.value })}
                                        placeholder="e.g. 4.5 - 6.5 LPA"
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
                                    <input
                                        type="text"
                                        value={jobForm.location}
                                        onChange={e => setJobForm({ ...jobForm, location: e.target.value })}
                                        placeholder="e.g. Chennai / Bangalore / Hyderabad"
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Application Deadline</label>
                                    <input
                                        type="date"
                                        value={jobForm.deadline}
                                        onChange={e => setJobForm({ ...jobForm, deadline: e.target.value })}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                            </div>

                            {/* Company Profile */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Company Profile &amp; Overview</label>
                                <textarea
                                    rows={2}
                                    value={jobForm.company_profile}
                                    onChange={e => setJobForm({ ...jobForm, company_profile: e.target.value })}
                                    placeholder="Brief background about company's product, mission, and growth..."
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>

                            {/* Responsibilities */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Roles &amp; Key Responsibilities</label>
                                <textarea
                                    rows={3}
                                    value={jobForm.responsibilities}
                                    onChange={e => setJobForm({ ...jobForm, responsibilities: e.target.value })}
                                    placeholder="List the day-to-day duties, tech deliverables, and project scopes..."
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>

                            {/* Skills required */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Required Skills (Comma separated)
                                </label>
                                <input
                                    type="text"
                                    value={jobForm.skills_required_str}
                                    onChange={e => setJobForm({ ...jobForm, skills_required_str: e.target.value })}
                                    placeholder="e.g. React.js, Python, PostgreSQL, REST APIs, Git, Tailwind CSS"
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>

                            {/* Application Link & Contact Details */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Direct Application Link</label>
                                    <input
                                        type="url"
                                        value={jobForm.application_url}
                                        onChange={e => setJobForm({ ...jobForm, application_url: e.target.value })}
                                        placeholder="https://company.com/careers"
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">HR Contact Person</label>
                                    <input
                                        type="text"
                                        value={jobForm.contact_person}
                                        onChange={e => setJobForm({ ...jobForm, contact_person: e.target.value })}
                                        placeholder="e.g. Priya Sharma (Lead Talent)"
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">HR Contact Phone *</label>
                                    <input
                                        type="text"
                                        value={jobForm.contact_phone}
                                        onChange={e => setJobForm({ ...jobForm, contact_phone: e.target.value })}
                                        placeholder="+91 98765 43210"
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">HR Contact Email</label>
                                    <input
                                        type="email"
                                        value={jobForm.contact_email}
                                        onChange={e => setJobForm({ ...jobForm, contact_email: e.target.value })}
                                        placeholder="careers@company.com"
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Posting Status</label>
                                    <select
                                        value={jobForm.status}
                                        onChange={e => setJobForm({ ...jobForm, status: e.target.value })}
                                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs bg-white"
                                    >
                                        <option value="OPEN">OPEN (Accepting Applications)</option>
                                        <option value="CLOSED">CLOSED (Completed)</option>
                                    </select>
                                </div>
                            </div>
                        </form>

                        <div className="shrink-0 px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setJobModalOpen(false)}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-100 cursor-pointer transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                form="job-posting-form"
                                type="submit"
                                disabled={savingJob}
                                className="px-5 py-2 rounded-xl bg-[#0B192C] text-white text-xs font-semibold hover:bg-blue-900 shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                            >
                                {savingJob ? 'Saving Drive...' : (editingJob ? 'Update Opportunity' : 'Publish Opportunity')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* CANDIDATE STATUS UPDATE MODAL */}
            {appModalOpen && selectedApp && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-black/60 backdrop-blur-xs">
                    <div className="bg-white rounded-none border-x border-slate-200 shadow-2xl w-full max-w-md h-[100dvh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="shrink-0 px-5 py-3.5 bg-[#0B192C] text-white flex items-center justify-between">
                            <h3 className="font-bold text-xs">Update Candidate Status</h3>
                            <button onClick={() => setAppModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveAppStatus} className="p-5 space-y-4 flex-1 overflow-y-auto">
                            <div>
                                <p className="text-xs font-bold text-slate-900">{selectedApp.student_name}</p>
                                <p className="text-[11px] text-blue-700">{selectedApp.company_name} — {selectedApp.role_title}</p>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Hiring Stage / Status</label>
                                <select
                                    value={appStatusForm.status}
                                    onChange={e => setAppStatusForm({ ...appStatusForm, status: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs bg-white font-medium"
                                >
                                    <option value="APPLIED">Applied / In Review</option>
                                    <option value="SHORTLISTED">Shortlisted</option>
                                    <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
                                    <option value="SELECTED">Selected / Offer Given</option>
                                    <option value="REJECTED">Archived / Rejected</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Interview Date &amp; Time (Optional)</label>
                                <input
                                    type="datetime-local"
                                    value={appStatusForm.interview_scheduled_at}
                                    onChange={e => setAppStatusForm({ ...appStatusForm, interview_scheduled_at: e.target.value })}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">HR Remarks / Feedback</label>
                                <textarea
                                    rows={2}
                                    value={appStatusForm.hr_notes}
                                    onChange={e => setAppStatusForm({ ...appStatusForm, hr_notes: e.target.value })}
                                    placeholder="e.g. Cleared technical round, awaiting HR round interview link..."
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setAppModalOpen(false)}
                                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium cursor-pointer hover:bg-slate-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={updatingApp}
                                    className="px-4 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold hover:bg-blue-900 cursor-pointer disabled:opacity-50 transition-colors"
                                >
                                    {updatingApp ? 'Saving...' : 'Save Status'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HRPlacements;
