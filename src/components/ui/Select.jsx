export default function Select({ label, id, className = '', children, ...props }) {
  const selectId = id || props.name

  return (
    <label className="block" htmlFor={selectId}>
      {label && <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>}
      <select
        id={selectId}
        className={`w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 transition focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400 ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  )
}
