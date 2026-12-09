/**
 * Süzgeç düğmeleri: [data-filter-root] içinde [data-chip] düğmeleri,
 * [data-item] satırlarını gösterir/gizler. Eksen (data-axis) varsa her
 * eksen ayrı seçilir (tür VE yer); yoksa tek eksen "tags" (| ile ayrılmış).
 * Boş kalan [data-group] bölümleri gizlenir.
 */
export function initFilters() {
  document.querySelectorAll<HTMLElement>('[data-filter-root]').forEach((root) => {
    const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-chip]')];
    const items = [...root.querySelectorAll<HTMLElement>('[data-item]')];
    const groups = [...root.querySelectorAll<HTMLElement>('[data-group]')];
    const state: Record<string, string> = {};
    const apply = () => {
      items.forEach((it) => {
        const ok = Object.entries(state).every(([axis, v]) => {
          if (!v) return true;
          const val = it.dataset[axis] ?? '';
          return axis === 'tags' ? val.split('|').includes(v) : val === v;
        });
        it.hidden = !ok;
      });
      groups.forEach((g) => (g.hidden = !g.querySelector('[data-item]:not([hidden])')));
    };
    chips.forEach((c) =>
      c.addEventListener('click', () => {
        const axis = c.dataset.axis || 'tags';
        state[axis] = c.dataset.chip || '';
        chips.filter((x) => (x.dataset.axis || 'tags') === axis).forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
        apply();
      }),
    );
  });
}
