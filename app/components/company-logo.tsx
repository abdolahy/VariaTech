import Image from "next/image";

export function CompanyLogo({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      className={className}
      src="/variatech-logo-transparent.png"
      alt="VARIATECH Solutions — Engineered for Industry"
      width={1568}
      height={1003}
      sizes="(max-width: 640px) 180px, 260px"
      priority={priority}
    />
  );
}
