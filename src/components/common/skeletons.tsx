import { CardRow } from "@/components/common/section";
import { Skeleton } from "@/components/ui/skeleton";

export function CardSkeleton({ ratio = "aspect-[4/3]" }: { ratio?: string }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/[0.07] shadow-sm">
      <Skeleton className={`${ratio} w-full rounded-none`} />
      <div className="space-y-2 p-3">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function RowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <CardRow>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </CardRow>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function BlockSkeleton({ className = "h-32" }: { className?: string }) {
  return <Skeleton className={`w-full rounded-2xl ${className}`} />;
}
