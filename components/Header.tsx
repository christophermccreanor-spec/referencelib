export function Header({ savedCount }: { savedCount: number }) {
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-lg font-semibold">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-sm text-white">
          RL
        </span>
        ReferenceLib
      </div>
      <div className="flex items-center gap-2">
        {/* Was a button that did nothing; now jumps to My references. */}
        <a href="#my-references" className="btn btn-ghost">
          Saved {savedCount}
        </a>
        <span className="badge">Free for every student</span>
      </div>
    </header>
  );
}
