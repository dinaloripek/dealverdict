// Pure deal logic for DealVerdict: verdict ranking, discount math, filtering and
// sorting. No DOM here, so every function is testable on its own.

export const VERDICTS = ["NEW LOW", "STRONG DEAL", "GOOD PRICE", "MODEST CUT"];

export function verdictRank(verdict) {
  const at = VERDICTS.indexOf(verdict);
  return at === -1 ? VERDICTS.length : at;
}

export function discountPct(deal) {
  if (!deal.was || deal.was <= 0) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saved(deal) {
  return Math.max(0, deal.was - deal.price);
}

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function moneyShort(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function totalSavings(deals) {
  return deals.reduce((sum, d) => sum + saved(d), 0);
}

export function categoriesOf(deals) {
  const seen = [];
  for (const d of deals) if (!seen.includes(d.category)) seen.push(d.category);
  return seen;
}

export function storesOf(deals) {
  const seen = [];
  for (const d of deals) if (!seen.includes(d.store)) seen.push(d.store);
  return seen;
}

export function filterDeals(deals, state) {
  const q = (state.q || "").trim().toLowerCase();
  return deals.filter((d) => {
    if (q && !(d.title + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    if (state.cat && state.cat !== "All" && d.category !== state.cat) return false;
    if (state.store && state.store !== "All" && d.store !== state.store) return false;
    if (state.min && discountPct(d) < state.min) return false;
    return true;
  });
}

export function sortDeals(deals, sort) {
  const rows = deals.slice();
  if (sort === "discount") {
    rows.sort((a, b) => discountPct(b) - discountPct(a) || saved(b) - saved(a));
  } else if (sort === "saving") {
    rows.sort((a, b) => saved(b) - saved(a) || discountPct(b) - discountPct(a));
  } else if (sort === "price") {
    rows.sort((a, b) => a.price - b.price || discountPct(b) - discountPct(a));
  } else {
    // "best": verdict first, then biggest discount, then biggest saving.
    rows.sort(
      (a, b) =>
        verdictRank(a.verdict) - verdictRank(b.verdict) ||
        discountPct(b) - discountPct(a) ||
        saved(b) - saved(a),
    );
  }
  return rows;
}

export function dealById(deals, id) {
  return deals.find((d) => d.id === id) || null;
}
