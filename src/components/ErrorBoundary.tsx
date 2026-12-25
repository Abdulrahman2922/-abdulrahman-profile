import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع.' };
  }

  componentDidCatch(error: Error) {
    console.error('App error boundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-[#0a1628] text-white px-6"
        >
          <div className="max-w-md w-full border border-[#c6a15b]/30 bg-[#11223d] p-8 text-center">
            <h1 className="font-display text-2xl text-[#e2c891] mb-3">تعذّر عرض الصفحة</h1>
            <p className="text-sm text-white/75 leading-relaxed mb-6">
              حدث عطل تقني مؤقت أثناء تحميل البيانات. يمكنك إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#c6a15b] text-[#0a1628] font-medium text-sm hover:bg-[#e2c891] transition-colors cursor-pointer"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
