"use client";

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 p-6 text-slate-100">
      <section className="w-full max-w-xl rounded-3xl border border-rose-900/60 bg-slate-900/70 p-8">
        <h1 className="text-2xl font-semibold text-rose-300">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-300">{error.message}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-xl bg-rose-500 px-4 py-2 font-medium text-white hover:bg-rose-400"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
