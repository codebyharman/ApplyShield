import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, ShieldCheck } from "lucide-react";
import { registerUser, type User } from "../services/auth";

interface RegisterProps {
  onAuthSuccess: (user: User) => void;
}

export function Register({ onAuthSuccess }: RegisterProps) {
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
      const res = await registerUser(email, password);
      if (res.user) {
        onAuthSuccess(res.user);
        navigate("/dashboard");
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Registration failed. Password must be at least 10 characters.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#101827] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30">
            <ShieldCheck className="h-6 w-6 text-[#22C55E]" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">Create ApplyShield Account</h1>
          <p className="text-sm text-[#94A3B8]">Start automating applications with zero-knowledge privacy</p>
        </div>

        <form onSubmit={handleSubmit} className="saas-card p-6 sm:p-7 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="register-email" className="block text-xs font-medium text-[#94A3B8]">
              Email address
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="block text-xs font-medium text-[#94A3B8]">
              Account password (minimum 10 characters)
            </label>
            <input
              id="register-password"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Choose a strong password"
              className="saas-input"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-400">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="saas-btn-success w-full">
            {loading ? "Creating account..." : "Create Account"}
          </button>

          <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-[#94A3B8]">
            <Lock className="h-3 w-3 text-[#22C55E]" />
            <span>Your vault encryption key is set separately inside Secure Vault</span>
          </div>
        </form>

        <p className="text-center text-sm text-[#94A3B8]">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-[#3B82F6] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
