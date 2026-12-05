import { createPortal } from 'react-dom';
import { CreditCard, ShieldCheck, Sparkles } from 'lucide-react';

const MockPaymentModal = ({ show, eventTitle, fee, orderId, processing, onClose, onConfirm }) => {
  if (!show || typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md bg-bg-light dark:bg-[#1C1C20] text-ink-light dark:text-ink-dark rounded-3xl border border-border-light dark:border-border-dark p-6 md:p-8 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-border-light dark:border-border-dark pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-500 flex items-center justify-center">
              <CreditCard size={18} />
            </div>
            <div>
              <h4 className="font-display font-semibold text-base">Razorpay Test Checkout</h4>
              <span className="text-[10px] font-mono text-accent uppercase font-bold tracking-wider">Simulation Mode</span>
            </div>
          </div>
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 font-bold">
            Sandbox
          </span>
        </div>

        <div className="space-y-3 bg-black/5 dark:bg-white/5 p-4 rounded-2xl border border-border-light dark:border-border-dark text-xs font-mono">
          <div className="flex justify-between gap-3">
            <span className="opacity-70">Event:</span>
            <span className="font-bold truncate max-w-[200px]">{eventTitle}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="opacity-70">Order ID:</span>
            <span className="font-mono opacity-90 truncate max-w-[180px]">{orderId}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-border-light dark:border-border-dark">
            <span className="font-semibold text-sm">Amount Due:</span>
            <span className="font-display text-lg font-bold text-accent">₹{fee}</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-2.5 text-xs">
          <ShieldCheck size={16} className="text-indigo-500 mt-0.5 shrink-0" />
          <p className="opacity-80 text-[11px] leading-relaxed">
            This is a live simulation. Clicking confirm will issue a valid mock transaction signature, store the payment receipt, and activate your ticket.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            className="flex-1 py-2.5 rounded-full border border-border-light dark:border-border-dark text-xs font-mono hover:bg-black/5 dark:hover:bg-white/5 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={processing}
            className="flex-1 py-2.5 rounded-full bg-accent text-white text-xs font-mono font-medium hover:opacity-90 transition-all flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50"
          >
            {processing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>Simulate Success</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default MockPaymentModal;
