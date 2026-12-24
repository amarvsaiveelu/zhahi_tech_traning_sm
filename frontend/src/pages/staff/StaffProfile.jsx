import React, { useState, useEffect, useRef } from 'react';
import { toPng, toJpeg } from 'html-to-image';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const API_BASE = api.defaults.baseURL.replace('/api/v1', '');
const getInitials = (first, last) => `${(first || '')[0] || ''}${(last || '')[0] || ''}`.toUpperCase();

/* ─── ReactBits-style 3D Tilted Card with Cursor Glare & Depth ─── */
const Tilted3DCard = ({ children }) => {
    const wrapperRef = useRef(null);
    const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });

    const handleMouseMove = (e) => {
        const el = wrapperRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;   // 0..1
        const py = (e.clientY - rect.top) / rect.height;   // 0..1
        const maxTilt = 14;
        const rotateY = (px - 0.5) * (maxTilt * 2);
        const rotateX = (0.5 - py) * (maxTilt * 2);
        setTilt({
            rotateX,
            rotateY,
            glareX: px * 100,
            glareY: py * 100,
            active: true,
        });
    };

    const handleMouseLeave = () => {
        setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });
    };

    return (
        <div
            ref={wrapperRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative cursor-pointer"
            style={{ perspective: '1100px' }}
        >
            <div
                className="relative rounded-2xl will-change-transform"
                style={{
                    transformStyle: 'preserve-3d',
                    transform: tilt.active
                        ? `rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`
                        : 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
                    transition: tilt.active
                        ? 'transform 0.08s cubic-bezier(0.03, 0.98, 0.52, 0.99)'
                        : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                    boxShadow: tilt.active
                        ? `${(-tilt.rotateY * 1.4).toFixed(1)}px ${(tilt.rotateX * 1.4 + 20).toFixed(1)}px 45px rgba(6, 19, 38, 0.34), 0 0 28px rgba(56, 189, 248, 0.18)`
                        : '0 14px 34px rgba(11, 31, 58, 0.20)',
                }}
            >
                {children}

                {/* Cursor-following Holographic Spotlight & Foil Glare */}
                <div
                    className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
                    style={{
                        opacity: tilt.active ? 1 : 0,
                        background: `
                            radial-gradient(280px circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(56, 189, 248, 0.22), transparent 65%),
                            linear-gradient(${115 + tilt.rotateY * 2}deg, transparent 30%, rgba(255, 255, 255, 0.16) 50%, transparent 70%)
                        `,
                        mixBlendMode: 'screen',
                    }}
                />
                {/* Subtle 3D border highlight */}
                <div
                    className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
                    style={{
                        opacity: tilt.active ? 1 : 0,
                        boxShadow: 'inset 0 0 0 1px rgba(125, 211, 252, 0.45)',
                    }}
                />
            </div>
        </div>
    );
};

const IdCard = React.forwardRef(({ staff }, ref) => {
    const name = `${staff.user?.first_name || ''} ${staff.user?.last_name || ''}`.trim();
    const initials = getInitials(staff.user?.first_name, staff.user?.last_name);
    const avatarUrl = staff.profile_image ? `${API_BASE}${staff.profile_image}` : null;
    const isActive = staff.user?.is_active !== false;
    const qrData = `COMPANY: Zhahi Tech Training\nNAME: ${name || 'Unknown'}\nID: ${staff.employee_id || ''}\nROLE: ${staff.designation || 'Staff'}\nDEPT: ${staff.department || ''}`;

    return (
        <div
            ref={ref}
            className="w-[360px] bg-white rounded-2xl overflow-hidden flex-shrink-0 select-none"
            style={{
                boxShadow: '0 16px 40px rgba(11, 31, 58, 0.24), 0 4px 12px rgba(11, 31, 58, 0.12)',
                border: '1px solid #1E3A5F',
            }}
        >
            {/* Top Navy Header with Lanyard Slot & Smart Chip */}
            <div
                className="relative px-5 pt-3 pb-14 overflow-hidden"
                style={{
                    background: 'linear-gradient(145deg, #061326 0%, #0B1F3A 55%, #13315C 100%)',
                }}
            >
                {/* Subtle diagonal security pattern */}
                <div
                    className="absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage: 'repeating-linear-gradient(135deg, transparent, transparent 10px, #93C5FD 10px, #93C5FD 11px)',
                    }}
                />
                {/* Glowing radial accent */}
                <div
                    className="absolute -right-10 -top-10 w-36 h-36 rounded-full opacity-20"
                    style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
                />

                {/* Lanyard punch slot */}
                <div className="relative flex justify-center mb-2.5">
                    <div className="w-14 h-2.5 rounded-full bg-[#040B16] border border-[#38BDF8]/40 shadow-inner" />
                </div>

                {/* Brand & Staff Pass Row */}
                <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <img
                            src="/logo.png"
                            alt="Zhahi Tech Training"
                            crossOrigin="anonymous"
                            className="w-9 h-9 rounded-lg object-contain bg-white p-[3px] shadow-md ring-1 ring-white/30"
                        />
                        <div>
                            <p className="text-white font-black text-[13px] tracking-wider leading-none">ZHAHI TECH</p>
                            <p className="text-[#7DD3FC] text-[8px] font-bold tracking-[0.2em] uppercase mt-1">
                                Training Institute
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#1D4ED8]/30 border border-[#60A5FA]/40 text-[#BAE6FD] text-[8px] font-black tracking-[0.18em] uppercase">
                            Trainer Pass
                        </span>
                        <p className="text-white font-mono font-bold text-[11px] tracking-wider mt-1">
                            {staff.employee_id || '—'}
                        </p>
                    </div>
                </div>

                {/* Smart Chip + Holographic Tag Row */}
                <div className="relative flex items-center justify-between mt-3.5 px-1">
                    {/* Realistic Gold/Silver Smart Chip */}
                    <svg width="32" height="24" viewBox="0 0 32 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="0.5" y="0.5" width="31" height="23" rx="4" fill="url(#chipGrad)" stroke="#93C5FD" strokeOpacity="0.5" />
                        <path d="M10 1V23M22 1V23M1 9H10M22 9H31M1 15H10M22 15H31" stroke="#0B1F3A" strokeOpacity="0.45" strokeWidth="1" />
                        <defs>
                            <linearGradient id="chipGrad" x1="0" y1="0" x2="32" y2="24" gradientUnits="userSpaceOnUse">
                                <stop stopColor="#E2E8F0" />
                                <stop offset="0.5" stopColor="#94A3B8" />
                                <stop offset="1" stopColor="#CBD5E1" />
                            </linearGradient>
                        </defs>
                    </svg>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15">
                        <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                        <span className="text-[8px] font-bold tracking-[0.16em] uppercase text-white/90">
                            {isActive ? 'Certified Trainer' : 'Inactive'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Overlapping Circular Photo + Identity */}
            <div className="relative bg-white px-5 pb-4">
                <div className="flex flex-col items-center -mt-12">
                    <div className="relative z-10 p-1 rounded-full bg-gradient-to-br from-[#38BDF8] via-[#1D4ED8] to-[#0B1F3A] shadow-xl">
                        <div className="w-[88px] h-[88px] rounded-full bg-white p-0.5 flex items-center justify-center overflow-hidden">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    crossOrigin="anonymous"
                                    className="w-full h-full rounded-full object-cover"
                                    alt={name}
                                    onError={e => {
                                        e.target.style.display = 'none';
                                        const fb = e.target.parentElement.querySelector('.fallback');
                                        if (fb) fb.classList.remove('hidden');
                                    }}
                                />
                            ) : null}
                            <div className={`w-full h-full rounded-full bg-gradient-to-br from-[#13315C] to-[#061326] flex items-center justify-center ${avatarUrl ? 'hidden fallback' : ''}`}>
                                <span className="text-white text-2xl font-black tracking-tight">{initials || '??'}</span>
                            </div>
                        </div>
                    </div>

                    <h3 className="text-[#0B1F3A] font-black text-[17px] tracking-wide leading-tight mt-2.5 text-center">
                        {name || 'Unknown'}
                    </h3>
                    <span className="mt-1.5 px-3 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A] font-extrabold text-[10px] tracking-[0.12em] uppercase text-center">
                        {staff.designation || 'Trainer'}{staff.department ? ` • ${staff.department}` : ''}
                    </span>
                </div>

                {/* Structured 2-Column Info Grid */}
                <div className="mt-4 grid grid-cols-2 gap-2">
                    {[
                        { label: 'Department', value: staff.department },
                        { label: 'Contact', value: staff.contact_number },
                        { label: 'Joined Date', value: staff.join_date },
                        { label: 'Qualification', value: staff.qualification },
                    ].map((item, idx) => (
                        <div key={idx} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2">
                            <p className="text-[8px] font-bold text-[#64748B] uppercase tracking-[0.14em]">
                                {item.label}
                            </p>
                            <p className="text-[11px] font-bold text-[#0F2744] truncate mt-0.5">
                                {item.value || '—'}
                            </p>
                        </div>
                    ))}
                    <div className="col-span-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-[8px] font-bold text-[#64748B] uppercase tracking-[0.14em] shrink-0">
                            Official Email
                        </span>
                        <span className="text-[10px] font-bold text-[#0F2744] truncate text-right">
                            {staff.user?.email || '—'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Footer Security Strip with QR Code & Authorized Signature */}
            <div className="bg-[#F1F5F9] px-5 py-3 border-t border-[#CBD5E1] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-white rounded-xl border border-[#CBD5E1] shadow-xs">
                        <QRCodeSVG value={qrData} size={64} bgColor="#ffffff" fgColor="#0B1F3A" level="M" />
                    </div>
                    <div>
                        <p className="text-[8px] font-black text-[#0B1F3A] uppercase tracking-[0.16em]">
                            Scan to Verify
                        </p>
                        <p className="text-[9px] font-mono font-bold text-[#1E3A8A] mt-0.5">
                            {staff.employee_id || 'XXXX-XXXX'}
                        </p>
                        <p className="text-[8px] text-[#64748B] font-medium mt-0.5">
                            Zhahi Info Tech • Theni
                        </p>
                    </div>
                </div>

                <div className="text-right flex flex-col items-end justify-end">
                    <div className="w-20 border-b border-[#64748B] mb-1 pt-4" />
                    <p className="text-[8px] font-bold text-[#0F2744] uppercase tracking-wider">
                        Authorized Sign
                    </p>
                    <p className="text-[7px] font-semibold text-[#64748B] uppercase tracking-widest">
                        Director / HR
                    </p>
                </div>
            </div>

            {/* Bottom Navy Accent Bar */}
            <div
                className="h-[5px] w-full"
                style={{ background: 'linear-gradient(90deg, #061326 0%, #1D4ED8 50%, #38BDF8 100%)' }}
            />
        </div>
    );
});
IdCard.displayName = 'IdCard';

/* ─── Download: html-to-image (renders EXACT HTML with all contents) ─── */
function downloadCard(element, staffId, fmt, callback) {
    if (!element) {
        if (callback) callback();
        return;
    }
    const fn = fmt === 'jpeg' ? toJpeg : toPng;
    fn(element, {
        pixelRatio: 3,
        backgroundColor: '#ffffff',
        cacheBust: true,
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
        alert('Failed to generate ID card image. Please try again.');
    }).finally(() => {
        if (callback) callback();
    });
}

/* ─── Download Actions (Direct PNG + JPEG) ─── */
const DownloadMenu = ({ staff, getCardEl }) => {
    const [downloadingFmt, setDownloadingFmt] = useState(null);

    const download = (fmt) => {
        setDownloadingFmt(fmt);
        downloadCard(getCardEl(), staff.employee_id || staff.id, fmt, () => setDownloadingFmt(null));
    };

    return (
        <div className="flex gap-1.5">
            <button
                type="button"
                onClick={() => download('png')}
                disabled={Boolean(downloadingFmt)}
                className="flex-1 py-2.5 text-[10px] font-black uppercase tracking-[0.14em] rounded-lg bg-[#0B1F3A] hover:bg-[#13315C] text-white transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
                {downloadingFmt === 'png' ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                )}
                {downloadingFmt === 'png' ? 'Exporting...' : 'Download PNG'}
            </button>
            <button
                type="button"
                onClick={() => download('jpeg')}
                disabled={Boolean(downloadingFmt)}
                className="px-3.5 py-2.5 text-[10px] font-black uppercase tracking-[0.12em] rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#0B1F3A] border border-[#BFDBFE] transition disabled:opacity-50 cursor-pointer"
                title="Download as JPEG"
            >
                {downloadingFmt === 'jpeg' ? '...' : 'JPEG'}
            </button>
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
    const [removePhoto, setRemovePhoto] = useState(false);

    const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleImageChange = e => {
        const file = e.target.files[0];
        if (!file) return;
        setImageFile(file);
        setRemovePhoto(false);
        const reader = new FileReader();
        reader.onload = ev => setImagePreview(ev.target.result);
        reader.readAsDataURL(file);
    };

    const handleRemovePhoto = () => {
        setImageFile(null);
        setImagePreview(null);
        setRemovePhoto(true);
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
        } else if (removePhoto && staff.profile_image) {
            try {
                await api.delete(`/staff/${staff.id}/profile-image`);
            } catch { /* image delete failed silently */ }
        }
        onSave(form);
    };

    const currentImage = (!removePhoto && staff.profile_image) ? `${API_BASE}${staff.profile_image}` : null;

    return (
        <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
            <div className="bg-white w-full rounded-2xl border border-slate-200 flex-1 flex flex-col overflow-hidden shadow-sm">
                <div className="shrink-0 bg-[#0B1F3A] px-5 py-4 flex items-center justify-between z-10 relative">
                    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#061326] via-[#1D4ED8] to-[#38BDF8]" />
                    <div>
                        <p className="text-white font-bold text-sm">Edit Profile</p>
                        <p className="text-[#94A3B8] text-[10px] font-medium mt-0.5">
                            {staff.user?.first_name} {staff.user?.last_name}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-[#94A3B8] transition text-sm cursor-pointer">✕</button>
                </div>
                {error && (
                    <div className="mx-5 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium shrink-0">{error}</div>
                )}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col justify-between">
                    <div className="px-5 py-5 space-y-3">
                        <div className="flex flex-wrap items-center gap-3 mb-4">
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
                            {(imagePreview || currentImage) && (
                                <button
                                    type="button"
                                    onClick={handleRemovePhoto}
                                    className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 font-semibold text-sm hover:bg-rose-100 transition cursor-pointer"
                                >
                                    Remove Photo
                                </button>
                            )}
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
                    <div key={s.id} className="flex flex-col items-center gap-3">
                        <Tilted3DCard>
                            <IdCard
                                ref={el => { cardRefs.current[s.id] = el; }}
                                staff={s}
                                isAdmin={isAdmin}
                            />
                        </Tilted3DCard>
                        <div className="w-[360px] flex flex-col gap-1.5">
                            {isAdmin && (
                                <button onClick={() => setEditingStaff(s)}
                                    className="w-full py-2.5 text-[10px] font-black uppercase tracking-[0.15em] rounded-lg bg-[#0f172a] hover:bg-[#1E293B] text-white transition flex items-center justify-center gap-1.5 cursor-pointer">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    Edit Profile
                                </button>
                            )}
                            <DownloadMenu staff={s} getCardEl={() => cardRefs.current[s.id]} />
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
