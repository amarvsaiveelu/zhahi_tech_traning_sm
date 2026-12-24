import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import {
    RefreshCw,
    GraduationCap,
    Briefcase,
    Link2,
    FileText,
    Mail,
    X,
    Search,
    CheckCircle2,
    Clock,
    CreditCard,
    ExternalLink,
    FolderOpen,
    Eye,
    Send,
    Pencil,
    Plus,
    Save,
    AlertCircle
} from 'lucide-react';

const AdmissionsManagement = () => {
    const [enquiries, setEnquiries] = useState([]);
    const [stats, setStats] = useState({ total: 0, new: 0, pending_payment: 0, ready_for_provisioning: 0, enrolled: 0 });
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('ALL');
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');

    // Selected Enquiry & Modals
    const [selectedEnquiry, setSelectedEnquiry] = useState(null);
    const [approveModalOpen, setApproveModalOpen] = useState(false);
    const [provisionModalOpen, setProvisionModalOpen] = useState(false);
    const [docViewerModalOpen, setDocViewerModalOpen] = useState(false);
    const [emailLogModalOpen, setEmailLogModalOpen] = useState(false);

    // Form states for Approval
    const [approvedFee, setApprovedFee] = useState(15000);
    const [paymentUpi, setPaymentUpi] = useState('zhahitech@upi');
    const [contactPhone, setContactPhone] = useState('+91 81229 75751');
    const [adminRemarks, setAdminRemarks] = useState('');
    const [adjustedType, setAdjustedType] = useState('STUDENT');

    // Form states for Provisioning
    const [provisionUsername, setProvisionUsername] = useState('');
    const [provisionPassword, setProvisionPassword] = useState('');
    const [batchName, setBatchName] = useState('Batch-2026-A');
    const [actionLoading, setActionLoading] = useState(false);
    const [copiedText, setCopiedText] = useState(false);

    // Email Audit Logs modal states (Compose / Edit / Live Send)
    const [composeOpen, setComposeOpen] = useState(false);
    const [composeRecipient, setComposeRecipient] = useState('');
    const [composeSubject, setComposeSubject] = useState('');
    const [composeBody, setComposeBody] = useState('');
    const [composeLoading, setComposeLoading] = useState(false);

    const [editingLogId, setEditingLogId] = useState(null);
    const [editRecipient, setEditRecipient] = useState('');
    const [editSubject, setEditSubject] = useState('');
    const [editBody, setEditBody] = useState('');
    const [editEmailType, setEditEmailType] = useState('');
    const [editLoading, setEditLoading] = useState(false);

    const [resendingLogId, setResendingLogId] = useState(null);
    const [emailModalFeedback, setEmailModalFeedback] = useState(null);

    const fetchEnquiries = useCallback(async () => {
        try {
            setLoading(true);
            const params = {};
            if (activeTab !== 'ALL') params.status = activeTab;
            if (typeFilter !== 'ALL') params.applicant_type = typeFilter;
            if (search) params.search = search;

            const res = await api.get('/admissions/enquiries', { params });
            setEnquiries(res.data);

            const statsRes = await api.get('/admissions/stats/summary');
            setStats(statsRes.data);
        } catch (err) {
            console.error('Failed to fetch enquiries', err);
        } finally {
            setLoading(false);
        }
    }, [activeTab, typeFilter, search]);

    useEffect(() => {
        fetchEnquiries();
    }, [fetchEnquiries]);

    const openApproveModal = (enq) => {
        setSelectedEnquiry(enq);
        setAdjustedType(enq.applicant_type);
        setApprovedFee(enq.applicant_type === 'INTERN' ? 3500 : 15000);
        setPaymentUpi('zhahitech@upi');
        setContactPhone('+91 81229 75751');
        setAdminRemarks('');
        setCopiedText(false);
        setApproveModalOpen(true);
    };

    const handleApproveEnquiry = async (e) => {
        e.preventDefault();
        if (!selectedEnquiry) return;
        setActionLoading(true);
        try {
            const payload = {
                approved_fee_amount: Number(approvedFee),
                payment_link_or_upi: paymentUpi,
                admin_contact_phone: contactPhone,
                admin_remarks: adminRemarks,
                applicant_type: adjustedType
            };
            await api.post(`/admissions/enquiries/${selectedEnquiry.id}/approve`, payload);
            setApproveModalOpen(false);
            fetchEnquiries();
            alert(`Application for ${selectedEnquiry.full_name} APPROVED! Payment link and email have been logged.`);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to approve application.');
        } finally {
            setActionLoading(false);
        }
    };

    const openProvisionModal = (enq) => {
        setSelectedEnquiry(enq);
        setProvisionUsername(enq.email);
        setProvisionPassword(`Zhahi@${Math.floor(1000 + Math.random() * 9000)}`);
        setBatchName('Batch-2026-A');
        setCopiedText(false);
        setProvisionModalOpen(true);
    };

    const handleProvisionAccount = async (e) => {
        e.preventDefault();
        if (!selectedEnquiry) return;
        setActionLoading(true);
        try {
            const payload = {
                username: provisionUsername,
                password: provisionPassword,
                batch_name: batchName
            };
            const res = await api.post(`/admissions/enquiries/${selectedEnquiry.id}/provision-account`, payload);
            setProvisionModalOpen(false);
            fetchEnquiries();
            alert(`Account Provisioned Successfully for ${res.data.full_name}! User credentials have been sent via email.`);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to provision account.');
        } finally {
            setActionLoading(false);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setCopiedText(true);
        setTimeout(() => setCopiedText(false), 2000);
    };

    const syncUpdatedEnquiry = (updatedEnquiry) => {
        if (!updatedEnquiry) return;
        setSelectedEnquiry(updatedEnquiry);
        setEnquiries((prev) =>
            prev.map((item) => (item.id === updatedEnquiry.id ? updatedEnquiry : item))
        );
    };

    const openEmailLogModal = (enq) => {
        setSelectedEnquiry(enq);
        setComposeOpen(false);
        setComposeRecipient(enq.email || '');
        setComposeSubject(`Regarding your admission (${enq.enquiry_no}) – Zhahi Tech Training`);
        setComposeBody(`Dear ${enq.full_name},\n\n\n\nWarm regards,\nAdmissions Team\nZhahi Tech Training`);
        setEditingLogId(null);
        setEmailModalFeedback(null);
        setEmailLogModalOpen(true);
    };

    const handleSendDirectEmail = async (e) => {
        e.preventDefault();
        if (!selectedEnquiry) return;
        setComposeLoading(true);
        setEmailModalFeedback(null);
        try {
            const res = await api.post(`/admissions/enquiries/${selectedEnquiry.id}/send-email`, {
                recipient_email: composeRecipient,
                subject: composeSubject,
                body_text: composeBody,
                email_type: 'CUSTOM_ADMIN_EMAIL',
                send_live: true,
            }, { timeout: 45000 });
            syncUpdatedEnquiry(res.data.enquiry);
            setComposeOpen(false);
            setEmailModalFeedback({
                type: 'success',
                text: res.data.message || `Live email sent to ${composeRecipient}`,
            });
        } catch (err) {
            setEmailModalFeedback({
                type: 'error',
                text: err.response?.data?.detail || 'Failed to send live email.',
            });
        } finally {
            setComposeLoading(false);
        }
    };

    const startEditingLog = (log) => {
        setEditingLogId(log.id);
        setEditRecipient(log.recipient_email || '');
        setEditSubject(log.subject || '');
        setEditBody(log.body_text || log.body || '');
        setEditEmailType(log.email_type || 'CUSTOM_ADMIN_EMAIL');
        setEmailModalFeedback(null);
    };

    const cancelEditingLog = () => {
        setEditingLogId(null);
    };

    const handleUpdateEmailLog = async (logId, sendLive = false) => {
        setEditLoading(true);
        setEmailModalFeedback(null);
        try {
            const res = await api.put(`/admissions/email-logs/${logId}`, {
                recipient_email: editRecipient,
                subject: editSubject,
                body_text: editBody,
                email_type: editEmailType,
                send_live: sendLive,
            }, { timeout: 45000 });
            syncUpdatedEnquiry(res.data.enquiry);
            setEditingLogId(null);
            setEmailModalFeedback({
                type: 'success',
                text: res.data.message || (sendLive ? 'Email audit updated & sent live!' : 'Email audit updated.'),
            });
        } catch (err) {
            setEmailModalFeedback({
                type: 'error',
                text: err.response?.data?.detail || 'Failed to update email audit log.',
            });
        } finally {
            setEditLoading(false);
        }
    };

    const handleResendEmailLog = async (logId) => {
        setResendingLogId(logId);
        setEmailModalFeedback(null);
        try {
            const res = await api.post(`/admissions/email-logs/${logId}/resend`, {}, { timeout: 45000 });
            syncUpdatedEnquiry(res.data.enquiry);
            setEmailModalFeedback({
                type: 'success',
                text: res.data.message || 'Live email sent successfully!',
            });
        } catch (err) {
            setEmailModalFeedback({
                type: 'error',
                text: err.response?.data?.detail || 'Failed to send live email.',
            });
        } finally {
            setResendingLogId(null);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'NEW':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <Clock className="w-3 h-3 text-amber-600" />
                        1. New Enquiry
                    </span>
                );
            case 'APPROVED_PENDING_PAYMENT':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        <CreditCard className="w-3 h-3 text-blue-600" />
                        2. Awaiting Payment
                    </span>
                );
            case 'PAYMENT_SUBMITTED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-800 border border-purple-200 animate-pulse">
                        <FolderOpen className="w-3 h-3 text-purple-600" />
                        3. Review Documents
                    </span>
                );
            case 'ENROLLED_ACTIVE':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        4. Active Enrolled
                    </span>
                );
            case 'REJECTED':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                        <X className="w-3 h-3 text-rose-600" />
                        Rejected
                    </span>
                );
            default:
                return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800">{status}</span>;
        }
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-slate-200">
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <GraduationCap className="w-6 h-6 text-blue-700" />
                        <span>Admissions &amp; Student Enquiries</span>
                    </h1>
                    <p className="text-slate-500 text-xs mt-1">
                        End-to-end admission funnel: Enquiries &rarr; Custom Fee Approval &rarr; Document &amp; Payment Review &rarr; Portal Provisioning
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchEnquiries}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition cursor-pointer"
                    >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                        <span>Refresh Queue</span>
                    </button>
                </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                    <p className="text-slate-400 text-xs font-semibold uppercase">Total Enquiries</p>
                    <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/20 shadow-xs">
                    <p className="text-amber-700 text-xs font-bold uppercase">New Enquiries</p>
                    <p className="text-2xl font-black text-amber-700 mt-1">{stats.new}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-xs">
                    <p className="text-blue-700 text-xs font-bold uppercase">Awaiting Payment</p>
                    <p className="text-2xl font-black text-blue-700 mt-1">{stats.pending_payment}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-purple-200 bg-purple-50/20 shadow-xs">
                    <p className="text-purple-700 text-xs font-bold uppercase">Ready to Provision</p>
                    <p className="text-2xl font-black text-purple-700 mt-1">{stats.ready_for_provisioning}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/20 shadow-xs">
                    <p className="text-emerald-700 text-xs font-bold uppercase">Enrolled &amp; Active</p>
                    <p className="text-2xl font-black text-emerald-700 mt-1">{stats.enrolled}</p>
                </div>
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Status Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl text-xs font-bold text-slate-600">
                        {[
                            { key: 'ALL', label: 'All Applications' },
                            { key: 'NEW', label: '1. New Enquiries' },
                            { key: 'APPROVED_PENDING_PAYMENT', label: '2. Payment Pending' },
                            { key: 'PAYMENT_SUBMITTED', label: '3. Verify Documents' },
                            { key: 'ENROLLED_ACTIVE', label: '4. Enrolled Active' },
                        ].map(tab => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${activeTab === tab.key ? 'bg-white text-blue-900 shadow-xs font-extrabold' : 'hover:text-slate-900'}`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Type Filter */}
                    <div className="flex items-center gap-2">
                        <select
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs bg-slate-50 font-semibold text-slate-700 outline-none"
                        >
                            <option value="ALL">All Categories</option>
                            <option value="STUDENT">Students Only</option>
                            <option value="INTERN">Interns Only</option>
                        </select>
                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                            <input
                                type="text"
                                placeholder="Search name, email, phone..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs bg-slate-50 w-56 focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Enquiries Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                <th className="p-4">Ref &amp; Candidate</th>
                                <th className="p-4">Category &amp; Program</th>
                                <th className="p-4">Contact Info</th>
                                <th className="p-4">Status &amp; Fee</th>
                                <th className="p-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-slate-400">Loading admissions queue...</td>
                                </tr>
                            ) : enquiries.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-slate-400">
                                        No applications found matching the current filter.
                                    </td>
                                </tr>
                            ) : (
                                enquiries.map((enq) => (
                                    <tr key={enq.id} className="hover:bg-slate-50/60 transition">
                                        {/* Candidate Name & Ref */}
                                        <td className="p-4">
                                            <p className="font-mono font-bold text-blue-700 text-[11px]">{enq.enquiry_no}</p>
                                            <p className="font-bold text-slate-900 text-sm">{enq.full_name}</p>
                                            <p className="text-[10px] text-slate-400">{new Date(enq.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                                        </td>

                                        {/* Program */}
                                        <td className="p-4">
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold mb-1 ${
                                                enq.applicant_type === 'INTERN' ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' : 'bg-blue-50 text-blue-800 border border-blue-200'
                                            }`}>
                                                {enq.applicant_type === 'INTERN' ? <Briefcase className="w-3 h-3" /> : <GraduationCap className="w-3 h-3" />}
                                                <span>{enq.applicant_type === 'INTERN' ? 'Intern Track' : 'Student Course'}</span>
                                            </span>
                                            <p className="font-semibold text-slate-800">{enq.course_or_program}</p>
                                            <p className="text-[10px] text-slate-400">
                                                {enq.start_date ? `Start: ${enq.start_date}` : enq.preferred_mode}
                                                {enq.end_month ? ` • End: ${enq.end_month}` : enq.preferred_timing ? ` • ${enq.preferred_timing}` : ''}
                                            </p>
                                        </td>

                                        {/* Contact */}
                                        <td className="p-4">
                                            <p className="font-medium text-slate-800">{enq.phone}</p>
                                            <p className="text-slate-500 text-[11px]">{enq.email}</p>
                                            {enq.college_or_company && (
                                                <p className="text-[10px] text-slate-400 truncate max-w-xs">{enq.college_or_company}</p>
                                            )}
                                        </td>

                                        {/* Status & Fee */}
                                        <td className="p-4">
                                            <div className="mb-1">{getStatusBadge(enq.status)}</div>
                                            {enq.approved_fee_amount > 0 && (
                                                <p className="text-xs font-extrabold text-slate-900">
                                                    Fee: ₹{enq.approved_fee_amount.toLocaleString('en-IN')}
                                                </p>
                                            )}
                                            {enq.payment_utr_ref && (
                                                <p className="text-[10px] font-mono text-emerald-700 truncate max-w-[140px]">
                                                    UTR: {enq.payment_utr_ref}
                                                </p>
                                            )}
                                        </td>

                                        {/* Action Buttons */}
                                        <td className="p-4">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {/* Stage 1: Approve Button for NEW */}
                                                {enq.status === 'NEW' && (
                                                    <button
                                                        onClick={() => openApproveModal(enq)}
                                                        className="px-3 py-1.5 rounded-lg bg-[#0B192C] hover:bg-blue-900 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                                                    >
                                                        Approve &amp; Fee
                                                    </button>
                                                )}

                                                {/* Stage 2: In Approved state, option to copy registration link */}
                                                {enq.status === 'APPROVED_PENDING_PAYMENT' && (
                                                    <button
                                                        onClick={() => {
                                                            const link = `${window.location.origin}/admission/complete/${enq.token}`;
                                                            copyToClipboard(link);
                                                            alert(`Registration link copied to clipboard!\n\n${link}`);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs transition cursor-pointer"
                                                    >
                                                        <Link2 className="w-3.5 h-3.5" />
                                                        <span>Copy Pay Link</span>
                                                    </button>
                                                )}

                                                {/* Stage 3: Provision Button for PAYMENT_SUBMITTED */}
                                                {enq.status === 'PAYMENT_SUBMITTED' && (
                                                    <button
                                                        onClick={() => openProvisionModal(enq)}
                                                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                                                    >
                                                        Verify &amp; Provision
                                                    </button>
                                                )}

                                                {/* View Uploaded Documents */}
                                                {(enq.payment_screenshot_url || enq.aadhaar_card_url || enq.student_id_proof_url) && (
                                                    <button
                                                        onClick={() => {
                                                            setSelectedEnquiry(enq);
                                                            setDocViewerModalOpen(true);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                                                    >
                                                        <FolderOpen className="w-3.5 h-3.5" />
                                                        <span>Proofs</span>
                                                    </button>
                                                )}

                                                {/* Email Logs */}
                                                <button
                                                    onClick={() => openEmailLogModal(enq)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                                    title="Email Audit Logs"
                                                >
                                                    <Mail className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL 1: Approve Enquiry & Set Fee */}
            {approveModalOpen && selectedEnquiry && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/70 backdrop-blur-xs">
                    <div className="bg-white rounded-none max-w-lg w-full p-6 sm:p-8 shadow-2xl border-x border-slate-100 h-[100dvh] flex flex-col overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
                        <button
                            onClick={() => setApproveModalOpen(false)}
                            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer z-10"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="shrink-0 mb-4 pr-8">
                            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-900 border border-blue-200 mb-2">
                                Stage 1: Official Fee &amp; Approval
                            </span>
                            <h3 className="text-xl font-black text-slate-900">
                                Approve Admission for {selectedEnquiry.full_name}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Set the program fee amount, payment UPI ID, and contact phone number. An approval email with the secure onboarding link will be automatically sent to <strong>{selectedEnquiry.email}</strong>.
                            </p>
                        </div>

                        <form onSubmit={handleApproveEnquiry} className="space-y-4 flex-1 overflow-y-auto pr-1">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                    Enrolled Program Type
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAdjustedType('STUDENT');
                                            setApprovedFee(15000);
                                        }}
                                        className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${adjustedType === 'STUDENT' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-slate-50 text-slate-700 border-slate-200'}`}
                                    >
                                        Student Course
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAdjustedType('INTERN');
                                            setApprovedFee(3500);
                                        }}
                                        className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${adjustedType === 'INTERN' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-slate-50 text-slate-700 border-slate-200'}`}
                                    >
                                        Internship Track
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                        Approved Fee (₹) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        value={approvedFee}
                                        onChange={(e) => setApprovedFee(e.target.value)}
                                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 bg-slate-50 focus:bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                        Helpline Contact Phone
                                    </label>
                                    <input
                                        type="text"
                                        value={contactPhone}
                                        onChange={(e) => setContactPhone(e.target.value)}
                                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs bg-slate-50"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                    Payment UPI ID / Link
                                </label>
                                <input
                                    type="text"
                                    value={paymentUpi}
                                    onChange={(e) => setPaymentUpi(e.target.value)}
                                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono bg-slate-50"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                    Admin Remarks / Scholarship Notes
                                </label>
                                <textarea
                                    rows={2}
                                    value={adminRemarks}
                                    onChange={(e) => setAdminRemarks(e.target.value)}
                                    placeholder="e.g. Approved with early registration discount."
                                    className="w-full border border-slate-200 rounded-xl p-3 text-xs bg-slate-50"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={actionLoading}
                                className="w-full py-3.5 rounded-xl bg-[#0B192C] hover:bg-blue-900 text-white font-bold text-xs shadow-md transition disabled:opacity-60 cursor-pointer"
                            >
                                {actionLoading ? 'Sending Approval Email...' : 'Send Official Approval & Payment Link'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: Verify Documents & Provision Portal Account */}
            {provisionModalOpen && selectedEnquiry && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/70 backdrop-blur-xs">
                    <div className="bg-white rounded-none max-w-xl w-full p-6 sm:p-8 shadow-2xl border-x border-slate-100 h-[100dvh] flex flex-col overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
                        <button
                            onClick={() => setProvisionModalOpen(false)}
                            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer z-10"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="shrink-0 mb-4 pr-8">
                            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 mb-2">
                                Stage 2: Final Verification &amp; Portal Provisioning
                            </span>
                            <h3 className="text-xl font-black text-slate-900">
                                Provision Account: {selectedEnquiry.full_name}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Verified documents &amp; payment will activate the official {selectedEnquiry.applicant_type === 'INTERN' ? 'Intern Portal' : 'Student Portal'} account.
                            </p>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                            {/* Quick Document Inspection Preview */}
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    <Search className="w-3.5 h-3.5 text-blue-700" />
                                    <span>Uploaded Documents &amp; Payment Proof:</span>
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[10px]">
                                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                                        <p className="font-semibold text-slate-700 mb-1">Receipt/UTR</p>
                                        {selectedEnquiry.payment_screenshot_url ? (
                                            <a href={selectedEnquiry.payment_screenshot_url} target="_blank" rel="noreferrer" className="text-blue-700 font-bold underline block">
                                                View Proof ↗
                                            </a>
                                        ) : <span className="text-slate-400">Not Uploaded</span>}
                                    </div>
                                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                                        <p className="font-semibold text-slate-700 mb-1">Aadhaar</p>
                                        {selectedEnquiry.aadhaar_card_url ? (
                                            <a href={selectedEnquiry.aadhaar_card_url} target="_blank" rel="noreferrer" className="text-blue-700 font-bold underline block">
                                                View Aadhaar ↗
                                            </a>
                                        ) : <span className="text-slate-400">Not Uploaded</span>}
                                    </div>
                                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                                        <p className="font-semibold text-slate-700 mb-1">Student ID</p>
                                        {selectedEnquiry.student_id_proof_url ? (
                                            <a href={selectedEnquiry.student_id_proof_url} target="_blank" rel="noreferrer" className="text-blue-700 font-bold underline block">
                                                View ID ↗
                                            </a>
                                        ) : <span className="text-slate-400">Not Uploaded</span>}
                                    </div>
                                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                                        <p className="font-semibold text-slate-700 mb-1">Photo</p>
                                        {selectedEnquiry.passport_photo_url ? (
                                            <a href={selectedEnquiry.passport_photo_url} target="_blank" rel="noreferrer" className="text-blue-700 font-bold underline block">
                                                View Photo ↗
                                            </a>
                                        ) : <span className="text-slate-400">Not Uploaded</span>}
                                    </div>
                                </div>
                                <div className="flex justify-between text-xs pt-1 border-t border-slate-200">
                                    <span className="text-slate-500">Transaction Reference:</span>
                                    <span className="font-mono font-bold text-emerald-700">{selectedEnquiry.payment_utr_ref || 'Provided in Screenshot'}</span>
                                </div>
                            </div>

                            <form onSubmit={handleProvisionAccount} className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                            Login Username (Email) *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            value={provisionUsername}
                                            onChange={(e) => setProvisionUsername(e.target.value)}
                                            className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold bg-slate-50 focus:bg-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                            Generated Password *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={provisionPassword}
                                            onChange={(e) => setProvisionPassword(e.target.value)}
                                            className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono font-bold bg-slate-50 text-blue-700 focus:bg-white"
                                        />
                                    </div>
                                </div>

                                {selectedEnquiry.applicant_type === 'STUDENT' ? (
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                            Assign Academic Batch
                                        </label>
                                        <input
                                            type="text"
                                            value={batchName}
                                            onChange={(e) => setBatchName(e.target.value)}
                                            placeholder="Batch-2026-A"
                                            className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs bg-slate-50 focus:bg-white"
                                        />
                                    </div>
                                ) : (
                                    <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-xs text-blue-900">
                                        <p className="font-bold">Intern Code:</p>
                                        <p className="text-slate-600">Will be generated automatically with access to Sprint Tasks, Project Workspace &amp; Mentorship.</p>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition disabled:opacity-60 cursor-pointer"
                                >
                                    {actionLoading ? 'Provisioning Account in Database...' : 'Confirm Verification & Activate Account'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 3: Document Viewer Gallery */}
            {docViewerModalOpen && selectedEnquiry && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/70 backdrop-blur-xs">
                    <div className="bg-white rounded-none max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-x border-slate-100 h-[100dvh] flex flex-col overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
                        <button
                            onClick={() => setDocViewerModalOpen(false)}
                            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer z-10"
                        >
                            <X className="w-4 h-4" />
                        </button>
                        <div className="shrink-0 mb-4 pr-8">
                            <h3 className="text-xl font-bold text-slate-900 mb-1">Applicant Details &amp; Proofs: {selectedEnquiry.full_name}</h3>
                            <p className="text-xs text-slate-400 font-mono">Ref: {selectedEnquiry.enquiry_no} | UTR: {selectedEnquiry.payment_utr_ref || 'N/A'}</p>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                            {(selectedEnquiry.dob || selectedEnquiry.degree_qualification || selectedEnquiry.department || selectedEnquiry.experience || selectedEnquiry.address || selectedEnquiry.start_date || selectedEnquiry.end_month) && (
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    {selectedEnquiry.dob && (
                                        <div><span className="text-[10px] font-bold uppercase text-slate-400 block">DOB</span><span className="font-semibold text-slate-800">{selectedEnquiry.dob}</span></div>
                                    )}
                                    {selectedEnquiry.degree_qualification && (
                                        <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Qualification</span><span className="font-semibold text-slate-800">{selectedEnquiry.degree_qualification}</span></div>
                                    )}
                                    {selectedEnquiry.department && (
                                        <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Course / Department</span><span className="font-semibold text-slate-800">{selectedEnquiry.department}</span></div>
                                    )}
                                    {selectedEnquiry.college_or_company && (
                                        <div><span className="text-[10px] font-bold uppercase text-slate-400 block">College / School</span><span className="font-semibold text-slate-800">{selectedEnquiry.college_or_company}</span></div>
                                    )}
                                    {selectedEnquiry.start_date && (
                                        <div><span className="text-[10px] font-bold uppercase text-slate-400 block">Start Date</span><span className="font-semibold text-slate-800">{selectedEnquiry.start_date}</span></div>
                                    )}
                                    {selectedEnquiry.end_month && (
                                        <div><span className="text-[10px] font-bold uppercase text-slate-400 block">End Month</span><span className="font-semibold text-slate-800">{selectedEnquiry.end_month}</span></div>
                                    )}
                                    {selectedEnquiry.experience && (
                                        <div className="sm:col-span-2"><span className="text-[10px] font-bold uppercase text-slate-400 block">Experience</span><span className="text-slate-700">{selectedEnquiry.experience}</span></div>
                                    )}
                                    {selectedEnquiry.address && (
                                        <div className="sm:col-span-2"><span className="text-[10px] font-bold uppercase text-slate-400 block">Address</span><span className="text-slate-700">{selectedEnquiry.address}</span></div>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                                <p className="text-xs font-bold text-slate-700 mb-2">Payment Receipt</p>
                                {selectedEnquiry.payment_screenshot_url ? (
                                    <img src={selectedEnquiry.payment_screenshot_url} alt="Payment Proof" className="w-full h-44 object-contain rounded-xl bg-black/5" />
                                ) : <p className="text-xs text-slate-400 py-12">No Screenshot</p>}
                            </div>
                            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                                <p className="text-xs font-bold text-slate-700 mb-2">Aadhaar Card</p>
                                {selectedEnquiry.aadhaar_card_url ? (
                                    <img src={selectedEnquiry.aadhaar_card_url} alt="Aadhaar" className="w-full h-44 object-contain rounded-xl bg-black/5" />
                                ) : <p className="text-xs text-slate-400 py-12">No Aadhaar</p>}
                            </div>
                            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                                <p className="text-xs font-bold text-slate-700 mb-2">Student / College ID</p>
                                {selectedEnquiry.student_id_proof_url ? (
                                    <img src={selectedEnquiry.student_id_proof_url} alt="ID Proof" className="w-full h-44 object-contain rounded-xl bg-black/5" />
                                ) : <p className="text-xs text-slate-400 py-12">No ID Proof</p>}
                            </div>
                            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                                <p className="text-xs font-bold text-slate-700 mb-2">Passport Photo</p>
                                {selectedEnquiry.passport_photo_url ? (
                                    <img src={selectedEnquiry.passport_photo_url} alt="Photo" className="w-24 h-24 mx-auto object-cover rounded-full border border-slate-300" />
                                ) : <p className="text-xs text-slate-400 py-12">No Photo</p>}
                            </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 4: Dispatched Email Logs (Live Send + Edit) */}
            {emailLogModalOpen && selectedEnquiry && (
                <div className="fixed inset-0 z-50 flex items-stretch justify-center p-0 bg-slate-950/70 backdrop-blur-xs">
                    <div className="bg-white rounded-none max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-x border-slate-100 h-[100dvh] flex flex-col overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
                        <button
                            onClick={() => setEmailLogModalOpen(false)}
                            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-sm cursor-pointer z-10"
                        >
                            <X className="w-4 h-4" />
                        </button>
                        <div className="shrink-0 mb-4 pr-10 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 mb-0.5">Email Audit Logs</h3>
                                <p className="text-xs text-slate-500">
                                    Student: <span className="font-semibold text-slate-700">{selectedEnquiry.full_name}</span> ({selectedEnquiry.email})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setComposeOpen((prev) => !prev);
                                    setEmailModalFeedback(null);
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0B192C] text-white hover:bg-slate-800 transition cursor-pointer shadow-xs"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                {composeOpen ? 'Close Composer' : 'Send Live Email'}
                            </button>
                        </div>

                        {emailModalFeedback && (
                            <div
                                className={`shrink-0 mb-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                                    emailModalFeedback.type === 'success'
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : 'bg-red-50 text-red-800 border-red-200'
                                }`}
                            >
                                {emailModalFeedback.type === 'success' ? (
                                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                                ) : (
                                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                                )}
                                <span>{emailModalFeedback.text}</span>
                            </div>
                        )}

                        <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                            {/* Direct Live Email Composer */}
                            {composeOpen && (
                                <form
                                    onSubmit={handleSendDirectEmail}
                                    className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-3"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
                                            <Send className="w-3.5 h-3.5 text-blue-700" />
                                            Compose Direct Live Email
                                        </span>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Recipient Email
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            value={composeRecipient}
                                            onChange={(e) => setComposeRecipient(e.target.value)}
                                            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="student@example.com"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Subject
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={composeSubject}
                                            onChange={(e) => setComposeSubject(e.target.value)}
                                            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="Email subject..."
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                            Message Body
                                        </label>
                                        <textarea
                                            required
                                            rows={5}
                                            value={composeBody}
                                            onChange={(e) => setComposeBody(e.target.value)}
                                            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                                            placeholder="Write your message to the student..."
                                        />
                                    </div>
                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => setComposeOpen(false)}
                                            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={composeLoading}
                                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                                        >
                                            <Send className="w-3.5 h-3.5" />
                                            {composeLoading ? 'Sending...' : 'Send Live Email'}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {/* Audit Log Entries */}
                            {(!selectedEnquiry.email_logs || selectedEnquiry.email_logs.length === 0) ? (
                                <p className="text-xs text-slate-400 text-center py-8">No email records found.</p>
                            ) : (
                                selectedEnquiry.email_logs.map(log => {
                                    const isEditing = editingLogId === log.id;
                                    const isResending = resendingLogId === log.id;
                                    return (
                                        <div key={log.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
                                            {isEditing ? (
                                                <div className="space-y-2.5">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                                                            Edit Email Audit Log
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 font-mono">
                                                            {new Date(log.sent_at).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                        <div>
                                                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                                                Recipient Email
                                                            </label>
                                                            <input
                                                                type="email"
                                                                value={editRecipient}
                                                                onChange={(e) => setEditRecipient(e.target.value)}
                                                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                                                Email Type
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={editEmailType}
                                                                onChange={(e) => setEditEmailType(e.target.value)}
                                                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                                            Subject
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={editSubject}
                                                            onChange={(e) => setEditSubject(e.target.value)}
                                                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                                            Body
                                                        </label>
                                                        <textarea
                                                            rows={5}
                                                            value={editBody}
                                                            onChange={(e) => setEditBody(e.target.value)}
                                                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                                                        />
                                                    </div>
                                                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                                                        <button
                                                            type="button"
                                                            onClick={cancelEditingLog}
                                                            disabled={editLoading}
                                                            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleUpdateEmailLog(log.id, false)}
                                                            disabled={editLoading}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                                                        >
                                                            <Save className="w-3.5 h-3.5" />
                                                            {editLoading ? 'Saving...' : 'Save Audit'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleUpdateEmailLog(log.id, true)}
                                                            disabled={editLoading}
                                                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                                        >
                                                            <Send className="w-3.5 h-3.5" />
                                                            {editLoading ? 'Sending...' : 'Save & Send Live'}
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="flex flex-wrap justify-between items-start gap-2">
                                                        <div className="space-y-0.5">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="font-bold text-slate-900">{log.subject}</span>
                                                                {log.email_type && (
                                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 text-slate-700">
                                                                        {log.email_type}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-[11px] text-slate-500">
                                                                To: <span className="font-medium text-slate-700">{log.recipient_email}</span>
                                                            </p>
                                                        </div>
                                                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                                                            {new Date(log.sent_at).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <div className="bg-white p-3 rounded-xl border border-slate-100 space-y-2">
                                                        <pre className="whitespace-pre-wrap font-sans text-slate-600 text-[11px] leading-relaxed">
                                                            {log.body_text || log.body}
                                                        </pre>
                                                        <div className="flex items-center justify-end gap-2 pt-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditingLog(log)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition cursor-pointer"
                                                                title="Edit Email Audit"
                                                            >
                                                                <Pencil className="w-3 h-3" />
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleResendEmailLog(log.id)}
                                                                disabled={isResending}
                                                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[11px] font-bold text-white bg-[#0B192C] hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer shadow-xs"
                                                                title="Send Live Email to Student"
                                                            >
                                                                <Send className="w-3 h-3" />
                                                                {isResending ? 'Sending...' : 'Send'}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdmissionsManagement;
