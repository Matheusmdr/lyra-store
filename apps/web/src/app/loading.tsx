import { Skeleton } from "@app/ui/components/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pt-6" aria-busy="true" aria-label="Carregando página">
      <Skeleton className="h-8 w-64 rounded-lg" />
      <div className="glass space-y-4 rounded-3xl p-6 sm:p-8">
        <Skeleton className="h-6 w-48 rounded-lg" />
        <Skeleton className="h-4 w-full rounded-lg" />
        <Skeleton className="h-4 w-5/6 rounded-lg" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    </div>
  );
}
