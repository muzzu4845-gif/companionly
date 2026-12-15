import { FiInbox } from 'react-icons/fi';

export default function EmptyState({ icon: Icon = FiInbox, title, description, action, className = '' }) {
  return (
    <div className={`card flex flex-col items-center justify-center px-6 py-16 text-center ${className}`}>
      <span className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-brand-50 text-brand-500">
        <Icon className="h-7 w-7" />
      </span>
      <h3 className="font-display text-lg font-bold text-navy-800">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-navy-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
