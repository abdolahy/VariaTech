import Image from "next/image";

export function CompanyLogo({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      className={className}
      src="/variatech-logo.jpeg"
      alt="VARIATECH Solutions — Engineered for Industry"
      width={1600}
      height={1013}
      sizes="(max-width: 640px) 180px, 260px"
      priority={priority}
    />
  );
}
