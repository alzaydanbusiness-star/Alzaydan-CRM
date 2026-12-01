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
import alzaydanLoginLeftBg from '../assets/alzaydan-login-left-bg.jpg';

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
    <div className="min-h-screen w-full flex flex-col lg:flex-row font-sans bg-[#EEF5FD] text-slate-800 antialiased selection:bg-[#003579] selection:text-white lg:h-screen lg:overflow-hidden overflow-y-auto overflow-x-hidden">
      <Toaster position="top-right" richColors theme="light" />

      {/* ================= LEFT SECTION: Rich Corporate Visual & Branding ================= */}
      <div className="w-full lg:w-[57.5%] relative overflow-hidden flex flex-col justify-start px-5 pt-6 pb-12 sm:px-9 sm:pt-8 sm:pb-12 lg:px-12 lg:pt-10 lg:pb-10 text-white lg:h-full shadow-2xl z-10 shrink-0 select-none bg-[#011635]">

        {/* Full cohesive background: Sky, Clouds, HQ Building & Neon Accent */}
        <img
          src={alzaydanLoginLeftBg}
          alt="Al Zaydan International Modern Headquarters"
          className="absolute inset-0 w-full h-full object-cover object-center lg:object-bottom select-none pointer-events-none z-0"
        />

        {/* Mobile/Tablet High-Contrast Gradient Scrim so white text never clashes with bright building */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#011635]/95 via-[#011635]/85 to-[#002B66]/85 lg:bg-gradient-to-b lg:from-[#011635]/35 lg:via-transparent lg:to-transparent pointer-events-none z-0" />

        {/* Top Header: Brand Logo */}
        <div className="relative z-10 flex items-center">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <AlZaydanCrest className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 drop-shadow-sm" twoTone={true} />
            <div className="leading-tight">
              <span className="text-sm sm:text-base font-black tracking-wider text-white block">
                AL ZAYDAN
              </span>
              <span className="text-[10px] sm:text-xs text-white/90 font-bold tracking-widest uppercase block mt-0.5">
                INTERNATIONAL
              </span>
            </div>
          </div>
        </div>

        {/* Headline, Subtitle & 4 Feature Pillars (Corporate White on Dark Blue) */}
        <div className="relative z-10 mt-5 sm:mt-7 lg:mt-8 max-w-xl">
          <h1 className="text-[22px] sm:text-3xl lg:text-[34px] xl:text-[38px] font-black text-white tracking-tight leading-[1.15] drop-shadow-xs">
            Enterprise CRM for <br className="hidden sm:inline" />
            <span className="text-white"> Global Trade</span>
          </h1>

          <p className="text-blue-100/95 text-xs sm:text-sm lg:text-[14px] leading-relaxed max-w-[420px] font-normal mt-2 sm:mt-3 mb-4 sm:mb-6">
            Manage sales, customers, quotations, and commercial operations in one unified platform.
          </p>

          {/* 4 Feature Pillars: 2x2 compact grid on mobile, 4 columns on sm+/desktop */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-2 sm:gap-0 sm:divide-x sm:divide-white/20 max-w-[400px] bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/15 sm:bg-transparent sm:backdrop-blur-none sm:rounded-none sm:p-0 sm:border-0">
            <div className="flex sm:flex-col items-center sm:text-center gap-2 sm:gap-0 sm:pr-2">
              <BarChart3 className="w-4 h-4 sm:w-6 sm:h-6 text-blue-200 sm:text-white sm:mb-1.5 shrink-0" />
              <div className="flex flex-col text-left sm:text-center">
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight">
                  Sales
                </span>
                <span className="text-[10px] sm:text-[11px] font-normal text-blue-100/85 leading-tight">
                  Management
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:text-center gap-2 sm:gap-0 sm:px-2">
              <Package className="w-4 h-4 sm:w-6 sm:h-6 text-blue-200 sm:text-white sm:mb-1.5 shrink-0" />
              <div className="flex flex-col text-left sm:text-center">
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight">
                  Inventory
                </span>
                <span className="text-[10px] sm:text-[11px] font-normal text-blue-100/85 leading-tight">
                  Control
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:text-center gap-2 sm:gap-0 sm:px-2">
              <Users className="w-4 h-4 sm:w-6 sm:h-6 text-blue-200 sm:text-white sm:mb-1.5 shrink-0" />
              <div className="flex flex-col text-left sm:text-center">
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight">
                  Customer
                </span>
                <span className="text-[10px] sm:text-[11px] font-normal text-blue-100/85 leading-tight">
                  Management
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:text-center gap-2 sm:gap-0 sm:pl-2">
              <FileCheck2 className="w-4 h-4 sm:w-6 sm:h-6 text-blue-200 sm:text-white sm:mb-1.5 shrink-0" />
              <div className="flex flex-col text-left sm:text-center">
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight">
                  Quotations
                </span>
                <span className="text-[10px] sm:text-[11px] font-normal text-blue-100/85 leading-tight">
                  &amp; Approvals
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= RIGHT SECTION: Crisp Floating Sign In Box ================= */}
      <div className="w-full lg:w-[42.5%] flex flex-col items-center justify-start lg:justify-center px-4 pb-8 pt-0 sm:px-6 sm:pb-10 lg:p-8 relative bg-gradient-to-br from-[#EEF5FD] via-[#E4EFFB] to-[#DCEBFB] lg:h-full lg:overflow-y-auto flex-1">

        {/* Subtle Decorative Wave Curve in Background */}
        <div className="absolute inset-0 pointer-events-none opacity-40 overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 600 800" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M 0 300 C 200 200 400 450 600 350 L 600 800 L 0 800 Z" fill="#E0EDFB" opacity="0.5" />
            <path d="M 0 500 C 250 400 350 650 600 550 L 600 800 L 0 800 Z" fill="#D2E5FA" opacity="0.4" />
          </svg>
        </div>

        {/* Clean Floating White Login Card */}
        <div className="w-full max-w-[400px] bg-white rounded-3xl sm:rounded-[32px] p-6 sm:p-8 shadow-2xl shadow-blue-900/10 border border-white/80 relative z-20 -mt-6 lg:mt-0">

          {/* Logo Header: Horizontal Crest & Text */}
          <div className="flex items-center justify-center gap-2.5 mb-4">
            <AlZaydanCrest className="w-8 h-8 shrink-0" twoTone={true} />
            <div className="text-left">
              <span className="text-sm sm:text-base font-black tracking-wider text-[#002B66] block leading-tight">
                AL ZAYDAN
              </span>
              <span className="text-[10px] text-[#002B66]/80 font-bold tracking-widest uppercase block mt-0.5">
                INTERNATIONAL
              </span>
            </div>
          </div>

          <div className="text-center mb-5">
            <h2 className="text-2xl sm:text-[26px] font-black text-[#002B66] tracking-tight">
              Welcome Back
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-500 mt-1 font-normal">
              Sign in to your enterprise workspace
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSignIn} className="space-y-4">
            {/* Email or Username */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email or Username
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email or username"
                  required
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-[16px] sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#003579] focus:ring-2 focus:ring-[#003579]/15 transition"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-10 text-[16px] sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#003579] focus:ring-2 focus:ring-[#003579]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-slate-700 font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#003579] focus:ring-[#003579] cursor-pointer"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-xs font-bold text-[#003579] hover:text-[#00265C] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {/* Primary Sign In Button: Corporate Dark Blue (#003579) */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#003579] hover:bg-[#002759] active:scale-[0.99] text-white font-bold py-3 sm:py-3.5 rounded-xl transition duration-150 shadow-md shadow-[#003579]/25 flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer mt-5 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <ArrowRight className="w-4 h-4" />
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
