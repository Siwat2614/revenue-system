export default function Card({ className = '', children, as: Tag = 'div', ...props }) {
  return (
    <Tag
      className={`rounded-2xl border border-gray-100 bg-surface shadow-card ${className}`}
      {...props}
    >
      {children}
    </Tag>
  )
}
