import React, { useState } from 'react';
import { Shield, Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, ArrowLeft } from 'lucide-react';
import { platformApi } from '../services/platformApi';

interface Props {
  onSuccess: (user: { id: string; name: string; email: string; role: string }) => void;
  onBack?: () => void;
}

export const PlatformLoginView: React.FC<Props> = ({ onSuccess, onBack }) => {
  const [email, setEmail] = useState('platform@autogestao.com.br');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await platformApi.login(email.trim(), password);
      onSuccess(data.user);
    } catch (err: any) {
      setError(err?.message || 'Falha na autenticação');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0c10] text-neutral-100 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/40 text-violet-300">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">Consola da Plataforma</h1>
          <p className="text-xs text-neutral-400">Super-admin · gestão de tenants e assinaturas</p>
        </div>

        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/90 p-6 space-y-4 shadow-2xl">
          {error && (
            <div className="flex gap-2 text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-xl p-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-neutral-400">E-mail da plataforma</label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-950 pl-10 pr-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-neutral-400">Senha</label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  type={show ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-950 pl-10 pr-10 py-2.5 text-sm focus:border-violet-500 focus:outline-none font-mono"
                />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 py-3 text-sm font-bold disabled:opacity-50"
            >
              {loading ? 'Validando…' : (
                <>
                  Entrar na consola <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {onBack && (
          <button onClick={onBack} className="w-full flex items-center justify-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-300">
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao login de empresas
          </button>
        )}
      </div>
    </div>
  );
};
