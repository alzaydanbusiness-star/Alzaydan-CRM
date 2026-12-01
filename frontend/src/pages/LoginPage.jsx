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
      <div className="w-full lg:w-[57.5%] relative overflow-hidden flex flex-col justify-start bg-[#011635] lg:bg-transparent lg:px-12 lg:pt-10 lg:pb-10 text-white lg:h-full shadow-2xl z-10 shrink-0 select-none">

        {/* Desktop-Only Full-Bleed Background (100% untouched on lg+) */}
        <img
          src={alzaydanLoginLeftBg}
          alt="Al Zaydan International Modern Headquarters"
          className="hidden lg:block absolute inset-0 w-full h-full object-cover object-bottom select-none pointer-events-none z-0"
        />

        {/* Upper Branding Text Block (Solid navy sky on mobile, overlaid on desktop sky) */}
        <div className="relative z-10 px-5 pt-6 pb-3 sm:px-9 sm:pt-8 sm:pb-4 lg:p-0">
          {/* Top Header: Brand Logo */}
          <div className="flex items-center">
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

          {/* Headline, Subtitle & 4 Feature Pillars */}
          <div className="mt-4 sm:mt-6 lg:mt-8 max-w-xl">
            <h1 className="text-[22px] sm:text-3xl lg:text-[34px] xl:text-[38px] font-black text-white tracking-tight leading-[1.15]">
              Enterprise CRM for <br className="hidden sm:inline" />
              <span className="text-white"> Global Trade</span>
            </h1>

            <p className="text-blue-100/90 text-xs sm:text-sm lg:text-[14px] leading-relaxed max-w-[420px] font-normal mt-2 sm:mt-3 mb-4 sm:mb-6">
              Manage sales, customers, quotations, and commercial operations in one unified platform.
            </p>

            {/* 4 Feature Pillars */}
            <div className="grid grid-cols-4 divide-x divide-white/20 max-w-[380px] sm:max-w-[400px]">
              <div className="flex flex-col items-center text-center pr-1.5 sm:pr-2">
                <BarChart3 className="w-4 h-4 sm:w-6 sm:h-6 text-white mb-1 sm:mb-1.5" />
                <span className="text-[10px] sm:text-xs font-semibold text-white leading-tight">
                  Sales
                </span>
                <span className="text-[9px] sm:text-[11px] font-normal text-blue-100/80 leading-tight">
                  Management
                </span>
              </div>

              <div className="flex flex-col items-center text-center px-1.5 sm:px-2">
                <Package className="w-4 h-4 sm:w-6 sm:h-6 text-white mb-1 sm:mb-1.5" />
                <span className="text-[10px] sm:text-xs font-semibold text-white leading-tight">
                  Inventory
                </span>
                <span className="text-[9px] sm:text-[11px] font-normal text-blue-100/80 leading-tight">
                  Control
                </span>
              </div>

              <div className="flex flex-col items-center text-center px-1.5 sm:px-2">
                <Users className="w-4 h-4 sm:w-6 sm:h-6 text-white mb-1 sm:mb-1.5" />
                <span className="text-[10px] sm:text-xs font-semibold text-white leading-tight">
                  Customer
                </span>
                <span className="text-[9px] sm:text-[11px] font-normal text-blue-100/80 leading-tight">
                  Management
                </span>
              </div>

              <div className="flex flex-col items-center text-center pl-1.5 sm:pl-2">
                <FileCheck2 className="w-4 h-4 sm:w-6 sm:h-6 text-white mb-1 sm:mb-1.5" />
                <span className="text-[10px] sm:text-xs font-semibold text-white leading-tight">
                  Quotations
                </span>
                <span className="text-[9px] sm:text-[11px] font-normal text-blue-100/80 leading-tight">
                  &amp; Approvals
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile-Only Clear Full HQ Building Image (Unobscured, below text & above login card) */}
        <div className="lg:hidden relative w-full h-56 sm:h-68 overflow-hidden">
          <img
            src={alzaydanLoginLeftBg}
            alt="Al Zaydan International Modern Headquarters"
            className="w-full h-full object-cover object-bottom select-none pointer-events-none"
          />
          <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#011635] via-[#011635]/60 to-transparent pointer-events-none" />
        </div>
      </div>

      {/* ================= RIGHT SECTION: Crisp Floating Sign In Box ================= */}
      <div className="w-full lg:w-[42.5%] flex flex-col items-center justify-start lg:justify-center px-4 py-6 pb-8 sm:px-6 sm:py-8 lg:p-8 relative bg-gradient-to-br from-[#EEF5FD] via-[#E4EFFB] to-[#DCEBFB] lg:h-full lg:overflow-y-auto flex-1">

        {/* Subtle Decorative Wave Curve in Background */}
        <div className="absolute inset-0 pointer-events-none opacity-40 overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 600 800" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
            <path d="M 0 300 C 200 200 400 450 600 350 L 600 800 L 0 800 Z" fill="#E0EDFB" opacity="0.5" />
            <path d="M 0 500 C 250 400 350 650 600 550 L 600 800 L 0 800 Z" fill="#D2E5FA" opacity="0.4" />
          </svg>
        </div>

        {/* Clean Floating White Login Card (Directly under the building on mobile, untouched on desktop) */}
        <div className="w-full max-w-[395px] bg-white rounded-[28px] sm:rounded-[32px] p-6 sm:p-8 shadow-2xl shadow-blue-900/10 border border-white/80 relative z-10">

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
