/**
 * PokeAPI gives every non-default form/gender resource its own id from 10001
 * up (Rotom-Wash 10009, Indeedee-F 10186), so a pokedexNumber at or past this
 * floor is an alternate form's resource id, not a National Dex number. Box
 * sorting, the Species Clause and usePokedexNumberSelfHeal.ts all branch on
 * it; changing it in one place but not the others would make them disagree
 * on which entries are alternate forms.
 */
export const ALTERNATE_FORM_RESOURCE_ID_FLOOR = 10000;
