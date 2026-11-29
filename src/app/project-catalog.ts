import { Component, computed, input, signal } from '@angular/core';
import { ProjectTable, type ProjectRow, type ProjectTableLabels } from './project-table';
import type { Language } from './site-copy';

type Category = 'products' | 'tools' | 'labs' | 'community' | 'foundation' | 'other';
type Selection = 'all' | Category;

export interface CatalogRow extends ProjectRow {
  topics?: readonly string[];
}

const categories: readonly Category[] = ['products', 'tools', 'labs', 'community', 'foundation', 'other'];
const knownCategories: Readonly<Record<string, Category>> = {
  'iu-agent-assurance': 'products',
  'iu-aegis': 'products',
  'iu-signal': 'products',
  'iu-learning-ledger': 'tools',
  'iu-model-router': 'tools',
  'iu-project-lifecycle-skill': 'tools',
  'iu-skill-validator': 'tools',
  'iu-spring-security-advisor': 'tools',
  'iu-marketplace': 'tools',
  'intelligenza-umana': 'foundation',
  'intelligenza-umana-web': 'foundation',
  '.github': 'community',
};

const brandedProductNames: Readonly<Record<string, string>> = {
  'iu-agent-assurance': 'IU-ASSURANCE',
  'iu-aegis': 'IU-AEGIS',
  'iu-signal': 'IU-SIGNAL',
};

function productDisplayName(repositoryName: string): string {
  const knownBrandName = brandedProductNames[repositoryName];
  if (knownBrandName) return knownBrandName;
  const productSlug = repositoryName.replace(/^iu-/i, '').replace(/[^a-z0-9]+/gi, '-');
  return 'IU-' + productSlug.toUpperCase();
}

export function categoryOf(row: CatalogRow): Category {
  const matches = categories.filter((category) =>
    row.topics?.includes('iu-' + category),
  );
  if (matches.length > 1) return 'other';
  return matches[0] ?? (Object.prototype.hasOwnProperty.call(knownCategories, row.name) ? (knownCategories[row.name] ?? 'other') : 'other');
}

const words = {
  en: {
    all: 'All repositories',
    products: 'IU Products',
    tools: 'IU Tools',
    labs: 'IU Labs',
    community: 'IU Community',
    foundation: 'IU Foundation',
    other: 'Other repositories',
    group: 'Repository categories',
    empty: 'No public repositories in this category in the current catalog.',
    count: 'Repositories shown:',
    explore: 'Explore the community',
    early: 'IU-ASSURANCE is an exploratory flagship project, not a released product.',
    descriptions: {
      all: 'Browse the full public catalog.',
      products: 'Flagship software products and platforms.',
      tools: 'Skills, plugins, validators and developer utilities.',
      labs: 'Research, experiments and prototypes.',
      community: 'Participation and community infrastructure.',
      foundation: 'Governance, engineering standards and the official portal.',
      other: 'Repositories without an unambiguous category.',
    },
  },
  it: {
    all: 'Tutti i repository',
    products: 'IU Products',
    tools: 'IU Tools',
    labs: 'IU Labs',
    community: 'IU Community',
    foundation: 'IU Foundation',
    other: 'Altri repository',
    group: 'Categorie dei repository',
    empty: 'Nessun repository pubblico in questa categoria nel catalogo corrente.',
    count: 'Repository mostrati:',
    explore: 'Scopri la community',
    early: 'IU-ASSURANCE è un progetto di punta in fase esplorativa, non un prodotto rilasciato.',
    descriptions: {
      all: 'Consulta tutto il catalogo pubblico.',
      products: 'Prodotti software e piattaforme di punta.',
      tools: 'Skill, plugin, validatori e strumenti per sviluppatori.',
      labs: 'Ricerca, esperimenti e prototipi.',
      community: 'Partecipazione e infrastruttura della community.',
      foundation: 'Governance, standard ingegneristici e portale ufficiale.',
      other: 'Repository senza una categoria univoca.',
    },
  },
};

@Component({
  selector: 'app-project-catalog',
  imports: [ProjectTable],
  template: `
    @let t = copy();
    <div class="categories" role="group" [attr.aria-label]="t.group">
      @for (category of choices; track category) {
        <button type="button" [attr.aria-pressed]="selection() === category"
          aria-controls="catalog-results" (click)="selection.set(category)">
          <span class="category-name">{{ t[category] }} <span class="count">{{ counts()[category] }}</span></span>
          <span class="description">{{ t.descriptions[category] }}</span>
        </button>
      }
    </div>
    <div id="catalog-results">
      <h3>{{ t[selection()] }}</h3>
      <p class="result-count" role="status">{{ t.count }} {{ filteredRows().length }}</p>
      @if (selection() === 'products' && hasAssurance()) {
        <p class="note">{{ t.early }}</p>
      }
      @if (selection() === 'community') {
        <p><a href="#contribute">{{ t.explore }}</a></p>
      }
      @if (filteredRows().length > 0) {
        <app-project-table [rows]="filteredRows()" [language]="language()" [labels]="tableLabels()" />
      } @else {
        <p class="note">{{ t.empty }}</p>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .categories { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,14rem),1fr)); gap: .75rem; margin-bottom: 2rem; }
    button { display: flex; flex-direction: column; gap: .5rem; align-items: flex-start; text-align: left; min-width: 0; padding: 1rem; border: 1px solid #131312; background: transparent; color: inherit; font: inherit; cursor: pointer; }
    button[aria-pressed="true"] { background: #131312; color: #fff; }
    button:hover:not([aria-pressed="true"]) { background: #ede7dc; }
    button:focus-visible, a:focus-visible { outline: 3px solid #9a5b36; outline-offset: 4px; }
    .category-name { font-weight: 650; display: flex; gap: .6rem; align-items: baseline; flex-wrap: wrap; }
    .count { font: .85rem ui-monospace, monospace; }
    .description { font-size: .85rem; line-height: 1.5; }
    h3 { font-size: 1.15rem; margin: 0 0 .5rem; }
    .result-count { font-size: .85rem; margin: 0 0 1rem; }
    .note { line-height: 1.5; margin: 0 0 1rem; }
    a { color: inherit; text-underline-offset: .25em; }
  `,
})
export class ProjectCatalog {
  readonly rows = input.required<readonly CatalogRow[]>();
  readonly labels = input.required<ProjectTableLabels>();
  readonly language = input.required<Language>();
  readonly selection = signal<Selection>('all');
  readonly choices: readonly Selection[] = ['all', ...categories];
  readonly copy = computed(() => words[this.language()]);
  readonly counts = computed(() => {
    const counts: Record<Selection, number> = { all: this.rows().length, products: 0, tools: 0, labs: 0, community: 0, foundation: 0, other: 0 };
    for (const row of this.rows()) counts[categoryOf(row)]++;
    return counts;
  });
  readonly filteredRows = computed(() => {
    const selection = this.selection();
    return this.rows()
      .filter((row) => selection === 'all' || categoryOf(row) === selection)
      .map((row) =>
        categoryOf(row) === 'products'
          ? { ...row, displayName: productDisplayName(row.name) }
          : row,
      );
  });
  readonly hasAssurance = computed(() => this.filteredRows().some((row) => row.name === 'iu-agent-assurance'));
  readonly tableLabels = computed(() => ({ ...this.labels(), caption: this.copy()[this.selection()] }));
}
