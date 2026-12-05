import React, { useState, useEffect, useRef } from 'react';
import { toPng, toJpeg } from 'html-to-image';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const API_BASE = api.defaults.baseURL.replace('/api/v1', '');
const getInitials = (first, last) => `${(first || '')[0] || ''}${(last || '')[0] || ''}`.toUpperCase();

const IdCard = React.forwardRef(({ staff, isAdmin }, ref) => {
    const name = `${staff.user?.first_name || ''} ${staff.user?.last_name || ''}`.trim();
    const initials = getInitials(staff.user?.first_name, staff.user?.last_name);
    const avatarUrl = staff.profile_image ? `${API_BASE}${staff.profile_image}` : null;
    const qrData = `COMPANY: Zhahi Tech Training\nNAME: ${name || 'Unknown'}\nID: ${staff.employee_id || ''}\nROLE: ${staff.designation || 'Staff'}`;

    return (
        <div ref={ref}
            className="w-[350px] bg-white rounded-xl overflow-hidden flex-shrink-0"
            style={{
                boxShadow: '0 8px 32px rgba(15, 23, 42, 0.18), 0 2px 8px rgba(15, 23, 42, 0.08)',
                border: '1px solid rgba(15, 23, 42, 0.06)',
            }}>

            <div className="relative bg-[#0a1628] px-5 pt-4 pb-3 overflow-hidden">
                <div className="absolute inset-0 opacity-[0.04]"
                    style={{
                        backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 10px, #fff 10px, #fff 11px)`,
                    }} />
                <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#DC2626]" />

                <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <img src="/logo.png" alt="Logo"
                            className="w-9 h-9 rounded-lg object-contain bg-white p-[3px] shadow-md" />
                        <div>
                            <p className="text-white font-black text-[13px] tracking-wide leading-none">ZAHI TECH</p>
                            <p className="text-[#94A3B8] text-[8px] font-bold tracking-[0.18em] uppercase mt-0.5">Training</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-[#94A3B8] text-[8px] font-bold tracking-widest uppercase">Employee ID</p>
                        <p className="text-white font-mono font-bold text-xs tracking-wider">{staff.employee_id || '—'}</p>
                    </div>
                </div>
            </div>

            <div className="relative bg-gradient-to-b from-[#0f1d32] to-[#0a1628] px-5 pb-0">
                <div className="flex flex-col items-center">
                    <div className="relative -mb-10 z-10">
                        <div className="w-[88px] h-[88px] rounded-full bg-[#0f1d32] flex items-center justify-center ring-4 ring-white shadow-xl">
                            {avatarUrl ? (
                                <img src={avatarUrl}
                                    className="w-[80px] h-[80px] rounded-full object-cover"
                                    alt={name}
                                    onError={e => { e.target.style.display = 'none'; e.target.parentElement.querySelector('.fallback').classList.remove('hidden'); }}
                                />
                            ) : null}
                            <div className={`w-[80px] h-[80px] rounded-full bg-gradient-to-br from-[#1E3A5F] to-[#0f1d32] flex items-center justify-center ${avatarUrl ? 'hidden fallback' : ''}`}>
                                <span className="text-white text-2xl font-black tracking-tight">{initials || '??'}</span>
                            </div>
                        </div>
                        <div className="absolute inset-0 rounded-full ring-2 ring-[#DC2626]/30" style={{ margin: '-3px' }} />
                    </div>

                    <div className="bg-white rounded-b-xl w-full pt-14 pb-5 text-center">
                        <h3 className="text-[#0f172a] font-black text-[15px] tracking-wide leading-tight">
                            {name || 'Unknown'}
                        </h3>
                        <p className="text-[#DC2626] font-bold text-[10px] tracking-[0.15em] uppercase mt-1">
                            {staff.designation || '—'}
                        </p>
                        <div className="flex items-center justify-center gap-1.5 mt-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider">
                                {staff.user?.is_active !== false ? 'Active Employee' : 'Inactive'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="h-3 bg-white w-full" />

            <div className="flex items-center justify-center">
                <div className="w-[310px] h-px bg-gradient-to-r from-transparent via-[#94A3B8] to-transparent" />
            </div>

            <div className="h-3 bg-white w-full" />

            <div className="bg-white px-5 pb-3">
                <div className="space-y-0">
                    {[
                        { label: 'Department', value: staff.department },
                        { label: 'Email', value: staff.user?.email, small: true },
                        { label: 'Contact', value: staff.contact_number },
                        { label: 'Joined', value: staff.join_date },
                        { label: 'Qualification', value: staff.qualification },
                    ].map((field, i) => (
                        <div key={i}
                            className="flex justify-between items-center py-[11px]"
                            style={{ borderBottom: i < 4 ? '1px solid #E2E8F0' : 'none' }}>
                            <span className="text-[9px] font-bold text-[#94A3B8] uppercase tracking-[0.12em]">
                                {field.label}
                            </span>
                            <span className={`text-[#334155] text-right max-w-[190px] truncate font-semibold ${
                                field.small ? 'text-[10px]' : 'text-[11px]'
                            }`}>
                                {field.value || '—'}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-[#F8FAFC] px-5 py-3 border-t border-[#E2E8F0] flex flex-col items-center">
                <QRCodeSVG value={qrData} size={90} bgColor="#F8FAFC" fgColor="#0f172a" level="M" />
                <p className="text-center text-[8px] font-mono font-bold text-[#94A3B8] tracking-[0.25em] mt-1.5">
                    {staff.employee_id || 'XXXX-XXXX'}
                </p>
            </div>

            <div className="h-[4px] bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#DC2626]" />
        </div>
    );
});
IdCard.displayName = 'IdCard';

/* ─── Download: html-to-image (renders EXACT HTML) ─── */
function downloadCard(element, staffId, fmt, callback) {
    const fn = fmt === 'jpeg' ? toJpeg : toPng;
    fn(element, {
        pixelRatio: 3,
        backgroundColor: '#ffffff',
        cacheBust: false,
    }).then(dataUrl => {
        const link = document.createElement('a');
        link.style.display = 'none';
        link.download = `id-card-${staffId}.${fmt}`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
            document.body.removeChild(link);
        }, 100);
    }).catch(err => {
        console.error('Download failed:', err);
    }).finally(() => {
        if (callback) callback();
    });
}

/* ─── Download Menu ─── */
const DownloadMenu = ({ staff, cardRef }) => {
    const [open, setOpen] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const download = (fmt) => {
        setDownloading(true);
        setOpen(false);
        downloadCard(cardRef.current, staff.employee_id || staff.id, fmt, () => setDownloading(false));
    };

    return (
        <div className="relative" ref={menuRef}>
            <button onClick={() => setOpen(!open)} disabled={downloading}
                className="w-full py-2.5 text-[10px] font-black uppercase tracking-[0.15em] rounded-lg bg-[#0f172a] hover:bg-[#1E293B] text-white transition flex items-center justify-center gap-1.5 disabled:opacity-50">
                {downloading ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                )}
                {downloading ? 'Generating...' : 'Download Card'}
            </button>
            {open && !downloading && (
                <div className="absolute bottom-full left-0 mb-1 bg-white rounded-xl shadow-2xl border border-slate-200 py-1 z-50 w-full overflow-hidden">
                    {['png', 'jpeg'].map(fmt => (
                        <button key={fmt} onClick={() => download(fmt)}
                            className="w-full px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-[#334155] hover:bg-[#F1F5F9] transition flex items-center gap-2">
                            <span className="w-5 h-5 rounded bg-[#0f172a] flex items-center justify-center">
                                <span className="text-white text-[7px] font-black">{fmt.slice(0, 3)}</span>
                            </span>
                            {fmt.toUpperCase()} Image
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

const EditModal = ({ staff, onClose, onSave, saving, error }) => {
    const [form, setForm] = useState({
        first_name: staff.user?.first_name || '',
        last_name: staff.user?.last_name || '',
        email: staff.user?.email || '',
        employee_id: staff.employee_id || '',
        department: staff.department || '',
        designation: staff.designation || '',
        qualification: staff.qualification || '',
        join_date: staff.join_date || '',
        contact_number: staff.contact_number || '',
    });
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

    const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleImageChange = e => {
        const file = e.target.files[0];
        if (!file) return;
        setImageFile(file);
        const reader = new FileReader();
        reader.onload = ev => setImagePreview(ev.target.result);
        reader.readAsDataURL(file);
    };

    const handleSubmit = async e => {
        e.preventDefault();
        if (imageFile) {
            try {
                const fd = new FormData();
                fd.append('file', imageFile);
                await api.post(`/staff/${staff.id}/upload-image`, fd, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            } catch { /* image upload failed silently */ }
        }
        onSave(form);
    };

    const currentImage = staff.profile_image ? `${API_BASE}${staff.profile_image}` : null;

    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white w-full rounded-2xl border border-slate-200 flex-1 flex flex-col overflow-hidden shadow-sm">
                <div className="shrink-0 bg-[#0a1628] px-5 py-4 flex items-center justify-between z-10 relative">
                    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#DC2626]" />
                    <div>
                        <p className="text-white font-bold text-sm">Edit Profile</p>
                        <p className="text-[#94A3B8] text-[10px] font-medium mt-0.5">
                            {staff.user?.first_name} {staff.user?.last_name}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-[#94A3B8] transition text-sm">✕</button>
                </div>
                {error && (
                    <div className="mx-5 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium shrink-0">{error}</div>
                )}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col justify-between">
                    <div className="px-5 py-5 space-y-3">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border-2 border-slate-200 shrink-0">
                                {(imagePreview || currentImage) ? (
                                    <img src={imagePreview || currentImage} className="w-full h-full object-cover" alt="Profile" />
                                ) : (
                                    <span className="text-xl text-slate-400 font-black">
                                        {getInitials(staff.user?.first_name, staff.user?.last_name) || '?'}
                                    </span>
                                )}
                            </div>
                            <label className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-medium text-sm hover:bg-slate-50 transition cursor-pointer">
                                Change Photo
                                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} className="hidden" />
                            </label>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                                { name: 'first_name', label: 'First Name', type: 'text' },
                                { name: 'last_name', label: 'Last Name', type: 'text' },
                                { name: 'email', label: 'Email', type: 'email' },
                                { name: 'employee_id', label: 'Employee ID', type: 'text' },
                                { name: 'department', label: 'Department', type: 'text' },
                                { name: 'designation', label: 'Designation', type: 'text' },
                                { name: 'qualification', label: 'Qualification', type: 'text' },
                                { name: 'join_date', label: 'Join Date', type: 'date' },
                            ].map(f => (
                                <div key={f.name}>
                                    <label className="block text-[9px] font-bold text-[#94A3B8] uppercase tracking-wider mb-1">{f.label}</label>
                                    <input name={f.name} type={f.type} value={form[f.name]} onChange={handleChange}
                                        className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#334155] bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#0f172a] focus:bg-white transition font-medium" />
                                </div>
                            ))}
                            <div className="sm:col-span-2">
                                <label className="block text-[9px] font-bold text-[#94A3B8] uppercase tracking-wider mb-1">Contact Number</label>
                                <input name="contact_number" value={form.contact_number} onChange={handleChange}
                                    className="w-full px-3 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#334155] bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#0f172a] focus:bg-white transition font-medium" />
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-[#F1F5F9] bg-[#F8FAFC]">
                        <button type="button" onClick={onClose}
                            className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] text-[#64748B] text-sm font-semibold hover:bg-white transition min-h-[44px]">Cancel</button>
                        <button type="submit" disabled={saving}
                            className="px-6 py-2.5 rounded-xl bg-[#0f172a] hover:bg-[#1E293B] text-white font-bold text-sm shadow-lg transition disabled:opacity-60 min-h-[44px] flex items-center gap-2">
                            {saving && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const StaffProfile = () => {
    const { user } = useAuth();
    const isAdmin = user?.role?.name === 'SuperAdmin' || user?.role?.name === 'Admin'
        || (user?.role?.permissions || []).includes('*');

    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingStaff, setEditingStaff] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const cardRefs = useRef({});

    const fetchStaffList = async () => {
        try {
            const res = await api.get('/staff/');
            setStaffList(res.data);
        } catch { /* silent */ }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchStaffList(); }, []);

    const handleSave = async (form) => {
        if (!editingStaff) return;
        setSaving(true);
        setError('');
        try {
            await api.put(`/staff/${editingStaff.id}`, form);
            setEditingStaff(null);
            fetchStaffList();
        } catch (err) {
            const msg = err.response?.data?.detail || 'Failed to update.';
            setError(typeof msg === 'string' ? msg : 'Update failed.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-[3px] border-[#0f172a] border-t-[#DC2626] rounded-full animate-spin" />
                    <p className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest">Loading profiles...</p>
                </div>
            </div>
        );
    }

    if (editingStaff) {
        return (
            <EditModal
                staff={editingStaff}
                onClose={() => { setEditingStaff(null); setError(''); }}
                onSave={handleSave}
                saving={saving}
                error={error}
            />
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-2xl font-black text-[#0f172a] tracking-tight">
                        {isAdmin ? 'Staff ID Cards' : 'My Profile'}
                    </h1>
                    <p className="text-[#94A3B8] text-xs font-semibold mt-1 uppercase tracking-wider">
                        {isAdmin ? 'Employee identity cards & profiles' : 'Your employee identity card'}
                    </p>
                </div>
                <div className="h-[3px] flex-1 ml-6 bg-gradient-to-r from-[#E2E8F0] to-transparent rounded-full" />
            </div>

            <div className="flex flex-wrap gap-5 justify-center sm:justify-start">
                {staffList.map(s => (
                    <div key={s.id} className="flex flex-col items-center gap-2">
                        <IdCard
                            ref={el => { cardRefs.current[s.id] = el; }}
                            staff={s}
                            isAdmin={isAdmin}
                        />
                        <div className="w-[350px] flex flex-col gap-1.5">
                            {isAdmin && (
                                <button onClick={() => setEditingStaff(s)}
                                    className="w-full py-2.5 text-[10px] font-black uppercase tracking-[0.15em] rounded-lg bg-[#0f172a] hover:bg-[#1E293B] text-white transition flex items-center justify-center gap-1.5">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    Edit Profile
                                </button>
                            )}
                            <DownloadMenu staff={s} cardRef={{ current: cardRefs.current[s.id] }} />
                        </div>
                    </div>
                ))}
                {staffList.length === 0 && (
                    <div className="text-center py-20">
                        <div className="w-16 h-16 rounded-2xl bg-[#F1F5F9] flex items-center justify-center mx-auto mb-4">
                            <span className="text-3xl">👤</span>
                        </div>
                        <p className="text-[#334155] font-bold text-sm">No staff profiles found</p>
                        <p className="text-[#94A3B8] text-xs mt-1">Staff will appear here once added.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StaffProfile;
