import React, { useState, useEffect, useMemo } from 'react';
import { Upload, Mail } from 'lucide-react';
import api from '../../services/api';

const INTERN_MODES = [
    { value: 'Training mode', label: '1. Training mode' },
    { value: 'Guided mode', label: '2. Guided mode' },
    { value: 'Work mode', label: '3. Work mode' },
];

const InternshipManagement = () => {
    const [activeTab, setActiveTab] = useState('interns'); // 'interns', 'programs', 'tasks', 'reports'
    const [interns, setInterns] = useState([]);
    const [programs, setPrograms] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [dailyReports, setDailyReports] = useState([]);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters (default batchFilter is 'all' so all interns show)
    const [searchQuery, setSearchQuery] = useState('');
    const [batchFilter, setBatchFilter] = useState('all'); // 'unassigned' | 'assigned' | 'all'
    const [modeFilter, setModeFilter] = useState('all');
    const [programFilter, setProgramFilter] = useState('all');

    // Checkbox selection for batch assignment & email
    const [selectedInternIds, setSelectedInternIds] = useState([]);
    const [assignBatchModal, setAssignBatchModal] = useState(false);
    const [targetBatchId, setTargetBatchId] = useState('');
    const [targetVenue, setTargetVenue] = useState('Main Campus - Lab 1');
    const [assigningBatch, setAssigningBatch] = useState(false);

    // Real-time Email Modal
    const [emailModalOpen, setEmailModalOpen] = useState(false);
    const [emailRecipients, setEmailRecipients] = useState([]);
    const [emailSubject, setEmailSubject] = useState('');
    const [emailMessage, setEmailMessage] = useState('');
    const [emailAlsoNotify, setEmailAlsoNotify] = useState(true);
    const [emailSending, setEmailSending] = useState(false);
    const [emailFeedback, setEmailFeedback] = useState(null);

    // Modals
    const [newProgramModal, setNewProgramModal] = useState(false);
    const [newInternModal, setNewInternModal] = useState(false);
    const [editingIntern, setEditingIntern] = useState(null);
    const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
    const [bulkFile, setBulkFile] = useState(null);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [bulkError, setBulkError] = useState('');
    const [bulkResult, setBulkResult] = useState(null);
    const [assignTaskModal, setAssignTaskModal] = useState(false);
    const [selectedInternForTask, setSelectedInternForTask] = useState('');

    // Forms
    const [programForm, setProgramForm] = useState({
        title: '',
        department: 'Software Engineering',
        duration: '3 Months',
        start_date: '',
        end_date: '',
        internship_type: 'Full-time',
        description: '',
    });

    const emptyInternForm = {
        name: '',
        email: '',
        mobile_no: '',
        course: '',
        program_id: '',
        department: 'Software Engineering',
        mode: 'Training mode',
        timing: '',
        major: '',
        duration: '',
        institution: '',
        year_of_passing: '',
        date_of_birth: '',
        actual_start_month: '',
        actual_end_month: '',
        github_url: '',
        linkedin_url: '',
        project_count: 0,
        status: 'ACTIVE',
        english_class_taken: '',
        start_date: '',
        end_date: '',
    };

    const [internForm, setInternForm] = useState(emptyInternForm);

    const [taskForm, setTaskForm] = useState({
        intern_id: '',
        title: '',
        description: '',
        priority: 'MEDIUM',
        due_date: '',
    });

    const [msg, setMsg] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            const [intRes, progRes, taskRes, repRes, batchRes] = await Promise.all([
                api.get('/internships/interns'),
                api.get('/internships/programs'),
                api.get('/internships/tasks'),
                api.get('/internships/reports/daily'),
                api.get('/batches/').catch(() => ({ data: [] })),
            ]);
            setInterns(intRes.data);
            setPrograms(progRes.data);
            setTasks(taskRes.data);
            setDailyReports(repRes.data);
            setBatches(batchRes.data || []);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    const filteredInterns = useMemo(() => {
        return interns.filter((i) => {
            const isAssigned = Boolean(i.batch_id || i.batch_name);
            if (batchFilter === 'unassigned' && isAssigned) return false;
            if (batchFilter === 'assigned' && !isAssigned) return false;
            if (modeFilter !== 'all' && (i.mode || 'Training mode').trim().toLowerCase() !== modeFilter.toLowerCase()) return false;
            if (programFilter !== 'all' && String(i.program_id || '') !== String(programFilter)) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const match =
                    (i.name || '').toLowerCase().includes(q) ||
                    (i.email || '').toLowerCase().includes(q) ||
                    (i.intern_id || '').toLowerCase().includes(q) ||
                    (i.department || '').toLowerCase().includes(q) ||
                    (i.program_title || '').toLowerCase().includes(q) ||
                    (i.batch_name || '').toLowerCase().includes(q) ||
                    (i.mentor_name || '').toLowerCase().includes(q) ||
                    (i.mode || '').toLowerCase().includes(q);
                if (!match) return false;
            }
            return true;
        });
    }, [interns, batchFilter, modeFilter, programFilter, searchQuery]);

    const toggleInternSelect = (id) => {
        setSelectedInternIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const allVisibleSelected =
        filteredInterns.length > 0 &&
        filteredInterns.every((i) => selectedInternIds.includes(i.id));

    const toggleSelectAllInterns = () => {
        if (allVisibleSelected) {
            const visibleIds = new Set(filteredInterns.map((i) => i.id));
            setSelectedInternIds((prev) => prev.filter((id) => !visibleIds.has(id)));
        } else {
            const merged = new Set([...selectedInternIds, ...filteredInterns.map((i) => i.id)]);
            setSelectedInternIds(Array.from(merged));
        }
    };

    const handleOpenAssignModal = () => {
        if (selectedInternIds.length === 0) {
            alert('Please select at least one intern using the checkboxes in the table.');
            return;
        }
        setTargetBatchId(batches[0]?.id || '');
        setTargetVenue('Main Campus - Lab 1');
        setAssignBatchModal(true);
    };

    const handleAssignBatch = async (e) => {
        e.preventDefault();
        if (!targetBatchId || selectedInternIds.length === 0) return;
        setAssigningBatch(true);
        try {
            const res = await api.post(`/batches/${targetBatchId}/assign`, {
                intern_ids: selectedInternIds,
                venue: targetVenue.trim(),
            });
            setMsg(res.data?.message || 'Interns assigned to batch successfully!');
            setAssignBatchModal(false);
            setSelectedInternIds([]);
            fetchData();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to assign batch');
        } finally {
            setAssigningBatch(false);
        }
    };

    const handleOpenEmailModal = (singleIntern = null) => {
        const list = singleIntern
            ? [singleIntern]
            : interns.filter((i) => selectedInternIds.includes(i.id));
        if (list.length === 0) {
            alert('Please select at least one intern using the checkboxes in the table.');
            return;
        }
        setEmailRecipients(list.map((i) => ({ name: i.name, email: i.email })));
        setEmailSubject('');
        setEmailMessage('');
        setEmailFeedback(null);
        setEmailModalOpen(true);
    };

    const handleSendEmail = async (e) => {
        e.preventDefault();
        setEmailSending(true);
        setEmailFeedback(null);
        try {
            const res = await api.post('/notifications/send-email', {
                recipients: emailRecipients,
                subject: emailSubject,
                message: emailMessage,
                also_notify: emailAlsoNotify,
            });
            setEmailFeedback({ type: 'success', data: res.data });
            setMsg(`Email sent to ${res.data.sent_count} intern(s)!`);
            setTimeout(() => setMsg(''), 5000);
        } catch (err) {
            setEmailFeedback({
                type: 'error',
                message: err.response?.data?.detail || 'Failed to send email',
            });
        } finally {
            setEmailSending(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreateProgram = async (e) => {
        e.preventDefault();
        try {
            await api.post('/internships/programs', programForm);
            setMsg('Internship program created successfully!');
            setNewProgramModal(false);
            setProgramForm({ title: '', department: 'Software Engineering', duration: '3 Months', start_date: '', end_date: '', internship_type: 'Full-time', description: '' });
            fetchData();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to create program');
        }
    };

    const handleRegisterIntern = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/internships/interns', internForm);
            setMsg(`Intern registered successfully! Default password is ${res.data.default_password}`);
            setNewInternModal(false);
            setInternForm(emptyInternForm);
            fetchData();
            setTimeout(() => setMsg(''), 6000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to register intern');
        }
    };

    const openEditIntern = (intern) => {
        setEditingIntern(intern);
        setInternForm({
            name: intern.name || '',
            email: intern.email || '',
            mobile_no: intern.mobile_no || '',
            course: intern.course || intern.program_title || '',
            program_id: intern.program_id || '',
            department: intern.department || 'Software Engineering',
            mode: intern.mode || 'Training mode',
            timing: intern.timing || '',
            major: intern.major || '',
            duration: intern.duration || '',
            institution: intern.institution || '',
            year_of_passing: intern.year_of_passing ?? '',
            date_of_birth: intern.date_of_birth || '',
            actual_start_month: intern.actual_start_month || '',
            actual_end_month: intern.actual_end_month || '',
            github_url: intern.github_url || '',
            linkedin_url: intern.linkedin_url || '',
            project_count: intern.project_count ?? 0,
            status: intern.status || 'ACTIVE',
            english_class_taken: intern.english_class_taken || '',
            start_date: intern.start_date || '',
            end_date: intern.end_date || '',
        });
    };

    const handleUpdateIntern = async (e) => {
        e.preventDefault();
        if (!editingIntern) return;
        try {
            await api.put(`/internships/interns/${editingIntern.id}`, internForm);
            setMsg('Intern updated successfully!');
            setEditingIntern(null);
            setInternForm(emptyInternForm);
            fetchData();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to update intern');
        }
    };

    const handleInternBulkUpload = async (e) => {
        e.preventDefault();
        if (!bulkFile) return;
        setBulkLoading(true);
        setBulkError('');
        setBulkResult(null);
        try {
            const formData = new FormData();
            formData.append('file', bulkFile);
            const res = await api.post('/internships/interns/bulk-upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setBulkResult(res.data);
            if (res.data.created > 0 || res.data.updated > 0) {
                fetchData();
            }
        } catch (err) {
            setBulkError(err.response?.data?.detail || 'Bulk upload failed');
        } finally {
            setBulkLoading(false);
        }
    };

    const handleAssignTask = async (e) => {
        e.preventDefault();
        try {
            await api.post('/internships/tasks', taskForm);
            setMsg('Task assigned to intern successfully!');
            setAssignTaskModal(false);
            setTaskForm({ intern_id: '', title: '', description: '', priority: 'MEDIUM', due_date: '' });
            fetchData();
            setTimeout(() => setMsg(''), 4000);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to assign task');
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Loading internship administration...</div>;

    if (newInternModal || editingIntern) {
        const isEdit = Boolean(editingIntern);
        const closeInternModal = () => {
            setNewInternModal(false);
            setEditingIntern(null);
            setInternForm(emptyInternForm);
        };
        return (
            <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                    <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                        <h2 className="text-base font-bold text-slate-900">{isEdit ? `Edit Intern — ${editingIntern.name}` : 'Register New Intern'}</h2>
                        <button onClick={closeInternModal} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs cursor-pointer">✕ Back</button>
                    </div>
                    <form onSubmit={isEdit ? handleUpdateIntern : handleRegisterIntern} className="space-y-4 text-xs flex-1 overflow-y-auto pr-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Name {!isEdit && <span className="text-rose-500">*</span>}</label>
                                <input type="text" required={!isEdit} value={internForm.name} onChange={e => setInternForm({ ...internForm, name: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="e.g. Ananya Sharma" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Phone.No</label>
                                <input type="text" value={internForm.mobile_no} onChange={e => setInternForm({ ...internForm, mobile_no: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="+91 9876543210" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Gmail / Email</label>
                                <input type="email" disabled={isEdit} value={internForm.email} onChange={e => setInternForm({ ...internForm, email: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white disabled:bg-slate-100" placeholder="ananya@gmail.com" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Course</label>
                                <input type="text" value={internForm.course} onChange={e => setInternForm({ ...internForm, course: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="e.g. Full Stack Development" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Timing</label>
                                <input type="text" value={internForm.timing} onChange={e => setInternForm({ ...internForm, timing: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="e.g. 11:00-1:00" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Major</label>
                                <input type="text" value={internForm.major} onChange={e => setInternForm({ ...internForm, major: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="e.g. B.Sc(CS)" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Duration</label>
                                <input type="text" value={internForm.duration} onChange={e => setInternForm({ ...internForm, duration: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="e.g. MAR-24 - AUG-24" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Institution</label>
                                <input type="text" value={internForm.institution} onChange={e => setInternForm({ ...internForm, institution: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="College / School name" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Year of passing</label>
                                <input type="number" value={internForm.year_of_passing} onChange={e => setInternForm({ ...internForm, year_of_passing: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white" placeholder="2025" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">DOB</label>
                                <input type="date" value={internForm.date_of_birth} onChange={e => setInternForm({ ...internForm, date_of_birth: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">DOJ (Start Date)</label>
                                <input type="date" value={internForm.start_date} onChange={e => setInternForm({ ...internForm, start_date: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                                <input type="date" value={internForm.end_date} onChange={e => setInternForm({ ...internForm, end_date: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Actual Start Month</label>
                                <input type="text" value={internForm.actual_start_month} onChange={e => setInternForm({ ...internForm, actual_start_month: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" placeholder="e.g. 01/12/2025" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Actual End Month</label>
                                <input type="text" value={internForm.actual_end_month} onChange={e => setInternForm({ ...internForm, actual_end_month: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" placeholder="e.g. April 2026" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Github</label>
                                <input type="text" value={internForm.github_url} onChange={e => setInternForm({ ...internForm, github_url: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" placeholder="https://github.com/..." />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">LinkedIn</label>
                                <input type="text" value={internForm.linkedin_url} onChange={e => setInternForm({ ...internForm, linkedin_url: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" placeholder="https://www.linkedin.com/in/..." />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Project Count</label>
                                <input type="number" value={internForm.project_count} onChange={e => setInternForm({ ...internForm, project_count: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" placeholder="0" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                                <select value={internForm.status} onChange={e => setInternForm({ ...internForm, status: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-white">
                                    <option value="ACTIVE">ACTIVE</option>
                                    <option value="Current">Current</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Backlog">Backlog</option>
                                    <option value="Cancelled">Cancelled</option>
                                    <option value="ON_HOLD">ON_HOLD</option>
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">English Class Taken</label>
                                <select value={internForm.english_class_taken} onChange={e => setInternForm({ ...internForm, english_class_taken: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-white">
                                    <option value="">Select</option>
                                    <option value="Yes">Yes</option>
                                    <option value="No">No</option>
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Department</label>
                                <input type="text" value={internForm.department} onChange={e => setInternForm({ ...internForm, department: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5" />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Program</label>
                                <select value={internForm.program_id} onChange={e => setInternForm({ ...internForm, program_id: e.target.value ? parseInt(e.target.value) : '' })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-white">
                                    <option value="">Select Program</option>
                                    {programs.map(p => (
                                        <option key={p.id} value={p.id}>{p.title}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1.5">Mode <span className="text-rose-500">*</span></label>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {INTERN_MODES.map((m) => {
                                    const active = internForm.mode === m.value;
                                    return (
                                        <button
                                            key={m.value}
                                            type="button"
                                            onClick={() => setInternForm({ ...internForm, mode: m.value })}
                                            className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer text-center ${
                                                active
                                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                                            }`}
                                        >
                                            {m.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                            <button type="button" onClick={closeInternModal} className="px-4 py-2 rounded-xl text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                            <button type="submit" className="px-4 py-2 rounded-xl text-white font-bold bg-[#0B192C] hover:bg-blue-900 cursor-pointer">
                                {isEdit ? 'Save Changes' : 'Register Intern'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (newProgramModal) {
        return (
            <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                    <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                        <h2 className="text-base font-bold text-slate-900">Create Internship Program</h2>
                        <button onClick={() => setNewProgramModal(false)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs cursor-pointer">✕ Back</button>
                    </div>
                    <form onSubmit={handleCreateProgram} className="space-y-4 text-xs flex-1 overflow-y-auto pr-1">
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Program Title</label>
                            <input
                                type="text"
                                required
                                value={programForm.title}
                                onChange={e => setProgramForm({ ...programForm, title: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                placeholder="e.g. AI & Cloud Architecture Internship"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Department</label>
                                <input
                                    type="text"
                                    required
                                    value={programForm.department}
                                    onChange={e => setProgramForm({ ...programForm, department: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Duration</label>
                                <input
                                    type="text"
                                    required
                                    value={programForm.duration}
                                    onChange={e => setProgramForm({ ...programForm, duration: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5"
                                    placeholder="3 Months"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                                <input
                                    type="date"
                                    required
                                    value={programForm.start_date}
                                    onChange={e => setProgramForm({ ...programForm, start_date: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                                <input
                                    type="date"
                                    required
                                    value={programForm.end_date}
                                    onChange={e => setProgramForm({ ...programForm, end_date: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                            <button type="button" onClick={() => setNewProgramModal(false)} className="px-4 py-2 rounded-xl text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                            <button type="submit" className="px-4 py-2 rounded-xl text-white font-bold bg-[#0B192C] hover:bg-blue-900 cursor-pointer">Create Program</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (assignTaskModal) {
        return (
            <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                    <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                        <h2 className="text-base font-bold text-slate-900">Assign Sprint Task to Intern</h2>
                        <button onClick={() => setAssignTaskModal(false)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs cursor-pointer">✕ Back</button>
                    </div>
                    <form onSubmit={handleAssignTask} className="space-y-4 text-xs flex-1 overflow-y-auto pr-1">
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Select Intern</label>
                            <select
                                required
                                value={taskForm.intern_id}
                                onChange={e => setTaskForm({ ...taskForm, intern_id: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl p-2.5 bg-white"
                            >
                                <option value="">Select Intern</option>
                                {interns.map(i => (
                                    <option key={i.id} value={i.id}>{i.name} ({i.intern_id})</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Task Title</label>
                            <input
                                type="text"
                                required
                                value={taskForm.title}
                                onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                                placeholder="e.g. Implement PostgreSQL Indexing"
                            />
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1">Task Description</label>
                            <textarea
                                rows="3"
                                value={taskForm.description}
                                onChange={e => setTaskForm({ ...taskForm, description: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl p-2.5 focus:bg-white"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                                <select
                                    value={taskForm.priority}
                                    onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-white"
                                >
                                    <option value="LOW">LOW</option>
                                    <option value="MEDIUM">MEDIUM</option>
                                    <option value="HIGH">HIGH</option>
                                    <option value="URGENT">URGENT</option>
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Due Date</label>
                                <input
                                    type="date"
                                    value={taskForm.due_date}
                                    onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })}
                                    className="w-full border border-slate-200 rounded-xl p-2.5"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                            <button type="button" onClick={() => setAssignTaskModal(false)} className="px-4 py-2 rounded-xl text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                            <button type="submit" className="px-4 py-2 rounded-xl text-white font-bold bg-[#0B192C] hover:bg-blue-900 cursor-pointer">Assign Task</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (assignBatchModal) {
        return (
            <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                <div className="bg-white rounded-2xl w-full p-6 shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                    <div className="shrink-0 flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                        <div>
                            <h2 className="text-base font-bold text-slate-900">Assign Interns to Batch</h2>
                            <p className="text-[11px] text-slate-500">{selectedInternIds.length} intern(s) selected</p>
                        </div>
                        <button onClick={() => setAssignBatchModal(false)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs cursor-pointer">✕ Back</button>
                    </div>
                    <form onSubmit={handleAssignBatch} className="space-y-4 text-xs flex-1 overflow-y-auto pr-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1.5">Select Target Batch <span className="text-rose-500">*</span></label>
                                <select
                                    required
                                    value={targetBatchId}
                                    onChange={(e) => setTargetBatchId(e.target.value)}
                                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-white"
                                >
                                    <option value="">-- Choose Batch --</option>
                                    {batches.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.name} {b.course?.name ? `(${b.course.name})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1.5">Select / Enter Venue <span className="text-rose-500">*</span></label>
                                <input
                                    type="text"
                                    required
                                    list="intern-venue-options"
                                    value={targetVenue}
                                    onChange={(e) => setTargetVenue(e.target.value)}
                                    placeholder="e.g. Main Campus - Lab 1"
                                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-white"
                                />
                                <datalist id="intern-venue-options">
                                    <option value="Main Campus - Lab 1" />
                                    <option value="Main Campus - Lab 2" />
                                    <option value="Seminar Hall" />
                                    <option value="Online / Google Meet" />
                                    <option value="Online / Zoom" />
                                    <option value="Branch Office" />
                                </datalist>
                            </div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1.5">
                            <p className="font-bold text-slate-700">Selected Interns ({selectedInternIds.length}):</p>
                            <ul className="space-y-1 max-h-60 overflow-y-auto">
                                {interns.filter(i => selectedInternIds.includes(i.id)).map(i => (
                                    <li key={i.id} className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-100">
                                        <span className="font-semibold text-slate-800">{i.name} ({i.intern_id})</span>
                                        <span className="text-slate-500">{i.mode || 'Training mode'}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                            <button type="button" onClick={() => setAssignBatchModal(false)} className="px-4 py-2 rounded-xl text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                            <button type="submit" disabled={assigningBatch} className="px-4 py-2 rounded-xl text-white font-bold bg-emerald-600 hover:bg-emerald-700 cursor-pointer disabled:opacity-60">
                                {assigningBatch ? 'Assigning...' : 'Confirm Assign'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (emailModalOpen) {
        return (
            <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                                <Mail className="w-4 h-4" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-[#0B192C]">Send Real-Time Email to Interns</h2>
                                <p className="text-xs text-slate-500">{emailRecipients.length} recipient(s) selected</p>
                            </div>
                        </div>
                        <button onClick={() => setEmailModalOpen(false)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs cursor-pointer">✕ Back</button>
                    </div>
                    <form id="send-intern-email-form" onSubmit={handleSendEmail} className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-xs">
                        {emailFeedback?.type === 'error' && (
                            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{emailFeedback.message}</div>
                        )}
                        {emailFeedback?.type === 'success' && (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700">
                                Sent: {emailFeedback.data.sent_count} | Skipped: {emailFeedback.data.skipped?.length || 0} | Failed: {emailFeedback.data.failed?.length || 0}
                            </div>
                        )}
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1.5">Recipients</label>
                            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                                {emailRecipients.map((r, idx) => (
                                    <span key={idx} className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                                        !r.email || r.email.endsWith('@noemail.zhahi.local')
                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                            : 'bg-white text-slate-700 border-slate-200'
                                    }`}>
                                        {r.name} ({r.email || 'no email'})
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1.5">Subject <span className="text-rose-500">*</span></label>
                            <input
                                type="text"
                                required
                                value={emailSubject}
                                onChange={(e) => setEmailSubject(e.target.value)}
                                placeholder="e.g. Internship Batch & Schedule Update"
                                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block font-semibold text-slate-700 mb-1.5">Message <span className="text-rose-500">*</span> <span className="text-slate-400 font-normal">(Use {'{{name}}'} for personalization)</span></label>
                            <textarea
                                required
                                rows={6}
                                value={emailMessage}
                                onChange={(e) => setEmailMessage(e.target.value)}
                                placeholder="Hi {{name}},&#10;&#10;Write your message here..."
                                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <label className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                            <input
                                type="checkbox"
                                checked={emailAlsoNotify}
                                onChange={(e) => setEmailAlsoNotify(e.target.checked)}
                                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                            />
                            Also send in-app notification to intern portal
                        </label>
                    </form>
                    <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                        <button type="button" onClick={() => setEmailModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition cursor-pointer">Cancel</button>
                        <button type="submit" form="send-intern-email-form" disabled={emailSending} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer">
                            <Mail className="w-4 h-4" />
                            {emailSending ? 'Sending...' : 'Send Email'}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (bulkUploadOpen) {
        return (
            <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full flex-1 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
                        <div>
                            <h2 className="text-lg font-bold text-[#0B192C]">Bulk Upload Interns</h2>
                            <p className="text-xs text-slate-500 mt-0.5">Import or update interns using the 21-column Excel template</p>
                        </div>
                        <button
                            onClick={() => { setBulkUploadOpen(false); setBulkError(''); setBulkResult(null); setBulkFile(null); }}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs cursor-pointer"
                        >
                            ✕ Back
                        </button>
                    </div>
                    <form id="bulk-upload-interns-form" onSubmit={handleInternBulkUpload} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                        {bulkError && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{bulkError}</div>}
                        {bulkResult && (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700">
                                Created: {bulkResult.created} | Updated: {bulkResult.updated || 0} | Errors: {bulkResult.errors?.length || 0}
                                {bulkResult.errors?.length > 0 && (
                                    <ul className="mt-2 list-disc list-inside text-red-600 text-xs max-h-48 overflow-y-auto">
                                        {bulkResult.errors.map((e, i) => <li key={i}>{e}</li>)}
                                    </ul>
                                )}
                            </div>
                        )}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Upload Excel File (.xlsx)</label>
                            <input
                                type="file"
                                accept=".xlsx,.xls"
                                onChange={e => setBulkFile(e.target.files[0])}
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 bg-slate-50"
                            />
                            <p className="text-xs text-slate-400">
                                Columns: S.No, Name, Phone.No, Course, DOJ, Gmail, Batch, Timing, Mode, Major, Duration, Institution, Year of passing, DOB, Actual Start Month, Actual End Month, Github, LinkedIn, Project Count, Status, English Class Taken
                            </p>
                        </div>
                    </form>
                    <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
                        <button
                            type="button"
                            onClick={() => { setBulkUploadOpen(false); setBulkError(''); setBulkResult(null); setBulkFile(null); }}
                            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="bulk-upload-interns-form"
                            disabled={bulkLoading || !bulkFile}
                            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-60 cursor-pointer inline-flex items-center gap-2"
                        >
                            <Upload className="w-4 h-4" />
                            {bulkLoading ? 'Uploading...' : 'Upload'}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Internship Management</h2>
                    <p className="text-slate-500 text-sm mt-0.5">
                        {interns.length} intern{interns.length !== 1 ? 's' : ''} enrolled
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        onClick={() => setBulkUploadOpen(true)}
                        className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition cursor-pointer"
                    >
                        <Upload className="w-4 h-4 text-slate-600" />
                        Bulk Upload
                    </button>
                    <button
                        onClick={() => setNewProgramModal(true)}
                        className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition cursor-pointer"
                    >
                        + New Program
                    </button>
                    <button
                        onClick={() => setNewInternModal(true)}
                        className="inline-flex items-center gap-2 bg-[#0B192C] hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md transition cursor-pointer"
                    >
                        + Register Intern
                    </button>
                </div>
            </div>

            {msg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold">
                    ✅ {msg}
                </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 gap-2">
                {[
                    { id: 'interns', label: `Active Interns (${interns.length})` },
                    { id: 'programs', label: `Programs (${programs.length})` },
                    { id: 'tasks', label: `Sprint Tasks (${tasks.length})` },
                    { id: 'reports', label: `Daily Standup Reports (${dailyReports.length})` },
                ].map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`px-4 py-2.5 text-xs font-bold border-b-2 transition -mb-px ${
                            activeTab === t.id
                                ? 'border-indigo-600 text-indigo-700'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Tab 1: Interns List */}
            {activeTab === 'interns' && (
                <div>
                    {/* Filter & Batch Assign Bar */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5 flex-1">
                            <div className="relative flex-1 min-w-[220px]">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search by name, mobile, email, course, batch..."
                                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 bg-slate-50 focus:bg-white"
                                />
                            </div>
                            <select
                                value={batchFilter}
                                onChange={(e) => {
                                    setBatchFilter(e.target.value);
                                    setSelectedInternIds([]);
                                }}
                                className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="all">All Interns</option>
                                <option value="unassigned">Unassigned</option>
                                <option value="assigned">Assigned to Batch</option>
                            </select>
                            <select
                                value={modeFilter}
                                onChange={(e) => setModeFilter(e.target.value)}
                                className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="all">All Modes</option>
                                {INTERN_MODES.map((m) => (
                                    <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                            </select>
                            <select
                                value={programFilter}
                                onChange={(e) => setProgramFilter(e.target.value)}
                                className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="all">All Programs</option>
                                {programs.map((p) => (
                                    <option key={p.id} value={p.id}>{p.title}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            {selectedInternIds.length > 0 && (
                                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1.5 rounded-lg border border-indigo-200">
                                    {selectedInternIds.length} selected
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={() => handleOpenEmailModal(null)}
                                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition cursor-pointer inline-flex items-center gap-1.5"
                            >
                                <Mail className="w-3.5 h-3.5" />
                                Send Mail {selectedInternIds.length > 0 ? `(${selectedInternIds.length})` : ''}
                            </button>
                            <button
                                type="button"
                                onClick={handleOpenAssignModal}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition cursor-pointer"
                            >
                                Assign {selectedInternIds.length > 0 ? `(${selectedInternIds.length})` : ''}
                            </button>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse" style={{ minWidth: '2200px' }}>
                                <thead>
                                    <tr className="bg-slate-50/90 border-b border-slate-200/80">
                                        <th className="px-3 py-3.5 w-11 text-center">
                                            <input
                                                type="checkbox"
                                                checked={allVisibleSelected}
                                                onChange={toggleSelectAllInterns}
                                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer align-middle"
                                                title="Select all visible interns"
                                            />
                                        </th>
                                        {[
                                            'S.No', 'Name', 'Phone.No', 'Course', 'DOJ', 'Gmail', 'Batch', 'Timing',
                                            'Mode', 'Major', 'Duration', 'Institution', 'Year of passing', 'DOB',
                                            'Actual Start Month', 'Actual End Month', 'Github', 'LinkedIn',
                                            'Project Count', 'Status', 'English Class Taken', 'Actions'
                                        ].map(h => (
                                            <th key={h} className={`text-[11px] font-bold text-slate-500 uppercase tracking-wider px-3 py-3.5 whitespace-nowrap ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs">
                                    {filteredInterns.length === 0 ? (
                                        <tr>
                                            <td colSpan="23" className="py-16 text-center text-slate-400">
                                                No interns match the current filter
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredInterns.map((i, idx) => {
                                            const isChecked = selectedInternIds.includes(i.id);
                                            const githubHref = i.github_url ? (i.github_url.startsWith('http') ? i.github_url : `https://${i.github_url}`) : null;
                                            const linkedinHref = i.linkedin_url ? (i.linkedin_url.startsWith('http') ? i.linkedin_url : `https://${i.linkedin_url}`) : null;
                                            return (
                                                <tr key={i.id} className={`hover:bg-indigo-50/40 transition-colors ${isChecked ? 'bg-indigo-50/50' : idx % 2 !== 0 ? 'bg-slate-50/40' : 'bg-white'}`}>
                                                    <td className="px-3 py-3 text-center">
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() => toggleInternSelect(i.id)}
                                                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer align-middle"
                                                        />
                                                    </td>
                                                    <td className="px-3 py-3 font-semibold text-slate-500 whitespace-nowrap">{idx + 1}</td>
                                                    <td className="px-3 py-3 font-semibold text-slate-800 whitespace-nowrap">{i.name}</td>
                                                    <td className="px-3 py-3 font-mono text-slate-600 whitespace-nowrap">{i.mobile_no || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-700 font-medium whitespace-nowrap">{i.course || i.program_title || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.start_date || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.email || '—'}</td>
                                                    <td className="px-3 py-3 whitespace-nowrap">
                                                        {i.batch_name ? (
                                                            <div className="flex flex-col gap-0.5">
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 w-fit">
                                                                    {i.batch_name}
                                                                </span>
                                                                {i.venue && (
                                                                    <span className="text-[10px] text-slate-500 font-medium">📍 {i.venue}</span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">
                                                                Unassigned
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.timing || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.mode || 'Training mode'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.major || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.duration || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap max-w-[220px] truncate" title={i.institution || ''}>{i.institution || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.year_of_passing || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.date_of_birth || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.actual_start_month || '—'}</td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{i.actual_end_month || '—'}</td>
                                                    <td className="px-3 py-3 whitespace-nowrap max-w-[180px] truncate">
                                                        {githubHref ? (
                                                            <a href={githubHref} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline" title={i.github_url}>
                                                                {i.github_url}
                                                            </a>
                                                        ) : '—'}
                                                    </td>
                                                    <td className="px-3 py-3 whitespace-nowrap max-w-[180px] truncate">
                                                        {linkedinHref ? (
                                                            <a href={linkedinHref} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline" title={i.linkedin_url}>
                                                                {i.linkedin_url}
                                                            </a>
                                                        ) : '—'}
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-700 font-semibold whitespace-nowrap text-center">{i.project_count ?? 0}</td>
                                                    <td className="px-3 py-3 whitespace-nowrap">
                                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                                            i.status === 'Completed' || i.status === 'COMPLETED'
                                                                ? 'bg-blue-100 text-blue-700'
                                                                : i.status === 'Cancelled' || i.status === 'TERMINATED'
                                                                    ? 'bg-red-100 text-red-600'
                                                                    : i.status === 'Backlog' || i.status === 'ON_HOLD'
                                                                        ? 'bg-amber-100 text-amber-700'
                                                                        : 'bg-emerald-100 text-emerald-700'
                                                        }`}>
                                                            {i.status || 'ACTIVE'}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap text-center">{i.english_class_taken || '—'}</td>
                                                    <td className="px-3 py-3 whitespace-nowrap">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <button
                                                                onClick={() => handleOpenEmailModal(i)}
                                                                title="Send Email"
                                                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                                                            >
                                                                <Mail className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => openEditIntern(i)}
                                                                title="Edit"
                                                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    setTaskForm({ ...taskForm, intern_id: i.id });
                                                                    setAssignTaskModal(true);
                                                                }}
                                                                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-lg text-[11px] transition cursor-pointer"
                                                            >
                                                                + Task
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50">
                            <p className="text-xs text-slate-400">Showing {filteredInterns.length} of {interns.length} interns</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 2: Programs */}
            {activeTab === 'programs' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {programs.map((p) => (
                        <div key={p.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                            <div>
                                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                                    {p.department}
                                </span>
                                <h3 className="text-base font-bold text-slate-900 mt-2">{p.title}</h3>
                                <p className="text-xs text-slate-500 mt-1">{p.description || 'Intensive professional training internship.'}</p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 flex justify-between">
                                <span>Duration: <strong>{p.duration}</strong></span>
                                <span>Enrolled: <strong>{p.intern_count} Interns</strong></span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Tab 3: Tasks */}
            {activeTab === 'tasks' && (
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 font-semibold">
                                    <th className="p-3.5 pl-5">Task Title</th>
                                    <th className="p-3.5">Assigned Intern</th>
                                    <th className="p-3.5">Priority</th>
                                    <th className="p-3.5">Due Date</th>
                                    <th className="p-3.5">Status</th>
                                    <th className="p-3.5">Deliverable</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {tasks.map((t) => (
                                    <tr key={t.id} className="hover:bg-slate-50/70 transition">
                                        <td className="p-3.5 pl-5 font-bold text-slate-900">{t.title}</td>
                                        <td className="p-3.5 text-slate-700">{t.intern_name}</td>
                                        <td className="p-3.5">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                t.priority === 'HIGH' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                                            }`}>
                                                {t.priority}
                                            </span>
                                        </td>
                                        <td className="p-3.5 text-slate-600">{t.due_date || 'No deadline'}</td>
                                        <td className="p-3.5">
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                                                {t.status}
                                            </span>
                                        </td>
                                        <td className="p-3.5">
                                            {t.submission_link ? (
                                                <a href={t.submission_link} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline font-semibold">
                                                    Review Work →
                                                </a>
                                            ) : (
                                                <span className="text-slate-400">Pending</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Tab 4: Daily Reports */}
            {activeTab === 'reports' && (
                <div className="space-y-3">
                    {dailyReports.map((r) => (
                        <div key={r.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                                <span className="text-sm font-bold text-slate-800">{r.intern_name} • {r.report_date}</span>
                                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">{r.status}</span>
                            </div>
                            <p className="text-xs text-slate-700 font-medium mb-1"><strong>Tasks Completed:</strong> {r.tasks_completed}</p>
                            <p className="text-xs text-slate-600">{r.work_description}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default InternshipManagement;
