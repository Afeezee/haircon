import type { BookingStatus } from "@prisma/client";

const STYLES: Record<BookingStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 border-amber-300",
  CONFIRMED: "bg-emerald-100 text-emerald-800 border-emerald-300",
  COMPLETED: "bg-sky-100 text-sky-800 border-sky-300",
  CANCELLED: "bg-slate-100 text-slate-700 border-slate-300",
  NO_SHOW: "bg-red-100 text-red-800 border-red-300",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
