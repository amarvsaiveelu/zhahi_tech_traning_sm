import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import { QRCodeCanvas } from 'qrcode.react';
import {
    Video,
    Plus,
    QrCode,
    CheckCircle2,
    Clock,
    X,
    Trash2,
    Edit3,
    ExternalLink,
    Search,
    ShieldCheck,
    CreditCard,
    DollarSign,
    Users,
    AlertCircle,
    Eye,
    Upload,
    Play,
    Maximize2,
    Minimize2,
    ImageIcon
} from 'lucide-react';

const HRRecordings = () => {
    const [activeTab, setActiveTab] = useState('VIDEOS'); // 'VIDEOS' | 'REQUESTS'
    const [recordings, setRecordings] = useState([]);
    const [requests, setRequests] = useState([]);
    const [courses, setCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState('ALL');
    const [requestFilter, setRequestFilter] = useState('ALL'); // ALL, REQUESTED, PAYMENT_SUBMITTED, APPROVED
    const [loading, setLoading] = useState(true);
    const [previewVideo, setPreviewVideo] = useState(null);
    const [isFullscreenPreview, setIsFullscreenPreview] = useState(false);

    // Modal states for adding/editing video
    const [videoModalOpen, setVideoModalOpen] = useState(false);
    const [editingRecording, setEditingRecording] = useState(null);
    const [courseName, setCourseName] = useState('MERN Stack Web Development with AI');
    const [sessionNumber, setSessionNumber] = useState(1);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [videoUrl, setVideoUrl] = useState('');
    const [duration, setDuration] = useState('50 Mins');
    const [thumbnailUrl, setThumbnailUrl] = useState('');
    const [submittingVideo, setSubmittingVideo] = useState(false);
    const [uploadingVideoFile, setUploadingVideoFile] = useState(false);
    const [uploadingThumbnail, setUploadingThumbnail] = useState(false);

    // Modal state for sending QR
    const [qrModalOpen, setQrModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [qrCustomUrl, setQrCustomUrl] = useState('');
    const [qrNotes, setQrNotes] = useState('Scan QR to pay ₹500 via Google Pay / PhonePe / Paytm UPI. After payment, submit your UTR & screenshot.');
    const [sendingQr, setSendingQr] = useState(false);

    // Modal state for verifying payment & approval
    const [verifyModalOpen, setVerifyModalOpen] = useState(false);
    const [verifyingRequest, setVerifyingRequest] = useState(null);
    const [adminRemarks, setAdminRemarks] = useState('Payment verified. Full video recording access granted.');
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectInput, setShowRejectInput] = useState(false);
    const [processingApproval, setProcessingApproval] = useState(false);

    const fetchData = async () => {
        try {
            const [recsRes, reqsRes, coursesRes] = await Promise.all([
                api.get('/recordings/'),
                api.get('/recordings/requests'),
                api.get('/recordings/courses')
            ]);
            setRecordings(recsRes.data || []);
            setRequests(reqsRes.data || []);
            setCourses(coursesRes.data || []);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Upload Thumbnail Image File
    const handleThumbnailUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploadingThumbnail(true);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await api.post('/admissions/upload-file', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setThumbnailUrl(res.data.file_url);
        } catch {
            alert('Failed to upload thumbnail image. Please check format or size.');
        } finally {
            setUploadingThumbnail(false);
        }
    };

    // Upload MP4 / WebM Video File
    const handleVideoFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploadingVideoFile(true);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await api.post('/admissions/upload-file', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setVideoUrl(res.data.file_url);
        } catch {
            alert('Failed to upload video file. Please check file format or size.');
        } finally {
            setUploadingVideoFile(false);
        }
    };

    // Auto-suggest YouTube thumbnail if not already set
    const handleVideoUrlChange = (url) => {
        setVideoUrl(url);
        if (!thumbnailUrl && (url.includes('youtube.com/watch') || url.includes('youtu.be/'))) {
            let vidId = '';
            if (url.includes('youtube.com/watch')) {
                vidId = url.split('v=')[1]?.split('&')[0];
            } else if (url.includes('youtu.be/')) {
                vidId = url.split('youtu.be/')[1]?.split('?')[0];
            }
            if (vidId) {
                setThumbnailUrl(`https://img.youtube.com/vi/${vidId}/maxresdefault.jpg`);
            }
        }
    };

    // Open Video Add/Edit Modal
    const handleOpenVideoModal = (rec = null) => {
        if (rec) {
            setEditingRecording(rec);
            setCourseName(rec.course_name);
            setSessionNumber(rec.session_number);
            setTitle(rec.title);
            setDescription(rec.description || '');
            setVideoUrl(rec.video_url || '');
            setDuration(rec.duration || '50 Mins');
            setThumbnailUrl(rec.thumbnail_url || '');
        } else {
            setEditingRecording(null);
            setCourseName(courses[0]?.name || 'MERN Stack Web Development with AI');
            setSessionNumber(recordings.length + 1);
            setTitle('');
            setDescription('');
            setVideoUrl('');
            setDuration('50 Mins');
            setThumbnailUrl('');
        }
        setVideoModalOpen(true);
    };

    // Save Video
    const handleSaveVideo = async (e) => {
        e.preventDefault();
        setSubmittingVideo(true);
        try {
            const payload = {
                course_name: courseName,
                session_number: Number(sessionNumber),
                title: title,
                description: description,
                video_url: videoUrl,
                duration: duration,
                thumbnail_url: thumbnailUrl || null
            };

            if (editingRecording) {
                await api.put(`/recordings/${editingRecording.id}`, payload);
            } else {
                await api.post('/recordings/', payload);
            }
            setVideoModalOpen(false);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to save recording.');
        } finally {
            setSubmittingVideo(false);
        }
    };

    // Delete Video
    const handleDeleteVideo = async (id) => {
        if (!window.confirm('Are you sure you want to delete this recorded session?')) return;
        try {
            await api.delete(`/recordings/${id}`);
            fetchData();
        } catch (err) {
            alert('Failed to delete recording.');
        }
    };

    // Open Send QR Modal
    const handleOpenSendQr = (req) => {
        setSelectedRequest(req);
        setQrCustomUrl(req.qr_code_url || '');
        setQrNotes(req.qr_notes || 'Scan QR to pay ₹500 via Google Pay / PhonePe / Paytm UPI. After payment, submit your UTR & screenshot.');
        setQrModalOpen(true);
    };

    // Confirm Send QR
    const handleConfirmSendQr = async () => {
        if (!selectedRequest) return;
        setSendingQr(true);
        try {
            await api.post(`/recordings/requests/${selectedRequest.id}/send-qr`, {
                qr_code_url: qrCustomUrl || null,
                qr_notes: qrNotes
            });
            setQrModalOpen(false);
            fetchData();
        } catch (err) {
            alert('Failed to dispatch QR code.');
        } finally {
            setSendingQr(false);
        }
    };

    // Open Verify Payment Modal
    const handleOpenVerifyModal = (req) => {
        setVerifyingRequest(req);
        setAdminRemarks('Payment verified. Full video recording access granted.');
        setShowRejectInput(false);
        setRejectReason('');
        setVerifyModalOpen(true);
    };

    // Approve Subscription
    const handleApproveSubscription = async () => {
        if (!verifyingRequest) return;
        setProcessingApproval(true);
        try {
            await api.post(`/recordings/requests/${verifyingRequest.id}/approve`, {
                admin_notes: adminRemarks
            });
            setVerifyModalOpen(false);
            fetchData();
        } catch (err) {
            alert('Failed to approve subscription.');
        } finally {
            setProcessingApproval(false);
        }
    };

    // Reject Subscription
    const handleRejectSubscription = async () => {
        if (!verifyingRequest || !rejectReason) {
            alert('Please provide a reason for rejection.');
            return;
        }
        setProcessingApproval(true);
        try {
            await api.post(`/recordings/requests/${verifyingRequest.id}/reject`, {
                reason: rejectReason
            });
            setVerifyModalOpen(false);
            fetchData();
        } catch (err) {
            alert('Failed to reject subscription.');
        } finally {
            setProcessingApproval(false);
        }
    };

    // Quick 1-click approve for HR
    const handleQuickApprove = async (req) => {
        try {
            await api.post(`/recordings/requests/${req.id}/approve`, {
                admin_notes: 'Payment verified and approved by HR.'
            });
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to approve subscription.');
        }
    };

    // Inline video player helper for HR preview (no external redirects)
    const renderVideoPlayer = (url, title) => {
        if (!url) {
            return (
                <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                    <Video className="w-12 h-12 mb-3 text-slate-600" />
                    <p className="text-sm">Video URL is not available.</p>
                </div>
            );
        }

        const trimmed = url.trim();

        // Direct video files
        if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed) || trimmed.includes('/uploads/')) {
            return (
                <video
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black"
                >
                    <source src={trimmed} type="video/mp4" />
                    Your browser does not support HTML5 video playback.
                </video>
            );
        }

        // YouTube
        if (trimmed.includes('youtube.com/watch') || trimmed.includes('youtu.be/')) {
            let vidId = '';
            if (trimmed.includes('youtube.com/watch')) {
                vidId = trimmed.split('v=')[1]?.split('&')[0];
            } else if (trimmed.includes('youtu.be/')) {
                vidId = trimmed.split('youtu.be/')[1]?.split('?')[0];
            }
            return (
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${vidId}?autoplay=1&rel=0&modestbranding=1`}
                    title={title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                />
            );
        }

        // Google Drive (/preview for embedding)
        if (trimmed.includes('drive.google.com/file/d/')) {
            const fileId = trimmed.split('/d/')[1]?.split('/')[0];
            const previewUrl = `https://drive.google.com/file/d/${fileId}/preview`;
            return (
                <iframe
                    src={previewUrl}
                    title={title}
                    className="w-full h-full border-0"
                    allow="autoplay; encrypted-media"
                    allowFullScreen
                />
            );
        }

        // Vimeo
        if (trimmed.includes('vimeo.com/')) {
            const vimeoId = trimmed.split('vimeo.com/')[1]?.split('?')[0]?.split('/')[0];
            return (
                <iframe
                    src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1`}
                    title={title}
                    className="w-full h-full border-0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                />
            );
        }

        // Loom
        if (trimmed.includes('loom.com/share/')) {
            const loomId = trimmed.split('loom.com/share/')[1]?.split('?')[0];
            return (
                <iframe
                    src={`https://www.loom.com/embed/${loomId}?autoplay=1`}
                    title={title}
                    className="w-full h-full border-0"
                    allowFullScreen
                />
            );
        }

        return (
            <iframe
                src={trimmed}
                title={title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
            />
        );
    };

    const filteredRecordings = selectedCourse === 'ALL'
        ? recordings
        : recordings.filter(r => r.course_name === selectedCourse);

    const filteredRequests = requestFilter === 'ALL'
        ? requests
        : requests.filter(r => r.status === requestFilter);

    const pendingQrCount = requests.filter(r => r.status === 'REQUESTED').length;
    const pendingVerifyCount = requests.filter(r => r.status === 'PAYMENT_SUBMITTED').length;
    const approvedCount = requests.filter(r => r.status === 'APPROVED').length;
    const totalRevenue = approvedCount * 500;

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <Video className="w-6 h-6 text-blue-600" />
                        <span>Course Recorded Classes Management</span>
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Add and manage course-wise lecture recordings and handle student ₹500 subscription payment verification
                    </p>
                </div>

                {/* Primary Nav Switcher */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setActiveTab('VIDEOS')}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-2 ${
                            activeTab === 'VIDEOS'
                                ? 'bg-[#0B192C] text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        <Video className="w-4 h-4" />
                        <span>Recordings Library ({recordings.length})</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('REQUESTS')}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-2 relative ${
                            activeTab === 'REQUESTS'
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        <CreditCard className="w-4 h-4" />
                        <span>Subscribers &amp; Approvals ({requests.length})</span>
                        {(pendingQrCount > 0 || pendingVerifyCount > 0) && (
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 absolute -top-1 -right-1 ring-2 ring-white animate-pulse" />
                        )}
                    </button>
                </div>
            </div>

            {/* TAB 1: RECORDINGS LIBRARY */}
            {activeTab === 'VIDEOS' && (
                <div className="space-y-6">
                    {/* Filter and Add Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            <button
                                onClick={() => setSelectedCourse('ALL')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer ${
                                    selectedCourse === 'ALL'
                                        ? 'bg-[#0B192C] text-white'
                                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                All Courses ({recordings.length})
                            </button>
                            {courses.map(c => (
                                <button
                                    key={c.id}
                                    onClick={() => setSelectedCourse(c.name)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer ${
                                        selectedCourse === c.name
                                            ? 'bg-[#0B192C] text-white'
                                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    {c.name}
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => handleOpenVideoModal()}
                            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Add Course Recording</span>
                        </button>
                    </div>

                    {/* Videos Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredRecordings.map((rec) => (
                            <div key={rec.id} className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between group">
                                <div
                                    onClick={() => setPreviewVideo(rec)}
                                    className="relative aspect-video bg-slate-900 overflow-hidden flex items-center justify-center cursor-pointer group/thumb"
                                >
                                    {rec.thumbnail_url || (rec.video_url?.includes('youtube.com/watch') ? `https://img.youtube.com/vi/${rec.video_url.split('v=')[1]?.split('&')[0]}/hqdefault.jpg` : rec.video_url?.includes('youtu.be/') ? `https://img.youtube.com/vi/${rec.video_url.split('youtu.be/')[1]?.split('?')[0]}/hqdefault.jpg` : null) ? (
                                        <img
                                            src={rec.thumbnail_url || (rec.video_url?.includes('youtube.com/watch') ? `https://img.youtube.com/vi/${rec.video_url.split('v=')[1]?.split('&')[0]}/hqdefault.jpg` : `https://img.youtube.com/vi/${rec.video_url.split('youtu.be/')[1]?.split('?')[0]}/hqdefault.jpg`)}
                                            alt={rec.title}
                                            className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-500"
                                        />
                                    ) : (
                                        <Video className="w-10 h-10 text-slate-600 group-hover/thumb:text-blue-400 transition" />
                                    )}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                                        <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg">
                                            <Play className="w-4 h-4 ml-0.5 fill-current" />
                                        </div>
                                    </div>
                                    <span className="absolute top-3 left-3 bg-[#0B192C]/80 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-md border border-white/10">
                                        Session {rec.session_number}
                                    </span>
                                    <span className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-blue-400" />
                                        <span>{rec.duration}</span>
                                    </span>
                                </div>

                                <div className="p-5 flex-1 flex flex-col justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block mb-1">
                                            {rec.course_name}
                                        </span>
                                        <h3
                                            onClick={() => setPreviewVideo(rec)}
                                            className="font-bold text-sm text-slate-900 line-clamp-2 leading-snug group-hover:text-blue-600 transition cursor-pointer"
                                        >
                                            {rec.title}
                                        </h3>
                                        <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed">
                                            {rec.description}
                                        </p>
                                    </div>

                                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewVideo(rec)}
                                            className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1.5 cursor-pointer bg-blue-50/80 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition"
                                        >
                                            <Play className="w-3 h-3 fill-current" />
                                            <span>Preview</span>
                                        </button>

                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={() => handleOpenVideoModal(rec)}
                                                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-blue-600 transition cursor-pointer"
                                                title="Edit"
                                            >
                                                <Edit3 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteVideo(rec.id)}
                                                className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                                                title="Delete"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {filteredRecordings.length === 0 && (
                        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                            No recorded videos found for this course. Click "Add Course Recording" to add the first session!
                        </div>
                    )}
                </div>
            )}

            {/* TAB 2: SUBSCRIBERS & PAYMENT APPROVALS */}
            {activeTab === 'REQUESTS' && (
                <div className="space-y-6">
                    {/* Summary KPI Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
                            <span className="text-[11px] font-semibold text-slate-500 block">Total Requests</span>
                            <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{requests.length}</span>
                        </div>
                        <div className="p-4 bg-amber-50/60 rounded-2xl border border-amber-200/80 shadow-xs">
                            <span className="text-[11px] font-semibold text-amber-700 block">Awaiting QR Code</span>
                            <span className="text-2xl font-extrabold text-amber-900 mt-1 block">{pendingQrCount}</span>
                        </div>
                        <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-200/80 shadow-xs">
                            <span className="text-[11px] font-semibold text-blue-700 block">Payment Verification</span>
                            <span className="text-2xl font-extrabold text-blue-900 mt-1 block">{pendingVerifyCount}</span>
                        </div>
                        <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 shadow-xs">
                            <span className="text-[11px] font-semibold text-emerald-700 block">Approved Subscriptions</span>
                            <span className="text-2xl font-extrabold text-emerald-900 mt-1 block">
                                {approvedCount} <span className="text-xs font-normal text-emerald-600">(₹{totalRevenue})</span>
                            </span>
                        </div>
                    </div>

                    {/* Filter Pills */}
                    <div className="flex items-center gap-2">
                        {['ALL', 'REQUESTED', 'QR_SENT', 'PAYMENT_SUBMITTED', 'APPROVED'].map((filter) => (
                            <button
                                key={filter}
                                onClick={() => setRequestFilter(filter)}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                    requestFilter === filter
                                        ? 'bg-[#0B192C] text-white shadow-xs'
                                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                {filter === 'ALL' && 'All Pipeline'}
                                {filter === 'REQUESTED' && `Pending QR (${pendingQrCount})`}
                                {filter === 'QR_SENT' && 'QR Dispatched'}
                                {filter === 'PAYMENT_SUBMITTED' && `Verify Payment (${pendingVerifyCount})`}
                                {filter === 'APPROVED' && `Approved (${approvedCount})`}
                            </button>
                        ))}
                    </div>

                    {/* Requests Table */}
                    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                        <th className="p-4">Student</th>
                                        <th className="p-4">Course</th>
                                        <th className="p-4">Fee</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4">UTR Reference</th>
                                        <th className="p-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs">
                                    {filteredRequests.map((req) => (
                                        <tr key={req.id} className="hover:bg-slate-50/60 transition">
                                            <td className="p-4">
                                                <span className="font-bold text-slate-900 block">{req.student_name}</span>
                                                <span className="text-[11px] text-slate-500">{req.student_email}</span>
                                            </td>
                                            <td className="p-4 text-slate-700 font-medium">
                                                {req.course_name || 'All Modules'}
                                            </td>
                                            <td className="p-4 font-bold text-slate-900">
                                                ₹{req.amount}
                                            </td>
                                            <td className="p-4">
                                                {req.status === 'REQUESTED' && (
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                                                        <span>⏳</span> Pending QR
                                                    </span>
                                                )}
                                                {req.status === 'QR_SENT' && (
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 inline-flex items-center gap-1">
                                                        <span>💳</span> QR Sent
                                                    </span>
                                                )}
                                                {req.status === 'PAYMENT_SUBMITTED' && (
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1 animate-pulse">
                                                        <span>💰</span> Verify UTR
                                                    </span>
                                                )}
                                                {req.status === 'APPROVED' && (
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                                        <span>✓</span> Approved
                                                    </span>
                                                )}
                                                {req.status === 'REJECTED' && (
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                                                        <span>✕</span> Rejected
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-4 font-mono text-[11px] text-slate-700">
                                                {req.payment_utr || '—'}
                                            </td>
                                            <td className="p-4 text-right">
                                                {req.status === 'REQUESTED' && (
                                                    <button
                                                        onClick={() => handleOpenSendQr(req)}
                                                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                        <QrCode className="w-3.5 h-3.5" />
                                                        <span>Send QR</span>
                                                    </button>
                                                )}
                                                {req.status === 'QR_SENT' && (
                                                    <button
                                                        onClick={() => handleOpenSendQr(req)}
                                                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                        <QrCode className="w-3.5 h-3.5" />
                                                        <span>Re-send QR</span>
                                                    </button>
                                                )}
                                                {req.status === 'PAYMENT_SUBMITTED' && (
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() => handleQuickApprove(req)}
                                                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200 transition inline-flex items-center gap-1 cursor-pointer"
                                                            title="One-click approve"
                                                        >
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                            <span>Quick Approve</span>
                                                        </button>
                                                        <button
                                                            onClick={() => handleOpenVerifyModal(req)}
                                                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                                                        >
                                                            <ShieldCheck className="w-3.5 h-3.5" />
                                                            <span>Review</span>
                                                        </button>
                                                    </div>
                                                )}
                                                {req.status === 'APPROVED' && (
                                                    <span className="text-[11px] text-emerald-700 font-medium">
                                                        Active ({req.approved_at ? new Date(req.approved_at).toLocaleDateString() : 'Active'})
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {filteredRequests.length === 0 && (
                            <div className="p-12 text-center text-slate-400 text-xs">
                                No subscription requests in this status view.
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* MODAL 1: ADD / EDIT VIDEO */}
            {videoModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-stretch justify-center p-0">
                    <div className="relative bg-white rounded-none w-full max-w-lg h-[100dvh] flex flex-col shadow-2xl border-x border-slate-200 overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
                            <div>
                                <h3 className="font-bold text-base text-slate-900">
                                    {editingRecording ? 'Edit Course Recording' : 'Add New Course Recording'}
                                </h3>
                                <p className="text-[11px] text-slate-500">Publish video lecture, recording link, and thumbnail</p>
                            </div>
                            <button onClick={() => setVideoModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form id="course-video-form" onSubmit={handleSaveVideo} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Course</label>
                                <select
                                    value={courseName}
                                    onChange={e => setCourseName(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                >
                                    {courses.map(c => (
                                        <option key={c.id} value={c.name}>{c.name}</option>
                                    ))}
                                    <option value="MERN Stack Web Development with AI">MERN Stack Web Development with AI</option>
                                    <option value="AI & Machine Learning Engineering">AI &amp; Machine Learning Engineering</option>
                                    <option value="UI & UX Design Masterclass">UI &amp; UX Design Masterclass</option>
                                    <option value="Data Analytics & Power BI">Data Analytics &amp; Power BI</option>
                                    <option value="Digital Marketing with AI Tools">Digital Marketing with AI Tools</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Session Number</label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        value={sessionNumber}
                                        onChange={e => setSessionNumber(e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                                    <input
                                        type="text"
                                        required
                                        value={duration}
                                        onChange={e => setDuration(e.target.value)}
                                        placeholder="e.g. 55 Mins"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Session Title</label>
                                <input
                                    type="text"
                                    required
                                    value={title}
                                    onChange={e => setTitle(e.target.value)}
                                    placeholder="e.g. Session 01: React 19 State Lifecycle & Hooks"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>

                            {/* Video Source (Link or Upload) */}
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-semibold text-slate-700">Video Link / Hosted Video (YouTube, Drive, MP4)</label>
                                    <label className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer">
                                        <Upload className="w-3 h-3" />
                                        <span>{uploadingVideoFile ? 'Uploading MP4...' : 'Upload Video (.mp4)'}</span>
                                        <input
                                            type="file"
                                            accept="video/mp4,video/webm,video/ogg,video/quicktime"
                                            onChange={handleVideoFileUpload}
                                            className="hidden"
                                        />
                                    </label>
                                </div>
                                <input
                                    type="url"
                                    required
                                    value={videoUrl}
                                    onChange={e => handleVideoUrlChange(e.target.value)}
                                    placeholder="https://www.youtube.com/watch?v=... or upload video"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs font-mono"
                                />
                            </div>

                            {/* Video Thumbnail (Upload or URL or Auto) */}
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="block text-xs font-semibold text-slate-700">Video Thumbnail Image (Optional)</label>
                                    <label className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer">
                                        <ImageIcon className="w-3.5 h-3.5" />
                                        <span>{uploadingThumbnail ? 'Uploading Image...' : 'Upload Image File'}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleThumbnailUpload}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                <div className="flex flex-col sm:flex-row items-start gap-3">
                                    {/* Thumbnail Preview Box */}
                                    <div className="w-32 h-20 rounded-xl bg-slate-900 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 relative group">
                                        {thumbnailUrl ? (
                                            <>
                                                <img
                                                    src={thumbnailUrl}
                                                    alt="Thumbnail Preview"
                                                    className="w-full h-full object-cover"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setThumbnailUrl('')}
                                                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10px] font-bold transition cursor-pointer"
                                                >
                                                    Remove
                                                </button>
                                            </>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center text-slate-600 p-2 text-center">
                                                <ImageIcon className="w-6 h-6 mb-1 text-slate-500" />
                                                <span className="text-[9px] text-slate-400">No Thumbnail</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Thumbnail URL Input */}
                                    <div className="flex-1 w-full space-y-1">
                                        <input
                                            type="url"
                                            value={thumbnailUrl}
                                            onChange={e => setThumbnailUrl(e.target.value)}
                                            placeholder="Paste thumbnail image URL or upload image"
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs font-mono"
                                        />
                                        <p className="text-[10px] text-slate-400">
                                            Tip: If YouTube link is pasted, high-res thumbnail is auto-suggested. You can also upload custom cover art (.jpg, .png, .webp).
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Topic Description / Notes</label>
                                <textarea
                                    rows="3"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    placeholder="Brief summary of concepts covered, architecture discussed, and assignments..."
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>
                        </form>

                        <div className="p-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setVideoModalOpen(false)}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="course-video-form"
                                disabled={submittingVideo}
                                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                            >
                                {submittingVideo ? 'Saving...' : 'Save Recording'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: SEND PAYMENT QR */}
            {qrModalOpen && selectedRequest && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-stretch justify-center p-0">
                    <div className="relative bg-white rounded-none w-full max-w-md h-[100dvh] flex flex-col shadow-2xl border-x border-slate-200 overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
                            <div>
                                <h3 className="font-bold text-base text-slate-900">Send Payment QR (₹500)</h3>
                                <p className="text-xs text-slate-500">Student: {selectedRequest.student_name} ({selectedRequest.student_email})</p>
                            </div>
                            <button onClick={() => setQrModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                            {/* QR Preview */}
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center text-center">
                                <QRCodeCanvas
                                    value="upi://pay?pa=zhahiinfotech@okaxis&pn=Zhahi%20Tech%20Training&am=500&cu=INR"
                                    size={150}
                                    level="H"
                                    includeMargin={true}
                                />
                                <span className="text-sm font-extrabold text-slate-900 mt-2 block">₹500.00</span>
                                <span className="text-[11px] text-slate-500 font-mono">UPI: zhahiinfotech@okaxis</span>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Custom QR Image URL <span className="text-slate-400 font-normal">(Optional, uses standard UPI QR by default)</span>
                                </label>
                                <input
                                    type="text"
                                    value={qrCustomUrl}
                                    onChange={e => setQrCustomUrl(e.target.value)}
                                    placeholder="https://... (or leave blank to use default)"
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs font-mono"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Instructions / Notes</label>
                                <textarea
                                    rows="2"
                                    value={qrNotes}
                                    onChange={e => setQrNotes(e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                />
                            </div>
                        </div>

                        <div className="p-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
                            <button
                                onClick={() => setQrModalOpen(false)}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmSendQr}
                                disabled={sendingQr}
                                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                            >
                                <QrCode className="w-3.5 h-3.5" />
                                <span>{sendingQr ? 'Sending...' : 'Send QR to Student'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 3: VERIFY PAYMENT & APPROVE */}
            {verifyModalOpen && verifyingRequest && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-stretch justify-center p-0">
                    <div className="relative bg-white rounded-none w-full max-w-lg h-[100dvh] flex flex-col shadow-2xl border-x border-slate-200 overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
                            <div>
                                <h3 className="font-bold text-base text-slate-900">Verify ₹500 Payment &amp; Approve Access</h3>
                                <p className="text-xs text-slate-500">{verifyingRequest.student_name} &bull; {verifyingRequest.course_name}</p>
                            </div>
                            <button onClick={() => setVerifyModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                                <div>
                                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Amount:</span>
                                    <span className="font-extrabold text-slate-900 text-sm">₹{verifyingRequest.amount}</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Submitted UTR Ref:</span>
                                    <span className="font-mono font-bold text-blue-700 text-sm select-all">
                                        {verifyingRequest.payment_utr || 'None provided'}
                                    </span>
                                </div>
                            </div>

                            {verifyingRequest.payment_screenshot && (
                                <div>
                                    <span className="block text-xs font-semibold text-slate-700 mb-1">Attached Payment Screenshot</span>
                                    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-100 max-h-60 flex items-center justify-center">
                                        <img
                                            src={verifyingRequest.payment_screenshot}
                                            alt="Proof Screenshot"
                                            className="w-full h-full object-contain"
                                        />
                                    </div>
                                    <a
                                        href={verifyingRequest.payment_screenshot}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[11px] text-blue-600 hover:text-blue-800 font-medium mt-1 inline-flex items-center gap-1"
                                    >
                                        <span>Open Full Image</span>
                                        <ExternalLink className="w-3 h-3" />
                                    </a>
                                </div>
                            )}

                            {!showRejectInput ? (
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Approval Notes / Remarks</label>
                                    <input
                                        type="text"
                                        value={adminRemarks}
                                        onChange={e => setAdminRemarks(e.target.value)}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 outline-none bg-slate-50/50 hover:bg-white focus:bg-white transition shadow-2xs"
                                    />
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-xs font-semibold text-rose-700 mb-1">Rejection Reason <span className="text-rose-500">*</span></label>
                                    <textarea
                                        rows="2"
                                        required
                                        value={rejectReason}
                                        onChange={e => setRejectReason(e.target.value)}
                                        placeholder="e.g. UTR reference not found in bank statement, amount mismatch..."
                                        className="w-full px-3.5 py-2 rounded-xl border border-rose-300 text-xs focus:ring-1 focus:ring-rose-500 outline-none bg-rose-50/50"
                                    />
                                </div>
                            )}
                        </div>

                        <div className="p-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between shrink-0">
                            {!showRejectInput ? (
                                <button
                                    type="button"
                                    onClick={() => setShowRejectInput(true)}
                                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                                >
                                    Reject Payment
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowRejectInput(false)}
                                    className="text-xs text-slate-500 hover:text-slate-700 font-medium cursor-pointer"
                                >
                                    Back to Approve
                                </button>
                            )}

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setVerifyModalOpen(false)}
                                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition cursor-pointer"
                                >
                                    Cancel
                                </button>

                                {!showRejectInput ? (
                                    <button
                                        type="button"
                                        onClick={handleApproveSubscription}
                                        disabled={processingApproval}
                                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                                    >
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        <span>{processingApproval ? 'Approving...' : 'Approve & Unlock Videos'}</span>
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleRejectSubscription}
                                        disabled={processingApproval}
                                        className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
                                    >
                                        {processingApproval ? 'Rejecting...' : 'Confirm Rejection'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 4: IN-PANEL VIDEO PREVIEW (No new tab) */}
            {previewVideo && (
                <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
                    <div className={`bg-[#0B192C] text-white rounded-3xl w-full overflow-hidden shadow-2xl border border-slate-800 flex flex-col transition-all duration-300 ${
                        isFullscreenPreview ? 'max-w-7xl h-[92vh]' : 'max-w-4xl'
                    }`}>
                        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
                            <div className="min-w-0 pr-4">
                                <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">
                                    {previewVideo.course_name} &bull; Session {previewVideo.session_number}
                                </span>
                                <h3 className="font-bold text-sm sm:text-base text-white mt-0.5 truncate">{previewVideo.title}</h3>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    onClick={() => setIsFullscreenPreview(!isFullscreenPreview)}
                                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                                    title={isFullscreenPreview ? 'Standard view' : 'Large view'}
                                >
                                    {isFullscreenPreview ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                                </button>
                                <button
                                    onClick={() => {
                                        setPreviewVideo(null);
                                        setIsFullscreenPreview(false);
                                    }}
                                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                                    title="Close preview"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className={`relative bg-black flex items-center justify-center ${
                            isFullscreenPreview ? 'flex-1' : 'aspect-video'
                        }`}>
                            {renderVideoPlayer(previewVideo.video_url, previewVideo.title)}
                        </div>

                        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                            <span className="text-white font-medium">Duration: {previewVideo.duration}</span>
                            <span className="text-[11px] font-mono text-blue-300 bg-blue-900/30 px-2.5 py-1 rounded-lg border border-blue-800/40">
                                HR Video Preview
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HRRecordings;
