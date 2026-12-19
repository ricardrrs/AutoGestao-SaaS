import React, { useState } from 'react';
import {
  Building2,
  User,
  Mail,
  Lock,
  Phone,
  FileText,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { billingApi, type SignupPayload } from '../services/billingApi';

interface SignupViewProps {
  onSignupSuccess: (user: {
    id: string;
    name: string;
    email: string;
    role: string;
    tenantId?: string;
    isOwner?: boolean;
  }) => void;
  onBackToLogin: () => void;
}

export const SignupView: React.FC<SignupViewProps> = ({ onSignupSuccess, onBackToLogin }) => {
  const [form, setForm] = useState<SignupPayload>({
    companyName: '',
    name: '',
    email: '',
    password: '',
    document: '',
    phone: '',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const update = (key: keyof SignupPayload, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!form.companyName.trim() || !form.name.trim() || !form.email.trim() || !form.password) {
      setErrorMessage('Preencha os campos obrigatórios.');
      return;
    }
    if (form.password.length < 6) {
      setErrorMessage('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (form.password !== confirmPassword) {
      setErrorMessage('As senhas não coincidem.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await billingApi.signup({
        companyName: form.companyName.trim(),
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        document: form.document?.trim() || '',
        phone: form.phone?.trim() || '',
      });

      // Tenta sincronizar com o storage legado se existir
      try {
        const { storage } = await import('../services/storage');
        if (result.token && typeof (storage as any).setToken === 'function') {
          (storage as any).setToken(result.token);
        }
        if (typeof (storage as any).restoreSession === 'function') {
          await (storage as any).restoreSession();
        }
      } catch {
        /* storage pode não expor setToken — token já está no localStorage */
      }

      onSignupSuccess(result.user);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Não foi possível criar a conta.');
      setIsLoading(false);
    }
  };

  const fieldClass =
    'w-full rounded-xl border border-neutral-700 bg-neutral-950/70 pl-10 pr-4 py-3 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:ring-1 focus:ring-amber-500/40 focus:outline-none transition-colors';

  return (
    <div className="min-h-screen bg-[#f5f6f7] text-neutral-100 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden font-sans">
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            14 dias grátis · sem cartão
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
            Crie sua conta AutoGestão
          </h1>
          <p className="text-xs text-neutral-500">
            Ordens de serviço, medições e RDO em uma plataforma SaaS
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/95 shadow-2xl p-6 sm:p-8 backdrop-blur-md space-y-5">
          {errorMessage && (
            <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-950/40 text-red-300 text-xs flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-200">Não foi possível cadastrar</p>
                <p className="text-[11px] text-red-300/90 mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-300">Empresa / Razão social *</label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  required
                  value={form.companyName}
                  onChange={(e) => update('companyName', e.target.value)}
                  placeholder="Minha Engenharia Ltda"
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-300">Seu nome *</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                  <input
                    required
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    placeholder="João Silva"
                    className={fieldClass}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-300">Telefone</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                  <input
                    value={form.phone || ''}
                    onChange={(e) => update('phone', e.target.value)}
                    placeholder="(11) 99999-9999"
                    className={fieldClass}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-300">E-mail de acesso *</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="voce@empresa.com.br"
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-300">CNPJ (opcional)</label>
              <div className="relative">
                <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  value={form.document || ''}
                  onChange={(e) => update('document', e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-300">Senha *</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    placeholder="Mín. 6 caracteres"
                    className={`${fieldClass} pr-10 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200 p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-300">Confirmar senha *</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Repita a senha"
                    className={`${fieldClass} font-mono`}
                  />
                </div>
              </div>
            </div>

            <ul className="text-[11px] text-neutral-400 space-y-1 pt-1">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Trial de 14 dias sem cartão de crédito
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Você será o administrador da conta
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Cancele quando quiser no portal de cobrança
              </li>
            </ul>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-1 flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 px-4 py-3.5 text-sm font-bold text-neutral-950 min-h-12 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span>Criando conta…</span>
              ) : (
                <>
                  <span>Começar trial gratuito</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToLogin}
            className="w-full flex items-center justify-center gap-2 text-xs text-neutral-400 hover:text-neutral-200 transition-colors pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Já tenho conta — entrar
          </button>
        </div>
      </div>
    </div>
  );
};
