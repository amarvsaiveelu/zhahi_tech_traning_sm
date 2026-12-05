import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import {
    ShieldCheck,
    GraduationCap,
    BookOpen,
    Search,
    CheckCircle2,
    Clock,
    Lock,
    Unlock,
    Filter,
    FileCheck,
    AlertCircle,
    UserCheck,
    RotateCcw
} from 'lucide-react';

const ApprovalsManagement = () => {
    const [activeTab, setActiveTab] = useState('certificates'); // 'certificates' | 'resources'
    const [summary, setSummary] = useState(null);
    const [certificates, setCertificates] = useState([]);
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'STUDENT' | 'INTERN'
    const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'APPROVED'

    const [actionMsg, setActionMsg] = useState({ text: '', type: '' });
    const [processingId, setProcessingId] = useState(null);

    const showMsg = (text, type = 'success') => {
        setActionMsg({ text, type });
        setTimeout(() => setActionMsg({ text: '', type: '' }), 4000);
    };

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [sumRes, certsRes, resRes] = await Promise.all([
                api.get('/approvals/summary'),
                api.get('/approvals/certificates'),
                api.get('/approvals/resources'),
            ]);
            setSummary(sumRes.data);
            setCertificates(certsRes.data || []);
            setResources(resRes.data || []);
        } catch (err) {
            console.error('Failed to load approvals data', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Handle Certificate Approval Toggle
    const handleToggleCertificate = async (item) => {
        const nextApproved = !item.is_approved;
        setProcessingId(item.id);
        try {
            const targetType = item.type.toLowerCase();
            await api.put(`/approvals/certificates/${targetType}/${item.id}`, {
                approved: nextApproved,
            });
            showMsg(
                nextApproved
                    ? `Certificate verified and approved for ${item.name}! The student/intern has been notified.`
                    : `Certificate approval revoked for ${item.name}.`
            );
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to update certificate status');
        } finally {
            setProcessingId(null);
        }
    };

    // Handle Resource Access Toggle
    const handleToggleResourceAccess = async (item) => {
        const isCurrentApproved = item.resource_access_status === 'APPROVED';
        const nextStatus = isCurrentApproved ? 'LOCKED' : 'APPROVED';
        setProcessingId(item.id);
        try {
            const targetType = item.type.toLowerCase();
            await api.put(`/approvals/resources/${targetType}/${item.id}`, {
                status: nextStatus,
            });
            showMsg(
                nextStatus === 'APPROVED'
                    ? `Resource access granted to ${item.name}! They can now read and download course materials.`
                    : `Resource access locked for ${item.name}.`
            );
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to update resource access');
        } finally {
            setProcessingId(null);
        }
    };

    // Filter certificates
    const filteredCertificates = certificates.filter(c => {
        const matchesSearch = !search ||
            c.name?.toLowerCase().includes(search.toLowerCase()) ||
            c.email?.toLowerCase().includes(search.toLowerCase()) ||
            c.course_or_program?.toLowerCase().includes(search.toLowerCase());
        const matchesType = typeFilter === 'ALL' || c.type === typeFilter;
        const matchesStatus = statusFilter === 'ALL' ||
            (statusFilter === 'APPROVED' && c.is_approved) ||
            (statusFilter === 'PENDING' && !c.is_approved);
        return matchesSearch && matchesType && matchesStatus;
    });

    // Filter resources
    const filteredResources = resources.filter(r => {
        const matchesSearch = !search ||
            r.name?.toLowerCase().includes(search.toLowerCase()) ||
            r.email?.toLowerCase().includes(search.toLowerCase()) ||
            r.course_or_program?.toLowerCase().includes(search.toLowerCase());
        const matchesType = typeFilter === 'ALL' || r.type === typeFilter;
        const matchesStatus = statusFilter === 'ALL' ||
            (statusFilter === 'APPROVED' && r.resource_access_status === 'APPROVED') ||
            (statusFilter === 'PENDING' && r.resource_access_status === 'PENDING') ||
            (statusFilter === 'LOCKED' && r.resource_access_status === 'LOCKED');
        return matchesSearch && matchesType && matchesStatus;
    });

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-900 border border-blue-200">
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                            Academic &amp; HR Verification Gate
                        </span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <span>Access &amp; Certificate Approvals</span>
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Verify course completion to issue credentials, and review student / intern requests for reading learning materials
                    </p>
                </div>
            </div>

            {/* Toast Feedback */}
            {actionMsg.text && (
                <div className={`p-3.5 rounded-xl text-xs font-medium flex items-center justify-between ${
                    actionMsg.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' : 'bg-rose-50 border border-rose-200 text-rose-900'
                }`}>
                    <span>{actionMsg.text}</span>
                    <button onClick={() => setActionMsg({ text: '', type: '' })} className="font-bold cursor-pointer">✕</button>
                </div>
            )}

            {/* Metric Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Pending Certificates</p>
                    <p className="text-2xl font-bold text-amber-600 mt-1">
                        {summary?.pending_certificates ?? 0}
                        <span className="text-[11px] font-normal text-slate-400 ml-1.5">awaiting audit</span>
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Pending Resource Requests</p>
                    <p className="text-2xl font-bold text-blue-700 mt-1">
                        {summary?.pending_resources ?? 0}
                        <span className="text-[11px] font-normal text-slate-400 ml-1.5">requests</span>
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Approved Certificates</p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">
                        {certificates.filter(c => c.is_approved).length}
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-medium text-slate-500">Active Material Clearances</p>
                    <p className="text-2xl font-bold text-[#0B192C] mt-1">
                        {resources.filter(r => r.resource_access_status === 'APPROVED').length}
                    </p>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
                <button
                    onClick={() => { setActiveTab('certificates'); setStatusFilter('ALL'); }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'certificates'
                            ? 'bg-[#0B192C] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <GraduationCap className="w-4 h-4" />
                    <span>Course &amp; Internship Certificates ({certificates.length})</span>
                </button>
                <button
                    onClick={() => { setActiveTab('resources'); setStatusFilter('ALL'); }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'resources'
                            ? 'bg-[#0B192C] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                    <BookOpen className="w-4 h-4" />
                    <span>Learning Resource Access Clearances ({resources.length})</span>
                </button>
            </div>

            {/* Filters Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by student/intern name, email, or course..."
                        className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-blue-600 outline-none bg-white"
                    />
                </div>
                <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 outline-none focus:ring-1 focus:ring-blue-600"
                >
                    <option value="ALL">All Applicants (Students &amp; Interns)</option>
                    <option value="STUDENT">Enrolled Students Only</option>
                    <option value="INTERN">Engineering Interns Only</option>
                </select>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 outline-none focus:ring-1 focus:ring-blue-600"
                >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending Approval</option>
                    <option value="APPROVED">Approved / Issued</option>
                    {activeTab === 'resources' && <option value="LOCKED">Locked</option>}
                </select>
            </div>

            {/* TAB 1: CERTIFICATES APPROVALS */}
            {activeTab === 'certificates' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    {loading ? (
                        <div className="p-12 text-center text-xs text-slate-400">Loading certificate records...</div>
                    ) : filteredCertificates.length === 0 ? (
                        <div className="p-12 text-center text-xs text-slate-500">
                            No certificate records found matching the filter criteria.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                                    <tr>
                                        <th className="py-3 px-4">Candidate</th>
                                        <th className="py-3 px-4">Type</th>
                                        <th className="py-3 px-4">Course / Department</th>
                                        <th className="py-3 px-4">Enrollment Date</th>
                                        <th className="py-3 px-4">Certificate ID</th>
                                        <th className="py-3 px-4">Verification Status</th>
                                        <th className="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredCertificates.map((item) => (
                                        <tr key={item.id} className="hover:bg-slate-50/70 transition">
                                            <td className="py-3.5 px-4">
                                                <p className="font-bold text-slate-900">{item.name}</p>
                                                <p className="text-[11px] text-slate-500">{item.email}</p>
                                                {item.phone && <p className="text-[10px] text-slate-400">{item.phone}</p>}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    item.type === 'STUDENT'
                                                        ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                                        : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                                                }`}>
                                                    {item.type}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="font-semibold text-slate-800">{item.course_or_program}</p>
                                                <p className="text-[11px] text-slate-400">{item.batch_or_department}</p>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                                                {item.enrollment_date || '—'}
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                                                {item.certificate_no || 'Pending Generation'}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {item.is_approved ? (
                                                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 w-fit">
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                        <span>Approved &amp; Issued</span>
                                                    </span>
                                                ) : (
                                                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1.5 w-fit">
                                                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                                                        <span>Pending Approval</span>
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <button
                                                    onClick={() => handleToggleCertificate(item)}
                                                    disabled={processingId === item.id}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50 ${
                                                        item.is_approved
                                                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                                            : 'bg-[#0B192C] hover:bg-blue-900 text-white'
                                                    }`}
                                                >
                                                    {item.is_approved ? 'Revoke Approval' : 'Approve Certificate'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: RESOURCE ACCESS CLEARANCES */}
            {activeTab === 'resources' && (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    {loading ? (
                        <div className="p-12 text-center text-xs text-slate-400">Loading resource access records...</div>
                    ) : filteredResources.length === 0 ? (
                        <div className="p-12 text-center text-xs text-slate-500">
                            No resource clearance records found matching the filter criteria.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                                    <tr>
                                        <th className="py-3 px-4">Candidate</th>
                                        <th className="py-3 px-4">Role</th>
                                        <th className="py-3 px-4">Enrolled Program</th>
                                        <th className="py-3 px-4">Batch / Department</th>
                                        <th className="py-3 px-4">Resource Access Status</th>
                                        <th className="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredResources.map((item) => {
                                        const isApproved = item.resource_access_status === 'APPROVED';
                                        const isPending = item.resource_access_status === 'PENDING';
                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50/70 transition">
                                                <td className="py-3.5 px-4">
                                                    <p className="font-bold text-slate-900">{item.name}</p>
                                                    <p className="text-[11px] text-slate-500">{item.email}</p>
                                                    {item.phone && <p className="text-[10px] text-slate-400">{item.phone}</p>}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                        item.type === 'STUDENT'
                                                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                                            : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                                                    }`}>
                                                        {item.type}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 font-semibold text-slate-800">
                                                    {item.course_or_program}
                                                </td>
                                                <td className="py-3.5 px-4 text-slate-500">
                                                    {item.batch_or_department || '—'}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    {isApproved ? (
                                                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 w-fit">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                            <span>Access Granted</span>
                                                        </span>
                                                    ) : isPending ? (
                                                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1.5 w-fit">
                                                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                                                            <span>Access Requested</span>
                                                        </span>
                                                    ) : (
                                                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1.5 w-fit">
                                                            <Lock className="w-3.5 h-3.5 text-slate-500" />
                                                            <span>Locked</span>
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <button
                                                        onClick={() => handleToggleResourceAccess(item)}
                                                        disabled={processingId === item.id}
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50 ${
                                                            isApproved
                                                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                                                : 'bg-[#0B192C] hover:bg-blue-900 text-white'
                                                        }`}
                                                    >
                                                        {isApproved ? 'Revoke Access' : 'Allow Resource Access'}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ApprovalsManagement;
