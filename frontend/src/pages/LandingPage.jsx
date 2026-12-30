import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from 'motion/react';
import Reveal from '../components/Reveal';
import { AmbientDustCanvas, CursorSpotlightGlow, ParallaxTiltCard } from '../components/InstitutionalHeroMotion';
import { FormField, Input, Select, Textarea, FormButton, FormModal } from '../components/FormUI';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
    GraduationCap,
    Laptop,
    Award,
    Users,
    CheckCircle2,
    ArrowRight,
    ArrowLeft,
    Phone,
    Mail,
    MapPin,
    Calendar,
    Clock,
    Sparkles,
    ShieldCheck,
    ChevronRight,
    Star,
    Briefcase,
    Code2,
    Layers,
    Search,
    Building2,
    ExternalLink,
    HelpCircle,
    BookOpen,
    Send,
    X,
    FileText,
    TrendingUp,
    MonitorCheck,
    Cpu,
    Palette,
    BarChart3,
    LogIn,
    User,
    Copy,
    Check,
    Upload,
    Menu
} from 'lucide-react';

const NAV_ITEMS = [
    { label: 'Programs', href: '#programs', icon: BookOpen },
    { label: 'Internships', href: '#internships', icon: Laptop },
    { label: 'Placements', href: '#placements', icon: Briefcase },
    { label: 'Campus Life', href: '#campus', icon: Building2 },
    { label: 'Contact', href: '#contact', icon: Phone }
];

const HERO_EASE = [0.16, 1, 0.3, 1];

const COURSES = [
    {
        id: 'mern-ai',
        title: 'MERN Stack Web Development with AI',
        category: 'Full Stack',
        icon: Code2,
        duration: '4 Months',
        mode: 'Classroom & Online',
        badge: 'Trending #1',
        description: 'Master building full-stack dynamic web applications with React.js, Node.js, Express, and MongoDB integrated with modern generative AI capabilities.',
        highlights: ['React 19 & Tailwind CSS', 'Node & Express REST APIs', 'MongoDB Atlas & Aggregations', 'AI Copilot Integration & Cloud Deployment'],
        type: 'STUDENT',
        image: 'https://zhahi.in/wp-content/uploads/2024/03/Development-bro.png'
    },
    {
        id: 'ai-ml',
        title: 'AI & Machine Learning Engineering',
        category: 'AI & Data',
        icon: Cpu,
        duration: '4 Months',
        mode: 'Classroom & Online',
        badge: 'High Demand',
        description: 'Master practical machine learning algorithms, deep neural networks, and Python data pipelines to build production-grade intelligent systems.',
        highlights: ['Python & Scikit-Learn', 'TensorFlow & PyTorch', 'Data Preprocessing Pipelines', 'Real-world Model Deployment & APIs'],
        type: 'STUDENT',
        image: 'https://zhahi.in/wp-content/uploads/2024/03/Programming-amico.png'
    },
    {
        id: 'ui-ux',
        title: 'UI & UX Design Masterclass',
        category: 'Design',
        icon: Palette,
        duration: '2.5 Months',
        mode: 'Classroom & Online',
        badge: 'Creative Tech',
        description: 'Design intuitive, human-centered digital experiences using Figma, interactive wireframing, usability heuristics, and scalable design systems.',
        highlights: ['Figma & FigJam Pro', 'User Journey Mapping', 'High-Fidelity Prototyping', 'Design Systems & Usability Audits'],
        type: 'STUDENT',
        image: 'https://zhahi.in/wp-content/uploads/2024/03/App-development-rafiki-1.png'
    },
    {
        id: 'data-analytics',
        title: 'Data Analytics & Power BI',
        category: 'AI & Data',
        icon: BarChart3,
        duration: '3 Months',
        mode: 'Classroom & Online',
        badge: 'Job Ready',
        description: 'Extract, clean, model, and visualize enterprise datasets using advanced SQL queries, Excel analytics, and interactive Microsoft Power BI dashboards.',
        highlights: ['Complex SQL & Data Modeling', 'Interactive Power BI Dashboards', 'Executive Business Storytelling', 'End-to-End Analytics Case Studies'],
        type: 'STUDENT',
        image: 'https://zhahi.in/wp-content/uploads/2024/03/At-the-office-amico.png'
    },
    {
        id: 'digital-marketing-ai',
        title: 'Digital Marketing with AI Tools',
        category: 'Marketing',
        icon: TrendingUp,
        duration: '3 Months',
        mode: 'Classroom & Online',
        badge: 'Growth Track',
        description: 'Accelerate digital customer acquisition using AI-augmented SEO strategies, Google Search & Display Ads, Meta Campaigns, and marketing analytics.',
        highlights: ['Search Engine Optimization (SEO)', 'Meta Ads & Google Performance Max', 'AI Content Workflow Automation', 'Conversion Rate Optimization (CRO)'],
        type: 'STUDENT',
        image: 'https://zhahi.in/wp-content/uploads/2024/03/promotion.png'
    },
    {
        id: 'software-testing',
        title: 'Software Testing & Automation QA',
        category: 'Full Stack',
        icon: MonitorCheck,
        duration: '3 Months',
        mode: 'Classroom & Online',
        badge: 'Placement Focus',
        description: 'Ensure bug-free, high-performance software with rigorous manual test design, Selenium WebDriver automation suites, and Postman API testing.',
        highlights: ['Manual Testing & Agile Sprints', 'Selenium with Java/Python', 'Postman API Automation', 'Jira Defect Lifecycle Management'],
        type: 'STUDENT',
        image: 'https://zhahi.in/wp-content/uploads/2024/03/project-management_1087902.png'
    }
];

const INTERNSHIPS = [
    {
        id: 'intern-web',
        title: 'Full-Stack Web Engineering Lab',
        domain: 'Frontend & Backend Development',
        duration: '3 Months',
        stipend: 'Performance-based',
        tasks: 'Sprint task boards, Git PR reviews, REST APIs, production deployments',
        description: 'Work alongside senior software engineers building real-world SaaS applications, ERP systems, and client software products.',
        badge: 'Live Projects'
    },
    {
        id: 'intern-uiux',
        title: 'Product Design & UX Lab',
        domain: 'UI/UX & Design Systems',
        duration: '3 Months',
        stipend: 'Performance-based',
        tasks: 'Figma components, wireframing, UX user testing, developer handoff',
        description: 'Collaborate on user flows and UI prototypes for consumer web and mobile platforms with real user feedback loops.',
        badge: 'Portfolio Ready'
    },
    {
        id: 'intern-ai',
        title: 'AI & Data Engineering Track',
        domain: 'Machine Learning & Python Analytics',
        duration: '3 Months',
        stipend: 'Performance-based',
        tasks: 'Model fine-tuning, automated scrapers, data pipelines, analytics APIs',
        description: 'Build production data pipelines and integrate predictive models into live software architectures.',
        badge: 'R&D Labs'
    }
];

const TESTIMONIALS = [
    {
        name: 'Tharani',
        role: 'Full Stack Developer',
        company: 'Placed at Leading IT Services',
        text: 'Zhahi Tech Training transformed my technical skills from theoretical knowledge to building real production apps. The 1:1 mentorship and mock interviews directly helped me clear my developer rounds.',
        rating: 5
    },
    {
        name: 'Gowtham',
        role: 'AI & Python Engineer',
        company: 'Placed at Product Tech Firm',
        text: 'The curriculum is truly modern and practical. Working on live projects during the training gave me the exact hands-on experience that tech interviewers look for.',
        rating: 5
    },
    {
        name: 'Monitha',
        role: 'UI/UX Product Designer',
        company: 'Placed at Digital Agency',
        text: 'The UI/UX course and internship allowed me to graduate with a rock-solid Figma portfolio. The team at Zhahi guided me through real product briefs that impressed recruiters.',
        rating: 5
    }
];

const PARTNER_LOGOS = [
    { name: 'TCS', tag: 'Enterprise IT', accent: 'from-blue-600 to-indigo-700' },
    { name: 'Kyle Tech', tag: 'Software Solutions', accent: 'from-emerald-600 to-teal-700' },
    { name: 'InkyAnklite', tag: 'Digital & Product', accent: 'from-violet-600 to-purple-700' }
];

const LandingPage = () => {
    const { user } = useAuth();
    const heroRef = useRef(null);
    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [modalOpen, setModalOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    const [submissionSuccess, setSubmissionSuccess] = useState(false);
    const [submittedData, setSubmittedData] = useState(null);
    const [copiedRef, setCopiedRef] = useState(false);

    useEffect(() => {
        const onScroll = () => setIsScrolled(window.scrollY > 16);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        if (!mobileMenuOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [mobileMenuOpen]);

    const getPortalConfig = () => {
        if (!user) return null;
        const roleName = user.role?.name;
        if (roleName === 'Student') {
            return { to: '/student/dashboard', label: 'Student Portal', icon: GraduationCap, variant: 'navy' };
        }
        if (roleName === 'Intern') {
            return { to: '/intern/dashboard', label: 'Intern Portal', icon: Laptop, variant: 'emerald' };
        }
        if (roleName === 'HR') {
            return { to: '/hr/placements', label: 'HR Portal', icon: Briefcase, variant: 'navy' };
        }
        return { to: '/dashboard', label: 'Admin Console', icon: Building2, variant: 'slate' };
    };

    const portalConfig = getPortalConfig();

    const handleCopyRef = (text) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedRef(true);
        setTimeout(() => setCopiedRef(false), 2000);
    };

    // Form state
    const [trackSelected, setTrackSelected] = useState(false);
    const [pendingTrack, setPendingTrack] = useState('');
    const [applicantType, setApplicantType] = useState('STUDENT');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [program, setProgram] = useState('MERN Stack Web Development with AI');
    const [college, setCollege] = useState('');
    const [degree, setDegree] = useState('');
    const [prefMode, setPrefMode] = useState('Offline Classroom');
    const [prefTiming, setPrefTiming] = useState('Morning (9:30 AM - 1:00 PM)');

    // Additional Internship form state (matching Google Form)
    const [dob, setDob] = useState('');
    const [department, setDepartment] = useState('');
    const [experience, setExperience] = useState('');
    const [address, setAddress] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endMonth, setEndMonth] = useState('');
    const [aadhaarCardUrl, setAadhaarCardUrl] = useState('');
    const [aadhaarFileName, setAadhaarFileName] = useState('');
    const [studentIdProofUrl, setStudentIdProofUrl] = useState('');
    const [studentIdFileName, setStudentIdFileName] = useState('');
    const [passportPhotoUrl, setPassportPhotoUrl] = useState('');
    const [passportPhotoFileName, setPassportPhotoFileName] = useState('');
    const [uploadingDoc, setUploadingDoc] = useState('');

    const handleInternFileUpload = async (e, urlSetter, nameSetter, key) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) {
            setFormError('File size must be 10 MB or less.');
            return;
        }
        setFormError('');
        setUploadingDoc(key);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await api.post('/admissions/upload-file', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            urlSetter(res.data.file_url);
            nameSetter(file.name);
        } catch (err) {
            setFormError(err.response?.data?.detail || `Failed to upload ${file.name}. Please try again.`);
        } finally {
            setUploadingDoc('');
        }
    };

    const applyTrackDefaults = (type, customProg = null) => {
        setApplicantType(type);
        if (type === 'COUNSELING') {
            setProgram('Free Career Counseling');
            setCollege('');
            setDegree('');
            setPrefMode('');
            setPrefTiming('');
        } else if (type === 'INTERN') {
            setProgram(customProg || INTERNSHIPS[0].title);
            setPrefMode('Offline Lab (Theni Campus)');
            setPrefTiming('Full-Time (9:30 AM - 5:30 PM)');
        } else {
            setProgram(customProg || COURSES[0].title);
            setPrefMode('Offline Classroom');
            setPrefTiming('Morning (9:30 AM - 1:00 PM)');
        }
    };

    const handleOpenEnquiry = (defaultProg = null, type = 'STUDENT') => {
        setSubmissionSuccess(false);
        setFormError('');
        if (defaultProg) {
            setPendingTrack(type);
            applyTrackDefaults(type, defaultProg);
            setTrackSelected(true);
        } else {
            setPendingTrack('');
            setTrackSelected(false);
        }
        setModalOpen(true);
    };

    const handleTrackSubmit = (e) => {
        e.preventDefault();
        if (!pendingTrack) return;
        setFormError('');
        applyTrackDefaults(pendingTrack);
        setTrackSelected(true);
    };

    const handleEnquirySubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setFormError('');

        if (applicantType === 'COUNSELING' || applicantType === 'INTERN') {
            const cleanedName = fullName.trim();
            const digitsOnly = phone.replace(/\D/g, '');
            if (cleanedName.length < 2) {
                setFormError('Please enter your full name (at least 2 characters).');
                return;
            }
            if (digitsOnly.length < 7 || digitsOnly.length > 15) {
                setFormError('Please enter a valid phone number (7 to 15 digits).');
                return;
            }
        }

        if (applicantType === 'INTERN') {
            if (!dob) {
                setFormError('Please select your Date of Birth.');
                return;
            }
            if (!degree) {
                setFormError('Please select your Educational Qualification.');
                return;
            }
            if (!aadhaarCardUrl) {
                setFormError('Please upload your Aadhaar Document.');
                return;
            }
            if (!studentIdProofUrl) {
                setFormError('Please upload your College ID Proof.');
                return;
            }
        }

        setSubmitting(true);
        try {
            if (applicantType === 'COUNSELING') {
                const res = await api.post('/counseling/enquire', {
                    full_name: fullName.trim(),
                    email: email.trim(),
                    phone: phone.trim(),
                });
                setSubmittedData(res.data);
                setSubmissionSuccess(true);
            } else {
                const payload = {
                    applicant_type: applicantType,
                    full_name: fullName.trim(),
                    email: email.trim(),
                    phone: phone.trim(),
                    course_or_program: program.trim(),
                    college_or_company: college.trim() || null,
                    degree_qualification: degree || null,
                    preferred_mode: prefMode,
                    preferred_timing: prefTiming,
                };

                if (applicantType === 'INTERN') {
                    payload.dob = dob;
                    payload.department = department.trim() || null;
                    payload.experience = experience.trim();
                    payload.address = address.trim();
                    payload.start_date = startDate;
                    payload.end_month = endMonth.trim();
                    payload.aadhaar_card_url = aadhaarCardUrl;
                    payload.student_id_proof_url = studentIdProofUrl;
                    payload.passport_photo_url = passportPhotoUrl || null;
                }

                const res = await api.post('/admissions/enquire', payload);
                setSubmittedData(res.data);
                setSubmissionSuccess(true);
            }
        } catch (err) {
            const detail = err.response?.data?.detail;
            let msg = 'Failed to submit request. Please try again.';
            if (typeof detail === 'string') {
                msg = detail;
            } else if (Array.isArray(detail) && detail[0]?.msg) {
                msg = detail[0].msg;
            }
            setFormError(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const filteredCourses = selectedCategory === 'ALL'
        ? COURSES
        : COURSES.filter(c => c.category === selectedCategory);



    return (
        <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans selection:bg-[#0B1F3A] selection:text-amber-200">
            {/* Institutional Top Utility Bar */}
            <div className="bg-[#050E1D] border-b border-slate-800/80 text-slate-300 text-[11px]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-300 truncate">
                            <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                            <span>Bungalowmedu, Theni, Tamil Nadu</span>
                        </span>
                        <span className="hidden sm:inline text-slate-700">|</span>
                        <a
                            href="tel:+918122811818"
                            className="inline-flex items-center gap-1.5 text-slate-200 hover:text-amber-300 transition-colors no-underline font-medium"
                        >
                            <Phone className="w-3 h-3 text-amber-400 shrink-0" />
                            <span>Admissions: +91 81228 11818</span>
                        </a>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                        <span className="hidden md:inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                            <motion.span
                                animate={{ opacity: [1, 0.35, 1] }}
                                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                                className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                            />
                            <span>2026 Cohort Admissions Open</span>
                        </span>
                        <a
                            href="#contact"
                            className="hidden sm:inline text-slate-300 hover:text-white transition-colors no-underline"
                        >
                            Campus Visit
                        </a>
                        <Link
                            to="/login"
                            className="text-amber-300 hover:text-amber-200 font-semibold transition-colors no-underline"
                        >
                            {user ? 'Switch Portal' : 'Student & Staff Portal'}
                        </Link>
                    </div>
                </div>
            </div>

            {/* Main Institutional Navigation Header */}
            <header
                className={`sticky top-0 z-40 transition-all duration-200 border-b ${
                    isScrolled
                        ? 'bg-[#08162B]/98 backdrop-blur-md border-slate-800 shadow-[0_8px_30px_rgba(5,14,29,0.35)]'
                        : 'bg-[#08162B] border-slate-800/90'
                }`}
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
                    {/* Brand Lockup */}
                    <Link to="/" className="flex items-center gap-3.5 no-underline group shrink-0">
                        <div className="bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80 shadow-xs flex items-center justify-center">
                            <img
                                src="/zhahi-logo.png"
                                onError={(e) => { e.currentTarget.src = 'https://zhahi.in/wp-content/uploads/2024/03/ZHAHI-final-LOGO-1.png'; }}
                                alt="Zhahi Tech Training"
                                className="h-7 sm:h-8 w-auto object-contain"
                            />
                        </div>
                        <div className="hidden sm:block border-l border-slate-700/80 pl-3.5">
                            <span
                                className="text-white font-bold text-[15px] tracking-tight leading-none block group-hover:text-amber-200 transition-colors"
                                style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
                            >
                                Zhahi Tech Training
                            </span>
                            <span className="text-slate-400 text-[11px] font-medium tracking-wide mt-1 block">
                                School of Software &amp; Career Engineering
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Navigation Links */}
                    <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
                        {NAV_ITEMS.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                className="relative px-3.5 py-2 text-[13px] font-medium text-slate-200 hover:text-white transition-colors rounded-md hover:bg-white/5 no-underline group"
                            >
                                <span>{item.label}</span>
                                <span className="absolute inset-x-3.5 bottom-1 h-[2px] bg-amber-400 scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                            </a>
                        ))}
                    </nav>

                    {/* Desktop Actions & Mobile Menu Toggle */}
                    <div className="flex items-center gap-2.5">
                        {portalConfig && (
                            <Link
                                to={portalConfig.to}
                                className={`hidden sm:inline-flex px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors items-center gap-1.5 no-underline ${
                                    portalConfig.variant === 'emerald'
                                        ? 'bg-emerald-700/90 hover:bg-emerald-600 text-white border-emerald-500/40'
                                        : portalConfig.variant === 'navy'
                                        ? 'bg-[#163661] hover:bg-[#1E477E] text-white border-[#2A548E]'
                                        : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                                }`}
                            >
                                <portalConfig.icon className="w-3.5 h-3.5 text-amber-300" />
                                <span>{portalConfig.label}</span>
                            </Link>
                        )}

                        <Link
                            to="/login"
                            title={user ? `Signed in as ${user.name || user.email || 'User'}` : 'Sign In to Campus Portal'}
                            aria-label="Portal Login"
                            className="hidden md:inline-flex px-3.5 py-2 rounded-lg text-slate-200 bg-slate-800/80 hover:bg-slate-700/90 hover:text-white border border-slate-700 transition-colors text-xs font-semibold items-center gap-1.5 no-underline"
                        >
                            <LogIn className="w-3.5 h-3.5 text-amber-300" />
                            <span>Portal Login</span>
                        </Link>

                        <motion.button
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleOpenEnquiry()}
                            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#071426] text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            <GraduationCap className="w-3.5 h-3.5" />
                            <span>Enquire Now</span>
                        </motion.button>

                        {/* Responsive Sidebar Toggle Button */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-label="Open navigation menu"
                            aria-expanded={mobileMenuOpen}
                            aria-controls="mobile-navigation-drawer"
                            className="lg:hidden p-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Motion Scroll Progress Hairline */}
                <motion.div
                    aria-hidden="true"
                    className="h-[2px] bg-gradient-to-r from-amber-500 via-amber-300 to-sky-400 origin-left"
                    style={{ scaleX }}
                />
            </header>

            {/* Responsive Mobile & Tablet Sidebar Drawer (Animated with Motion) */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
                            onClick={() => setMobileMenuOpen(false)}
                        />

                        {/* Slide-Over Sidebar Panel */}
                        <motion.aside
                            id="mobile-navigation-drawer"
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                            className="fixed inset-y-0 right-0 w-[86vw] max-w-[340px] bg-[#08162B] border-l border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto"
                        >
                            <div>
                                {/* Drawer Header */}
                                <div className="px-5 h-[72px] border-b border-slate-800 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="bg-white px-2 py-1 rounded-md">
                                            <img
                                                src="/zhahi-logo.png"
                                                onError={(e) => { e.currentTarget.src = 'https://zhahi.in/wp-content/uploads/2024/03/ZHAHI-final-LOGO-1.png'; }}
                                                alt="Zhahi Tech Training"
                                                className="h-6 w-auto object-contain"
                                            />
                                        </div>
                                        <div>
                                            <span className="text-white font-bold text-sm block leading-tight">Zhahi Tech Training</span>
                                            <span className="text-[10px] text-amber-400 font-medium uppercase tracking-wider">Theni Campus</span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setMobileMenuOpen(false)}
                                        aria-label="Close navigation menu"
                                        className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                {/* Primary Section Links */}
                                <div className="px-4 py-5 space-y-1">
                                    <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                                        Academic Navigation
                                    </p>
                                    {NAV_ITEMS.map((item, idx) => (
                                        <motion.a
                                            key={item.href}
                                            href={item.href}
                                            initial={{ opacity: 0, x: 18 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.05 + idx * 0.04, duration: 0.25, ease: HERO_EASE }}
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="flex items-center justify-between px-3 py-3 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/5 transition-colors no-underline"
                                        >
                                            <span className="flex items-center gap-3">
                                                <item.icon className="w-4 h-4 text-amber-400" />
                                                <span>{item.label}</span>
                                            </span>
                                            <ChevronRight className="w-4 h-4 text-slate-500" />
                                        </motion.a>
                                    ))}
                                </div>

                                {/* Portals Section */}
                                <div className="px-4 py-4 border-t border-slate-800/80 space-y-2">
                                    <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                                        Campus Portals
                                    </p>
                                    {portalConfig && (
                                        <Link
                                            to={portalConfig.to}
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#163661] text-white text-xs font-semibold border border-[#2A548E] no-underline"
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <portalConfig.icon className="w-4 h-4 text-amber-300" />
                                                <span>{portalConfig.label}</span>
                                            </span>
                                            <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
                                        </Link>
                                    )}
                                    <Link
                                        to="/login"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-700 no-underline"
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <LogIn className="w-4 h-4 text-amber-300" />
                                            <span>{user ? 'Switch Account / Portal Login' : 'Portal Login'}</span>
                                        </span>
                                        <ChevronRight className="w-4 h-4 text-slate-500" />
                                    </Link>
                                </div>
                            </div>

                            {/* Sidebar Footer: Admissions Desk & CTA */}
                            <div className="p-4 border-t border-slate-800 bg-[#050E1D] space-y-3">
                                <div className="space-y-1.5 text-xs text-slate-300">
                                    <a
                                        href="tel:+918122811818"
                                        className="flex items-center gap-2 text-slate-200 hover:text-amber-300 no-underline font-medium"
                                    >
                                        <Phone className="w-3.5 h-3.5 text-amber-400" />
                                        <span>+91 81228 11818</span>
                                    </a>
                                    <p className="flex items-center gap-2 text-slate-400">
                                        <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                        <span>Bungalowmedu, Theni, Tamil Nadu</span>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        handleOpenEnquiry();
                                    }}
                                    className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#071426] text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <GraduationCap className="w-4 h-4" />
                                    <span>Book Free Counseling</span>
                                </button>
                            </div>
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>

            {/* HERO SECTION: Institutional Editorial Architecture + Cursor Motion & Flying Dust */}
            <section
                ref={heroRef}
                className="relative overflow-hidden text-white pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24 border-b border-slate-800 bg-[#071426] bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: "url('/hero-bg.jpg')" }}
            >
                {/* Architectural Navy Overlay */}
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            'linear-gradient(100deg, rgba(6, 17, 34, 0.95) 0%, rgba(8, 22, 43, 0.88) 55%, rgba(8, 22, 43, 0.76) 100%)',
                    }}
                />
                {/* Subtle Structural Grid Accent */}
                <div
                    className="absolute inset-0 pointer-events-none opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                        backgroundSize: '64px 64px',
                    }}
                />

                {/* Motion Cursor-Tracking Spotlight Glow */}
                <CursorSpotlightGlow containerRef={heroRef} />

                {/* Interactive Flying Dust & Cursor-Reactive Particle Layer */}
                <AmbientDustCanvas containerRef={heroRef} particleCount={60} />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                        {/* Left Column: Editorial Headline & Institutional Value */}
                        <div className="lg:col-span-7 space-y-6 text-left">
                            <motion.div
                                initial={{ opacity: 0, y: -12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.55, ease: HERO_EASE }}
                            >
                                <div className="inline-flex items-center gap-3 border-l-2 border-amber-400 pl-3.5 py-0.5">
                                    <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-amber-300">
                                        Premier Technology Training Institute &bull; Theni
                                    </span>
                                </div>
                            </motion.div>

                            <motion.h1
                                initial={{ opacity: 0, y: 18 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.65, delay: 0.08, ease: HERO_EASE }}
                                className="text-3xl sm:text-4xl lg:text-[52px] font-extrabold tracking-[-0.02em] leading-[1.12] text-white"
                                style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
                            >
                                Boost Up Your Career Through{' '}
                                <span className="text-amber-300">
                                    Enlightening Tech Education
                                </span>
                            </motion.h1>

                            <motion.p
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.65, delay: 0.16, ease: HERO_EASE }}
                                className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed font-normal"
                            >
                                Empowering students and aspiring engineers with hands-on corporate project training, industry-recognized credentials, and dedicated HR placement assistance across Full Stack Engineering, AI &amp; Data Science, and Product Design.
                            </motion.p>

                            {/* Structured Institutional Pillars */}
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6, delay: 0.24, ease: HERO_EASE }}
                                className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1"
                            >
                                <div className="flex items-center gap-2.5 text-xs font-medium text-slate-200 bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-lg px-3.5 py-2.5 transition-colors">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>Live Capstone Projects</span>
                                </div>
                                <div className="flex items-center gap-2.5 text-xs font-medium text-slate-200 bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-lg px-3.5 py-2.5 transition-colors">
                                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                                    <span>100% Placement Guidance</span>
                                </div>
                                <div className="flex items-center gap-2.5 text-xs font-medium text-slate-200 bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-lg px-3.5 py-2.5 transition-colors">
                                    <Users className="w-4 h-4 text-sky-400 shrink-0" />
                                    <span>1:1 Industry Mentorship</span>
                                </div>
                            </motion.div>

                            {/* Action Buttons */}
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6, delay: 0.32, ease: HERO_EASE }}
                                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2"
                            >
                                <motion.button
                                    whileHover={{ y: -2, scale: 1.01 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => handleOpenEnquiry()}
                                    className="px-6 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#071426] font-bold text-xs sm:text-[13px] shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <span>Book Free Counseling / Admission</span>
                                    <ArrowRight className="w-4 h-4" />
                                </motion.button>
                                <motion.a
                                    whileHover={{ y: -2 }}
                                    whileTap={{ scale: 0.98 }}
                                    href="#programs"
                                    className="px-6 py-3.5 rounded-lg bg-white/5 hover:bg-white/10 text-white font-semibold text-xs sm:text-[13px] border border-slate-600 hover:border-slate-400 transition-colors flex items-center justify-center gap-2 no-underline"
                                >
                                    <BookOpen className="w-4 h-4 text-amber-300" />
                                    <span>Explore Academic Programs</span>
                                </motion.a>
                            </motion.div>

                            {/* Institutional Metadata Footer */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.7, delay: 0.42, ease: HERO_EASE }}
                                className="pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400"
                            >
                                <div className="flex items-center gap-2">
                                    <Phone className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Admissions Desk: <strong className="text-slate-200 font-semibold">+91 81228 11818</strong></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Bungalowmedu, Theni</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Classroom &amp; Hybrid Batches</span>
                                </div>
                            </motion.div>
                        </div>

                        {/* Right Column: Institutional Campus & Cohort Prospectus Panel (Cursor Parallax Tilt) */}
                        <motion.div
                            initial={{ opacity: 0, x: 24, scale: 0.98 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            transition={{ duration: 0.75, delay: 0.18, ease: HERO_EASE }}
                            className="lg:col-span-5"
                        >
                            <ParallaxTiltCard>
                                <div className="bg-[#0B1D38]/95 backdrop-blur-xs border border-slate-700/80 rounded-xl overflow-hidden shadow-[0_24px_60px_rgba(3,10,22,0.6)]">
                                    {/* Real Campus Photography Header */}
                                    <div className="relative h-48 sm:h-52 bg-slate-900 overflow-hidden">
                                        <img
                                            src="/campus/classroom.jpg"
                                            onError={(e) => { e.currentTarget.src = '/campus/workstations.jpg'; }}
                                            alt="Zhahi Tech Training Classroom & Engineering Lab"
                                            fetchPriority="high"
                                            decoding="async"
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D38] via-[#0B1D38]/35 to-transparent" />
                                        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#061122]/90 border border-white/15 text-[11px] font-semibold text-white">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                2026 Cohort Open
                                            </span>
                                            <span className="px-2.5 py-1 rounded-md bg-[#061122]/90 border border-white/15 text-[11px] font-medium text-amber-300">
                                                Theni Campus
                                            </span>
                                        </div>
                                        <div className="absolute bottom-3 left-4 right-4">
                                            <p className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                                                Academic Prospectus
                                            </p>
                                            <h2 className="text-base font-bold text-white leading-snug">
                                                Zhahi Career &amp; Engineering Tracks
                                            </h2>
                                        </div>
                                    </div>

                                    {/* Upcoming Cohort Tracks List */}
                                    <div className="p-5 space-y-4">
                                        <div className="space-y-2">
                                            {[
                                                { title: 'MERN Stack Web Development with AI', meta: '4 Months • Classroom & Online' },
                                                { title: 'AI & Machine Learning Engineering', meta: '4 Months • Python & Deep Learning' },
                                                { title: 'UI & UX Design Masterclass', meta: '2.5 Months • Figma & Design Systems' }
                                            ].map((track) => (
                                                <motion.button
                                                    key={track.title}
                                                    type="button"
                                                    whileHover={{ x: 4 }}
                                                    whileTap={{ scale: 0.99 }}
                                                    onClick={() => handleOpenEnquiry(track.title)}
                                                    className="w-full text-left px-3.5 py-2.5 rounded-lg bg-[#081529] hover:bg-[#102647] border border-slate-700/70 hover:border-amber-400/50 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold text-white group-hover:text-amber-200 transition-colors truncate">
                                                            {track.title}
                                                        </p>
                                                        <p className="text-[11px] text-slate-400 mt-0.5">{track.meta}</p>
                                                    </div>
                                                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-300 shrink-0 transition-colors" />
                                                </motion.button>
                                            ))}
                                        </div>

                                        {/* Institutional Record Strip */}
                                        <div className="grid grid-cols-3 divide-x divide-slate-700/80 py-3 bg-[#081529] rounded-lg border border-slate-700/70 text-center">
                                            <div>
                                                <p className="text-lg font-bold text-white leading-none">500+</p>
                                                <p className="text-[10px] text-slate-400 font-medium mt-1 uppercase tracking-wider">Alumni</p>
                                            </div>
                                            <div>
                                                <p className="text-lg font-bold text-amber-300 leading-none">95%</p>
                                                <p className="text-[10px] text-slate-400 font-medium mt-1 uppercase tracking-wider">Placement</p>
                                            </div>
                                            <div>
                                                <p className="text-lg font-bold text-emerald-300 leading-none">45+</p>
                                                <p className="text-[10px] text-slate-400 font-medium mt-1 uppercase tracking-wider">Partners</p>
                                            </div>
                                        </div>

                                        <motion.button
                                            type="button"
                                            whileHover={{ y: -1 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={() => handleOpenEnquiry('MERN Stack Web Development with AI')}
                                            className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#071426] font-bold text-xs shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                                        >
                                            <Send className="w-3.5 h-3.5" />
                                            <span>Apply for Next Cohort</span>
                                        </motion.button>
                                    </div>
                                </div>
                            </ParallaxTiltCard>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* SERVICES & CORE PILLARS SECTION */}
            <section className="py-16 bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Reveal className="text-center max-w-2xl mx-auto mb-12">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B1F3A] bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                            Our Key Pillars
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] mt-2.5 tracking-tight">
                            Comprehensive Career Guidance &amp; Training Services
                        </h2>
                        <p className="text-xs text-slate-500 mt-1.5">
                            Designed to meet demanding software corporate expectations with live real-time experience
                        </p>
                    </Reveal>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <Reveal direction="scale" delay={100} className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#0B1F3A]/40 hover:shadow-lg hover:-translate-y-1 transition-all group">
                            <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] flex items-center justify-center text-amber-300 mb-4 group-hover:scale-105 transition">
                                <Code2 className="w-6 h-6" />
                            </div>
                            <h3 className="font-bold text-base text-[#0B1F3A] mb-1">Job Oriented Training</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                                Complete technology training from fundamentals to full stack development with real codebases and capstones.
                            </p>
                        </Reveal>

                        <Reveal direction="scale" delay={200} className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#0B1F3A]/40 hover:shadow-lg hover:-translate-y-1 transition-all group">
                            <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] flex items-center justify-center text-amber-300 mb-4 group-hover:scale-105 transition">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <h3 className="font-bold text-base text-[#0B1F3A] mb-1">Corporate In-Plant Training</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                                Industrial exposure programs conducted directly for colleges and emerging IT engineers.
                            </p>
                        </Reveal>

                        <Reveal direction="scale" delay={300} className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#0B1F3A]/40 hover:shadow-lg hover:-translate-y-1 transition-all group">
                            <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] flex items-center justify-center text-amber-300 mb-4 group-hover:scale-105 transition">
                                <Briefcase className="w-6 h-6" />
                            </div>
                            <h3 className="font-bold text-base text-[#0B1F3A] mb-1">Placement Support Cell</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                                Dedicated HR drives, resume review workshops, aptitude tests, and direct corporate interview calls.
                            </p>
                        </Reveal>

                        <Reveal direction="scale" delay={400} className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#0B1F3A]/40 hover:shadow-lg hover:-translate-y-1 transition-all group">
                            <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] flex items-center justify-center text-amber-300 mb-4 group-hover:scale-105 transition">
                                <Laptop className="w-6 h-6" />
                            </div>
                            <h3 className="font-bold text-base text-[#0B1F3A] mb-1">Engineering Internships</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                                Sprint-based engineering workspaces with task boards, code PR reviews, and lab certificates.
                            </p>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* REAL CAMPUS & LAB ENVIRONMENT SECTION */}
            <section id="campus" className="py-20 bg-slate-100/70 border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
                        <Reveal direction="left">
                            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                                Hands-On Lab Culture
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2.5 tracking-tight">
                                Life at Zhahi Tech Training Campus
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                                High-speed development workstations, collaborative project pods, and personalized mentorship in Theni
                            </p>
                        </Reveal>
                        <Reveal direction="right">
                            <button
                                onClick={() => handleOpenEnquiry()}
                                className="px-4 py-2.5 rounded-xl bg-[#0B192C] text-white text-xs font-semibold hover:bg-blue-900 transition flex items-center gap-1.5 w-fit shadow-md shadow-slate-900/10 cursor-pointer"
                            >
                                <span>Schedule Campus Visit</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        </Reveal>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* Card 1: High-Speed Development Workstations */}
                        <Reveal direction="up" delay={100} className="group rounded-2xl overflow-hidden border border-slate-200/90 bg-white shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col">
                            <div className="relative h-60 overflow-hidden bg-slate-900">
                                <img
                                    src="/campus/workstations.jpg"
                                    onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80'; }}
                                    alt="High-Speed Development Workstations"
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />
                                <span className="absolute top-3 left-3 bg-[#0B192C]/90 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1.5 shadow-sm">
                                    <MonitorCheck className="w-3.5 h-3.5 text-blue-400" />
                                    <span>Workstation Labs</span>
                                </span>
                                <span className="absolute bottom-3 left-3 text-white/90 text-[11px] font-medium tracking-wide">
                                    Dual Displays &bull; High-Speed Workstations
                                </span>
                            </div>
                            <div className="p-5 flex-1 flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors">
                                        Interactive Classroom Training
                                    </h3>
                                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                                        High-performance development machines configured with React, Node.js, Python, MongoDB, and modern developer tooling for deep real-time coding sessions.
                                    </p>
                                    <div className="flex flex-wrap gap-1.5 mt-4">
                                        {['Multi-Monitor Setups', 'Gigabit Fiber', 'Modern IDEs & Git'].map((tag, idx) => (
                                            <span key={idx} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                                    <span className="flex items-center gap-1 text-emerald-600">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        100% Practical
                                    </span>
                                    <span>Theni Tech Campus</span>
                                </div>
                            </div>
                        </Reveal>

                        {/* Card 2: Collaborative Project Pods */}
                        <Reveal direction="up" delay={250} className="group rounded-2xl overflow-hidden border border-slate-200/90 bg-white shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col">
                            <div className="relative h-60 overflow-hidden bg-slate-900">
                                <img
                                    src="/campus/collaboration_lab.jpg"
                                    onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80'; }}
                                    alt="Collaborative Project Pods"
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />
                                <span className="absolute top-3 left-3 bg-[#0B192C]/90 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1.5 shadow-sm">
                                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Project Pods</span>
                                </span>
                                <span className="absolute bottom-3 left-3 text-white/90 text-[11px] font-medium tracking-wide">
                                    Agile Sprints &bull; Team Hackathons
                                </span>
                            </div>
                            <div className="p-5 flex-1 flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors">
                                        Team Collaboration &amp; Hackathons
                                    </h3>
                                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                                        Students work in collaborative pods simulating real IT company sprint cycles, performing GitHub pull requests, CI/CD, and peer reviews.
                                    </p>
                                    <div className="flex flex-wrap gap-1.5 mt-4">
                                        {['Agile Scrum Teams', 'GitHub PR Reviews', 'Live Deployments'].map((tag, idx) => (
                                            <span key={idx} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                                    <span className="flex items-center gap-1 text-blue-600">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Industry Workflows
                                    </span>
                                    <span>Sprint Pods Area</span>
                                </div>
                            </div>
                        </Reveal>

                        {/* Card 3: Personalized Mentorship */}
                        <Reveal direction="up" delay={400} className="group rounded-2xl overflow-hidden border border-slate-200/90 bg-white shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col">
                            <div className="relative h-60 overflow-hidden bg-slate-900">
                                <img
                                    src="/campus/mentorship_lab.jpg"
                                    onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=800&q=80'; }}
                                    alt="Personalized Mentorship"
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />
                                <span className="absolute top-3 left-3 bg-[#0B192C]/90 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1.5 shadow-sm">
                                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                    <span>1:1 Mentorship</span>
                                </span>
                                <span className="absolute bottom-3 left-3 text-white/90 text-[11px] font-medium tracking-wide">
                                    Personal Guidance &bull; Mock Interviews
                                </span>
                            </div>
                            <div className="p-5 flex-1 flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors">
                                        1-on-1 Doubt Clarification
                                    </h3>
                                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                                        Continuous personal guidance ensuring every student masters complex full-stack concepts, DSA problem solving, and technical interview readiness.
                                    </p>
                                    <div className="flex flex-wrap gap-1.5 mt-4">
                                        {['Dedicated Tech Leads', 'Architecture Guidance', 'Mock Interviews'].map((tag, idx) => (
                                            <span key={idx} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-100">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                                    <span className="flex items-center gap-1 text-purple-600">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Senior Faculty
                                    </span>
                                    <span>Daily Office Hours</span>
                                </div>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* TRENDING COURSES CATALOG */}
            <section id="programs" className="py-16 bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Reveal className="text-center max-w-2xl mx-auto mb-10">
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                            Academic Curriculum
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
                            Industry-Aligned Career Courses
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                            Updated for 2026 industry standards with modern frameworks, cloud deployment, and hands-on capstone projects
                        </p>
                    </Reveal>

                    {/* Filter Pills */}
                    <Reveal delay={150} className="flex flex-wrap items-center justify-center gap-2 mb-10">
                        {['ALL', 'Full Stack', 'AI & Data', 'Design', 'Marketing'].map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                    selectedCategory === cat
                                        ? 'bg-[#0B192C] text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {cat === 'ALL' ? 'All Courses' : cat}
                            </button>
                        ))}
                    </Reveal>

                    {/* Course Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredCourses.map((c, idx) => {
                            const IconComponent = c.icon;
                            return (
                                <Reveal
                                    key={c.id}
                                    direction="scale"
                                    delay={((idx % 3) + 1) * 120}
                                    className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between hover:border-blue-400 hover:shadow-lg transition-all"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3 mb-3">
                                            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
                                                <IconComponent className="w-6 h-6" />
                                            </div>
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                                                {c.badge}
                                            </span>
                                        </div>

                                        <h3 className="font-bold text-base text-slate-900 leading-snug">{c.title}</h3>
                                        <p className="text-xs text-slate-500 mt-2 leading-relaxed">{c.description}</p>

                                        {/* Meta Tags */}
                                        <div className="flex items-center gap-4 py-3 my-3 border-y border-slate-100 text-[11px] text-slate-600 font-medium">
                                            <div className="flex items-center gap-1">
                                                <Clock className="w-3.5 h-3.5 text-blue-600" />
                                                <span>{c.duration}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <MonitorCheck className="w-3.5 h-3.5 text-blue-600" />
                                                <span>{c.mode}</span>
                                            </div>
                                        </div>

                                        {/* Syllabus Highlights */}
                                        <div className="space-y-1.5">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">What you will master:</p>
                                            {c.highlights.map((h, i) => (
                                                <div key={i} className="flex items-center gap-2 text-xs text-slate-700">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                    <span>{h}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-2">
                                        <button
                                            onClick={() => handleOpenEnquiry(c.title, 'STUDENT')}
                                            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <Send className="w-3.5 h-3.5" />
                                            <span>Enquire for Syllabus &amp; Fee</span>
                                        </button>
                                    </div>
                                </Reveal>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* INTERNSHIP & R&D LABS SECTION */}
            <section id="internships" className="py-16 bg-[#0B192C] text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Reveal className="text-center max-w-2xl mx-auto mb-12">
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-300 bg-blue-950 px-3 py-1 rounded-full border border-blue-800">
                            Engineering Lab Tracks
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
                            Join Our Corporate Internship Program
                        </h2>
                        <p className="text-xs text-slate-400 mt-1">
                            Experience real agile sprints, Git reviews, and production systems under the direct mentorship of Zhahi Info Tech engineers
                        </p>
                    </Reveal>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {INTERNSHIPS.map((item, idx) => (
                            <Reveal
                                key={item.id}
                                direction="up"
                                delay={(idx + 1) * 150}
                                className="bg-[#0F223D] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-blue-500/50 transition-all shadow-xl"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-900/60 text-blue-300 border border-blue-700">
                                            {item.badge}
                                        </span>
                                        <span className="text-xs text-slate-400 font-medium">{item.duration}</span>
                                    </div>

                                    <h3 className="font-bold text-base text-white">{item.title}</h3>
                                    <p className="text-xs text-blue-300 font-medium mt-0.5">{item.domain}</p>
                                    <p className="text-xs text-slate-300 mt-3 leading-relaxed">{item.description}</p>

                                    <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800/80 my-4 text-xs space-y-1">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Day-to-day Workspace:</p>
                                        <p className="text-slate-300 text-[11px]">{item.tasks}</p>
                                    </div>
                                </div>

                                <button
                                    onClick={() => handleOpenEnquiry(item.title, 'INTERN')}
                                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <span>Apply for Internship</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* PLACEMENTS & PARTNER COMPANIES */}
            <section id="placements" className="py-16 bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Reveal className="text-center max-w-2xl mx-auto mb-10">
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                            Where Our Students Work
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
                            Top Corporate &amp; IT Hiring Partners
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                            Graduates from Zhahi are recruited across prestigious technology companies and fast-growing software firms
                        </p>
                    </Reveal>

                    {/* Partner logos */}
                    <Reveal delay={150} className="flex flex-wrap items-center justify-center gap-6 py-4">
                        {PARTNER_LOGOS.map((p, idx) => (
                            <div key={idx} className="px-5 py-3.5 bg-white rounded-2xl border border-slate-200/90 flex items-center gap-3 min-w-[180px] shadow-xs hover:shadow-md hover:scale-105 transition-all">
                                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${p.accent} text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs`}>
                                    {p.name.slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                    <p className="text-sm font-extrabold text-slate-900 leading-tight">{p.name}</p>
                                    <p className="text-[10px] font-medium text-slate-500">{p.tag}</p>
                                </div>
                            </div>
                        ))}
                    </Reveal>

                    {/* Testimonials */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
                        {TESTIMONIALS.map((t, idx) => {
                            const direction = idx === 0 ? 'left' : idx === 1 ? 'up' : 'right';
                            return (
                                <Reveal
                                    key={idx}
                                    direction={direction}
                                    delay={(idx + 1) * 120}
                                    className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between hover:border-blue-300 hover:shadow-md transition-all"
                                >
                                    <div>
                                        <div className="flex items-center gap-1 text-amber-500 mb-3">
                                            {[...Array(t.rating)].map((_, i) => (
                                                <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                                            ))}
                                        </div>
                                        <p className="text-xs text-slate-700 italic leading-relaxed">
                                            "{t.text}"
                                        </p>
                                    </div>
                                    <div className="pt-4 mt-4 border-t border-slate-200/60 flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-[#0B192C] text-white font-bold text-xs flex items-center justify-center">
                                            {t.name[0]}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-sm text-slate-900">{t.name}</h4>
                                            <p className="text-[11px] text-blue-700 font-medium">{t.role} &bull; {t.company}</p>
                                        </div>
                                    </div>
                                </Reveal>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ADMISSION ENQUIRY MODAL */}
            <FormModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title="Admission & Enrollment Desk"
                subtitle="Zhahi Tech Training • Official Registration Form"
                icon={
                    trackSelected && applicantType === 'INTERN'
                        ? Briefcase
                        : trackSelected && applicantType === 'COUNSELING'
                        ? Phone
                        : GraduationCap
                }
                badge={
                    !trackSelected
                        ? 'Step 1 of 2 • Track'
                        : applicantType === 'COUNSELING'
                        ? 'Step 2 of 2 • Free Counseling'
                        : applicantType === 'STUDENT'
                        ? 'Step 2 of 2 • Course Admission'
                        : 'Step 2 of 2 • Internship'
                }
                maxWidth="max-w-2xl"
            >
                {!submissionSuccess ? (
                    <div className="bg-slate-50/70">
                        {/* Step Progress Bar */}
                        <div className="px-6 pt-5 pb-3 border-b border-slate-200/80 bg-white flex items-center justify-between gap-3 text-[11px]">
                            <div className="flex items-center gap-2">
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
                                    !trackSelected ? 'bg-blue-600 text-white shadow-xs' : 'bg-emerald-600 text-white'
                                }`}>
                                    {trackSelected ? <Check className="w-3.5 h-3.5" /> : '1'}
                                </span>
                                <span className={`font-semibold ${!trackSelected ? 'text-slate-900' : 'text-emerald-700'}`}>
                                    Choose Your Learning Track
                                </span>
                            </div>
                            <div className="h-px flex-1 bg-slate-200 max-w-[60px]" />
                            <div className="flex items-center gap-2">
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
                                    trackSelected ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-200 text-slate-500'
                                }`}>
                                    2
                                </span>
                                <span className={`font-semibold ${trackSelected ? 'text-slate-900' : 'text-slate-400'}`}>
                                    Registration Form
                                </span>
                            </div>
                        </div>

                        {!trackSelected ? (
                            <form onSubmit={handleTrackSubmit} className="p-6 space-y-5 text-xs">
                                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
                                    <div className="border-b border-slate-100 pb-3">
                                        <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                                            <span className="w-6 h-6 rounded-full bg-[#0B192C] text-white flex items-center justify-center text-xs">1</span>
                                            <span>Choose Your Learning Track</span>
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-1 ml-8">
                                            Select your registration type from the dropdown below and submit to open the registration form.
                                        </p>
                                    </div>

                                    <FormField label="Learning Track" required icon={Layers}>
                                        <Select
                                            hasIcon
                                            required
                                            value={pendingTrack}
                                            onChange={(e) => setPendingTrack(e.target.value)}
                                        >
                                            <option value="" disabled>-- Select Learning Track --</option>
                                            <option value="COUNSELING">Book Free Counseling</option>
                                            <option value="STUDENT">Course Admission</option>
                                            <option value="INTERN">Internship Registration</option>
                                        </Select>
                                    </FormField>

                                    {pendingTrack && (
                                        <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-3 ${
                                            pendingTrack === 'COUNSELING'
                                                ? 'bg-indigo-50/70 border-indigo-200 text-indigo-900'
                                                : pendingTrack === 'STUDENT'
                                                ? 'bg-blue-50/70 border-blue-200 text-blue-900'
                                                : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                        }`}>
                                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                                            <span>
                                                {pendingTrack === 'COUNSELING' && 'Opens the Book Free Counseling registration form (Name, Phone, Email).'}
                                                {pendingTrack === 'STUDENT' && 'Opens the Course Admission registration form.'}
                                                {pendingTrack === 'INTERN' && 'Opens the Internship Registration form.'}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center justify-end gap-3">
                                    <FormButton
                                        type="button"
                                        variant="secondary"
                                        onClick={() => setModalOpen(false)}
                                    >
                                        Cancel
                                    </FormButton>
                                    <FormButton
                                        type="submit"
                                        variant="blue"
                                        icon={ArrowRight}
                                    >
                                        Continue to Registration Form
                                    </FormButton>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleEnquirySubmit} className="p-6 space-y-5 text-xs">
                                {/* Registration Form Banner */}
                                <div className="bg-gradient-to-br from-[#0B192C] via-[#13294B] to-indigo-950 rounded-2xl p-4 sm:p-5 text-white shadow-md flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white border border-white/20 ${
                                            applicantType === 'COUNSELING'
                                                ? 'bg-indigo-500/30'
                                                : applicantType === 'STUDENT'
                                                ? 'bg-blue-500/30'
                                                : 'bg-emerald-500/30'
                                        }`}>
                                            {applicantType === 'COUNSELING' ? (
                                                <Phone className="w-5 h-5" />
                                            ) : applicantType === 'STUDENT' ? (
                                                <GraduationCap className="w-5 h-5" />
                                            ) : (
                                                <Briefcase className="w-5 h-5" />
                                            )}
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 block">
                                                Registration Form
                                            </span>
                                            <p className="font-bold text-sm text-white">
                                                {applicantType === 'COUNSELING'
                                                    ? 'Book Free Counseling'
                                                    : applicantType === 'STUDENT'
                                                    ? 'Course Admission Registration'
                                                    : 'Internship Registration'}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFormError('');
                                            setTrackSelected(false);
                                        }}
                                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer shrink-0"
                                    >
                                        <ArrowLeft className="w-3 h-3" />
                                        <span>Change Track</span>
                                    </button>
                                </div>

                                {formError && (
                                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                                        {formError}
                                    </div>
                                )}

                                {applicantType === 'COUNSELING' && (
                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
                                        <h4 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2.5 flex items-center gap-2">
                                            <span className="w-5 h-5 rounded-full bg-[#0B192C] text-white flex items-center justify-center text-[11px]">1</span>
                                            <span>Counseling Registration Details</span>
                                        </h4>
                                        <FormField label="Full Name" required icon={User}>
                                            <Input
                                                type="text"
                                                required
                                                hasIcon
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                placeholder="e.g. Pugazhenthi Gopal"
                                            />
                                        </FormField>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="Phone Number" required icon={Phone}>
                                                <Input
                                                    type="tel"
                                                    required
                                                    hasIcon
                                                    value={phone}
                                                    onChange={(e) => setPhone(e.target.value)}
                                                    placeholder="+91 81228 11818"
                                                />
                                            </FormField>
                                            <FormField label="Email Address" required icon={Mail}>
                                                <Input
                                                    type="email"
                                                    required
                                                    hasIcon
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    placeholder="name@example.com"
                                                />
                                            </FormField>
                                        </div>
                                    </div>
                                )}

                            {applicantType === 'STUDENT' && (
                                <>
                                    {/* Section 1: Student Contact Info */}
                                    <div className="space-y-3 pt-1">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                                            1. Student Contact Information
                                        </span>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="Full Legal Name" required icon={User}>
                                                <Input
                                                    type="text"
                                                    required
                                                    hasIcon
                                                    value={fullName}
                                                    onChange={(e) => setFullName(e.target.value)}
                                                    placeholder="e.g. Pugazhenthi Gopal"
                                                />
                                            </FormField>
                                            <FormField label="Email Address" required icon={Mail}>
                                                <Input
                                                    type="email"
                                                    required
                                                    hasIcon
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    placeholder="name@example.com"
                                                />
                                            </FormField>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="WhatsApp / Phone Number" required icon={Phone}>
                                                <Input
                                                    type="tel"
                                                    required
                                                    hasIcon
                                                    value={phone}
                                                    onChange={(e) => setPhone(e.target.value)}
                                                    placeholder="+91 81228 11818"
                                                />
                                            </FormField>
                                            <FormField label="Select Course" required icon={GraduationCap}>
                                                <Select
                                                    hasIcon
                                                    value={program}
                                                    onChange={(e) => setProgram(e.target.value)}
                                                >
                                                    {COURSES.map(c => <option key={c.id} value={c.title}>{c.title}</option>)}
                                                </Select>
                                            </FormField>
                                        </div>
                                    </div>

                                    {/* Section 2: Education & Batch Preferences */}
                                    <div className="space-y-3 pt-2 border-t border-slate-100">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                                            2. Education &amp; Batch Preferences
                                        </span>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="College / School / Institution" icon={Building2}>
                                                <Input
                                                    type="text"
                                                    hasIcon
                                                    value={college}
                                                    onChange={(e) => setCollege(e.target.value)}
                                                    placeholder="e.g. CPA College / Anna Univ"
                                                />
                                            </FormField>
                                            <FormField label="Degree & Year of Passing" icon={Award}>
                                                <Input
                                                    type="text"
                                                    hasIcon
                                                    value={degree}
                                                    onChange={(e) => setDegree(e.target.value)}
                                                    placeholder="e.g. B.E CSE / B.Sc / BCA (2025)"
                                                />
                                            </FormField>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="Preferred Training Mode" icon={MonitorCheck}>
                                                <Select
                                                    hasIcon
                                                    value={prefMode}
                                                    onChange={(e) => setPrefMode(e.target.value)}
                                                >
                                                    <option value="Offline Classroom">Offline Classroom (Theni Campus)</option>
                                                    <option value="Online Live Sessions">Online Live Interactive</option>
                                                    <option value="Hybrid Mode">Hybrid (Weekend Labs)</option>
                                                </Select>
                                            </FormField>
                                            <FormField label="Preferred Batch Timing" icon={Clock}>
                                                <Select
                                                    hasIcon
                                                    value={prefTiming}
                                                    onChange={(e) => setPrefTiming(e.target.value)}
                                                >
                                                    <option value="Morning (9:30 AM - 1:00 PM)">Morning (9:30 AM - 1:00 PM)</option>
                                                    <option value="Evening (5:30 PM - 8:00 PM)">Evening (5:30 PM - 8:00 PM)</option>
                                                    <option value="Weekend Special (Sat & Sun)">Weekend Special (Sat &amp; Sun)</option>
                                                </Select>
                                            </FormField>
                                        </div>
                                    </div>
                                </>
                            )}

                            {applicantType === 'INTERN' && (
                                <>
                                    {/* Section 1: Personal & Academic Details */}
                                    <div className="space-y-3 pt-1">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                                            1. Personal &amp; Educational Details
                                        </span>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="Name" required icon={User}>
                                                <Input
                                                    type="text"
                                                    required
                                                    hasIcon
                                                    value={fullName}
                                                    onChange={(e) => setFullName(e.target.value)}
                                                    placeholder="Your full name"
                                                />
                                            </FormField>
                                            <FormField label="Email" required icon={Mail}>
                                                <Input
                                                    type="email"
                                                    required
                                                    hasIcon
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    placeholder="name@example.com"
                                                />
                                            </FormField>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="DOB" required icon={Calendar}>
                                                <Input
                                                    type="date"
                                                    required
                                                    hasIcon
                                                    value={dob}
                                                    onChange={(e) => setDob(e.target.value)}
                                                />
                                            </FormField>
                                            <FormField label="Educational Qualification" required icon={Award}>
                                                <Select
                                                    required
                                                    hasIcon
                                                    value={degree}
                                                    onChange={(e) => setDegree(e.target.value)}
                                                >
                                                    <option value="" disabled>Choose</option>
                                                    <option value="12th">12th</option>
                                                    <option value="Diploma">Diploma</option>
                                                    <option value="Under Graduate(UG)">Under Graduate(UG)</option>
                                                    <option value="Post Graduate(PG)">Post Graduate(PG)</option>
                                                    <option value="Other">Other</option>
                                                </Select>
                                            </FormField>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="College Course / Department" icon={BookOpen}>
                                                <Input
                                                    type="text"
                                                    hasIcon
                                                    value={department}
                                                    onChange={(e) => setDepartment(e.target.value)}
                                                    placeholder="e.g. B.E CSE / BCA / MCA"
                                                />
                                            </FormField>
                                            <FormField label="College / School Name" required icon={Building2}>
                                                <Input
                                                    type="text"
                                                    required
                                                    hasIcon
                                                    value={college}
                                                    onChange={(e) => setCollege(e.target.value)}
                                                    placeholder="e.g. CPA College / Anna Univ"
                                                />
                                            </FormField>
                                        </div>

                                        <FormField label="Contact Number" required icon={Phone}>
                                            <Input
                                                type="tel"
                                                required
                                                hasIcon
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="+91 81228 11818"
                                            />
                                        </FormField>

                                        <FormField label="If you have any Experience?" required>
                                            <Textarea
                                                rows={2}
                                                required
                                                value={experience}
                                                onChange={(e) => setExperience(e.target.value)}
                                                placeholder="Describe prior projects, internships, or write 'Fresher / None'"
                                            />
                                        </FormField>

                                        <FormField label="Address" required>
                                            <Textarea
                                                rows={2}
                                                required
                                                value={address}
                                                onChange={(e) => setAddress(e.target.value)}
                                                placeholder="Enter your full residential address"
                                            />
                                        </FormField>
                                    </div>

                                    {/* Section 2: Course / Internship Schedule */}
                                    <div className="space-y-3 pt-2 border-t border-slate-100">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                                            2. Course / Internship Schedule
                                        </span>
                                        <FormField label="Course Name" required icon={Briefcase}>
                                            <Input
                                                type="text"
                                                required
                                                hasIcon
                                                list="intern-course-options"
                                                value={program}
                                                onChange={(e) => setProgram(e.target.value)}
                                                placeholder="Select or enter internship course name"
                                            />
                                            <datalist id="intern-course-options">
                                                {INTERNSHIPS.map(i => (
                                                    <option key={i.id} value={i.title} />
                                                ))}
                                            </datalist>
                                        </FormField>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <FormField label="Course Start Date" required icon={Calendar}>
                                                <Input
                                                    type="date"
                                                    required
                                                    hasIcon
                                                    value={startDate}
                                                    onChange={(e) => setStartDate(e.target.value)}
                                                />
                                            </FormField>
                                            <FormField label="Course End Month" required icon={Clock}>
                                                <Input
                                                    type="text"
                                                    required
                                                    hasIcon
                                                    value={endMonth}
                                                    onChange={(e) => setEndMonth(e.target.value)}
                                                    placeholder="e.g. August 2026"
                                                />
                                            </FormField>
                                        </div>
                                    </div>

                                    {/* Section 3: Document Uploads */}
                                    <div className="space-y-3 pt-2 border-t border-slate-100">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                                            3. Document Uploads (Max 10 MB each)
                                        </span>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            {/* Aadhaar Document */}
                                            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2 text-center">
                                                <p className="text-[11px] font-bold text-slate-800">
                                                    Aadhaar Document <span className="text-rose-500">*</span>
                                                </p>
                                                <label className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-[11px] border border-blue-200 cursor-pointer transition">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>{aadhaarCardUrl ? 'Change File' : 'Add File'}</span>
                                                    <input
                                                        type="file"
                                                        className="hidden"
                                                        onChange={(e) => handleInternFileUpload(e, setAadhaarCardUrl, setAadhaarFileName, 'aadhaar')}
                                                    />
                                                </label>
                                                {uploadingDoc === 'aadhaar' && (
                                                    <p className="text-[10px] text-blue-600 font-medium">Uploading...</p>
                                                )}
                                                {aadhaarCardUrl && (
                                                    <p className="text-[10px] text-emerald-700 font-semibold truncate" title={aadhaarFileName}>
                                                        ✓ {aadhaarFileName || 'Uploaded'}
                                                    </p>
                                                )}
                                            </div>

                                            {/* College ID Proof */}
                                            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2 text-center">
                                                <p className="text-[11px] font-bold text-slate-800">
                                                    College ID Proof <span className="text-rose-500">*</span>
                                                </p>
                                                <label className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-[11px] border border-blue-200 cursor-pointer transition">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>{studentIdProofUrl ? 'Change File' : 'Add File'}</span>
                                                    <input
                                                        type="file"
                                                        className="hidden"
                                                        onChange={(e) => handleInternFileUpload(e, setStudentIdProofUrl, setStudentIdFileName, 'collegeId')}
                                                    />
                                                </label>
                                                {uploadingDoc === 'collegeId' && (
                                                    <p className="text-[10px] text-blue-600 font-medium">Uploading...</p>
                                                )}
                                                {studentIdProofUrl && (
                                                    <p className="text-[10px] text-emerald-700 font-semibold truncate" title={studentIdFileName}>
                                                        ✓ {studentIdFileName || 'Uploaded'}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Passport Size Photo (Optional) */}
                                            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2 text-center">
                                                <p className="text-[11px] font-bold text-slate-800">
                                                    Passport Size Photo <span className="text-slate-400 font-normal">(Optional)</span>
                                                </p>
                                                <label className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] border border-slate-200 cursor-pointer transition">
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>{passportPhotoUrl ? 'Change File' : 'Add File'}</span>
                                                    <input
                                                        type="file"
                                                        className="hidden"
                                                        onChange={(e) => handleInternFileUpload(e, setPassportPhotoUrl, setPassportPhotoFileName, 'photo')}
                                                    />
                                                </label>
                                                {uploadingDoc === 'photo' && (
                                                    <p className="text-[10px] text-blue-600 font-medium">Uploading...</p>
                                                )}
                                                {passportPhotoUrl && (
                                                    <p className="text-[10px] text-emerald-700 font-semibold truncate" title={passportPhotoFileName}>
                                                        ✓ {passportPhotoFileName || 'Uploaded'}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Actions */}
                            <div className="pt-2 flex items-center justify-between gap-3">
                                <FormButton
                                    type="button"
                                    variant="secondary"
                                    icon={ArrowLeft}
                                    onClick={() => {
                                        setFormError('');
                                        setTrackSelected(false);
                                    }}
                                >
                                    Go Back
                                </FormButton>
                                <div className="flex items-center gap-2.5">
                                    <FormButton
                                        type="button"
                                        variant="secondary"
                                        onClick={() => setModalOpen(false)}
                                    >
                                        Cancel
                                    </FormButton>
                                    <FormButton
                                        type="submit"
                                        variant="blue"
                                        loading={submitting}
                                        icon={Send}
                                    >
                                        {applicantType === 'COUNSELING'
                                            ? 'Submit Counseling Request'
                                            : applicantType === 'STUDENT'
                                            ? 'Submit Course Admission'
                                            : 'Submit Internship Registration'}
                                    </FormButton>
                                </div>
                            </div>
                        </form>
                    )}
                    </div>
                ) : (
                    <div className="p-8 text-center space-y-5">
                        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md shadow-emerald-100">
                            <CheckCircle2 className="w-8 h-8" />
                        </div>
                        <div className="space-y-1.5">
                            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                                {applicantType === 'COUNSELING'
                                    ? 'Counseling Request Registered!'
                                    : 'Enquiry Registered Successfully!'}
                            </h3>
                            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                                {applicantType === 'COUNSELING' ? (
                                    <>
                                        Thank you, <b className="text-slate-800">{submittedData?.full_name}</b>. Your <b className="text-slate-800">Book Free Counseling</b> request has been received by our academic counseling team.
                                    </>
                                ) : (
                                    <>
                                        Thank you, <b className="text-slate-800">{submittedData?.full_name}</b>. Your application for <b className="text-slate-800">{submittedData?.course_or_program}</b> has been received by our Theni admissions desk.
                                    </>
                                )}
                            </p>
                        </div>

                        {submittedData?.enquiry_no && (
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex items-center justify-between max-w-md mx-auto">
                                <div className="text-left">
                                    <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">
                                        {applicantType === 'COUNSELING' ? 'Counseling Enquiry ID' : 'Application Number'}
                                    </span>
                                    <span className="font-mono font-bold text-sm text-blue-900">{submittedData.enquiry_no}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopyRef(submittedData.enquiry_no)}
                                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer"
                                >
                                    {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                                    <span>{copiedRef ? 'Copied!' : 'Copy'}</span>
                                </button>
                            </div>
                        )}

                        <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-100 text-left max-w-md mx-auto text-xs space-y-2">
                            <span className="font-bold text-blue-900 block text-[11px] uppercase tracking-wider">Next Steps:</span>
                            {applicantType === 'COUNSELING' ? (
                                <>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                        1. Our career counselor will contact you at <b>{phone}</b> or <b>{email}</b> for your free 1-on-1 counseling session.
                                    </p>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                        2. Keep your Enquiry ID handy for future reference.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                        1. Our academic counselor will call you at <b>{phone}</b> to share batch schedules, syllabus brochure, and fee payment details.
                                    </p>
                                    <p className="text-slate-600 text-[11px] leading-relaxed">
                                        2. Once verified, your personalized Student/Intern Portal login credentials will be generated.
                                    </p>
                                </>
                            )}
                        </div>

                        <FormButton
                            type="button"
                            variant="primary"
                            onClick={() => setModalOpen(false)}
                            className="min-w-[120px]"
                        >
                            Done
                        </FormButton>
                    </div>
                )}
            </FormModal>

            {/* HIGH-GRADE FOOTER */}
            <footer id="contact" className="bg-[#0B192C] text-slate-300 border-t border-slate-800 pt-16 pb-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
                        {/* Column 1: Brand Info */}
                        <Reveal delay={100} className="space-y-4">
                            <div className="bg-white px-3 py-1.5 rounded-xl inline-flex items-center justify-center shadow-md border border-slate-700/60">
                                <img
                                    src="/zhahi-logo.png"
                                    onError={(e) => { e.currentTarget.src = 'https://zhahi.in/wp-content/uploads/2024/03/ZHAHI-final-LOGO-1.png'; }}
                                    alt="Zhahi Tech Training"
                                    className="h-8 w-auto object-contain"
                                    loading="lazy"
                                />
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                Zhahi Tech Training &amp; Zhahi Info Tech &bull; Leading technology education and software development institute empowering youth with high-impact software careers.
                            </p>
                        </Reveal>

                        {/* Column 2: Quick Links */}
                        <Reveal delay={200} className="space-y-3">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Quick Portals</h4>
                            <ul className="space-y-2 text-xs">
                                <li><Link to="/student/login" className="hover:text-blue-300 transition">Student Learning Portal</Link></li>
                                <li><Link to="/intern/login" className="hover:text-blue-300 transition">Intern Workspace Portal</Link></li>
                                <li><Link to="/login" className="hover:text-blue-300 transition">Staff, HR &amp; Admin Console</Link></li>
                            </ul>
                        </Reveal>

                        {/* Column 3: Popular Courses */}
                        <Reveal delay={300} className="space-y-3">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Programs</h4>
                            <ul className="space-y-2 text-xs">
                                <li><a href="#programs" className="hover:text-blue-300 transition">MERN Full Stack Web Development</a></li>
                                <li><a href="#programs" className="hover:text-blue-300 transition">Python AI &amp; Machine Learning</a></li>
                                <li><a href="#programs" className="hover:text-blue-300 transition">UI &amp; UX Product Design</a></li>
                                <li><a href="#programs" className="hover:text-blue-300 transition">Data Analytics &amp; Power BI</a></li>
                            </ul>
                        </Reveal>

                        {/* Column 4: Contact & Campus */}
                        <Reveal delay={400} className="space-y-3">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Campus Address</h4>
                            <div className="text-xs text-slate-400 space-y-2">
                                <p className="flex items-start gap-2">
                                    <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                                    <span>Zhahi Tech Training, Bungalowmedu, Theni, Tamil Nadu 625531</span>
                                </p>
                                <p className="flex items-center gap-2">
                                    <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                                    <span>+91 81228 11818 / +91 81229 75751</span>
                                </p>
                                <p className="flex items-center gap-2">
                                    <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                                    <span>info@zhahi.in</span>
                                </p>
                            </div>
                        </Reveal>
                    </div>

                    <Reveal delay={500} className="pt-8 border-t border-slate-800 text-center text-xs text-slate-500">
                        <p>&copy; {new Date().getFullYear()} Zhahi Tech Training &amp; Zhahi Info Tech. All rights reserved.</p>
                    </Reveal>
                </div>
            </footer>
        </div>
        </MotionConfig>
    );
};

export default LandingPage;
