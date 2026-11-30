export default function Loading() {
  return (
    <div className="flex flex-col gap-5 sm:gap-6" aria-busy="true" aria-label="Carregando lançamentos">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        <div className="skeleton h-12 w-64 rounded-[14px]" />
      </div>
      <div className="skeleton h-20 rounded-[20px]" />
      <div className="skeleton h-24 rounded-[20px]" />
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-t border-line px-4 py-4 first:border-t-0">
            <div className="skeleton size-8 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="skeleton h-3.5 w-2/5 rounded" />
              <div className="skeleton h-3 w-1/4 rounded" />
            </div>
            <div className="skeleton h-4 w-20 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
