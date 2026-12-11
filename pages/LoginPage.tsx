
import React, { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { Lock, ArrowRight, Loader2, KeyRound } from 'lucide-react';
import { BrandLogo } from '../components/Header';
import { api } from '../services/api';

export const LoginPage: React.FC = () => {
  const { login, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);

  useEffect(() => {
    fetch(`/content/admin-auth.json?_=${Date.now()}`)
      .then(async r => {
        if (!r.ok) { setIsSetupMode(true); return; }
        try {
          const data = await r.json();
          if (!data || !data.encryptedPAT) setIsSetupMode(true);
        } catch {
          setIsSetupMode(true);
        }
      })
      .catch(() => setIsSetupMode(true));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.login(email, password);
      login(response.token);
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : 'Invalid credentials';
      showToast(msg, 'error');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F2EB] flex items-center justify-center p-6">
      <div style={{ ["--rx" as string]: "28px" }} className="bg-white border border-primary/10 rx p-8 md:p-12 max-w-md w-full shadow-[0_24px_60px_rgba(14,23,38,0.08)] relative overflow-hidden">

        <div className="absolute top-0 right-0 p-4 opacity-10">
          <BrandLogo className="w-32 h-32 text-primary" />
        </div>

        <div className="relative z-10">
          <h1 className="text-4xl font-serif mb-2">Вход в админку</h1>
          <p className="text-sm text-primary/55 mb-8">Управление каталогом и сайтом</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-primary/70 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full min-h-[48px] bg-[#F8F9FA] border border-primary/15 rounded-full px-5 outline-none focus:border-primary transition-colors"
                required
                placeholder="admin@ampublishing.org"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-primary/70 mb-2">
                {isSetupMode ? 'GitHub PAT (первый вход)' : 'Пароль'}
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full min-h-[48px] bg-[#F8F9FA] border border-primary/15 rounded-full px-5 outline-none focus:border-primary transition-colors text-sm"
                required
                placeholder={isSetupMode ? 'ghp_...' : '••••••••'}
                autoComplete="current-password"
              />
              {isSetupMode && (
                <p className="mt-2 text-[10px] text-gray-500 leading-relaxed flex gap-1 items-start">
                  <KeyRound size={11} className="mt-0.5 flex-shrink-0" />
                  Первый вход: введите GitHub PAT, потом задайте постоянный пароль в разделе «Система».
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-primary text-white min-h-[52px] rounded-full font-semibold text-sm hover:bg-[#1b2a44] transition-colors flex items-center justify-center gap-3 ${loading ? 'opacity-80 cursor-wait' : ''}`}
            >
              {loading ? (
                <>Входим <Loader2 size={14} className="animate-spin" /></>
              ) : (
                <>Войти <Lock size={14} /></>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <p className="text-xs text-primary/45">Доступ только для редакции. Данные для входа хранятся только в этом браузере.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
