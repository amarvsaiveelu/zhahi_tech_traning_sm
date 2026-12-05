import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Tasks = () => {
    const { user } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [staff, setStaff] = useState([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [aiGenerating, setAiGenerating] = useState(false);
    const [message, setMessage] = useState('');
    
    // New Task Form state
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [assignedToId, setAssignedToId] = useState('');
    const [dueDate, setDueDate] = useState('');

    const isSuperAdmin = user?.role?.name === 'SuperAdmin';

    const fetchTasks = async () => {
        setLoading(true);
        try {
            const res = await api.get('/tasks/');
            setTasks(res.data);
        } catch (err) {
            console.error("Failed to load tasks", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchStaff = async () => {
        if (!isSuperAdmin) return;
        try {
            const res = await api.get('/staff/');
            setStaff(res.data);
            if (res.data.length > 0) {
                setAssignedToId(res.data[0].id);
            }
        } catch (err) {
            console.error("Failed to load staff list", err);
        }
    };

    useEffect(() => {
        fetchTasks();
        fetchStaff();
    }, [isSuperAdmin]);

    const handleCreateTask = async (e) => {
        e.preventDefault();
        setCreating(true);
        setMessage('');
        try {
            await api.post('/tasks/', {
                title,
                description,
                assigned_to_id: assignedToId,
                due_date: dueDate || null,
                status: 'PENDING'
            });
            setMessage('Task created successfully!');
            setTitle('');
            setDescription('');
            fetchTasks();
        } catch (err) {
            console.error("Create task error", err);
            setMessage('Failed to create task.');
        } finally {
            setCreating(false);
        }
    };

    const handleToggleStatus = async (task) => {
        const newStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
        try {
            await api.put(`/tasks/${task.id}`, {
                status: newStatus
            });
            fetchTasks();
        } catch (err) {
            console.error("Failed to update status", err);
        }
    };

    const handleDeleteTask = async (id) => {
        if (!window.confirm("Are you sure you want to delete this task?")) return;
        try {
            await api.delete(`/tasks/${id}`);
            fetchTasks();
        } catch (err) {
            console.error("Failed to delete task", err);
        }
    };

    const handleTriggerAi = async () => {
        setAiGenerating(true);
        setMessage('');
        try {
            const res = await api.post('/tasks/ai-suggest');
            setMessage(res.data.message);
            fetchTasks();
        } catch (err) {
            console.error("AI trigger failed", err);
            setMessage('Failed to generate AI suggestions.');
        } finally {
            setAiGenerating(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left/Middle Task List columns */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Daily Staff Tasks</h2>
                        <p className="text-slate-500 text-sm">Assign and manage staff tasks here</p>
                    </div>
                    {isSuperAdmin && (
                        <button
                            onClick={handleTriggerAi}
                            disabled={aiGenerating}
                            className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-xl transition shadow-md flex items-center gap-1.5 whitespace-nowrap"
                        >
                            🤖 {aiGenerating ? 'AI Generating...' : 'Ask AI Task Assistant'}
                        </button>
                    )}
                </div>

                {message && (
                    <div className="mb-4 p-3 bg-indigo-50 border border-indigo-100 text-indigo-800 rounded-xl text-sm">
                        {message}
                    </div>
                )}

                {loading ? (
                    <div className="py-16 text-center text-slate-400">Loading daily tasks...</div>
                ) : tasks.length === 0 ? (
                    <div className="py-16 text-center text-slate-400">No tasks assigned yet.</div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {tasks.map(task => (
                            <div key={task.id} className="flex items-start gap-4 p-4 rounded-xl border border-slate-100 hover:shadow-sm transition bg-slate-50/50">
                                <input
                                    type="checkbox"
                                    checked={task.status === 'COMPLETED'}
                                    onChange={() => handleToggleStatus(task)}
                                    className="w-5 h-5 rounded-lg border-slate-300 text-indigo-600 focus:ring-indigo-500 mt-1 cursor-pointer"
                                />
                                <div className="flex-1 min-w-0">
                                    <h4 className={`font-semibold text-slate-800 text-sm ${task.status === 'COMPLETED' ? 'line-through text-slate-400' : ''}`}>
                                        {task.title}
                                    </h4>
                                    {task.description && (
                                        <p className={`text-slate-500 text-xs mt-1 ${task.status === 'COMPLETED' ? 'line-through text-slate-300' : ''}`}>
                                            {task.description}
                                        </p>
                                    )}
                                    <div className="flex items-center gap-3 mt-2.5">
                                        {task.due_date && <span className="text-slate-400 text-xs font-medium">📅 Due: {task.due_date}</span>}
                                        {task.is_ai_generated === "true" && (
                                            <span className="bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                🤖 AI Recommendation
                                            </span>
                                        )}
                                    </div>
                                </div>
                                {isSuperAdmin && (
                                    <button
                                        onClick={() => handleDeleteTask(task.id)}
                                        className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Right Create task Column (Admin Only) */}
            {isSuperAdmin && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-100 h-fit">
                    <h3 className="font-bold text-slate-800 text-lg mb-4">Assign New Task</h3>
                    <form onSubmit={handleCreateTask} className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Task Title</label>
                            <input
                                type="text"
                                required
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                placeholder="e.g. Call absentees"
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Description</label>
                            <textarea
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                placeholder="Describe details..."
                                rows={3}
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 resize-none"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Assign To Staff</label>
                            <select
                                value={assignedToId}
                                onChange={e => setAssignedToId(e.target.value)}
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                            >
                                {staff.map(s => (
                                    <option key={s.id} value={s.id}>{s.employee_id} - {s.user?.first_name} {s.user?.last_name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Due Date</label>
                            <input
                                type="date"
                                value={dueDate}
                                onChange={e => setDueDate(e.target.value)}
                                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={creating}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm py-2.5 rounded-xl transition shadow-md disabled:opacity-60"
                        >
                            {creating ? 'Assigning...' : 'Assign Task'}
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default Tasks;
