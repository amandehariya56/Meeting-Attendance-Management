import { cn, statusColor } from '@/lib/utils';

export default function Badge({
  children,
  status,
  className,
}: {
  children: React.ReactNode;
  status?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        status ? statusColor(status) : 'bg-slate-100 text-slate-700',
        className
      )}
    >
      {children}
    </span>
  );
}
