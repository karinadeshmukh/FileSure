export default function CompanyRouteLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2 border-b border-zinc-200 pb-4">
        <div className="h-3 w-32 rounded-sm bg-zinc-200" />
        <div className="h-7 w-72 rounded-sm bg-zinc-200" />
        <div className="h-3 w-96 max-w-full rounded-sm bg-zinc-100" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-sm border border-zinc-200 bg-zinc-50" />
        ))}
      </div>
      <div className="h-72 rounded-sm border border-zinc-200 bg-zinc-50" />
    </div>
  );
}
