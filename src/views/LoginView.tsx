import React, { useState } from 'react';
import { CompanyProfile, SystemUser } from '../types';
import { storage } from '../services/storage';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  Building2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

interface LoginViewProps {
  company: CompanyProfile;
  users?: SystemUser[];
  onLoginSuccess: (user: SystemUser) => void;
  onGoToSignup?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ company, onLoginSuccess, onGoToSignup }) => {
  const safeCompany = company && company.name ? company : storage.getCompany();

  const [email, setEmail] = useState(() => {
    return localStorage.getItem('autogestao_remember_email') || '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    return Boolean(localStorage.getItem('autogestao_remember_email'));
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    if (rememberMe && email) {
      try { localStorage.setItem('autogestao_remember_email', email); } catch { /* ignore */ }
    } else {
      try { localStorage.removeItem('autogestao_remember_email'); } catch { /* ignore */ }
    }

    try {
      const result = await storage.validateLogin(email, password);
      if (result.success && result.user) {
        onLoginSuccess(result.user);
      } else {
        setErrorMessage(result.error || 'Credenciais inválidas. Tente novamente.');
        setIsLoading(false);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha de conexão com o servidor.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f6f7] text-neutral-100 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden font-sans">
      {/* Background Subtle Gradient Spheres */}
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Card */}
      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Brand & Logo Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center p-2 rounded-2xl bg-neutral-900 border border-neutral-800 shadow-xl max-h-20 max-w-[260px] mx-auto overflow-hidden">
            {safeCompany?.logoUrl ? (
              <img
                src={safeCompany.logoUrl}
                alt={safeCompany.name || 'Empresa'}
                className="max-h-16 w-auto object-contain"
              />
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 text-amber-400 font-bold">
                <Building2 className="w-6 h-6" />
                <span className="text-base tracking-wide font-extrabold">{safeCompany?.name || 'AutoGestão Serviços'}</span>
              </div>
            )}
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-100">
              Autenticação de Acesso
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Plataforma autônoma de gestão de ordens, medições e RDO
            </p>
          </div>
        </div>

        {/* Login Form Box */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/90 shadow-2xl p-6 sm:p-8 backdrop-blur-md space-y-5">
          {/* Error Feedback Alert */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-950/40 text-red-300 text-xs flex items-start gap-3 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-red-200">Falha na autenticação</p>
                <p className="text-[11px] leading-relaxed text-red-300/90">{errorMessage}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-2">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-300 flex items-center justify-between">
                <span>E-mail Corporativo</span>
                <span className="text-[10px] text-neutral-500">Usuário cadastrado</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="seu.email@empresa.com"
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-950/70 pl-10 pr-4 py-3 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-300 flex items-center justify-between">
                <span>Senha de Acesso</span>
                <span className="text-[10px] text-neutral-500">Credencial segura</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Digite sua senha"
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-950/70 pl-10 pr-10 py-3 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40 focus:outline-none transition-colors font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer p-1"
                  title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Toggle */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none text-neutral-400 hover:text-neutral-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-neutral-700 bg-neutral-950 text-amber-500 focus:ring-amber-500 cursor-pointer"
                />
                <span>Lembrar meu e-mail</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 px-4 py-3.5 text-sm font-bold text-neutral-950 min-h-12 transition-all shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span>Validando credenciais...</span>
              ) : (
                <>
                  <span>Entrar no Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {onGoToSignup && (
          <button
            type="button"
            onClick={onGoToSignup}
            className="w-full text-center text-xs text-amber-400 hover:text-amber-300 font-semibold transition-colors"
          >
            Não tem conta? Criar trial gratuito (14 dias)
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            try {
              window.dispatchEvent(new CustomEvent('autogestao:platform-login'));
            } catch {
              /* ignore */
            }
          }}
          className="w-full text-center text-[11px] text-violet-400/80 hover:text-violet-300 transition-colors"
        >
          Acesso administrador da plataforma
        </button>

        {/* Security footer */}
        <div className="rounded-xl border border-neutral-800/80 bg-neutral-900/40 p-3 text-center space-y-1">
          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Dados isolados por empresa (multi-tenant)</span>
          </div>
          <p className="text-[11px] text-neutral-500">
            Cobrança mensal opcional após o trial · Cancele quando quiser
          </p>
        </div>
      </div>
    </div>
  );
};
