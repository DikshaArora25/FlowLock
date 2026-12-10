export const MetricsGrid = ({ metrics }) => {
  const cards = [
    {
      label: 'Total Tasks',
      value: metrics.total,
      sub: `${metrics.withDeps} with dependencies`,
      accent: 'bg-flow-accent'
    },
    {
      label: 'Todo',
      value: metrics.todo,
      sub: 'Ready to start',
      accent: 'bg-flow-todo'
    },
    {
      label: 'In Progress',
      value: metrics.inProgress,
      sub: 'Currently active',
      accent: 'bg-flow-progress'
    },
    {
      label: 'Done',
      value: metrics.done,
      sub: 'Completed',
      accent: 'bg-flow-done'
    },
    {
      label: 'Locked Tasks',
      value: metrics.locked,
      sub: 'Blocked by dependencies',
      accent: 'bg-flow-locked'
    },
    {
      label: 'Completion %',
      value: `${metrics.completionRate}%`,
      sub: 'Overall progress',
      accent: 'bg-flow-accent'
    }
  ];

  return (
    <section
      id="metricsGrid"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="relative overflow-hidden bg-flow-card border border-flow-border hover:border-flow-border-hover rounded-[10px] p-4 sm:p-[18px] flex flex-col gap-1.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-flow-md"
        >
          <span
            className={`absolute inset-y-0 left-0 w-1 ${card.accent}`}
            aria-hidden="true"
          />
          <span className="text-xs font-semibold uppercase tracking-wider text-flow-muted">
            {card.label}
          </span>
          <span className="text-2xl sm:text-[26px] font-extrabold text-flow-main leading-tight">
            {card.value}
          </span>
          <span className="text-[11px] text-flow-dim">{card.sub}</span>
        </div>
      ))}
    </section>
  );
};
