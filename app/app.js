// DealVerdict rendering and routing. The site is a static finder: a list at #/ and
// one page per deal at #/deal/<id>. Filters live in the hash too, so a filtered
// view has an address of its own: #/?cat=Audio&min=40&sort=discount&q=airpods.
//
// window.__shotReady is false while a page renders and true once it is on screen,
// so a screenshot script knows when to capture.

import { META, deals } from "./data.js";
import {
  VERDICTS,
  categoriesOf,
  dealById,
  discountPct,
  filterDeals,
  money,
  moneyShort,
  saved,
  sortDeals,
  storesOf,
  totalSavings,
  verdictRank,
} from "./filters.js";

const app = document.getElementById("app");

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readHash() {
  const raw = location.hash.replace(/^#/, "");
  const [path, query] = raw.split("?");
  const params = new URLSearchParams(query || "");
  const state = {
    q: params.get("q") || "",
    cat: params.get("cat") || "All",
    store: params.get("store") || "All",
    min: parseInt(params.get("min") || "0", 10) || 0,
    sort: params.get("sort") || "best",
  };
  const dealMatch = path.match(/^\/deal\/([^/]+)/);
  return { dealId: dealMatch ? decodeURIComponent(dealMatch[1]) : null, state };
}

function writeHash(state, dealId) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.cat !== "All") params.set("cat", state.cat);
  if (state.store !== "All") params.set("store", state.store);
  if (state.min) params.set("min", String(state.min));
  if (state.sort !== "best") params.set("sort", state.sort);
  const query = params.toString();
  location.hash = "#/" + (dealId ? "deal/" + dealId : "") + (query ? "?" + query : "");
}

function verdictClass(verdict) {
  return "verdict v" + verdictRank(verdict);
}

function dealCard(d) {
  const pct = discountPct(d);
  return (
    '<article class="card">' +
    '<div class="card-top"><span class="cat">' + esc(d.category) + '</span>' +
    '<span class="store">' + esc(d.store) + '</span></div>' +
    '<h3><a href="#/deal/' + d.id + '">' + esc(d.title) + "</a></h3>" +
    '<div class="price-row"><span class="price">' + money(d.price) + "</span>" +
    '<span class="was">' + money(d.was) + "</span>" +
    '<span class="pct">-' + pct + "%</span></div>" +
    '<p class="save">You save ' + money(saved(d)) + "</p>" +
    '<p class="' + verdictClass(d.verdict) + '">' + esc(d.verdict) + "</p>" +
    '<p class="evidence">' + esc(d.evidence) + "</p>" +
    '<p class="checked">Checked ' + esc(META.checkedLabel) + " · " + esc(d.source) + "</p>" +
    '<a class="buy" href="' + esc(d.url) + '" target="_blank" rel="noopener">View at ' + esc(d.store) + " →</a>" +
    "</article>"
  );
}

function controls(state, shown, total) {
  const cats = ["All", ...categoriesOf(deals)];
  const stores = ["All", ...storesOf(deals)];
  const chips = cats
    .map(
      (c) =>
        '<button type="button" class="chip' + (state.cat === c ? " on" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + "</button>",
    )
    .join("");
  const storeOptions = stores
    .map((s) => '<option value="' + esc(s) + '"' + (state.store === s ? " selected" : "") + ">" + esc(s) + "</option>")
    .join("");
  const minOptions = [0, 20, 40, 60]
    .map(
      (m) =>
        '<option value="' + m + '"' + (state.min === m ? " selected" : "") + ">" + (m === 0 ? "Any discount" : m + "% off or more") + "</option>",
    )
    .join("");
  const sortOptions = [
    ["best", "Best deals first"],
    ["discount", "Biggest discount %"],
    ["saving", "Biggest saving $"],
    ["price", "Lowest price"],
  ]
    .map(
      ([v, label]) =>
        '<option value="' + v + '"' + (state.sort === v ? " selected" : "") + ">" + label + "</option>",
    )
    .join("");
  return (
    '<section class="controls">' +
    '<div class="search-row"><input id="q" type="search" placeholder="Search deals, stores, categories…" value="' + esc(state.q) + '" aria-label="Search deals">' +
    '<span class="count">Showing ' + shown + " of " + total + " deals</span></div>" +
    '<div class="chips">' + chips + "</div>" +
    '<div class="selects"><label>Store <select id="store">' + storeOptions + "</select></label>" +
    '<label>Discount <select id="min">' + minOptions + "</select></label>" +
    '<label>Sort <select id="sort">' + sortOptions + "</select></label></div>" +
    "</section>"
  );
}

function header() {
  const total = totalSavings(deals);
  const best = deals.filter((d) => d.verdict === "NEW LOW").length;
  const strong = deals.filter((d) => d.verdict === "STRONG DEAL").length;
  return (
    '<header class="masthead"><div class="wrap">' +
    '<p class="kicker">BLACK FRIDAY 2026 · CYBER MONDAY</p>' +
    "<h1>DealVerdict</h1>" +
    "<p class=\"tag\">" + esc(META.tagline) + "</p>" +
    '<p class="stats"><strong>' + deals.length + " deals</strong> · <strong>" + storesOf(deals).length + " stores</strong> · " +
    "<strong>" + moneyShort(total) + " total savings</strong> · " + best + " new low · " + strong + " strong deals</p>" +
    '<p class="checked-line">All prices checked ' + esc(META.checkedLabel) + " — each deal names its source.</p>" +
    "</div></header>"
  );
}

function footer() {
  return (
    '<footer class="foot"><div class="wrap">' +
    "<p><strong>How a verdict is earned.</strong> NEW LOW beats the best price tracked this year. STRONG DEAL is 40% off or hundreds saved. GOOD PRICE is a real cut. MODEST CUT is under 15% off — the discount is thin, and the site says so.</p>" +
    "<p>" + esc(META.note) + "</p>" +
    '<p class="small">DealVerdict is an independent finder. It is not affiliated with any store named here. Store links open the store\u2019s search for the product.</p>' +
    "</div></footer>"
  );
}

function renderList(state) {
  const shown = sortDeals(filterDeals(deals, state), state.sort);
  const body = shown.length
    ? '<div class="grid">' + shown.map(dealCard).join("") + "</div>"
    : '<p class="empty">No deals match those filters. <a href="#/">Clear everything</a>.</p>';
  return header() + controls(state, shown.length, deals.length) + body + footer();
}

function renderDeal(d, state) {
  const pct = discountPct(d);
  const siblings = sortDeals(
    filterDeals(deals, { ...state, q: "", cat: d.category, store: "All", min: 0 }),
    "best",
  ).filter((x) => x.id !== d.id).slice(0, 3);
  const also = d.also ? '<p class="also">' + esc(d.also) + "</p>" : "";
  const more = siblings.length
    ? '<h2>More ' + esc(d.category) + " deals</h2>" + '<div class="grid">' + siblings.map(dealCard).join("") + "</div>"
    : "";
  return (
    header() +
    '<main class="detail wrap"><p class="back"><a href="#/">← All deals</a></p>' +
    '<p class="card-top"><span class="cat">' + esc(d.category) + '</span><span class="store">' + esc(d.store) + "</span></p>" +
    "<h2>" + esc(d.title) + "</h2>" +
    '<div class="price-row big"><span class="price">' + money(d.price) + "</span>" +
    '<span class="was">' + money(d.was) + "</span>" +
    '<span class="pct">-' + pct + "%</span></div>" +
    "<p class=\"save\">You save " + money(saved(d)) + " (" + pct + "% off the usual price).</p>" +
    '<p class="' + verdictClass(d.verdict) + ' big">' + esc(d.verdict) + "</p>" +
    "<p class=\"evidence big\">" + esc(d.evidence) + "</p>" + also +
    '<p class="checked">Price checked ' + esc(META.checkedLabel) + ". Source: " + esc(d.source) + ".</p>" +
    '<a class="buy big" href="' + esc(d.url) + '" target="_blank" rel="noopener">View at ' + esc(d.store) + " →</a>" +
    more +
    "</main>" +
    footer()
  );
}

function render() {
  window.__shotReady = false;
  const { dealId, state } = readHash();
  if (dealId) {
    const found = dealById(deals, dealId);
    document.title = (found ? found.title : "Not found") + " | DealVerdict";
    app.innerHTML = found ? renderDeal(found, state) : header() + '<p class="empty wrap">Deal not found. <a href="#/">Back to all deals</a>.</p>' + footer();
  } else {
    document.title = "DealVerdict — Real Black Friday 2026 Deals, Checked";
    app.innerHTML = renderList(state);
    const q = app.querySelector("#q");
    const store = app.querySelector("#store");
    const min = app.querySelector("#min");
    const sort = app.querySelector("#sort");
    q.addEventListener("input", () => {
      writeHash({ ...state, q: q.value }, null);
    });
    store.addEventListener("change", () => {
      writeHash({ ...state, store: store.value }, null);
    });
    min.addEventListener("change", () => {
      writeHash({ ...state, min: parseInt(min.value, 10) }, null);
    });
    sort.addEventListener("change", () => {
      writeHash({ ...state, sort: sort.value }, null);
    });
    app.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        writeHash({ ...state, cat: chip.dataset.cat }, null);
      });
    });
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
