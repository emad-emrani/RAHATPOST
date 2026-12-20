import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  sectionTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Prevents blank white screens across the entire Rahat Post Admin Dashboard.
 */
export class AdminErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: unknown): State {
    const msg = error instanceof Error ? error.message : "حدث خطأ غير متوقع أثناء عرض هذا القسم";
    return { hasError: true, errorMessage: msg };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error("[RahatPost Admin Boundary]", error, info);
  }

  handleRecover = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        role="alert"
        className="mx-auto my-6 max-w-xl rounded-2xl border border-amber-300 bg-white p-6 text-right shadow-sm"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#FEF9C3] text-[#B45309]">
            <AlertTriangle className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold text-[#0F172A]">
              تعذّر تحميل {this.props.sectionTitle ?? "وحدة الإدارة"} مؤقتاً
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-600">
              تم عزل الخطأ تلقائياً لحماية لوحة التحكم ومنع الشاشة البيضاء. بياناتك محفوظة بأمان.
            </p>
            {this.state.errorMessage ? (
              <pre
                dir="ltr"
                className="mt-3 overflow-x-auto rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-700"
              >
                {this.state.errorMessage}
              </pre>
            ) : null}
            <button
              type="button"
              onClick={this.handleRecover}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-extrabold text-[#0F172A] shadow-xs transition hover:bg-[#EAB308]"
            >
              <RotateCcw className="size-4" />
              <span>إعادة تشغيل القسم فوراً</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
