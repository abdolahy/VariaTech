"use client";

import { useEffect } from "react";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Application boundary error", error);
  }, [error]);

  return (
    <main className="access-screen">
      <section className="access-card">
        <div className="access-symbol" aria-hidden="true">!</div>
        <span className="eyebrow">CONTINUITÉ DE SERVICE</span>
        <h1>Cette vue n’a pas pu être affichée</h1>
        <p>Vos données n’ont pas été modifiées. Rechargez la vue ou communiquez la référence au support si le problème persiste.</p>
        <button className="primary" onClick={reset}>Recharger la vue</button>
        {error.digest && <small>Référence support : {error.digest}</small>}
      </section>
    </main>
  );
}
