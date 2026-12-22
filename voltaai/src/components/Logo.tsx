import Link from "next/link";
export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-3 font-display text-[1.7rem] text-forest">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" width={34} height={34} />
      VoltaAí
    </Link>
  );
}
