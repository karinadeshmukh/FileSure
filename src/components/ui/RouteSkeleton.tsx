export function ShellSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-white">
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:border-r lg:border-zinc-200 bg-[#FAFAFA] p-4">
        <div className="space-y-4 animate-pulse">
          <div className="h-8 w-36 rounded-sm bg-zinc-200" />
          <div className="h-7 w-full rounded-sm bg-zinc-200" />
          <div className="space-y-2 pt-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-6 w-full rounded-sm bg-zinc-200/70" />
            ))}
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-zinc-200 px-4 sm:px-6 lg:px-8">
          <div className="h-4 w-44 rounded-sm bg-zinc-200 animate-pulse" />
          <div className="h-6 w-24 rounded-sm bg-zinc-200 animate-pulse" />
        </header>
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function RouteSkeleton({
  variant = "detail",
}: {
  variant?: "dashboard" | "table" | "detail";
}) {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2 border-b border-zinc-200 pb-5">
        <div className="h-3 w-32 rounded-sm bg-zinc-200" />
        <div className="h-7 w-64 max-w-full rounded-sm bg-zinc-200" />
        <div className="h-3 w-80 max-w-full rounded-sm bg-zinc-100" />
      </div>

      {variant === "dashboard" && (
        <>
          <div className="grid grid-cols-1 gap-3 border-y border-zinc-200 py-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-2.5 w-24 rounded-sm bg-zinc-100" />
                <div className="h-6 w-28 rounded-sm bg-zinc-200" />
                <div className="h-2.5 w-32 rounded-sm bg-zinc-100" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-72 rounded-sm border border-zinc-200 bg-zinc-50 lg:col-span-8" />
            <div className="h-72 rounded-sm border border-zinc-200 bg-zinc-50 lg:col-span-4" />
          </div>
        </>
      )}

      {variant === "table" && (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <div className="h-8 w-full max-w-md rounded-sm bg-zinc-100" />
            <div className="h-8 w-48 rounded-sm bg-zinc-100" />
          </div>
          <div className="space-y-2 border-y border-zinc-200 py-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-9 w-full rounded-sm bg-zinc-100" />
            ))}
          </div>
        </>
      )}

      {variant === "detail" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-56 rounded-sm border border-zinc-200 bg-zinc-50" />
          <div className="h-56 rounded-sm border border-zinc-200 bg-zinc-50" />
        </div>
      )}
    </div>
  );
}
