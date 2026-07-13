interface Props {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Megerősítés',
  cancelLabel = 'Mégse',
  confirmVariant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 no-print"
      onClick={loading ? undefined : onCancel}>
      <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-sm w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="text-4xl text-center mb-4">
            {confirmVariant === 'danger' ? '⚠️' : '❓'}
          </div>
          <h3 className="text-lg font-cinzel font-bold text-adnd-red dark:text-adnd-gold text-center mb-3">
            {title}
          </h3>
          <p className="text-sm font-crimson text-gray-600 dark:text-gray-400 text-center mb-6">
            {message}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={onCancel}
              disabled={loading}
              className="btn-secondary text-sm disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className={`text-sm disabled:opacity-50 ${
                confirmVariant === 'danger'
                  ? 'btn-danger'
                  : 'btn-primary'
              }`}
            >
              {loading ? '⏳ Folyamatban...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
