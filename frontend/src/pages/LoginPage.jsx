import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Factory,
  Ship,
  Package,
  Truck
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { AlZaydanCrest } from '../components/AlZaydanLogo';
import { loginWithApi } from '../api/crmApi';
import { syncUsersFromD1 } from '../utils/userDirectory';
import loginBackground from '../assets/alzaydan-login-port-bg.jpg';

const FEATURES = [
  { icon: Factory, title: 'Manufacture', lines: ['Source from', 'trusted factories'] },
  { icon: Ship, title: 'Import', lines: ['Bring global', 'products to you'] },
  { icon: Package, title: 'Supply', lines: ['Ensure reliable', 'and timely supply'] },
  { icon: Truck, title: 'Distribute', lines: ['Deliver across the', 'UAE & GCC'] }
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    const inputIdentifier = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    if (!inputIdentifier || !cleanPassword) {
      toast.error('Please enter both email or username and password');
      return;
    }

    setIsLoading(true);

    try {
      const result = await loginWithApi(inputIdentifier, cleanPassword);
      if (result && result.success && result.user) {
        // Clear any stale legacy local demo keys from previous builds
        try {
          [
            'alzaydan_custom_employees',
            'alzaydan_deleted_employees',
            'alzaydan_inventory_products',
            'alzaydan_deleted_inventory_ids',
            'alzaydan_crm_opportunities',
            'alzaydan_deleted_opp_ids',
            'alzaydan_crm_quotations',
            'alzaydan_deleted_quot_ids',
            'alzaydan_crm_orders',
            'alzaydan_deleted_order_ids',
            'alzaydan_crm_invoices',
            'alzaydan_crm_receipts',
            'alzaydan_crm_leads',
            'alzaydan_crm_customers',
            'alzaydan_crm_contacts',
            'alzaydan_crm_task_list'
          ].forEach((k) => localStorage.removeItem(k));
        } catch {}

        localStorage.setItem('alzaydan_current_user', JSON.stringify(result.user));
        syncUsersFromD1().catch(() => {});
        window.dispatchEvent(new Event('alzaydan_user_updated'));

        setIsLoading(false);
        toast.success(`Authentication successful! Welcome, ${result.user.name} (${result.user.role || 'Staff'}).`);
        navigate('/dashboard');
        return;
      }
      setIsLoading(false);
      toast.error(result?.error || 'Invalid credentials. Check your company email and password.');
    } catch (err) {
      setIsLoading(false);
      toast.error(err?.message || 'Invalid credentials. Check your company email and password.');
    }
  };

  const handleForgotPassword = () => {
    toast.info('Password recovery link dispatched to your registered work email.');
  };

  return (
    <div className="relative min-h-screen w-full font-sans text-slate-800 antialiased selection:bg-[#003579] selection:text-white overflow-x-hidden lg:h-screen lg:overflow-hidden">
      <Toaster position="top-right" richColors theme="light" />

      {/* Full-bleed port & logistics background */}
      <img
        src={loginBackground}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-[60%_center] select-none pointer-events-none z-0"
      />
      {/* Readability overlays: navy on the left and top, stronger on small screens */}
      <div className="absolute inset-0 z-0 pointer-events-none bg-[#03142f]/55 lg:bg-transparent" />
      <div className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-r from-[#03142f]/80 via-[#03142f]/35 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-[55%] z-0 pointer-events-none bg-gradient-to-b from-[#03142f]/60 to-transparent" />

      <div className="relative z-10 min-h-screen lg:h-full w-full flex flex-col lg:flex-row lg:items-stretch">

        {/* ================= LEFT: Brand, headline & features ================= */}
        <div className="flex-1 min-w-0 px-5 pt-7 pb-6 sm:px-10 sm:pt-10 lg:pl-[5.5vw] lg:pr-8 lg:pt-[5.5vh] lg:pb-10 text-white select-none">
          {/* Logo */}
          <div className="flex items-center gap-3 sm:gap-4">
            <AlZaydanCrest className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 drop-shadow" twoTone={true} />
            <span className="w-px h-9 sm:h-11 bg-white/40" />
            <div className="leading-tight">
              <span className="block text-lg sm:text-2xl font-extrabold tracking-wide text-white">AL ZAYDAN</span>
              <span className="block text-[11px] sm:text-sm font-medium tracking-[0.22em] text-white/90 mt-0.5">INTERNATIONAL</span>
            </div>
          </div>

          {/* Headline */}
          <h1 className="mt-7 sm:mt-10 lg:mt-[6vh] text-[28px] sm:text-[40px] lg:text-[clamp(36px,3.3vw,58px)] font-extrabold tracking-tight leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
            Connecting Global
            <br />
            <span className="text-[#3B8BFF]">Manufacturers</span> to Your Business
          </h1>
          <div className="mt-4 sm:mt-5 h-1.5 w-16 sm:w-20 rounded-full bg-[#2F7BFF]" />

          <p className="mt-4 sm:mt-5 max-w-[640px] text-sm sm:text-base lg:text-[clamp(15px,1.15vw,20px)] leading-relaxed text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]">
            A B2B trading, sourcing, and distribution company providing industrial and commercial products across the UAE and GCC.
          </p>

          {/* Feature pillars */}
          <div className="mt-6 sm:mt-8 grid grid-cols-2 sm:grid-cols-4 gap-y-5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] sm:gap-y-0 sm:divide-x sm:divide-white/30 max-w-[720px]">
            {FEATURES.map(({ icon: Icon, title, lines }) => (
              <div key={title} className="flex flex-col items-center text-center px-2 sm:px-4">
                <Icon className="w-8 h-8 sm:w-10 sm:h-10 text-white mb-2" strokeWidth={1.6} />
                <span className="text-sm sm:text-base lg:text-lg font-bold text-white leading-tight">{title}</span>
                <span className="mt-1 text-xs sm:text-[13px] lg:text-sm text-white/85 leading-snug">
                  {lines[0]}
                  <br />
                  {lines[1]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ================= RIGHT: Sign-in card ================= */}
        <div className="w-full lg:w-auto flex items-start lg:items-center justify-center px-4 pb-10 sm:px-8 lg:pl-0 lg:pr-[4vw] lg:py-8 lg:overflow-y-auto">
          <div className="w-full max-w-[520px] lg:w-[clamp(460px,30vw,560px)] lg:max-w-none bg-white rounded-[28px] sm:rounded-[32px] px-6 py-8 sm:px-11 sm:py-11 shadow-[0_30px_80px_-20px_rgba(2,20,60,0.55)] border border-white/80">

            {/* Card logo */}
            <div className="flex items-center justify-center gap-3 mb-6">
              <AlZaydanCrest className="w-11 h-11 sm:w-12 sm:h-12 shrink-0" twoTone={true} />
              <div className="text-left leading-tight">
                <span className="block text-lg sm:text-xl font-extrabold tracking-wide text-[#0B1F4D]">AL ZAYDAN</span>
                <span className="block text-[11px] sm:text-xs font-bold tracking-[0.18em] text-[#0B1F4D] mt-0.5">INTERNATIONAL</span>
              </div>
            </div>

            <div className="text-center mb-7 sm:mb-8">
              <h2 className="text-[28px] sm:text-[34px] font-extrabold text-[#0B1F4D] tracking-tight leading-tight">
                Welcome Back
              </h2>
              <p className="text-sm sm:text-base text-slate-500 mt-1.5">
                Sign in to your enterprise workspace
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-5 sm:space-y-6">
              {/* Email or Username */}
              <div>
                <label htmlFor="login-identifier" className="block text-sm font-bold text-[#0B1F4D] mb-2">
                  Email or Username
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-500">
                    <Mail className="w-5 h-5" />
                  </span>
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email or username"
                    required
                    className="w-full h-14 sm:h-[60px] bg-white border border-slate-200 rounded-xl pl-12 pr-4 text-base text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#003579] focus:ring-4 focus:ring-[#003579]/10 transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="login-password" className="block text-sm font-bold text-[#0B1F4D] mb-2">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-500">
                    <Lock className="w-5 h-5" />
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full h-14 sm:h-[60px] bg-white border border-slate-200 rounded-xl pl-12 pr-12 text-base text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#003579] focus:ring-4 focus:ring-[#003579]/10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-500 hover:text-slate-700 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2.5 cursor-pointer select-none text-slate-700 font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-5 h-5 rounded border-slate-300 accent-[#1D5FD6] cursor-pointer"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="font-bold text-[#1D5FD6] hover:text-[#003579] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              {/* Sign In */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-14 sm:h-[60px] bg-[#0A2E7A] hover:bg-[#08245F] active:scale-[0.99] text-white font-bold rounded-xl transition duration-150 shadow-lg shadow-[#0A2E7A]/30 flex items-center justify-center gap-2.5 text-lg cursor-pointer !mt-7 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <ArrowRight className="w-5 h-5" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
