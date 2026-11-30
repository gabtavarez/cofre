/** Esqueleto mostrado na hora enquanto a página busca os dados. */
export default function Loading() {
  return (
    <div className="flex flex-col gap-5 sm:gap-6" aria-busy="true" aria-label="Carregando">
      <div className="flex flex-col gap-2">
        <div className="skeleton h-3 w-28 rounded" />
        <div className="skeleton h-8 w-56 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="skeleton col-span-2 h-32 rounded-[20px] xl:col-span-1" />
        <div className="skeleton h-28 rounded-[20px] sm:h-32" />
        <div className="skeleton h-28 rounded-[20px] sm:h-32" />
        <div className="skeleton col-span-2 hidden h-32 rounded-[20px] xl:col-span-1 xl:block" />
      </div>
      <div className="skeleton h-72 rounded-[20px]" />
    </div>
  );
}
