import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  BarChart3,
  Package,
  Users,
  FileCheck2
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { AlZaydanCrest } from '../components/AlZaydanLogo';
import { loginWithApi } from '../api/crmApi';
import { syncUsersFromD1 } from '../utils/userDirectory';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import loginBackground from '../assets/alzaydan-login-port-bg.jpg';

const FEATURES = [
  { icon: BarChart3, title: 'Sales', lines: ['Management'] },
  { icon: Package, title: 'Inventory', lines: ['Control'] },
  { icon: Users, title: 'Customer', lines: ['Management'] },
  { icon: FileCheck2, title: 'Quotations', lines: ['& Approvals'] }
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
    <div
      className="min-h-screen w-full flex flex-col lg:flex-row text-slate-800 antialiased selection:bg-[#003579] selection:text-white overflow-x-hidden lg:h-screen lg:overflow-hidden"
      style={{ fontFamily: "'Poppins', ui-sans-serif, system-ui, sans-serif" }}
    >
      <Toaster position="top-right" richColors theme="light" />

      {/* ================= LEFT HALF: Port photo with brand, headline & features ================= */}
      <div className="relative w-full lg:w-[57.5%] lg:h-full shrink-0 overflow-hidden text-white select-none bg-[#0a1f44]">
        <img
          src={loginBackground}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-[center_70%] pointer-events-none"
        />
        {/* Light overlays so the white text stays readable over the sky */}
        <div className="absolute inset-0 pointer-events-none bg-[#03142f]/35 lg:bg-transparent" />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#03142f]/45 via-[#03142f]/15 via-45% to-transparent to-80%" />
        <div className="absolute inset-x-0 top-0 h-[60%] pointer-events-none bg-gradient-to-b from-[#03142f]/50 to-transparent" />

        <div className="relative z-10 px-5 pt-7 pb-10 sm:px-10 sm:pt-9 sm:pb-14 lg:pl-[3.6vw] lg:pr-[2.5vw] lg:pt-[5vh] lg:pb-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <AlZaydanCrest className="w-10 h-10 lg:w-[clamp(40px,3.2vw,56px)] lg:h-[clamp(40px,3.2vw,56px)] shrink-0 drop-shadow" twoTone={true} />
            <span className="w-px h-9 lg:h-[clamp(34px,2.6vw,46px)] bg-white/50" />
            <div className="leading-none">
              <span className="block text-lg lg:text-[clamp(18px,1.55vw,28px)] font-bold tracking-wide text-white">AL ZAYDAN</span>
              <span className="block text-[11px] lg:text-[clamp(11px,0.95vw,17px)] font-medium tracking-[0.12em] text-white/95 mt-1">INTERNATIONAL</span>
            </div>
          </div>

          {/* Headline */}
          <h1 className="mt-7 lg:mt-[clamp(24px,5.5vh,56px)] text-[26px] sm:text-[34px] lg:text-[clamp(26px,2.4vw,46px)] font-semibold tracking-[-0.01em] leading-[1.18] drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]">
            Enterprise CRM for
            <br />
            <span className="text-[#2D8CFF]">Global Trade</span>
          </h1>
          <div className="mt-3 lg:mt-[clamp(10px,1.6vh,16px)] h-1 lg:h-[5px] w-14 lg:w-[4.5vw] max-w-[80px] rounded-full bg-[#1E6FFF]" />

          <p className="mt-3 lg:mt-[clamp(10px,1.8vh,18px)] max-w-[560px] lg:max-w-[31vw] text-[13px] sm:text-sm lg:text-[clamp(13px,1.05vw,18px)] leading-[1.45] text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
            Manage sales, customers, quotations, and commercial operations in one unified platform.
          </p>

          {/* Feature pillars */}
          <div className="mt-5 lg:mt-[clamp(14px,3vh,30px)] grid grid-cols-2 sm:grid-cols-4 gap-y-4 sm:gap-y-0 sm:divide-x sm:divide-white/40 max-w-[620px] lg:max-w-[36vw] drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
            {FEATURES.map(({ icon: Icon, title, lines }) => (
              <div key={title} className="flex flex-col items-center text-center px-2 lg:px-[1vw]">
                <Icon className="w-7 h-7 lg:w-[clamp(26px,2.2vw,40px)] lg:h-[clamp(26px,2.2vw,40px)] text-white mb-1.5" strokeWidth={1.6} />
                <span className="text-[13px] sm:text-sm lg:text-[clamp(13px,1.1vw,19px)] font-semibold text-white leading-tight">{title}</span>
                <span className="mt-0.5 text-[11px] sm:text-xs lg:text-[clamp(11px,0.8vw,14px)] text-white/95 leading-snug">
                  {lines.map((line, i) => (
                    <React.Fragment key={line}>
                      {i > 0 && <br />}
                      {line}
                    </React.Fragment>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ================= RIGHT HALF: Light background with sign-in card ================= */}
      <div className="relative flex-1 w-full lg:w-[42.5%] lg:h-full flex items-start lg:items-center justify-center px-4 py-8 sm:px-8 sm:py-10 lg:p-8 bg-gradient-to-br from-[#EEF5FD] via-[#E4EFFB] to-[#DCEBFB] lg:overflow-y-auto">
        {/* Subtle decorative waves */}
        <div className="absolute inset-0 pointer-events-none opacity-40 overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 600 800" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M 0 300 C 200 200 400 450 600 350 L 600 800 L 0 800 Z" fill="#E0EDFB" opacity="0.5" />
            <path d="M 0 500 C 250 400 350 650 600 550 L 600 800 L 0 800 Z" fill="#D2E5FA" opacity="0.4" />
          </svg>
        </div>
          <div className="relative z-10 w-full max-w-[440px] lg:w-[clamp(380px,25vw,470px)] lg:max-w-none bg-white rounded-[22px] lg:rounded-[26px] px-6 py-7 sm:px-8 lg:px-[clamp(26px,2.1vw,40px)] lg:py-[clamp(26px,4.2vh,40px)] shadow-2xl shadow-blue-900/10 border border-white/80">

            {/* Card logo */}
            <div className="flex items-center justify-center gap-2.5 mb-4">
              <AlZaydanCrest className="w-10 h-10 lg:w-[clamp(36px,2.6vw,48px)] lg:h-[clamp(36px,2.6vw,48px)] shrink-0" twoTone={true} />
              <div className="text-left leading-none">
                <span className="block text-base lg:text-[clamp(15px,1.3vw,23px)] font-bold tracking-wide text-[#0B1F4D]">AL ZAYDAN</span>
                <span className="block text-[10px] lg:text-[clamp(10px,0.85vw,15px)] font-semibold tracking-[0.1em] text-[#0B1F4D] mt-1">INTERNATIONAL</span>
              </div>
            </div>

            <div className="text-center mb-5 lg:mb-[clamp(16px,2.6vh,26px)]">
              <h2 className="text-[24px] lg:text-[clamp(22px,1.95vw,34px)] font-bold text-[#0B1F4D] tracking-tight leading-tight">
                Welcome Back
              </h2>
              <p className="text-[13px] lg:text-[clamp(12px,0.95vw,16px)] text-slate-500 mt-1">
                Sign in to your enterprise workspace
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-3.5 lg:space-y-[clamp(12px,2vh,20px)]">
              {/* Email or Username */}
              <div>
                <label htmlFor="login-identifier" className="block text-[13px] lg:text-[clamp(12px,0.85vw,15px)] font-semibold text-[#0B1F4D] mb-1.5">
                  Email or Username
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-500">
                    <Mail className="w-[18px] h-[18px]" />
                  </span>
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email or username"
                    required
                    className="w-full h-12 lg:h-[clamp(42px,5.4vh,52px)] bg-white border border-slate-200 rounded-xl pl-11 pr-4 text-[16px] lg:text-[clamp(13px,0.9vw,16px)] text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#003579] focus:ring-4 focus:ring-[#003579]/10 transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="login-password" className="block text-[13px] lg:text-[clamp(12px,0.85vw,15px)] font-semibold text-[#0B1F4D] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-500">
                    <Lock className="w-[18px] h-[18px]" />
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full h-12 lg:h-[clamp(42px,5.4vh,52px)] bg-white border border-slate-200 rounded-xl pl-11 pr-11 text-[16px] lg:text-[clamp(13px,0.9vw,16px)] text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#003579] focus:ring-4 focus:ring-[#003579]/10 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 hover:text-slate-700 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between text-[13px] lg:text-[clamp(12px,0.85vw,15px)]">
                <label className="flex items-center gap-2 cursor-pointer select-none text-slate-700">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-[18px] h-[18px] rounded border-slate-300 accent-[#1D5FD6] cursor-pointer"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="font-semibold text-[#1D5FD6] hover:text-[#003579] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>

              {/* Sign In */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 lg:h-[clamp(42px,5.6vh,54px)] bg-[#0A2E7A] hover:bg-[#08245F] active:scale-[0.99] text-white font-semibold rounded-xl transition duration-150 shadow-lg shadow-[#0A2E7A]/30 flex items-center justify-center gap-2 text-base lg:text-[clamp(14px,1.1vw,19px)] cursor-pointer !mt-5 lg:!mt-[clamp(16px,2.6vh,24px)] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-[18px] h-[18px] animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <ArrowRight className="w-[18px] h-[18px]" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>
          </div>
      </div>
    </div>
  );
}
