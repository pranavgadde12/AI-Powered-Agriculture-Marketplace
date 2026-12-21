// Shared loading, error, and empty states so no page ever shows a
// blank screen while data is loading or when the backend is down.

export function LoadingState({ message }: { message: string }) {
  return (
    <div role="status" aria-live="polite" className="p-10 text-center">
      <div
        aria-hidden="true"
        className="mx-auto mb-4 h-8 w-8 rounded-full border-4 border-gray-200 border-t-green-600 animate-spin"
      />
      <p className="text-gray-600">{message}</p>
    </div>
  );
}

export function ErrorState({
  message,
  hint,
  onRetry,
}: {
  message: string;
  hint?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
      <p>{message}</p>
      {hint && <p className="text-sm mt-1">{hint}</p>}
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded">
      {message}
      {action}
    </div>
  );
}

// Inline validation message shown under a form field.
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-sm text-red-600">
      {message}
    </p>
  );
}
