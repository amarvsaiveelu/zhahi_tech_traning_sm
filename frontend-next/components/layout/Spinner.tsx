"use client";

export default function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <img
          src="/logo.png"
          alt="Logo"
          className="w-12 h-12 rounded-2xl object-contain shadow-xl animate-pulse bg-white p-1"
        />
        <p className="text-slate-500 text-sm animate-pulse">
          Loading Zhahi Tech Training...
        </p>
      </div>
    </div>
  );
}
