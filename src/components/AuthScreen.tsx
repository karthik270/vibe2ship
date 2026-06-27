import { useState, FormEvent } from "react";
import { Sparkles, Mail, AlertCircle, UserPlus, LogIn, CheckCircle2, Calendar } from "lucide-react";

interface AuthScreenProps {
  onAuthSuccess: (email: string) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Email format testing
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isEmailValid = emailRegex.test(email);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!email.trim()) {
      setError("Please enter your email to continue.");
      return;
    }

    if (!isEmailValid) {
      setError("Please enter a valid email address (e.g. name@domain.com).");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/signup";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed. Please verify your email.");
      }

      if (isLogin) {
        onAuthSuccess(data.email);
      } else {
        setSuccessMsg("Welcome! Your personal workspace is ready.");
        setTimeout(() => {
          onAuthSuccess(data.email);
        }, 1200);
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden" id="auth-screen-root">
      {/* Background Decorative Gradients */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-indigo-100/50 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[350px] h-[350px] bg-violet-100/40 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Container Card */}
      <div className="w-full max-w-md bg-white border border-slate-200/80 p-8 sm:p-10 rounded-2xl shadow-sm transition-all duration-300 relative z-10">
        {/* Header / Logo */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="bg-indigo-50 text-indigo-600 p-3 rounded-2xl border border-indigo-100 mb-4 shadow-sm">
            <Calendar size={32} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Planner<span className="text-indigo-600">.ai</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1.5 max-w-[280px]">
              A human-centric, intelligent organizer for your tasks, habits, and daily schedules.
            </p>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="mb-6 bg-slate-50/55 p-4 rounded-xl border border-slate-200/50 text-xs space-y-1">
          <div className="flex items-center gap-1.5 text-indigo-600 font-semibold tracking-wide">
            <Sparkles size={13} className="shrink-0" />
            <span>Secure Personal Space</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            Your goals, tasks, and schedules are private to you. Sign in with any email to instantly load your personal planner.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email field */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Mail size={16} />
              </span>
              <input
                type="text"
                placeholder="name@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
              />
            </div>
            
            {/* Email Pattern Live Test indicators */}
            {email.trim().length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold mt-1">
                {isEmailValid ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Format looks perfect
                  </span>
                ) : (
                  <span className="text-amber-600 flex items-center gap-1">
                    <AlertCircle size={12} /> Enter a valid email format
                  </span>
                )}
              </div>
            )}
          </div>



          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-100 p-3 rounded-xl text-xs text-red-700 font-medium flex items-start gap-2.5">
              <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={15} />
              <span>{error}</span>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl text-xs text-emerald-700 font-medium flex items-start gap-2.5">
              <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={15} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all shadow-sm hover:-translate-y-0.5 active:translate-y-0 cursor-pointer disabled:opacity-50 disabled:pointer-events-none mt-2"
          >
            {loading ? (
              <span className="animate-pulse">Setting up workspace...</span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                {isLogin ? (
                  <>
                    <LogIn size={15} />
                    <span>Open My Planner</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={15} />
                    <span>Create Free Workspace</span>
                  </>
                )}
              </span>
            )}
          </button>
        </form>

        {/* Toggle Mode Footer */}
        <div className="mt-6 border-t border-slate-200/80 pt-5 text-center">
          <p className="text-xs text-slate-500">
            {isLogin ? "New to Planner.ai?" : "Already registered?"}
          </p>
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
              setSuccessMsg(null);
            }}
            className="mt-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer transition-colors"
          >
            {isLogin ? "Create an account" : "Sign in to existing account"}
          </button>
        </div>
      </div>
    </div>
  );
}
