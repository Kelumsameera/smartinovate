"use client";

export default function AdminError({ reset }) {
  return (
    <div role="alert" className="mx-auto max-w-lg rounded-3xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-500/30 dark:bg-red-500/10">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">The page could not be loaded. Nothing was changed. Try again, and if it keeps happening check the server log.</p>
      <button onClick={reset} className="btn btn-sm btn-primary mt-5">Try again</button>
    </div>
  );
}
