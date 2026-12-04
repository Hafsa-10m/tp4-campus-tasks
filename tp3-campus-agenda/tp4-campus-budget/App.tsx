import { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Categorie = 'Cours' | 'Transport' | 'Vie';
type FiltreType = 'toutes' | 'en_attente';

type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};

const CATEGORIES: Categorie[] = ['Cours', 'Transport', 'Vie'];
const BUDGET_INITIAL = 200;

const DEPENSES_INITIALES: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];

function formaterMad(valeur: number): string {
  const arrondi = Math.round(valeur * 100) / 100;
  return Number.isInteger(arrondi) ? `${arrondi} MAD` : `${arrondi.toFixed(2).replace('.', ',')} MAD`;
}

function analyserMontant(texte: string): { valide: boolean; valeur?: number; erreur?: string } {
  const propre = texte.trim();
  if (!propre) {
    return { valide: false, erreur: 'Veuillez saisir un montant.' };
  }

  const normalise = propre.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalise)) {
    return { valide: false, erreur: 'Montant invalide : saisissez un nombre positif.' };
  }

  const parties = normalise.split('.');
  if (parties[1] && parties[1].length > 2) {
    return {
      valide: false,
      erreur: 'Le montant ne peut pas dépasser deux chiffres après la virgule.',
    };
  }

  const nombre = Number(normalise);
  if (!Number.isFinite(nombre) || nombre <= 0) {
    return { valide: false, erreur: 'Le montant doit être supérieur à 0 MAD.' };
  }

  return { valide: true, valeur: Math.round(nombre * 100) / 100 };
}

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(DEPENSES_INITIALES);
  const [libelle, setLibelle] = useState('');
  const [montantTexte, setMontantTexte] = useState('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');
  const [filtre, setFiltre] = useState<FiltreType>('toutes');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [messageErreur, setMessageErreur] = useState('');
  const [messageInfo, setMessageInfo] = useState('');

  const totalDepenses = depenses.reduce((acc, d) => acc + d.montant, 0);
  const totalValide = depenses
    .filter((d) => d.validee)
    .reduce((acc, d) => acc + d.montant, 0);
  const totalEnAttente = depenses
    .filter((d) => !d.validee)
    .reduce((acc, d) => acc + d.montant, 0);
  const soldeBudget = BUDGET_INITIAL - totalDepenses;

  const depensesAffichees =
    filtre === 'en_attente' ? depenses.filter((d) => !d.validee) : depenses;

  function reinitialiserFormulaire() {
    setLibelle('');
    setMontantTexte('');
    setCategorie('Cours');
    setEditingId(null);
    setMessageErreur('');
  }

  function validerEtEnregistrer() {
    const libelleNettoye = libelle.trim();
    if (!libelleNettoye) {
      setMessageErreur('Veuillez saisir un libellé non vide.');
      setMessageInfo('');
      return;
    }

    const resultatMontant = analyserMontant(montantTexte);
    if (!resultatMontant.valide || resultatMontant.valeur === undefined) {
      setMessageErreur(resultatMontant.erreur ?? 'Montant invalide.');
      setMessageInfo('');
      return;
    }

    setMessageErreur('');

    if (editingId !== null) {
      setDepenses((avant) =>
        avant.map((item) =>
          item.id === editingId
            ? {
                ...item,
                libelle: libelleNettoye,
                montant: resultatMontant.valeur!,
                categorie,
              }
            : item
        )
      );
      setMessageInfo('Dépense modifiée.');
      reinitialiserFormulaire();
      return;
    }

    setDepenses((avant) => {
      const prochainId =
        avant.reduce((max, item) => Math.max(max, item.id), 0) + 1;
      return [
        ...avant,
        {
          id: prochainId,
          libelle: libelleNettoye,
          montant: resultatMontant.valeur!,
          categorie,
          validee: false,
        },
      ];
    });
    setMessageInfo('Dépense ajoutée.');
    reinitialiserFormulaire();
  }

  function demarrerModification(depense: Depense) {
    setEditingId(depense.id);
    setLibelle(depense.libelle);
    setMontantTexte(
      Number.isInteger(depense.montant)
        ? String(depense.montant)
        : String(depense.montant).replace('.', ',')
    );
    setCategorie(depense.categorie);
    setMessageErreur('');
    setMessageInfo(`Modification de "${depense.libelle}".`);
  }

  function annulerModification() {
    reinitialiserFormulaire();
    setMessageInfo('Modification annulée.');
  }

  function basculerValidation(id: number) {
    setDepenses((avant) =>
      avant.map((item) =>
        item.id === id ? { ...item, validee: !item.validee } : item
      )
    );
    setMessageInfo('Statut mis à jour.');
  }

  function supprimerDepense(id: number) {
    setDepenses((avant) => avant.filter((item) => item.id !== id));
    if (editingId === id) {
      reinitialiserFormulaire();
    }
    setMessageInfo('Dépense supprimée.');
  }

  return (
    <View style={styles.page}>
      <FlatList
        data={depensesAffichees}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.contenu}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <View style={styles.entete}>
              <Text style={styles.titre}>CampusBudget</Text>
              <Text style={styles.sousTitre}>Mes dépenses étudiantes</Text>
            </View>

            <View style={styles.carteStats}>
              <View style={styles.ligneStats}>
                <Text style={styles.statsTexte}>
                  Dépenses : {depenses.length}
                </Text>
                <Text style={styles.statsTexte}>
                  Total : {formaterMad(totalDepenses)}
                </Text>
              </View>

              <View style={styles.ligneStats}>
                <Text style={styles.statsSecondaire}>
                  Validées : {formaterMad(totalValide)}
                </Text>
                <Text style={styles.statsSecondaire}>
                  En attente : {formaterMad(totalEnAttente)}
                </Text>
              </View>

              <Text
                style={[
                  styles.budgetTexte,
                  soldeBudget < 0 ? styles.budgetDepasse : styles.budgetOk,
                ]}
              >
                {soldeBudget < 0
                  ? `Budget dépassé de ${formaterMad(Math.abs(soldeBudget))}`
                  : `Budget restant : ${formaterMad(soldeBudget)}`}
              </Text>
            </View>

            <View style={styles.formulaire}>
              <Text style={styles.titreSection}>
                {editingId !== null ? 'Modifier une dépense' : 'Nouvelle dépense'}
              </Text>

              <TextInput
                style={styles.champ}
                placeholder="Libellé (ex. Cahier)"
                placeholderTextColor="#7A869A"
                value={libelle}
                onChangeText={setLibelle}
                accessibilityLabel="Libellé de la dépense"
              />

              <TextInput
                style={styles.champ}
                placeholder="Montant en MAD (ex. 12,5)"
                placeholderTextColor="#7A869A"
                value={montantTexte}
                onChangeText={setMontantTexte}
                keyboardType="decimal-pad"
                accessibilityLabel="Montant de la dépense"
              />

              <View style={styles.categoriesLigne}>
                {CATEGORIES.map((cat) => {
                  const active = categorie === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategorie(cat)}
                      style={[
                        styles.boutonCategorie,
                        active && styles.boutonCategorieActif,
                      ]}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          styles.texteCategorie,
                          active && styles.texteCategorieActif,
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {messageErreur.length > 0 && (
                <Text style={styles.erreur}>{messageErreur}</Text>
              )}
              {messageInfo.length > 0 && !messageErreur && (
                <Text style={styles.info}>{messageInfo}</Text>
              )}

              <View style={styles.actionsFormulaire}>
                <Pressable
                  onPress={validerEtEnregistrer}
                  style={styles.boutonPrincipal}
                  accessibilityRole="button"
                >
                  <Text style={styles.texteBoutonPrincipal}>
                    {editingId !== null ? 'Enregistrer' : 'Ajouter'}
                  </Text>
                </Pressable>

                {editingId !== null && (
                  <Pressable
                    onPress={annulerModification}
                    style={styles.boutonAnnuler}
                    accessibilityRole="button"
                  >
                    <Text style={styles.texteBoutonAnnuler}>Annuler</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.filtresLigne}>
              <Pressable
                onPress={() => setFiltre('toutes')}
                style={[
                  styles.boutonFiltre,
                  filtre === 'toutes' && styles.boutonFiltreActif,
                ]}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.texteFiltre,
                    filtre === 'toutes' && styles.texteFiltreActif,
                  ]}
                >
                  Toutes
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setFiltre('en_attente')}
                style={[
                  styles.boutonFiltre,
                  filtre === 'en_attente' && styles.boutonFiltreActif,
                ]}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.texteFiltre,
                    filtre === 'en_attente' && styles.texteFiltreActif,
                  ]}
                >
                  En attente
                </Text>
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.listeVide}>
            {filtre === 'en_attente'
              ? 'Aucune dépense en attente.'
              : 'Aucune dépense enregistrée pour le moment.'}
          </Text>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.carteDepense,
              editingId === item.id && styles.carteEnEdition,
            ]}
          >
            <View style={styles.hautCarte}>
              <View style={styles.infosDepense}>
                <Text style={styles.libelleCarte}>
                  {item.libelle} : {formaterMad(item.montant)}
                </Text>
                <Text style={styles.metaCarte}>
                  Catégorie : {item.categorie}
                </Text>
              </View>

              <Text
                style={[
                  styles.badgeStatut,
                  item.validee ? styles.statutValidee : styles.statutAttente,
                ]}
              >
                {item.validee ? 'Validée' : 'En attente'}
              </Text>
            </View>

            <View style={styles.actionsCarte}>
              <Pressable
                onPress={() => basculerValidation(item.id)}
                style={styles.boutonAction}
                accessibilityRole="button"
              >
                <Text style={styles.texteAction}>
                  {item.validee ? 'Remettre en attente' : 'Valider'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => demarrerModification(item)}
                style={styles.boutonAction}
                accessibilityRole="button"
              >
                <Text style={styles.texteAction}>Modifier</Text>
              </Pressable>

              <Pressable
                onPress={() => supprimerDepense(item.id)}
                style={styles.boutonSupprimer}
                accessibilityRole="button"
              >
                <Text style={styles.texteSupprimer}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F3F7FC',
    paddingTop: 42,
  },
  contenu: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  entete: {
    marginBottom: 12,
  },
  titre: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0A2558',
  },
  sousTitre: {
    fontSize: 15,
    color: '#52607A',
    marginTop: 2,
  },
  carteStats: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D9E4F2',
    marginBottom: 14,
  },
  ligneStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  statsTexte: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0A2558',
  },
  statsSecondaire: {
    fontSize: 13,
    color: '#475569',
  },
  budgetTexte: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  budgetOk: {
    color: '#156B47',
  },
  budgetDepasse: {
    color: '#B42318',
  },
  formulaire: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D9E4F2',
    marginBottom: 14,
  },
  titreSection: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0A2558',
    marginBottom: 10,
  },
  champ: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0F172A',
    marginBottom: 10,
  },
  categoriesLigne: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  boutonCategorie: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  boutonCategorieActif: {
    backgroundColor: '#0B3B91',
    borderColor: '#0B3B91',
  },
  texteCategorie: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  texteCategorieActif: {
    color: '#FFFFFF',
  },
  erreur: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  info: {
    color: '#156B47',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  actionsFormulaire: {
    flexDirection: 'row',
    gap: 10,
  },
  boutonPrincipal: {
    flex: 1,
    backgroundColor: '#0B3B91',
    borderRadius: 9,
    paddingVertical: 12,
    alignItems: 'center',
  },
  texteBoutonPrincipal: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  boutonAnnuler: {
    backgroundColor: '#E2E8F0',
    borderRadius: 9,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  texteBoutonAnnuler: {
    color: '#1E293B',
    fontSize: 14,
    fontWeight: '700',
  },
  filtresLigne: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  boutonFiltre: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  boutonFiltreActif: {
    backgroundColor: '#0A2558',
  },
  texteFiltre: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  texteFiltreActif: {
    color: '#FFFFFF',
  },
  carteDepense: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 13,
    borderWidth: 1,
    borderColor: '#D9E4F2',
    marginBottom: 10,
  },
  carteEnEdition: {
    borderColor: '#0B3B91',
    borderWidth: 2,
  },
  hautCarte: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  infosDepense: {
    flex: 1,
  },
  libelleCarte: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  metaCarte: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  badgeStatut: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  statutValidee: {
    backgroundColor: '#DCFCE7',
    color: '#156B47',
  },
  statutAttente: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  actionsCarte: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  boutonAction: {
    backgroundColor: '#EBF2FF',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 7,
  },
  texteAction: {
    color: '#0B3B91',
    fontSize: 13,
    fontWeight: '600',
  },
  boutonSupprimer: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 7,
  },
  texteSupprimer: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '600',
  },
  listeVide: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: 15,
    marginTop: 24,
  },
});