import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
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
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 420, margin: "64px auto", padding: "0 20px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <ShieldCheck size={28} color="#16a34a" />
        <h1 style={{ margin: 0, fontSize: 22 }}>ApplyShield Sign In</h1>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14, border: "1px solid #e2e8f0", borderRadius: 10, padding: 20 }}>
        <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
          <span>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1" }}
          />
        </label>

        <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
          <span>Account Password</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1" }}
          />
        </label>

        {error && <p style={{ margin: 0, color: "#dc2626", fontSize: 13 }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{ padding: "10px 14px", borderRadius: 6, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer" }}
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p style={{ marginTop: 14, fontSize: 14, color: "#475569" }}>
        Need an account? <Link to="/register">Register</Link>
      </p>
    </div>
  );
}
