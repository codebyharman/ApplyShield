import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { lockVault } from "./crypto/vault";
import { Applications } from "./pages/Applications";
import { Assistant } from "./pages/Assistant";
import { Dashboard } from "./pages/Dashboard";
import { Jobs } from "./pages/Jobs";
import { Login } from "./pages/Login";
import { Matcher } from "./pages/Matcher";
import { Register } from "./pages/Register";
import { Resumes } from "./pages/Resumes";
import { Settings } from "./pages/Settings";
import { Vault } from "./pages/Vault";
import { fetchCurrentUser, logoutUser, type User } from "./services/auth";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function handleLogout() {
    lockVault();
    await logoutUser().catch(() => {});
    setUser(null);
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#101827] flex items-center justify-center text-sm text-[#94A3B8]">
        Checking ApplyShield session...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login onAuthSuccess={setUser} />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/dashboard" replace /> : <Register onAuthSuccess={setUser} />}
        />
        <Route
          path="/dashboard"
          element={user ? <Dashboard user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/jobs"
          element={user ? <Jobs user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/matcher"
          element={user ? <Matcher user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/applications"
          element={user ? <Applications user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/assistant"
          element={user ? <Assistant user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/resumes"
          element={user ? <Resumes user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/vault"
          element={user ? <Vault user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/settings"
          element={user ? <Settings user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />}
        />
        <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
