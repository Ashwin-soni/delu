"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Sparkles, ArrowRight, ArrowLeft, ShieldCheck, Eye, EyeOff } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        router.push("/admin");
        router.refresh();
      } else {
        setError(data.error || "Incorrect password. Please try again.");
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0a09] text-[#faf7f2] flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden">
      {/* Background ambient glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-radial from-[#facc15]/15 via-[#783818]/15 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[300px] h-[300px] bg-[#9a481c]/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top back link */}
      <div className="max-w-md w-full mx-auto z-10 pt-4">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-xs font-mono text-[#a8a29e] hover:text-[#facc15] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Delulogic Agency Website</span>
        </a>
      </div>

      {/* Login Card */}
      <div className="max-w-md w-full mx-auto my-auto z-10">
        <div className="rounded-3xl p-8 sm:p-10 bg-[#14110f] border border-[#facc15]/30 shadow-2xl backdrop-blur-xl">
          {/* Brand header */}
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#facc15] via-[#d97706] to-[#783818] p-0.5 mx-auto mb-4 flex items-center justify-center shadow-lg">
              <div className="w-full h-full bg-[#0c0a09] rounded-[14px] flex items-center justify-center font-mono font-black text-2xl text-[#facc15]">
                D
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#241a13] border border-[#facc15]/20 text-[11px] font-mono text-[#fef08a] mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#facc15]" />
              <span>DELULOGIC AGENCY MANAGEMENT</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#faf7f2] tracking-tight">
              Admin Gateway
            </h1>
            <p className="text-xs sm:text-sm text-[#a8a29e] mt-1.5">
              Enter your master password to manage leads, clients, invoices, and cash flow.
            </p>
          </div>

          {/* Error notice */}
          {error && (
            <div className="mb-6 p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono text-center">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-2">
                Master Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#a8a29e]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password..."
                  className="w-full pl-10 pr-10 py-3.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-sm text-[#faf7f2] placeholder-[#78716c] focus:outline-none focus:border-[#facc15] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#a8a29e] hover:text-[#facc15] transition-colors"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#facc15] to-[#eab308] text-[#0c0a09] font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:shadow-[0_0_25px_rgba(250,204,21,0.5)] transition-all duration-200 active:scale-95 disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Enter Management Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Tip */}
          <div className="mt-6 pt-5 border-t border-[#2e2620] text-center">
            <p className="text-[11px] font-mono text-[#a8a29e]">
              Optimized for mobile &amp; desktop access on <span className="text-[#facc15]">delulogic.in</span>
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-md w-full mx-auto z-10 pb-4 text-center text-[11px] font-mono text-[#78716c]">
        Delulogic Internal Management System &bull; Ashwin Soni &amp; Anirudh Soni
      </div>
    </div>
  );
}
