interface BadgeProps {
  status: string;
}

const COLOR_MAP: Record<string, string> = {
  online: 'border-teal/40 bg-teal/10 text-teal',
  active: 'border-teal/40 bg-teal/10 text-teal',
  normal: 'border-teal/40 bg-teal/10 text-teal',
  offline: 'border-danger/40 bg-danger/10 text-danger',
  failed: 'border-danger/40 bg-danger/10 text-danger',
  disabled: 'border-danger/40 bg-danger/10 text-danger',
  critical: 'border-danger/40 bg-danger/10 text-danger',
  unknown: 'border-muted/40 bg-muted/10 text-muted',
  paused: 'border-amber/40 bg-amber/10 text-amber',
  warning: 'border-amber/40 bg-amber/10 text-amber',
  success: 'border-teal/40 bg-teal/10 text-teal',
  running: 'border-amber/40 bg-amber/10 text-amber',
};

export default function Badge({ status }: BadgeProps) {
  const color = COLOR_MAP[status] || COLOR_MAP.unknown;
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide ${color}`}>
      {status}
    </span>
  );
}
