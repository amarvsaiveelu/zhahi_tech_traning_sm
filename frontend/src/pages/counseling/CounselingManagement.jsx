import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { FormField, Input, Select, Textarea, FormButton, FormModal } from '../../components/FormUI';
import {
    PhoneCall,
    Search,
    RefreshCw,
    Eye,
    Pencil,
    Trash2,
    Mail,
    Phone,
    Calendar,
    ChevronLeft,
    ChevronRight,
    CheckCircle2,
    AlertCircle,
    User,
    Clock,
    Filter,
    X,
    MessageSquareText
} from 'lucide-react';

const COUNSELING_STATUSES = [
    'New',
    'Contacted',
    'Follow-up Required',
    'Counseling Completed',
    'Converted to Admission',
    'Closed',
];

const STATUS_STYLES = {
    'New': 'bg-blue-50 text-blue-700 border-blue-200',
    'Contacted': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Follow-up Required': 'bg-amber-50 text-amber-700 border-amber-200',
    'Counseling Completed': 'bg-purple-50 text-purple-700 border-purple-200',
    'Converted to Admission': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Closed': 'bg-slate-100 text-slate-600 border-slate-200',
};

const formatDateTime = (isoString) => {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const CounselingManagement = () => {
    const [records, setRecords] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        New: 0,
        Contacted: 0,
        'Follow-up Required': 0,
        'Counseling Completed': 0,
        'Converted to Admission': 0,
        Closed: 0,
    });
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    // Filters & Pagination
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [dateFilter, setDateFilter] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    // Notifications
    const [toast, setToast] = useState(null);

    // Modals
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);

    // Edit form state
    const [editFullName, setEditFullName] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editStatus, setEditStatus] = useState('New');
    const [editNotes, setEditNotes] = useState('');

    const showToast = (type, message) => {
        setToast({ type, message });
        setTimeout(() => {
            setToast((prev) => (prev?.message === message ? null : prev));
        }, 4000);
    };

    const fetchCounseling = useCallback(async () => {
        try {
            setLoading(true);
            const params = { page, page_size: pageSize };
            if (statusFilter !== 'ALL') params.status = statusFilter;
            if (dateFilter) params.date_filter = dateFilter;
            if (search.trim()) params.search = search.trim();

            const res = await api.get('/counseling/', { params });
            setRecords(res.data.items || []);
            setTotal(res.data.total || 0);
            setTotalPages(res.data.total_pages || 1);
            if (res.data.stats) setStats(res.data.stats);
        } catch (err) {
            console.error('Failed to fetch counseling enquiries:', err);
            showToast('error', err.response?.data?.detail || 'Failed to load counseling enquiries.');
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, statusFilter, dateFilter, search]);

    useEffect(() => {
        fetchCounseling();
    }, [fetchCounseling]);

    // Reset to page 1 when filters change
    const handleSearchChange = (val) => {
        setSearch(val);
        setPage(1);
    };

    const handleStatusFilterChange = (val) => {
        setStatusFilter(val);
        setPage(1);
    };

    const handleDateFilterChange = (val) => {
        setDateFilter(val);
        setPage(1);
    };

    const clearFilters = () => {
        setSearch('');
        setStatusFilter('ALL');
        setDateFilter('');
        setPage(1);
    };

    const openViewModal = (rec) => {
        setSelectedRecord(rec);
        setViewModalOpen(true);
    };

    const openEditModal = (rec) => {
        setSelectedRecord(rec);
        setEditFullName(rec.full_name || '');
        setEditEmail(rec.email || '');
        setEditPhone(rec.phone || '');
        setEditStatus(rec.status || 'New');
        setEditNotes(rec.notes || '');
        setEditModalOpen(true);
    };

    const openDeleteModal = (rec) => {
        setSelectedRecord(rec);
        setDeleteModalOpen(true);
    };

    const handleQuickStatusChange = async (rec, newStatus) => {
        try {
            setActionLoading(true);
            await api.patch(`/counseling/${rec.id}`, { status: newStatus });
            showToast('success', `Status updated to "${newStatus}" for ${rec.enquiry_no}.`);
            fetchCounseling();
        } catch (err) {
            showToast('error', err.response?.data?.detail || 'Failed to update status.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!selectedRecord) return;
        try {
            setActionLoading(true);
            await api.patch(`/counseling/${selectedRecord.id}`, {
                full_name: editFullName,
                email: editEmail,
                phone: editPhone,
                status: editStatus,
                notes: editNotes,
            });
            setEditModalOpen(false);
            showToast('success', `Updated counseling record ${selectedRecord.enquiry_no}.`);
            fetchCounseling();
        } catch (err) {
            const msg = err.response?.data?.detail;
            showToast('error', typeof msg === 'string' ? msg : 'Failed to update counseling record.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!selectedRecord) return;
        try {
            setActionLoading(true);
            await api.delete(`/counseling/${selectedRecord.id}`);
            setDeleteModalOpen(false);
            showToast('success', `Deleted counseling enquiry ${selectedRecord.enquiry_no}.`);
            fetchCounseling();
        } catch (err) {
            showToast('error', err.response?.data?.detail || 'Failed to delete counseling enquiry.');
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Toast Banner */}
            {toast && (
                <div
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-xs font-medium shadow-sm ${
                        toast.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                >
                    <div className="flex items-center gap-2">
                        {toast.type === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                        <span>{toast.message}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setToast(null)}
                        className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                            <PhoneCall className="w-4 h-4" />
                        </span>
                        <span>Counseling Enquiries</span>
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Manage Book Free Counseling leads, contact prospective students, and track conversion status.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={fetchCounseling}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition cursor-pointer w-fit"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
                    <span>Refresh</span>
                </button>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                    { label: 'Total Enquiries', value: stats.total, color: 'text-slate-900', bg: 'bg-white border-slate-200', filter: 'ALL' },
                    { label: 'New', value: stats['New'], color: 'text-blue-700', bg: 'bg-blue-50/60 border-blue-200', filter: 'New' },
                    { label: 'Contacted', value: stats['Contacted'], color: 'text-indigo-700', bg: 'bg-indigo-50/60 border-indigo-200', filter: 'Contacted' },
                    { label: 'Follow-up', value: stats['Follow-up Required'], color: 'text-amber-700', bg: 'bg-amber-50/60 border-amber-200', filter: 'Follow-up Required' },
                    { label: 'Completed', value: stats['Counseling Completed'], color: 'text-purple-700', bg: 'bg-purple-50/60 border-purple-200', filter: 'Counseling Completed' },
                    { label: 'Converted', value: stats['Converted to Admission'], color: 'text-emerald-700', bg: 'bg-emerald-50/60 border-emerald-200', filter: 'Converted to Admission' },
                ].map((card) => (
                    <button
                        key={card.label}
                        type="button"
                        onClick={() => handleStatusFilterChange(card.filter)}
                        className={`p-3.5 rounded-2xl border text-left transition cursor-pointer hover:shadow-sm ${card.bg} ${
                            statusFilter === card.filter ? 'ring-2 ring-blue-600/20' : ''
                        }`}
                    >
                        <p className="text-[11px] font-semibold text-slate-500">{card.label}</p>
                        <p className={`text-xl font-extrabold mt-1 ${card.color}`}>{card.value ?? 0}</p>
                    </button>
                ))}
            </div>

            {/* Filters Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <div className="md:col-span-5 relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Search by student name, email, phone, or enquiry ID..."
                            className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-slate-50/60 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition"
                        />
                    </div>

                    <div className="md:col-span-3 relative">
                        <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                            value={statusFilter}
                            onChange={(e) => handleStatusFilterChange(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-slate-50/60 focus:bg-white focus:border-blue-600 outline-none transition"
                        >
                            <option value="ALL">All Statuses</option>
                            {COUNSELING_STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                            ))}
                        </select>
                    </div>

                    <div className="md:col-span-3 relative">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="date"
                            value={dateFilter}
                            onChange={(e) => handleDateFilterChange(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-slate-50/60 focus:bg-white focus:border-blue-600 outline-none transition"
                        />
                    </div>

                    <div className="md:col-span-1 flex justify-end">
                        {(search || statusFilter !== 'ALL' || dateFilter) && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                <th className="py-3.5 px-4">S.No</th>
                                <th className="py-3.5 px-4">Enquiry ID</th>
                                <th className="py-3.5 px-4">Student Name</th>
                                <th className="py-3.5 px-4">Email</th>
                                <th className="py-3.5 px-4">Phone Number</th>
                                <th className="py-3.5 px-4">Enquiry Date</th>
                                <th className="py-3.5 px-4">Status</th>
                                <th className="py-3.5 px-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className="py-12 text-center text-slate-500">
                                        <div className="inline-flex items-center gap-2">
                                            <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                                            <span>Loading counseling enquiries...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : records.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-12 text-center text-slate-500">
                                        No counseling enquiries found matching your filters.
                                    </td>
                                </tr>
                            ) : (
                                records.map((rec, idx) => (
                                    <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                                        <td className="py-3.5 px-4 text-slate-500 font-medium">
                                            {(page - 1) * pageSize + idx + 1}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className="font-mono font-bold text-blue-700 text-[11px]">
                                                {rec.enquiry_no}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                                            {rec.full_name}
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-600">
                                            <a
                                                href={`mailto:${rec.email}`}
                                                className="hover:text-blue-600 hover:underline transition"
                                            >
                                                {rec.email}
                                            </a>
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                                            <a
                                                href={`tel:${rec.phone}`}
                                                className="hover:text-blue-600 hover:underline transition"
                                            >
                                                {rec.phone}
                                            </a>
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                                            {formatDateTime(rec.created_at)}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <select
                                                value={rec.status}
                                                disabled={actionLoading}
                                                onChange={(e) => handleQuickStatusChange(rec, e.target.value)}
                                                className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold outline-none cursor-pointer transition ${
                                                    STATUS_STYLES[rec.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                                                }`}
                                            >
                                                {COUNSELING_STATUSES.map((st) => (
                                                    <option key={st} value={st} className="bg-white text-slate-800">
                                                        {st}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openViewModal(rec)}
                                                    title="View Details"
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(rec)}
                                                    title="Edit / Update Status"
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openDeleteModal(rec)}
                                                    title="Delete Enquiry"
                                                    className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Footer */}
                <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600">
                    <div className="flex items-center gap-3">
                        <span>
                            Showing <b className="text-slate-900">{records.length}</b> of{' '}
                            <b className="text-slate-900">{total}</b> enquiries
                        </span>
                        <select
                            value={pageSize}
                            onChange={(e) => {
                                setPageSize(Number(e.target.value));
                                setPage(1);
                            }}
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 outline-none"
                        >
                            <option value={10}>10 / page</option>
                            <option value={25}>25 / page</option>
                            <option value={50}>50 / page</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>Prev</span>
                        </button>
                        <span className="px-3 py-1 font-semibold text-slate-700">
                            Page {page} of {totalPages}
                        </span>
                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                        >
                            <span>Next</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* VIEW MODAL */}
            <FormModal
                isOpen={viewModalOpen && Boolean(selectedRecord)}
                onClose={() => setViewModalOpen(false)}
                title={selectedRecord?.full_name || 'Counseling Enquiry Details'}
                subtitle={`Enquiry ID: ${selectedRecord?.enquiry_no || ''}`}
                icon={PhoneCall}
                badge={selectedRecord?.status}
                maxWidth="max-w-lg"
            >
                {selectedRecord && (
                    <div className="p-6 space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                    <User className="w-3 h-3" /> Student Name
                                </span>
                                <p className="font-bold text-slate-900 text-sm">{selectedRecord.full_name}</p>
                            </div>
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> Registered At
                                </span>
                                <p className="font-semibold text-slate-800">{formatDateTime(selectedRecord.created_at)}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <a
                                href={`tel:${selectedRecord.phone}`}
                                className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 hover:bg-blue-50 transition flex items-center gap-2.5 no-underline"
                            >
                                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                                    <Phone className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">Call Student</span>
                                    <span className="font-bold text-slate-900 truncate block">{selectedRecord.phone}</span>
                                </div>
                            </a>

                            <a
                                href={`mailto:${selectedRecord.email}`}
                                className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 hover:bg-indigo-50 transition flex items-center gap-2.5 no-underline"
                            >
                                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                                    <Mail className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">Email Student</span>
                                    <span className="font-bold text-slate-900 truncate block">{selectedRecord.email}</span>
                                </div>
                            </a>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                <MessageSquareText className="w-3 h-3" /> Counselor Notes
                            </span>
                            <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                                {selectedRecord.notes || 'No counselor notes added yet.'}
                            </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                            <FormButton
                                type="button"
                                variant="secondary"
                                onClick={() => setViewModalOpen(false)}
                            >
                                Close
                            </FormButton>
                            <FormButton
                                type="button"
                                variant="blue"
                                icon={Pencil}
                                onClick={() => {
                                    setViewModalOpen(false);
                                    openEditModal(selectedRecord);
                                }}
                            >
                                Update Status &amp; Notes
                            </FormButton>
                        </div>
                    </div>
                )}
            </FormModal>

            {/* EDIT MODAL */}
            <FormModal
                isOpen={editModalOpen && Boolean(selectedRecord)}
                onClose={() => setEditModalOpen(false)}
                title="Update Counseling Enquiry"
                subtitle={`Enquiry ID: ${selectedRecord?.enquiry_no || ''}`}
                icon={Pencil}
                badge={editStatus}
                maxWidth="max-w-lg"
            >
                <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-xs">
                    <FormField label="Student Name" required icon={User}>
                        <Input
                            type="text"
                            required
                            hasIcon
                            value={editFullName}
                            onChange={(e) => setEditFullName(e.target.value)}
                        />
                    </FormField>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Email Address" required icon={Mail}>
                            <Input
                                type="email"
                                required
                                hasIcon
                                value={editEmail}
                                onChange={(e) => setEditEmail(e.target.value)}
                            />
                        </FormField>
                        <FormField label="Phone Number" required icon={Phone}>
                            <Input
                                type="tel"
                                required
                                hasIcon
                                value={editPhone}
                                onChange={(e) => setEditPhone(e.target.value)}
                            />
                        </FormField>
                    </div>

                    <FormField label="Counseling Status" required icon={CheckCircle2}>
                        <Select
                            hasIcon
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value)}
                        >
                            {COUNSELING_STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                            ))}
                        </Select>
                    </FormField>

                    <FormField label="Counselor Notes / Follow-up Remarks">
                        <Textarea
                            rows={3}
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            placeholder="Add call summary, preferred courses discussed, or next follow-up date..."
                        />
                    </FormField>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                        <FormButton
                            type="button"
                            variant="secondary"
                            onClick={() => setEditModalOpen(false)}
                        >
                            Cancel
                        </FormButton>
                        <FormButton
                            type="submit"
                            variant="blue"
                            loading={actionLoading}
                            icon={CheckCircle2}
                        >
                            Save Changes
                        </FormButton>
                    </div>
                </form>
            </FormModal>

            {/* DELETE CONFIRMATION MODAL */}
            <FormModal
                isOpen={deleteModalOpen && Boolean(selectedRecord)}
                onClose={() => setDeleteModalOpen(false)}
                title="Delete Counseling Enquiry"
                subtitle={`Enquiry ID: ${selectedRecord?.enquiry_no || ''}`}
                icon={Trash2}
                badge="Confirm Delete"
                maxWidth="max-w-md"
            >
                <div className="p-6 space-y-4 text-xs">
                    <p className="text-slate-600 leading-relaxed">
                        Are you sure you want to delete the counseling enquiry for{' '}
                        <strong className="text-slate-900">{selectedRecord?.full_name}</strong> ({selectedRecord?.enquiry_no})?
                        This action cannot be undone.
                    </p>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                        <FormButton
                            type="button"
                            variant="secondary"
                            onClick={() => setDeleteModalOpen(false)}
                        >
                            Cancel
                        </FormButton>
                        <FormButton
                            type="button"
                            variant="danger"
                            loading={actionLoading}
                            icon={Trash2}
                            onClick={handleDeleteConfirm}
                        >
                            Delete Enquiry
                        </FormButton>
                    </div>
                </div>
            </FormModal>
        </div>
    );
};

export default CounselingManagement;
