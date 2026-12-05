import React, { useState, useEffect, useRef } from 'react';
import api from '../../../services/api';
import { QRCodeCanvas } from 'qrcode.react';
import {
    Video,
    Lock,
    Unlock,
    Play,
    CheckCircle2,
    Clock,
    Sparkles,
    ShieldCheck,
    CreditCard,
    Upload,
    RefreshCw,
    X,
    AlertCircle,
    Copy,
    Check,
    Maximize2,
    Minimize2,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

const StudentRecordings = () => {
    const [recordings, setRecordings] = useState([]);
    const [courses, setCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState('ALL');
    const [subStatus, setSubStatus] = useState('LOCKED'); // LOCKED, REQUESTED, QR_SENT, PAYMENT_SUBMITTED, APPROVED, REJECTED
    const [subRequest, setSubRequest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    // Modal & Player states
    const [activeVideo, setActiveVideo] = useState(null); // currently playing video
    const [payModalOpen, setPayModalOpen] = useState(false); // in-panel payment modal
    const [selectedVideoForPay, setSelectedVideoForPay] = useState(null);
    const [isFullscreenVideo, setIsFullscreenVideo] = useState(false);
    const playerRef = useRef(null);

    // Form inputs for submitting payment proof
    const [paymentUtr, setPaymentUtr] = useState('');
    const [paymentScreenshot, setPaymentScreenshot] = useState('');
    const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [statusMessage, setStatusMessage] = useState({ text: '', type: '' });

    const fetchStatusAndRecordings = async () => {
        try {
            const [statusRes, recsRes, coursesRes] = await Promise.all([
                api.get('/recordings/subscription-status'),
                api.get('/recordings/'),
                api.get('/recordings/courses')
            ]);
            setSubStatus(statusRes.data.status || 'LOCKED');
            setSubRequest(statusRes.data.request || null);
            setRecordings(recsRes.data || []);
            setCourses(coursesRes.data || []);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStatusAndRecordings();
    }, []);

    // Copy UPI ID helper
    const handleCopyUpi = (upiId = 'zhahiinfotech@okaxis') => {
        navigator.clipboard.writeText(upiId);
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2500);
    };

    // Open Pay Modal when student clicks locked video or subscribe button
    const handleOpenPayModal = (video = null) => {
        setSelectedVideoForPay(video);
        setPayModalOpen(true);
    };

    // Upload Payment Screenshot
    const handleScreenshotUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploadingScreenshot(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post('/admissions/upload-file', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setPaymentScreenshot(res.data.file_url);
        } catch {
            alert('Failed to upload payment screenshot. Please try again.');
        } finally {
            setUploadingScreenshot(false);
        }
    };

    // Submit Payment Proof directly from within the Student Panel
    const handleSubmitPayment = async (e) => {
        if (e) e.preventDefault();
        const trimmedUtr = paymentUtr.trim();
        if (!trimmedUtr) {
            alert('Please enter your 12-digit UPI Transaction / UTR number.');
            return;
        }

        setActionLoading(true);
        setStatusMessage({ text: '', type: '' });
        try {
            const res = await api.post('/recordings/submit-payment', {
                payment_utr: trimmedUtr,
                payment_screenshot: paymentScreenshot || null
            });
            setSubStatus(res.data.status || 'PAYMENT_SUBMITTED');
            setSubRequest(res.data.request || null);
            setStatusMessage({
                text: '₹500 payment proof submitted successfully! HR and Admin have been notified to verify and unlock your videos.',
                type: 'success'
            });
            // Keep pay modal open to show verification status
        } catch (err) {
            setStatusMessage({
                text: err.response?.data?.detail || 'Failed to submit payment details.',
                type: 'error'
            });
        } finally {
            setActionLoading(false);
        }
    };

    // Helper to render inline embedded player for YouTube, Google Drive, direct MP4, Vimeo, Loom
    const renderVideoPlayer = (url, title) => {
        if (!url) {
            return (
                <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                    <Video className="w-12 h-12 mb-3 text-slate-600" />
                    <p className="text-sm">Video stream is not available or locked.</p>
                </div>
            );
        }

        const trimmed = url.trim();

        // 1. Direct video files (.mp4, .webm, .ogg, .mov, or backend /uploads)
        const isDirectVideo = /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed) || trimmed.includes('/uploads/');
        if (isDirectVideo) {
            return (
                <video
                    key={trimmed}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black rounded-2xl"
                >
                    <source src={trimmed} type="video/mp4" />
                    Your browser does not support HTML5 video playback.
                </video>
            );
        }

        // 2. YouTube (supports watch?v=, youtu.be/, /embed/, /shorts/, /live/)
        if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
            let vidId = '';
            if (trimmed.includes('youtube.com/watch')) {
                vidId = trimmed.split('v=')[1]?.split('&')[0];
            } else if (trimmed.includes('youtu.be/')) {
                vidId = trimmed.split('youtu.be/')[1]?.split('?')[0];
            } else if (trimmed.includes('youtube.com/embed/')) {
                vidId = trimmed.split('youtube.com/embed/')[1]?.split('?')[0]?.split('&')[0];
            } else if (trimmed.includes('youtube.com/shorts/')) {
                vidId = trimmed.split('youtube.com/shorts/')[1]?.split('?')[0];
            } else if (trimmed.includes('youtube.com/live/')) {
                vidId = trimmed.split('youtube.com/live/')[1]?.split('?')[0];
            }
            if (vidId) {
                return (
                    <iframe
                        src={`https://www.youtube-nocookie.com/embed/${vidId}?autoplay=1&rel=0&modestbranding=1`}
                        title={title}
                        className="w-full h-full border-0 rounded-2xl"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                    />
                );
            }
        }

        // 3. Google Drive (/view -> /preview for inline embedding)
        if (trimmed.includes('drive.google.com')) {
            const fileIdMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
            if (fileIdMatch && fileIdMatch[1]) {
                return (
                    <iframe
                        src={`https://drive.google.com/file/d/${fileIdMatch[1]}/preview`}
                        title={title}
                        className="w-full h-full border-0 rounded-2xl"
                        allow="autoplay; encrypted-media"
                        allowFullScreen
                    />
                );
            }
        }

        // 4. Vimeo
        if (trimmed.includes('vimeo.com')) {
            const vimeoId = trimmed.split('vimeo.com/')[1]?.split('?')[0]?.split('/')[0];
            return (
                <iframe
                    src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1`}
                    title={title}
                    className="w-full h-full border-0 rounded-2xl"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                />
            );
        }

        // 5. Loom
        if (trimmed.includes('loom.com/share/')) {
            const loomId = trimmed.split('loom.com/share/')[1]?.split('?')[0];
            return (
                <iframe
                    src={`https://www.loom.com/embed/${loomId}?autoplay=1`}
                    title={title}
                    className="w-full h-full border-0 rounded-2xl"
                    allowFullScreen
                />
            );
        }

        // Generic fallback iframe
        return (
            <iframe
                src={trimmed}
                title={title}
                className="w-full h-full border-0 rounded-2xl"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
            />
        );
    };

    // Helper to get thumbnail URL with YouTube fallback
    const getThumbnail = (rec) => {
        if (rec.thumbnail_url) return rec.thumbnail_url;
        if (!rec.video_url) return null;
        if (rec.video_url.includes('youtube.com/watch')) {
            const vidId = rec.video_url.split('v=')[1]?.split('&')[0];
            if (vidId) return `https://img.youtube.com/vi/${vidId}/hqdefault.jpg`;
        }
        if (rec.video_url.includes('youtu.be/')) {
            const vidId = rec.video_url.split('youtu.be/')[1]?.split('?')[0];
            if (vidId) return `https://img.youtube.com/vi/${vidId}/hqdefault.jpg`;
        }
        return null;
    };

    // Helper to play a video smoothly and scroll to the in-page theater player
    const handlePlayVideo = (rec) => {
        setActiveVideo(rec);
        setTimeout(() => {
            if (playerRef.current) {
                playerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 80);
    };

    const handleNavigateSession = (direction) => {
        if (!activeVideo) return;
        const currentIndex = filteredRecordings.findIndex(r => r.id === activeVideo.id);
        if (currentIndex === -1) return;
        const targetIndex = currentIndex + direction;
        if (targetIndex >= 0 && targetIndex < filteredRecordings.length) {
            handlePlayVideo(filteredRecordings[targetIndex]);
        }
    };

    const isUnlocked = subStatus === 'APPROVED';

    const filteredRecordings = selectedCourse === 'ALL'
        ? recordings
        : recordings.filter(r => r.course_name === selectedCourse);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="flex flex-col items-center gap-2">
                    <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                    <p className="text-xs text-slate-500">Loading course recorded classes...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                        <Video className="w-6 h-6 text-blue-600" />
                        <span>Course Recorded Classes</span>
                        {isUnlocked ? (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                <Unlock className="w-3 h-3" />
                                <span>Unlocked (Lifetime Access)</span>
                            </span>
                        ) : subStatus === 'PAYMENT_SUBMITTED' ? (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1 animate-pulse">
                                <Clock className="w-3 h-3" />
                                <span>Verification Pending</span>
                            </span>
                        ) : (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                <span>Subscription: ₹500</span>
                            </span>
                        )}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        High-definition recorded classroom sessions, architecture lectures, and live code reviews organized course-wise. Watch directly inside this panel.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {!isUnlocked && (
                        <button
                            onClick={() => handleOpenPayModal()}
                            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition flex items-center gap-1.5 cursor-pointer"
                        >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{subStatus === 'PAYMENT_SUBMITTED' ? 'Check Payment Status' : 'Pay & Unlock (₹500)'}</span>
                        </button>
                    )}

                    <button
                        onClick={fetchStatusAndRecordings}
                        className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition flex items-center gap-1.5 text-xs font-medium w-fit cursor-pointer"
                        title="Refresh status"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Status Message Notification */}
            {statusMessage.text && (
                <div className={`p-4 rounded-2xl border text-xs font-medium flex items-center justify-between ${
                    statusMessage.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}>
                    <div className="flex items-center gap-2">
                        {statusMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                        <span>{statusMessage.text}</span>
                    </div>
                    <button onClick={() => setStatusMessage({ text: '', type: '' })} className="font-bold text-slate-400 hover:text-slate-600">✕</button>
                </div>
            )}

            {/* SUBSCRIPTION QUICK BANNER (When Locked or Pending) */}
            {!isUnlocked && (
                <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center sm:text-left">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[11px] font-semibold">
                            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                            <span>Instant In-Panel Unlock</span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-white">
                            {subStatus === 'PAYMENT_SUBMITTED'
                                ? 'Payment Verification In Progress'
                                : 'Unlock Full Recorded Classes Archive for ₹500'}
                        </h2>
                        <p className="text-xs text-blue-200/80 max-w-xl">
                            {subStatus === 'PAYMENT_SUBMITTED'
                                ? `Your UTR (${subRequest?.payment_utr || paymentUtr || 'Submitted'}) has been received. HR will verify and approve your access shortly.`
                                : 'Pay ₹500 via QR code directly in this portal to unlock lifetime access to all course recordings and stream them inline without opening new tabs.'}
                        </p>
                    </div>

                    <button
                        onClick={() => handleOpenPayModal()}
                        className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/40 transition flex items-center gap-2 shrink-0 cursor-pointer"
                    >
                        {subStatus === 'PAYMENT_SUBMITTED' ? (
                            <>
                                <Clock className="w-4 h-4" />
                                <span>View Status / Refresh</span>
                            </>
                        ) : (
                            <>
                                <CreditCard className="w-4 h-4" />
                                <span>Pay &amp; Unlock Archive (₹500)</span>
                            </>
                        )}
                    </button>
                </div>
            )}

            {/* Course Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <button
                    onClick={() => setSelectedCourse('ALL')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer ${
                        selectedCourse === 'ALL'
                            ? 'bg-[#0B192C] text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                >
                    All Courses ({recordings.length})
                </button>
                {courses.map(c => (
                    <button
                        key={c.id}
                        onClick={() => setSelectedCourse(c.name)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer ${
                            selectedCourse === c.name
                                ? 'bg-[#0B192C] text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        {c.name}
                    </button>
                ))}
            </div>

            {/* ───────────────────────────────────────────────────────────── */}
            {/* FEATURED IN-PANEL THEATER PLAYER (Plays directly inside page) */}
            {/* ───────────────────────────────────────────────────────────── */}
            {activeVideo && isUnlocked && (
                <div
                    ref={playerRef}
                    className="bg-[#0B192C] text-white rounded-3xl overflow-hidden shadow-2xl border border-slate-800 transition-all duration-300"
                >
                    {/* Player Top Bar */}
                    <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>Playing In-Panel &bull; Session {activeVideo.session_number}</span>
                                </span>
                                <span className="text-[11px] text-slate-400 font-medium">
                                    {activeVideo.course_name}
                                </span>
                            </div>
                            <h2 className="text-base sm:text-lg font-bold text-white truncate">
                                {activeVideo.title}
                            </h2>
                        </div>

                        {/* Player Controls */}
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                onClick={() => handleNavigateSession(-1)}
                                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Previous Session"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span className="hidden sm:inline">Prev</span>
                            </button>
                            <button
                                onClick={() => handleNavigateSession(1)}
                                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Next Session"
                            >
                                <span className="hidden sm:inline">Next</span>
                                <ChevronRight className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setIsFullscreenVideo(true)}
                                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                                title="Expand View"
                            >
                                <Maximize2 className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setActiveVideo(null)}
                                className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/30 hover:text-rose-200 text-white transition cursor-pointer"
                                title="Close player"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Video Player Frame */}
                    <div className="relative aspect-video w-full bg-black flex items-center justify-center">
                        {renderVideoPlayer(activeVideo.video_url, activeVideo.title)}
                    </div>

                    {/* Player Bottom Info */}
                    <div className="p-4 sm:p-5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                        <div className="space-y-1 max-w-3xl">
                            <div className="flex items-center gap-3">
                                <span className="text-white font-semibold flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-blue-400" />
                                    <span>Duration: {activeVideo.duration}</span>
                                </span>
                                <span className="text-emerald-400 text-[11px] font-medium flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Zhahi Verified Lecture</span>
                                </span>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed mt-1">
                                {activeVideo.description || 'No additional notes provided for this recording.'}
                            </p>
                        </div>

                        <span className="text-[11px] text-blue-300/80 font-mono bg-blue-900/30 px-3 py-1.5 rounded-xl border border-blue-800/40 shrink-0 flex items-center gap-1">
                            <Play className="w-3 h-3 fill-current" />
                            <span>Direct In-Panel Stream</span>
                        </span>
                    </div>
                </div>
            )}

            {/* Recorded Videos Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRecordings.map((rec) => (
                    <div
                        key={rec.id}
                        className={`bg-white rounded-2xl border overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between group ${
                            activeVideo?.id === rec.id
                                ? 'border-blue-600 ring-2 ring-blue-500/30'
                                : 'border-slate-200/90'
                        } ${!isUnlocked ? 'opacity-95' : ''}`}
                    >
                        {/* Video Thumbnail Area */}
                        <div
                            onClick={() => {
                                if (isUnlocked) {
                                    handlePlayVideo(rec);
                                } else {
                                    handleOpenPayModal(rec);
                                }
                            }}
                            className="relative aspect-video bg-slate-900 overflow-hidden flex items-center justify-center cursor-pointer"
                        >
                            {getThumbnail(rec) ? (
                                <img
                                    src={getThumbnail(rec)}
                                    alt={rec.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            ) : (
                                <div className="w-full h-full bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center">
                                    <Video className="w-12 h-12 text-slate-700" />
                                </div>
                            )}

                            {/* Overlay Badges */}
                            <span className="absolute top-3 left-3 bg-[#0B192C]/80 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-md border border-white/10">
                                Session {rec.session_number}
                            </span>
                            <span className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Clock className="w-3 h-3 text-blue-400" />
                                <span>{rec.duration}</span>
                            </span>

                            {/* Center Play or Lock Button */}
                            {isUnlocked ? (
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition group-hover:scale-110 ${
                                    activeVideo?.id === rec.id
                                        ? 'bg-emerald-600 text-white shadow-emerald-600/40 ring-4 ring-emerald-500/30'
                                        : 'bg-blue-600 group-hover:bg-blue-500 text-white shadow-blue-600/40'
                                }`}>
                                    <Play className="w-5 h-5 ml-0.5 fill-current" />
                                </div>
                            ) : (
                                <div className="w-12 h-12 rounded-full bg-slate-900/90 border border-amber-500/40 text-amber-400 flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                                    <Lock className="w-5 h-5" />
                                </div>
                            )}
                        </div>

                        {/* Card Content */}
                        <div className="p-5 flex-1 flex flex-col justify-between">
                            <div>
                                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block mb-1">
                                    {rec.course_name}
                                </span>
                                <h3
                                    onClick={() => {
                                        if (isUnlocked) handlePlayVideo(rec);
                                        else handleOpenPayModal(rec);
                                    }}
                                    className="font-bold text-sm text-slate-900 line-clamp-2 leading-snug group-hover:text-blue-600 transition cursor-pointer"
                                >
                                    {rec.title}
                                </h3>
                                <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed">
                                    {rec.description}
                                </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                                <span className="text-[11px] text-slate-400">
                                    {new Date(rec.created_at).toLocaleDateString()}
                                </span>

                                {isUnlocked ? (
                                    <button
                                        onClick={() => handlePlayVideo(rec)}
                                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer ${
                                            activeVideo?.id === rec.id
                                                ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                                                : 'bg-blue-600 hover:bg-blue-500 text-white'
                                        }`}
                                    >
                                        <Play className="w-3.5 h-3.5 fill-current" />
                                        <span>{activeVideo?.id === rec.id ? 'Playing Now' : 'Watch Now'}</span>
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => handleOpenPayModal(rec)}
                                        className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border border-slate-200"
                                    >
                                        <Lock className="w-3.5 h-3.5 text-amber-500" />
                                        <span>Unlock (₹500)</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredRecordings.length === 0 && (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                    No recorded classes found for the selected course.
                </div>
            )}

            {/* ───────────────────────────────────────────────────────────── */}
            {/* 1. IN-PANEL PAY & UNLOCK MODAL (No external redirect) */}
            {/* ───────────────────────────────────────────────────────────── */}
            {payModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-stretch justify-center p-0">
                    <div className="bg-white rounded-none w-full max-w-2xl overflow-hidden shadow-2xl border-x border-slate-200 h-[100dvh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
                        {/* Modal Header */}
                        <div className="shrink-0 p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                                    <CreditCard className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-extrabold text-base text-slate-900">
                                        Pay &amp; Unlock Recorded Classes
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Lifetime access to all lecture videos &bull; Stream directly inside student panel
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setPayModalOpen(false)}
                                className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto">

                        {/* If already submitted and waiting for verification */}
                        {subStatus === 'PAYMENT_SUBMITTED' ? (
                            <div className="p-8 text-center space-y-5">
                                <div className="w-16 h-16 rounded-3xl bg-blue-50 border-2 border-blue-200 text-blue-600 flex items-center justify-center text-3xl mx-auto animate-bounce">
                                    🔍
                                </div>
                                <div className="space-y-2">
                                    <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-3 py-1 rounded-full border border-blue-200">
                                        Payment Submitted &bull; Pending Verification
                                    </span>
                                    <h4 className="text-xl font-extrabold text-slate-900 pt-1">
                                        We are verifying your transaction
                                    </h4>
                                    <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                                        Your ₹500 payment submission is with our HR team. Once approved, all recorded sessions will automatically unlock without opening any new tab or window.
                                    </p>
                                </div>

                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 max-w-sm mx-auto text-left space-y-1.5 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Amount Paid:</span>
                                        <span className="font-bold text-slate-900">₹500.00</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">UTR / Ref:</span>
                                        <span className="font-mono font-bold text-blue-700">{subRequest?.payment_utr || paymentUtr || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Status:</span>
                                        <span className="font-bold text-amber-600">HR Verification in progress</span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-center gap-3 pt-2">
                                    <button
                                        onClick={async () => {
                                            await fetchStatusAndRecordings();
                                            if (subStatus === 'APPROVED') {
                                                setPayModalOpen(false);
                                            }
                                        }}
                                        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition flex items-center gap-2 cursor-pointer"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5" />
                                        <span>Check Approval Status</span>
                                    </button>
                                    <button
                                        onClick={() => setPayModalOpen(false)}
                                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        ) : isUnlocked ? (
                            <div className="p-8 text-center space-y-4">
                                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                                    <CheckCircle2 className="w-8 h-8" />
                                </div>
                                <h4 className="text-lg font-bold text-slate-900">Your Subscription is Active!</h4>
                                <p className="text-xs text-slate-600">
                                    You have full lifetime access. You can watch any session directly within this portal.
                                </p>
                                <button
                                    onClick={() => {
                                        setPayModalOpen(false);
                                        if (selectedVideoForPay) setActiveVideo(selectedVideoForPay);
                                    }}
                                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition cursor-pointer"
                                >
                                    Start Watching
                                </button>
                            </div>
                        ) : (
                            /* Active Pay & Submit Form */
                            <div className="p-6 sm:p-7 space-y-6">
                                {selectedVideoForPay && (
                                    <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-200 text-blue-900 text-xs flex items-center justify-between">
                                        <div>
                                            <span className="font-bold block">Selected Video: {selectedVideoForPay.title}</span>
                                            <span className="text-[11px] text-blue-700">{selectedVideoForPay.course_name} &bull; Session {selectedVideoForPay.session_number}</span>
                                        </div>
                                        <span className="text-xs font-extrabold bg-blue-600 text-white px-2.5 py-1 rounded-lg">₹500 Lifetime</span>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                                    {/* QR Code and UPI ID */}
                                    <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center text-center space-y-3">
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2.5 py-0.5 rounded-full">
                                            Official Zhahi UPI QR
                                        </span>

                                        <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center">
                                            {subRequest?.qr_code_url ? (
                                                <img
                                                    src={subRequest.qr_code_url}
                                                    alt="Payment QR"
                                                    className="w-40 h-40 object-contain rounded-xl"
                                                />
                                            ) : (
                                                <QRCodeCanvas
                                                    value="upi://pay?pa=zhahiinfotech@okaxis&pn=Zhahi%20Tech%20Training&am=500&cu=INR"
                                                    size={160}
                                                    level="H"
                                                    includeMargin={true}
                                                />
                                            )}
                                            <div className="mt-2 text-center">
                                                <span className="text-base font-extrabold text-slate-900 block">₹500.00</span>
                                                <span className="text-[10px] text-slate-500">Scan via GPay / PhonePe / Paytm</span>
                                            </div>
                                        </div>

                                        {/* Copy UPI Button */}
                                        <button
                                            type="button"
                                            onClick={() => handleCopyUpi('zhahiinfotech@okaxis')}
                                            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-white text-slate-700 text-[11px] font-mono font-medium transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                        >
                                            {copiedUpi ? (
                                                <>
                                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                    <span className="text-emerald-700 font-bold">Copied zhahiinfotech@okaxis</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                                                    <span>Copy UPI: zhahiinfotech@okaxis</span>
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    {/* Submit Form */}
                                    <form onSubmit={handleSubmitPayment} className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                UPI 12-Digit Transaction / UTR No. <span className="text-rose-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={paymentUtr}
                                                onChange={e => setPaymentUtr(e.target.value)}
                                                placeholder="e.g. 423187291048"
                                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-blue-600 outline-none bg-white font-mono"
                                            />
                                            <p className="text-[10px] text-slate-400 mt-1">Available in your UPI app receipt after payment</p>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                                Payment Screenshot / Receipt <span className="text-slate-400 font-normal">(Optional)</span>
                                            </label>
                                            <div className="flex items-center gap-3">
                                                <label className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition cursor-pointer flex items-center gap-1.5">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>{uploadingScreenshot ? 'Uploading...' : 'Upload Image'}</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleScreenshotUpload}
                                                        className="hidden"
                                                    />
                                                </label>
                                                {paymentScreenshot && (
                                                    <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                        Attached
                                                    </span>
                                                )}
                                            </div>
                                            {paymentScreenshot && (
                                                <img src={paymentScreenshot} alt="Proof Preview" className="mt-2 h-16 w-auto rounded-lg border border-slate-200 object-cover" />
                                            )}
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={actionLoading || uploadingScreenshot}
                                            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            <span>{actionLoading ? 'Submitting Payment Proof...' : 'Submit ₹500 Payment & Unlock'}</span>
                                        </button>
                                        <p className="text-[10px] text-center text-slate-400">
                                            Admin &amp; HR will instantly receive notification to verify and unlock access.
                                        </p>
                                    </form>
                                </div>
                            </div>
                        )}
                        </div>
                    </div>
                </div>
            )}

            {/* ───────────────────────────────────────────────────────────── */}
            {/* 2. IN-PANEL EXPANDED / THEATER MODAL (When fullscreen is toggled) */}
            {/* ───────────────────────────────────────────────────────────── */}
            {activeVideo && isFullscreenVideo && (
                <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
                    <div className={`bg-[#0B192C] text-white rounded-3xl w-full overflow-hidden shadow-2xl border border-slate-800 flex flex-col transition-all duration-300 ${
                        isFullscreenVideo ? 'max-w-7xl h-[92vh]' : 'max-w-4xl'
                    }`}>
                        {/* Modal Header */}
                        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
                            <div className="min-w-0 pr-4">
                                <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">
                                    {activeVideo.course_name} &bull; Session {activeVideo.session_number}
                                </span>
                                <h3 className="font-bold text-sm sm:text-base text-white mt-0.5 truncate">{activeVideo.title}</h3>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    onClick={() => setIsFullscreenVideo(!isFullscreenVideo)}
                                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                                    title={isFullscreenVideo ? 'Standard view' : 'Theater / Large view'}
                                >
                                    {isFullscreenVideo ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                                </button>
                                <button
                                    onClick={() => {
                                        setActiveVideo(null);
                                        setIsFullscreenVideo(false);
                                    }}
                                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                                    title="Close player"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Player Frame (Supports YouTube, Google Drive /preview, direct MP4, Vimeo, Loom) */}
                        <div className={`relative bg-black flex items-center justify-center ${
                            isFullscreenVideo ? 'flex-1' : 'aspect-video'
                        }`}>
                            {renderVideoPlayer(activeVideo.video_url, activeVideo.title)}
                        </div>

                        {/* Modal Footer / Video Description */}
                        <div className="p-4 sm:p-5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                            <div className="space-y-1 max-w-2xl">
                                <div className="flex items-center gap-3">
                                    <span className="text-white font-semibold flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-blue-400" />
                                        <span>Duration: {activeVideo.duration}</span>
                                    </span>
                                    <span className="text-emerald-400 text-[11px] font-medium flex items-center gap-1">
                                        <CheckCircle2 className="w-3 h-3" />
                                        <span>Official Course Archive</span>
                                    </span>
                                </div>
                                <p className="line-clamp-2 text-[11px] text-slate-400 leading-relaxed">
                                    {activeVideo.description || 'No additional notes provided for this recording.'}
                                </p>
                            </div>

                            <span className="text-[11px] text-blue-300/70 font-mono bg-blue-900/30 px-3 py-1 rounded-lg border border-blue-800/40 shrink-0">
                                In-Panel Stream
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentRecordings;
