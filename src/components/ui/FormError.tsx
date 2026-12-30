/** Bandeau d'erreur affiché en haut d'un formulaire (rien si pas d'erreur). */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <div className="error-state form-error-banner" role="alert">
      <span>{message}</span>
    </div>
  );
}
