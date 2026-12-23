import React from 'react';
import { AlertTriangle, Home, LogOut, RotateCcw } from 'lucide-react';
import { Language, PageId } from '../types';

interface AccountErrorBoundaryProps {
  language: Language;
  onNavigate: (page: PageId) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

interface AccountErrorBoundaryState {
  hasError: boolean;
}

export class AccountErrorBoundary extends React.Component<
  AccountErrorBoundaryProps,
  AccountErrorBoundaryState
> {
  constructor(props: AccountErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): AccountErrorBoundaryState {
    return { hasError: true };
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      const isAr = this.props.language === 'ar';
      return (
        <div className="max-w-xl mx-auto px-4 pt-32 pb-16">
          <div className="rounded-3xl erth-glass p-7 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="font-display font-bold text-xl text-[#08203a] dark:text-white">
              {isAr ? 'تعذر تحميل لوحة الحسابات' : 'Unable to load account dashboard'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-sky-100/80 leading-relaxed">
              {isAr
                ? 'تم تسجيل دخولك بنجاح مع الحفاظ على جلستك الحالية، لكن حدث تعذر مؤقت أثناء عرض لوحة الحسابات.'
                : 'Your sign-in succeeded and your session is active, but the account dashboard encountered a temporary loading issue.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-white text-xs font-bold inline-flex items-center gap-2 shadow-[0_6px_20px_rgba(249,115,22,0.38)] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
              </button>
              <button
                type="button"
                onClick={() => this.props.onNavigate('home')}
                className="px-4 py-2.5 rounded-xl border border-sky-900/15 dark:border-sky-300/25 text-xs font-semibold text-slate-700 dark:text-sky-100 hover:bg-sky-950/5 dark:hover:bg-white/10 inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>{isAr ? 'العودة للرئيسية' : 'Back to Home'}</span>
              </button>
              <button
                type="button"
                onClick={this.props.onSignOut}
                className="px-4 py-2.5 rounded-xl border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
