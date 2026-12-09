"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Admin MFA challenge state
  const [mfaStage, setMfaStage] = useState<"NONE" | "VERIFY" | "ENROLL">("NONE");
  const [mfaCode, setMfaCode] = useState("");
  const [enrollInfo, setEnrollInfo] = useState<{
    secret: string;
    otpauthUri: string;
    backupCodes: string[];
  } | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Credenciais inválidas.");
        return;
      }

      if (data.requiresMfa) {
        if (data.needsMfaEnrollment) {
          const setupRes = await fetch("/api/auth/mfa", { method: "POST" });
          if (setupRes.ok) {
            setEnrollInfo(await setupRes.json());
            setMfaStage("ENROLL");
          }
        } else {
          setMfaStage("VERIFY");
        }
        return;
      }

      const role = data.user.role as string;
      if (role === "DOCTOR") router.push("/medico");
      else if (role.startsWith("COMPANY_")) router.push("/empresas");
      else router.push("/admin");
    } catch {
      setError("Erro de conexão ao autenticar.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMfaVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/mfa", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Código MFA inválido.");
        return;
      }
      router.push("/admin");
    } catch {
      setError("Erro ao verificar MFA.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <Header />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
        <div className="w-full border border-[#12382F]/18 bg-[#FFFFFF] p-6 sm:p-8">
          {mfaStage === "NONE" ? (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
                Acesso seguro
              </p>
              <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                Entrar na Avellari
              </h1>
              <p className="mt-1.5 text-xs text-[#55615D]">
                Para médicos com conta ativa, empresas médicas parceiras e
                equipe administrativa.
              </p>

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#171B1D]">
                    E-mail
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@dominio.com.br"
                    className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171B1D]">
                    Senha
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-sm"
                  />
                </div>

                {error && (
                  <p className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 bg-[#12382F] px-5 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E] disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4 text-[#C4A875]" />
                  )}
                  Entrar
                </button>
              </form>

              <div className="mt-6 border-t border-[#12382F]/12 pt-4 text-xs text-[#55615D]">
                É médico e ainda não definiu senha?{" "}
                <Link
                  href="/acompanhar"
                  className="font-semibold text-[#12382F] underline"
                >
                  Acesse com seu link seguro
                </Link>{" "}
                ou{" "}
                <Link
                  href="/"
                  className="font-semibold text-[#12382F] underline"
                >
                  simule direto na página inicial
                </Link>
                .
              </div>
            </>
          ) : (
            <form onSubmit={handleMfaVerify} className="space-y-4">
              <div className="flex items-center gap-2 text-[#12382F]">
                <ShieldCheck className="h-5 w-5 text-[#C4A875]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Verificação em duas etapas (MFA)
                </span>
              </div>
              <h1 className="font-editorial text-2xl font-semibold text-[#12382F]">
                Autenticação administrativa
              </h1>
              <p className="text-xs text-[#55615D]">
                Informe o código TOTP de 6 dígitos do seu aplicativo autenticador
                ou um código de recuperação.
              </p>

              {mfaStage === "ENROLL" && enrollInfo && (
                <div className="border border-[#12382F]/18 bg-[#F4F1EA] p-3.5 text-xs space-y-2">
                  <p className="font-semibold text-[#12382F]">
                    Configure seu autenticador (Google Authenticator / 1Password):
                  </p>
                  <p className="break-all font-mono text-[11px] bg-[#FFFFFF] p-2 border border-[#12382F]/12">
                    Chave secreta: {enrollInfo.secret}
                  </p>
                  <p className="text-[11px] text-[#55615D]">
                    Códigos de backup (guarde em local seguro):{" "}
                    {enrollInfo.backupCodes.join(", ")}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#171B1D]">
                  Código de 6 dígitos ou backup
                </label>
                <input
                  type="text"
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="000000"
                  className="mt-1 w-full border border-[#12382F]/22 px-3.5 py-2.5 text-center text-lg tracking-[0.25em] tabular-nums"
                />
              </div>

              {error && (
                <p className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 bg-[#12382F] px-5 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E]"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Verificar e acessar Painel
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
