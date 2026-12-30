export type SystemRole = "ADMIN_IT" | "OPERATEUR_IT" | "EMPLOYE";
export type Role = SystemRole | (string & {});

export type PermissionCode =
  | "gerer_roles"
  | "gerer_organisation"
  | "gerer_employes"
  | "gerer_catalogue"
  | "gerer_stock"
  | "gerer_suivi"
  | "corriger_equipement_snmp";

export interface RoleMetier {
  id: number;
  code: string;
  libelle: string;
  description: string;
  est_systeme: boolean;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

export interface RoleMetierPayload {
  libelle: string;
  description?: string;
  permissions: string[];
  code?: string;
}

export interface PermissionDefinition {
  code: string;
  libelle: string;
  categorie: string;
  description: string;
}

export interface SystemRoleDefinition {
  libelle: string;
  description: string;
  permissions: string[];
}

export interface RolePermissionCatalogue {
  permissions: PermissionDefinition[];
  roles_systeme: Record<string, SystemRoleDefinition>;
}

export type StatutInvestissement =
  | "EN_STOCK"
  | "AFFECTE"
  | "EN_PANNE"
  | "REFORME";

export type StatutConsommable =
  | "EN_STOCK"
  | "DOTE"
  | "INSTALLE"
  | "RETOURNE"
  | "CONSOMME";

export type TypeMouvement = "STOCKAGE_INITIAL" | "RESTOCKAGE";

export type VerdictDiagnostic =
  | "DEFAUT_CONSOMMABLE"
  | "ANOMALIE_DEPT"
  | "USURE_NORMALE"
  | "ERREUR_DOTATION";

export interface Paginated<T> {
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ListParams {
  page?: number;
  page_size?: number;
  search?: string;
  date_debut?: string;
  date_fin?: string;
  [key: string]: string | number | boolean | undefined | null;
}

/* ------------------------------------------------------------------ */
/* Organisation & authentification                                     */
/* ------------------------------------------------------------------ */

export interface DepartementSummary {
  id: number;
  nom_departement: string;
  code_departement: string;
  est_service_it: boolean;
}

export interface Departement extends DepartementSummary {}

export interface EmployeSummary {
  id: number;
  nom: string;
  prenom: string;
  nom_complet: string;
  email: string;
  role: Role;
}

export interface EmployeProfile extends EmployeSummary {
  telephone: string | null;
  est_actif: boolean;
  departement: DepartementSummary;
  date_creation: string;
  role_libelle?: string;
  permissions?: string[];
}

export interface Employe extends EmployeProfile {}

export interface LoginPayload {
  email: string;
  password: string;
}

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

export interface TypeInvestissement {
  id: number;
  designation: string;
  categorie: string;
  categorie_display: string;
  marque: string;
  reference: string;
  unite_compteur: string;
  unite_compteur_display: string;
  quantite_stock_actuelle: number;
  seuil_alerte: number;
  est_en_alerte: boolean;
  created_at: string;
  updated_at: string;
}

export interface TypeInvestissementSummary {
  id: number;
  designation: string;
  categorie: string;
  marque: string;
  reference: string;
  unite_compteur: string;
}

export interface TypeInvestissementDetail extends TypeInvestissement {
  consommables_compatibles: TypeConsommableSummary[];
}

export interface TypeConsommable {
  id: number;
  designation: string;
  categorie: string;
  categorie_display: string;
  reference: string;
  unite_mesure: string;
  unite_mesure_display: string;
  unite_usage: string;
  unite_usage_display: string;
  rendement_theorique: number | null;
  est_tracable_unitairement: boolean;
  quantite_stock_actuelle: number;
  seuil_alerte: number;
  est_en_alerte: boolean;
  created_at: string;
  updated_at: string;
}

export interface TypeConsommableSummary {
  id: number;
  designation: string;
  categorie: string;
  reference: string;
  unite_mesure: string;
  est_tracable_unitairement: boolean;
}

export type VersionSNMP = "v1" | "v2c" | "v3";

export interface Investissement {
  id: number;
  type_investissement: TypeInvestissementSummary;
  departement_actuel: DepartementSummary | null;
  code_inventaire: string;
  numero_serie: string | null;
  date_acquisition: string;
  statut: StatutInvestissement;
  statut_display: string;
  compteur_actuel: number | null;
  adresse_ip: string | null;
  snmp_actif: boolean;
  snmp_port: number;
  snmp_version: VersionSNMP;
  snmp_oid_compteur: string;
  created_at: string;
  updated_at: string;
}

/** Changement de statut d'un équipement. */
export interface HistoriqueStatut {
  id: number;
  ancien_statut_display: string;
  nouveau_statut_display: string;
  employe: EmployeSummary | null;
  observation: string;
  date_changement: string;
}

export interface InvestissementSummary {
  id: number;
  code_inventaire: string;
  numero_serie: string | null;
  statut: StatutInvestissement;
  compteur_actuel: number | null;
  type_investissement: TypeInvestissementSummary;
  snmp_actif: boolean;
}

export interface Consommable {
  id: number;
  type_consommable: TypeConsommableSummary;
  code_barre_lot: string | null;
  statut: StatutConsommable;
  statut_display: string;
  usage_declare: number | null;
  created_at: string;
  updated_at: string;
}

export interface ConsommableSummary {
  id: number;
  code_barre_lot: string | null;
  statut: StatutConsommable;
  usage_declare: number | null;
  type_consommable: TypeConsommableSummary;
}

/* ------------------------------------------------------------------ */
/* Mouvements de stock                                                 */
/* ------------------------------------------------------------------ */

export interface Approvisionnement {
  id: number;
  employe_operateur: EmployeSummary;
  type_investissement: TypeInvestissementSummary | null;
  type_consommable: TypeConsommableSummary | null;
  type_mouvement: TypeMouvement;
  type_mouvement_display: string;
  date_mouvement: string;
  quantite_ajoutee: number;
  observation: string | null;
}

export interface LigneAffectation {
  id: number;
  investissement: InvestissementSummary;
}

export interface Affectation {
  id: number;
  dept_source: DepartementSummary;
  dept_destinataire: DepartementSummary;
  employe_operateur: EmployeSummary;
  employe_transmetteur: string;
  date_affectation: string;
  observation: string | null;
  lignes: LigneAffectation[];
}

export interface LigneDotation {
  id: number;
  type_consommable: TypeConsommableSummary;
  quantite_dotee: number;
}

export interface AttributionConsommable {
  id: number;
  consommable: ConsommableSummary;
}

export interface Dotation {
  id: number;
  dept_source: DepartementSummary;
  dept_destinataire: DepartementSummary;
  employe_operateur: EmployeSummary;
  employe_transmetteur: string;
  date_dotation: string;
  observation: string | null;
  lignes: LigneDotation[];
  attributions: AttributionConsommable[];
}

/* ------------------------------------------------------------------ */
/* Suivi d'exploitation                                                */
/* ------------------------------------------------------------------ */

export interface InstallationConsommable {
  id: number;
  consommable: ConsommableSummary;
  investissement: InvestissementSummary;
  date_installation: string;
  date_retrait: string | null;
  compteur_inv_debut: number;
  compteur_inv_fin: number | null;
  est_active: boolean;
}

export type StatutLectureSNMP = "SUCCES" | "ECHEC";
export type SourceLectureSNMP = "MANUEL" | "PLANIFIE";
export type SourceReleve = "MANUEL" | "SNMP";

export interface LectureSNMP {
  id: number;
  investissement: InvestissementSummary;
  date_lecture: string;
  compteur: number | null;
  numero_serie_lu: string;
  statut: StatutLectureSNMP;
  statut_display: string;
  message: string;
  code_erreur: string;
  numero_serie_attendu: string;
  source: SourceLectureSNMP;
  source_display: string;
}

export interface ReleveCompteur {
  id: number;
  investissement: InvestissementSummary;
  date_debut_periode: string;
  date_fin_periode: string;
  compteur_debut: number;
  compteur_fin: number;
  consommation: number;
  source: SourceReleve;
  source_display: string;
  lecture_snmp_id: number | null;
}

export interface RetourInstallationActive {
  id: number;
  investissement_id: number;
  code_inventaire: string;
  designation: string;
  adresse_ip: string | null;
  snmp_actif: boolean;
  compteur_actuel: number | null;
  compteur_inv_debut: number;
}

export interface RetourConsommable {
  id: number;
  type_consommable: TypeConsommableSummary;
  consommable: ConsommableSummary | null;
  departement_retour: DepartementSummary;
  employe_it: EmployeSummary | null;
  date_retour: string;
  quantite_retournee: number;
  motif_retour: string;
  usage_declare_dept: number | null;
  usage_verifie_inv: number | null;
  verdict_diagnostic: VerdictDiagnostic | null;
  verdict_diagnostic_display: string;
  commentaire_it: string | null;
  est_traite: boolean;
  installation_active?: RetourInstallationActive | null;
}

/* ------------------------------------------------------------------ */
/* Payloads                                                            */
/* ------------------------------------------------------------------ */

export interface DepartementPayload {
  nom_departement: string;
  code_departement: string;
  est_service_it: boolean;
}

export interface EmployePayload {
  nom: string;
  prenom: string;
  email: string;
  telephone?: string | null;
  role: Role;
  departement: number;
  password?: string;
}

export interface TypeInvestissementPayload {
  designation: string;
  categorie: string;
  marque: string;
  reference: string;
  unite_compteur: string;
  seuil_alerte: number;
}

export interface TypeConsommablePayload {
  designation: string;
  categorie: string;
  reference: string;
  unite_mesure: string;
  unite_usage: string;
  rendement_theorique: number | null;
  est_tracable_unitairement: boolean;
  seuil_alerte: number;
}

export interface InvestissementPayload {
  type_investissement_id: number;
  /** À la création seulement. */
  departement_actuel_id?: number | null;
  code_inventaire: string;
  numero_serie: string | null;
  date_acquisition: string;
  /** Absent : le compteur n'est pas modifié. */
  compteur_actuel?: number | null;
}

export interface ConsommablePayload {
  type_consommable_id: number;
  code_barre_lot: string | null;
  usage_declare: number | null;
}

export interface ApprovisionnementPayload {
  type_investissement_id?: number | null;
  type_consommable_id?: number | null;
  type_mouvement: TypeMouvement;
  quantite_ajoutee: number;
  observation?: string | null;
  equipements?: Array<{
    code_inventaire: string;
    numero_serie?: string | null;
    date_acquisition?: string;
    compteur_actuel?: number | null;
  }>;
  consommables?: Array<{ code_barre_lot?: string | null }>;
}

export interface AffectationPayload {
  dept_source_id: number;
  dept_destinataire_id: number;
  employe_transmetteur: string;
  observation?: string | null;
  investissement_ids: number[];
}

export interface DotationPayload {
  dept_source_id: number;
  dept_destinataire_id: number;
  employe_transmetteur: string;
  observation?: string | null;
  lignes: Array<{
    type_consommable_id: number;
    quantite_dotee: number;
    consommable_ids: number[];
  }>;
}

export interface InstallationPayload {
  consommable_id: number;
  investissement_id: number;
  compteur_inv_debut: number;
}

export interface InstallationEquipementPayload {
  investissement_id: number;
  adresse_ip: string | null;
  snmp_actif: boolean;
  snmp_port: number;
  snmp_version: VersionSNMP;
  snmp_community?: string;
  snmp_oid_compteur?: string;
}

export interface TesterConnexionSNMPPayload {
  investissement_id: number;
  adresse_ip?: string | null;
  snmp_port?: number;
  snmp_version?: VersionSNMP;
  snmp_community?: string;
  snmp_oid_compteur?: string;
}

export interface ResultatTestSNMP {
  statut: StatutLectureSNMP;
  message: string;
  duree_ms: number;
  compteur: number | null;
  numero_serie_lu: string;
  sys_descr: string;
  sys_name: string;
  code_erreur: string;
  numero_serie_attendu: string;
}

export interface NotificationAction {
  code: string;
  libelle: string;
}

export interface NotificationAlerte {
  id: number;
  investissement: InvestissementSummary;
  type_notification: string;
  type_notification_display: string;
  niveau: string;
  niveau_display: string;
  titre: string;
  message: string;
  donnees: Record<string, unknown>;
  code_erreur: string;
  numero_serie_lu: string;
  numero_serie_attendu: string;
  adresse_ip: string;
  code_inventaire: string;
  designation: string;
  actions: NotificationAction[];
  est_lue: boolean;
  est_resolue: boolean;
  date_resolution: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChangerAdresseIpSnmpPayload {
  adresse_ip: string;
}

export interface CorrigerFicheSnmpPayload {
  numero_serie?: string;
}

export interface RetraitPayload {
  compteur_inv_fin: number;
  date_retrait?: string | null;
}

export interface RelevePayload {
  investissement_id: number;
  date_debut_periode: string;
  date_fin_periode: string;
  compteur_debut: number;
  compteur_fin: number;
  lecture_snmp_id?: number | null;
}

export interface RetourPayload {
  type_consommable_id: number;
  /** Département qui rend un consommable non traçable (service IT seulement). */
  departement_id?: number | null;
  consommable_id?: number | null;
  quantite_retournee: number;
  motif_retour: string;
  usage_declare_dept?: number | null;
}

export interface DiagnosticPayload {
  verdict_diagnostic?: VerdictDiagnostic | null;
  commentaire_it?: string | null;
  compteur_inv_fin?: number | null;
}
