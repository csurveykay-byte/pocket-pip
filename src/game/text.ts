import type { Pronoun } from './types';

const FORMS: Record<Pronoun, Record<string, string>> = {
  he: { he: 'he', He: 'He', him: 'him', his: 'his', His: 'His', himself: 'himself' },
  she: { he: 'she', He: 'She', him: 'her', his: 'her', His: 'Her', himself: 'herself' },
  they: { he: 'they', He: 'They', him: 'them', his: 'their', His: 'Their', himself: 'themself' },
};

/** Fill {name}, {he}, {He}, {him}, {his}, {His} and {himself}. */
export function fill(text: string, name: string, pronoun: Pronoun): string {
  return text.replace(/\{(name|he|He|him|his|His|himself)\}/g, (_, k: string) =>
    k === 'name' ? name : FORMS[pronoun][k],
  );
}
