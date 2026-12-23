"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";

export function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const next = params.get("next") || "/admin";
  const forbidden = params.get("error") === "forbidden";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError("Correo o contraseña incorrectos.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <div className="tc-admin-login">
      <form className="tc-admin-login-box" onSubmit={onSubmit}>
        <h1>tancanela</h1>
        <p className="tc-muted">Panel de administración</p>
        {forbidden ? <p className="tc-error">No tienes permiso de administrador.</p> : null}
        {error ? <p className="tc-error">{error}</p> : null}
        <input
          type="email"
          required
          autoComplete="username"
          placeholder="admin@tancanela.local"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
        <p className="tc-muted tc-small">
          Usuario inicial del seed · <a href="/">Volver a la tienda</a>
        </p>
      </form>
      <style jsx global>{`
        .tc-admin-login {
          min-height: 100dvh;
          display: grid;
          place-items: center;
          background: #0a0706;
          font-family: Jost, system-ui, sans-serif;
          color: #f6efe4;
        }
        .tc-admin-login-box {
          width: min(100%, 380px);
          padding: 2rem;
          border: 1px solid rgba(224, 209, 186, 0.18);
          border-radius: 16px;
          background: rgba(0, 0, 0, 0.55);
          display: grid;
          gap: 0.75rem;
        }
        .tc-admin-login-box h1 {
          font-family: "Cormorant Garamond", serif;
          font-size: 2.2rem;
          margin: 0;
        }
        .tc-admin-login-box input,
        .tc-admin-login-box button {
          width: 100%;
          padding: 0.75rem 1rem;
          border-radius: 8px;
          border: 1px solid rgba(224, 209, 186, 0.2);
          background: rgba(255, 255, 255, 0.06);
          color: inherit;
        }
        .tc-admin-login-box button {
          background: #c0b78b;
          color: #1b130f;
          font-weight: 500;
          cursor: pointer;
        }
        .tc-muted {
          opacity: 0.65;
          font-size: 0.85rem;
        }
        .tc-small {
          font-size: 0.75rem;
        }
        .tc-error {
          color: #f0a090;
          font-size: 0.85rem;
        }
      `}</style>
    </div>
  );
}