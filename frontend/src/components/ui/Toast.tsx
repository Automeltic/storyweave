import toast from 'react-hot-toast';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle className="h-5 w-5 text-green-400" />,
  error: <XCircle className="h-5 w-5 text-red-400" />,
  warning: <AlertTriangle className="h-5 w-5 text-yellow-400" />,
  info: <Info className="h-5 w-5 text-blue-400" />,
};

export function showToast(message: string, type: ToastType = 'info') {
  toast.custom(
    (t) => (
      <div
        className={`${
          t.visible ? 'animate-enter' : 'animate-leave'
        } flex items-center gap-3 rounded-lg bg-gray-800 px-4 py-3 shadow-lg`}
      >
        {icons[type]}
        <span className="text-sm text-gray-100">{message}</span>
        <button onClick={() => toast.dismiss(t.id)} className="ml-2 text-gray-400 hover:text-gray-200">
          <X className="h-4 w-4" />
        </button>
      </div>
    ),
    { duration: 3000 },
  );
}

export const Toast = { success: (msg: string) => showToast(msg, 'success'), error: (msg: string) => showToast(msg, 'error'), warning: (msg: string) => showToast(msg, 'warning'), info: (msg: string) => showToast(msg, 'info') };
