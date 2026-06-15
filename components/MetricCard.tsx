type MetricCardProps = {
  label: string;
  value: string | number;
  note?: string;
};

export function MetricCard({ label, value, note }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-helperText">{label}</div>
      <div className="mt-2 font-title text-[28px] font-semibold text-primaryText">{value}</div>
      {note ? <div className="mt-1 text-xs text-secondaryText">{note}</div> : null}
    </div>
  );
}
