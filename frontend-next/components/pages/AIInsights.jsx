import React, { useState, useRef, useEffect } from 'react';
import api from '../services/api';

const ICON_MAP = {
    dashboard: '📊', task_alt: '📋', event_available: '✅', school: '🎓',
    group: '👥', menu_book: '📚', class: '📦', warning: '⚠️',
    psychology: '🧠', add_task: '➕',
};

const AIInsights = () => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [quickActions, setQuickActions] = useState([]);
    const [contextLoaded, setContextLoaded] = useState(false);
    const messagesEndRef = useRef(null);
    const recognitionRef = useRef(null);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';
            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                setInput(prev => prev ? `${prev} ${transcript}` : transcript);
                setIsListening(false);
            };
            recognition.onerror = () => setIsListening(false);
            recognition.onend = () => setIsListening(false);
            recognitionRef.current = recognition;

            return () => {
                try { recognition.stop(); } catch (e) { /* noop */ }
            };
        }
    }, []);

    useEffect(() => {
        const initChat = async () => {
            try {
                const [qaRes, ctxRes] = await Promise.all([
                    api.get('/ai/quick-actions'),
                    api.get('/ai/context'),
                ]);
                setQuickActions(qaRes.data.actions || []);
                const ctx = ctxRes.data;
                setMessages([{
                    role: 'ai',
                    content: `Hello! I'm your **Zhahi Tech Training AI Agent**.\n\n` +
                        `Here's your institute at a glance:\n` +
                        `Students: ${ctx.total_students} | Staff: ${ctx.total_staff} | Courses: ${ctx.total_courses} | Batches: ${ctx.total_batches}\n` +
                        `Today's Attendance: ${ctx.today_present} present, ${ctx.today_absent} absent\n` +
                        `Pending Tasks: ${ctx.pending_tasks} | At-Risk Students: ${ctx.low_attendance_count}\n\n` +
                        `I can help you manage tasks, check attendance, view students, staff, courses, batches, and more. ` +
                        `Just type your request or click a quick action below!`,
                    action_taken: null,
                    suggestions: [],
                }]);
                setContextLoaded(true);
            } catch (err) {
                setMessages([{
                    role: 'ai',
                    content: "Hello! I'm your Zhahi Tech Training AI Agent. How can I help you today? You can ask me about tasks, attendance, students, staff, courses, or batches.",
                    action_taken: null,
                    suggestions: [],
                }]);
                setContextLoaded(true);
            }
        };
        initChat();
    }, []);

    const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const toggleListening = () => {
        if (isListening) { recognitionRef.current?.stop(); setIsListening(false); }
        else { try { recognitionRef.current?.start(); setIsListening(true); } catch (e) { /* noop */ } }
    };

    const sendMessage = async (text) => {
        if (!text.trim() || isLoading) return;
        const userText = text.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userText }]);
        setIsLoading(true);

        try {
            const response = await api.post('/ai/chat', { message: userText });
            const data = response.data;
            setMessages(prev => [...prev, {
                role: 'ai',
                content: data.reply,
                action_taken: data.action_taken,
                action_data: data.action_data,
                suggestions: data.suggestions || [],
            }]);
        } catch (error) {
            setMessages(prev => [...prev, {
                role: 'ai',
                content: 'Sorry, I encountered an error. Please try again.',
                suggestions: [],
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSend = (e) => { e?.preventDefault(); sendMessage(input); };

    const handleQuickAction = (action) => {
        const exampleMap = {
            get_dashboard: "Show me the institute overview",
            get_reports: "Show pending tasks",
            get_attendance: "Check today's attendance",
            get_students: "Show all students",
            get_staff: "Show staff list",
            get_courses: "Show all courses",
            get_batches: "Show active batches",
            get_low_attendance: "Show at-risk students",
            get_ai_insights: "Give me AI insights",
            create_task: "Create a task",
        };
        sendMessage(exampleMap[action.id] || action.example);
    };

    const handleSuggestionClick = (suggestion) => sendMessage(suggestion);

    return (
        <div className="flex flex-col h-[85vh] bg-slate-50 rounded-2xl overflow-hidden shadow-sm border border-slate-200">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 px-5 py-3 text-white flex items-center justify-between shadow-md">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-lg font-bold backdrop-blur-sm">
                        AI
                    </div>
                    <div>
                        <h2 className="text-base font-bold">Zhahi Tech Training AI Agent</h2>
                        <p className="text-indigo-200 text-xs">12 actions | Smart keyword matching | Live data</p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-xs text-indigo-200">Online</span>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                {messages.map((msg, idx) => (
                    <div key={idx}>
                        <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'user' ? (
                                <div className="max-w-[80%] bg-indigo-600 text-white rounded-2xl rounded-br-md px-4 py-2.5 text-sm whitespace-pre-wrap shadow-sm">
                                    {msg.content}
                                </div>
                            ) : (
                                <div className="max-w-[80%]">
                                    <div className="flex items-start gap-2">
                                        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 mt-1">
                                            AI
                                        </div>
                                        <div className="bg-white border border-slate-200 text-slate-700 rounded-2xl rounded-bl-md px-4 py-2.5 text-sm whitespace-pre-wrap shadow-sm">
                                            {msg.content}
                                        </div>
                                    </div>
                                    {msg.action_taken && (
                                        <div className="ml-8 mt-1.5">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] font-medium rounded-full border border-emerald-200">
                                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                                                Action: {msg.action_taken.replace(/_/g, ' ')}
                                            </span>
                                        </div>
                                    )}
                                    {msg.suggestions && msg.suggestions.length > 0 && (
                                        <div className="ml-8 mt-2 flex flex-wrap gap-1.5">
                                            {msg.suggestions.map((s, si) => (
                                                <button
                                                    key={si}
                                                    onClick={() => handleSuggestionClick(s)}
                                                    disabled={isLoading}
                                                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs rounded-full border border-indigo-200 transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    {s}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="flex items-start gap-2">
                            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                                AI
                            </div>
                            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:75ms]" />
                                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:150ms]" />
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {contextLoaded && messages.length <= 2 && quickActions.length > 0 && (
                <div className="px-4 pb-2">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Quick Actions</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">
                        {quickActions.map((action) => (
                            <button
                                key={action.id}
                                onClick={() => handleQuickAction(action)}
                                disabled={isLoading}
                                className="flex items-center gap-2 px-2.5 py-2 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-xl text-left transition-all disabled:opacity-50 cursor-pointer group"
                            >
                                <span className="text-base group-hover:scale-110 transition-transform">{ICON_MAP[action.icon] || '⚡'}</span>
                                <span className="text-xs font-medium text-slate-700 group-hover:text-indigo-700 truncate">{action.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Input */}
            <div className="bg-white border-t border-slate-200 px-4 py-3">
                <form onSubmit={handleSend} className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={toggleListening}
                        className={`p-2.5 rounded-xl flex-shrink-0 transition-all ${
                            isListening
                                ? 'bg-red-100 text-red-600 animate-pulse ring-2 ring-red-300'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                        title="Voice Input"
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" />
                        </svg>
                    </button>
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={isListening ? "Listening..." : "Ask me anything... (tasks, attendance, students, staff, courses)"}
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50 transition-colors flex-shrink-0 cursor-pointer"
                    >
                        Send
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AIInsights;
