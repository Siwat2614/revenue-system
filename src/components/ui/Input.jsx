export default function Input({ label, error, hint, id, className = '', prefix, ...props }) {
  const inputId = id || props.name

  return (
    <label className="block" htmlFor={inputId}>
      {label && <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>}
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          className={`w-full rounded-xl border bg-white px-3 py-2.5 text-base text-gray-900 transition placeholder:text-gray-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400 ${
            prefix ? 'pl-8' : ''
          } ${
            error
              ? 'border-danger-600 focus:border-danger-600 focus:ring-danger-100'
              : 'border-gray-300 focus:border-primary-500 focus:ring-primary-100'
          } ${className}`}
          aria-invalid={error ? 'true' : undefined}
          {...props}
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-sm text-danger-600">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-sm text-gray-400">{hint}</p>
      )}
    </label>
  )
}
