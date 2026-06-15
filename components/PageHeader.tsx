type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  instruction: string;
  meta?: string[];
};

export function PageHeader({ eyebrow = 'Module', title, instruction, meta = [] }: PageHeaderProps) {
  return (
    <div className="mb-5 rounded-2xl border border-border bg-white px-5 py-4 shadow-soft">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accentText">{eyebrow}</div>
      <h1 className="mb-1 font-title text-[26px] font-semibold text-primaryText">{title}</h1>
      <p className="max-w-3xl text-sm text-secondaryText">{instruction}</p>
      {meta.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {meta.map((item) => (
            <span
              key={item}
              className="rounded-full border border-border bg-header px-3 py-1 text-xs font-medium text-secondaryText"
            >
              {item}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
