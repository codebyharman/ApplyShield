import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, ShieldCheck } from "lucide-react";
import { loginUser, type User } from "../services/auth";

interface LoginProps {
  onAuthSuccess: (user: User) => void;
}

export function Login({ onAuthSuccess }: LoginProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await loginUser(email, password);
      if (res.user) {
        onAuthSuccess(res.user);
        navigate("/dashboard");
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Login failed. Check your credentials.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#101827] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3B82F6]/15 border border-[#3B82F6]/30">
            <ShieldCheck className="h-6 w-6 text-[#3B82F6]" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">Sign in to ApplyShield</h1>
          <p className="text-sm text-[#94A3B8]">Privacy-first AI job application workspace</p>
        </div>

        <form onSubmit={handleSubmit} className="saas-card p-6 sm:p-7 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-[#94A3B8]">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="saas-input"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-[#94A3B8]">
              Account password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your account password"
              className="saas-input"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-400">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="saas-btn-primary w-full">
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-[#94A3B8]">
            <Lock className="h-3 w-3 text-[#22C55E]" />
            <span>Argon2id authentication with HTTP-only session cookies</span>
          </div>
        </form>

        <p className="text-center text-sm text-[#94A3B8]">
          New to ApplyShield?{" "}
          <Link to="/register" className="font-medium text-[#3B82F6] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
