import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-xl bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-bold">Nothing here</h1>
      <p className="mt-2 text-brand-800">
        We couldn&apos;t find the page you asked for.
      </p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Go home
      </Link>
    </div>
  );
}
