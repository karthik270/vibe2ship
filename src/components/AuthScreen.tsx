import { useState, FormEvent } from "react";
import { Brain, Sparkles, Mail, KeyRound, AlertCircle, UserPlus, LogIn, CheckCircle2 } from "lucide-react";

interface AuthScreenProps {
  onAuthSuccess: (email: string) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

    if (!email.trim() || !password.trim()) {
      setError("Please fill in all credentials.");
      return;
    }

    if (!isEmailValid) {
      setError("Please specify a valid email format (e.g. user@domain.com).");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/signup";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      if (isLogin) {
        onAuthSuccess(data.email);
      } else {
        setSuccessMsg("Success! Account registered. Logging you in automatically...");
        setTimeout(() => {
          onAuthSuccess(data.email);
        }, 1500);
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8" id="auth-screen-root">
      {/* Neo-brutalist Card */}
      <div className="w-full max-w-md bg-white border-[4px] border-black p-6 sm:p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all">
        {/* Header / Logo */}
        <div className="flex items-center gap-3 mb-6 border-b-[4px] border-black pb-5">
          <div className="bg-[#2563eb] text-white p-2 border-[2px] border-black">
            <Brain size={28} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter m-0 uppercase leading-none">
              PLANNER.AI<span className="text-[#2563eb]">/</span>AUTH
            </h1>
            <p className="text-[10px] font-mono font-black text-zinc-500 uppercase tracking-wider mt-1">
              Securing planning corridors & user matrices
            </p>
          </div>
        </div>

        {/* Introduction */}
        <div className="mb-6 bg-zinc-50 p-4 border-[2px] border-black text-xs space-y-1">
          <div className="flex items-center gap-1.5 text-[#2563eb] font-black uppercase tracking-wider">
            <Sparkles size={14} />
            <span>Multi-User Partition Active</span>
          </div>
          <p className="text-zinc-600 font-medium">
            Your goals, tasks, logs, and calendar schedules are safely linked to your email ID. All mail types are permitted.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email field */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-black uppercase tracking-wider text-black">
              User Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-400 pointer-events-none">
                <Mail size={16} />
              </span>
              <input
                type="text"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border-[2px] border-black text-sm font-bold font-mono focus:outline-none focus:bg-blue-50/20 focus:ring-0 placeholder-zinc-400"
              />
            </div>
            
            {/* Email Pattern Live Test indicators */}
            {email.trim().length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold mt-1">
                {isEmailValid ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Email pattern valid
                  </span>
                ) : (
                  <span className="text-amber-600 flex items-center gap-1">
                    <AlertCircle size={12} /> Checking email format...
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Password field */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-black uppercase tracking-wider text-black">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-400 pointer-events-none">
                <KeyRound size={16} />
              </span>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border-[2px] border-black text-sm font-mono focus:outline-none focus:bg-blue-50/20 focus:ring-0 placeholder-zinc-400"
              />
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border-[2px] border-black p-3 text-xs text-black font-bold flex items-start gap-2 animate-shake">
              <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="bg-emerald-50 border-[2px] border-emerald-600 text-emerald-950 p-3 text-xs font-bold flex items-start gap-2">
              <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black hover:bg-[#2563eb] text-white py-3 border-[3px] border-black text-xs font-black uppercase tracking-wider transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[6px_6px_0px_0px_rgba(25,99,235,1)] hover:translate-y-[-2px] active:translate-y-[0px] active:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span className="animate-pulse">Accessing Secure Matrix...</span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                {isLogin ? (
                  <>
                    <LogIn size={14} />
                    <span>Open Personal Planner</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={14} />
                    <span>Create User Vault</span>
                  </>
                )}
              </span>
            )}
          </button>
        </form>

        {/* Toggle Mode Footer */}
        <div className="mt-6 border-t-[2px] border-black pt-4 text-center">
          <p className="text-xs text-zinc-500 font-bold">
            {isLogin ? "No account registered yet?" : "Already have a personal vault?"}
          </p>
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
              setSuccessMsg(null);
            }}
            className="mt-1 text-xs font-black uppercase tracking-widest text-[#2563eb] hover:underline cursor-pointer"
          >
            {isLogin ? "Create New Vault Space" : "Sign In to Existing Space"}
          </button>
        </div>
      </div>
    </div>
  );
}
