import { useQuery } from "@tanstack/react-query";
import { investissementsApi } from "@/api/catalog";
import { queryKeys } from "@/api/queryKeys";
import { formatDateTime, formatNumber } from "@/lib/format";

/** Derniers changements de statut d'un équipement : quand, qui et pourquoi. */
export function HistoriqueStatuts({ investissementId }: { investissementId: number }) {
  const query = useQuery({
    queryKey: queryKeys.historiqueStatuts(investissementId),
    queryFn: () => investissementsApi.historique(investissementId),
  });
  const lignes = query.data?.results ?? [];
  const total = query.data?.count ?? 0;

  return (
    <div className="stack" style={{ gap: 10 }}>
      <p className="detail-item__label">Historique des statuts</p>
      {query.isPending && <p className="help-text">Chargement…</p>}
      {query.isError && <p className="field__error">Chargement impossible.</p>}
      {query.isSuccess && lignes.length === 0 && (
        <p className="help-text">Aucun changement de statut enregistré.</p>
      )}
      {lignes.map((ligne) => (
        <div className="summary-box" key={ligne.id}>
          <strong>
            {ligne.ancien_statut_display} → {ligne.nouveau_statut_display}
          </strong>
          {ligne.observation && <> · {ligne.observation}</>}
          <span className="table__sub">
            {formatDateTime(ligne.date_changement)}
            {ligne.employe && ` · ${ligne.employe.prenom} ${ligne.employe.nom}`}
          </span>
        </div>
      ))}
      {total > lignes.length && (
        <p className="help-text">
          {lignes.length} derniers changements affichés sur {formatNumber(total)}.
        </p>
      )}
    </div>
  );
}
