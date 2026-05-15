import { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Mail, ArrowLeft, AlertCircle, Bot } from 'lucide-react';

type Step = 'login' | 'register' | 'otp' | 'success';

const inputCls =
  'w-full px-4 py-3.5 rounded-xl border-2 border-surface-200 ' +
  'bg-surface-100 text-text-900 placeholder:text-text-400 ' +
  'focus:bg-surface-0 focus:border-primary-500 ' +
  'focus:ring-4 focus:ring-primary-500/10 transition-all outline-none';

export default function Login() {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, verifyEmailOtp } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  function handleOtpChange(idx: number, val: string) {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    if (digit && idx < 5) otpRefs.current[idx + 1]?.focus();
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6).split('');
    const next = Array(6).fill('');
    digits.forEach((d, i) => { next[i] = d; });
    setOtp(next);
    otpRefs.current[Math.min(digits.length, 5)]?.focus();
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await signInWithEmail(email, password);
    setLoading(false);
    if (error) setError(error);
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await signUpWithEmail(email, password);
    setLoading(false);
    if (error) {
      setError(error);
    } else {
      setOtp(Array(6).fill(''));
      setStep('otp');
    }
  }

  async function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = otp.join('');
    if (token.length < 6) { setError('Please enter all 6 digits.'); return; }
    setError(null);
    setLoading(true);
    const { error } = await verifyEmailOtp(email, token);
    setLoading(false);
    if (error) setError(error);
    else setStep('success');
  }

  async function handleResendOtp() {
    setError(null);
    setLoading(true);
    const { error } = await signUpWithEmail(email, password);
    setLoading(false);
    if (error) setError(error);
    else setOtp(Array(6).fill(''));
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 sm:p-8 bg-surface-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md bg-surface-0 rounded-[32px] p-8 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.06)] ring-1 ring-surface-200 relative"
      >
        {/* ── Error Toast ──────────────────────────────────────────────── */}
        <AnimatePresence>
          {error && (
            <motion.div
              key="error-toast"
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              className="absolute top-0 left-4 right-4 -translate-y-full -mt-3 z-50"
            >
              <div className="flex items-start gap-3 bg-rose-600 text-white px-4 py-3.5 rounded-2xl shadow-lg shadow-rose-600/30">
                <AlertCircle size={20} className="shrink-0 mt-0.5" strokeWidth={2} />
                <p className="text-sm font-semibold leading-snug">{error}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>

          {/* ── Success ──────────────────────────────────────────────────── */}
          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="text-center py-4"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.1 }}
                className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6"
              >
                <CheckCircle2 size={40} className="text-emerald-500" strokeWidth={1.5} />
              </motion.div>
              <h2 className="text-2xl font-extrabold text-text-900 mb-2">You're in!</h2>
              <p className="text-sm text-text-500 mb-8">
                Your account has been verified. Welcome to Maya - Mecha!
              </p>
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/')}
                className="w-full py-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-base shadow-lg shadow-primary-600/30 transition-all cursor-pointer"
              >
                Go to dashboard
              </motion.button>
            </motion.div>
          )}

          {/* ── OTP ──────────────────────────────────────────────────────── */}
          {step === 'otp' && (
            <motion.div
              key="otp"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.25 }}
            >
              <div className="mb-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-5">
                  <Mail size={28} className="text-primary-500" strokeWidth={1.5} />
                </div>
                <h2 className="text-2xl font-extrabold text-text-900 mb-2">Check your email</h2>
                <p className="text-sm text-text-500">We sent a 6-digit code to</p>
                <p className="text-sm font-semibold text-text-900 mt-0.5">{email}</p>
              </div>

              <form onSubmit={handleOtpSubmit} className="space-y-6">
                <div className="flex gap-2 justify-center" onPaste={handleOtpPaste}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className={
                        'w-11 h-14 text-center text-xl font-bold rounded-xl border-2 ' +
                        'border-surface-200 bg-surface-100 text-text-900 ' +
                        'focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 ' +
                        'focus:bg-surface-0 transition-all outline-none ' +
                        (digit ? 'border-primary-400 bg-primary-50' : '')
                      }
                    />
                  ))}
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={loading || otp.join('').length < 6}
                  className="w-full py-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-base shadow-lg shadow-primary-600/30 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Verifying…' : 'Verify email'}
                </motion.button>

                <div className="flex items-center justify-center gap-1 text-sm">
                  <span className="text-text-500">Didn't receive it?</span>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading}
                    className="text-primary-600 font-semibold hover:text-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Resend code
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => { setStep('register'); setError(null); }}
                  className="flex items-center gap-1.5 text-sm text-text-500 hover:text-text-700 transition-colors mx-auto cursor-pointer"
                >
                  <ArrowLeft size={14} /> Back
                </button>
              </form>
            </motion.div>
          )}

          {/* ── Login / Register ─────────────────────────────────────────── */}
          {(step === 'login' || step === 'register') && (
            <motion.div
              key={step}
              initial={{ opacity: 0, x: step === 'register' ? 40 : -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: step === 'register' ? -40 : 40 }}
              transition={{ duration: 0.25 }}
            >
              <div className="mb-8 text-center">
                <motion.div
                  initial={{ rotate: -10, scale: 0.8 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
                  className="w-20 h-20 rounded-3xl mx-auto mb-6 shadow-xl shadow-primary-900/10 ring-1 ring-surface-200 bg-primary-500 flex items-center justify-center"
                >
                  <Bot size={40} className="text-white" />
                </motion.div>
                <h2 className="text-3xl font-extrabold text-text-900 tracking-tight">
                  {step === 'login' ? 'Welcome back' : 'Create an account'}
                </h2>
                <p className="text-sm text-text-500 mt-2">
                  {step === 'login'
                    ? 'Enter your details below to access your dashboard.'
                    : 'Start managing your AI projects for free.'}
                </p>
              </div>

              <div className="space-y-6">
                <form
                  onSubmit={step === 'login' ? handleLoginSubmit : handleRegisterSubmit}
                  className="space-y-5"
                >
                  <div>
                    <label className="block text-sm font-semibold text-text-700 mb-1.5 text-left">
                      Email address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      required
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-text-700 mb-1.5 text-left">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      className={inputCls}
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-base shadow-lg shadow-primary-600/30 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading
                      ? 'Please wait…'
                      : step === 'login'
                        ? 'Sign In'
                        : 'Send verification code'}
                  </motion.button>

                  {step === 'login' && (
                    <div className="space-y-5 pt-1">
                      <div className="flex items-center gap-4">
                        <div className="flex-1 h-px bg-surface-200" />
                        <span className="text-xs font-semibold text-text-400 uppercase tracking-widest">or third party</span>
                        <div className="flex-1 h-px bg-surface-200" />
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={signInWithGoogle}
                        type="button"
                        className="w-full flex items-center justify-center gap-3 px-4 py-3.5 rounded-xl border-2 border-surface-200 bg-surface-0 text-text-900 font-bold hover:bg-surface-50 hover:border-surface-300 transition-all shadow-sm cursor-pointer"
                      >
                        <svg width="20" height="20" viewBox="0 0 48 48">
                          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                        </svg>
                        Continue with Google
                      </motion.button>
                    </div>
                  )}
                </form>

                <p className="text-center text-sm font-medium text-text-500">
                  {step === 'login' ? "Don't have an account? " : 'Already have an account? '}
                  <button
                    onClick={() => { setStep(step === 'login' ? 'register' : 'login'); setError(null); }}
                    className="text-primary-600 font-bold hover:text-primary-700 transition-colors cursor-pointer"
                    type="button"
                  >
                    {step === 'login' ? 'Sign up here' : 'Log in'}
                  </button>
                </p>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </motion.div>
    </div>
  );
}
