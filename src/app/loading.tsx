export default function Loading() {
  return (
    <div className="min-h-screen bg-white px-6 py-10 sm:px-10">
      <div className="mx-auto max-w-[1240px] space-y-8 animate-pulse">
        <div className="space-y-2">
          <div className="h-3 w-36 rounded-sm bg-zinc-200" />
          <div className="h-8 w-80 rounded-sm bg-zinc-200" />
          <div className="h-3 w-64 rounded-sm bg-zinc-100" />
        </div>
        <div className="grid grid-cols-2 gap-4 border-y border-zinc-200 py-5 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-2.5 w-24 rounded-sm bg-zinc-100" />
              <div className="h-6 w-28 rounded-sm bg-zinc-200" />
              <div className="h-2.5 w-32 rounded-sm bg-zinc-100" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-80 rounded-sm bg-zinc-100 lg:col-span-8" />
          <div className="h-80 rounded-sm bg-zinc-100 lg:col-span-4" />
        </div>
      </div>
    </div>
  );
}
