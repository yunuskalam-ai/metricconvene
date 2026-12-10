// Diminishing returns per market: leads = scale × ln(1 + spend / knee). The product fits these
// curves to each market's own history; here they are fixed sample curves.

export interface Market {
  name: string;
  scale: number;
  knee: number;
}

export const MARKETS: [Market, Market] = [
  { name: "United Kingdom", scale: 900, knee: 9000 },
  { name: "United Arab Emirates", scale: 620, knee: 5000 },
];

export function leadsAt(market: Market, spend: number): number {
  return spend <= 0 ? 0 : market.scale * Math.log1p(spend / market.knee);
}

/** Splits a budget: `share` (0..1) goes to the first market. */
export function split(budget: number, share: number) {
  const s = Math.min(1, Math.max(0, share));
  const a = budget * s;
  const b = budget - a;
  const leadsA = leadsAt(MARKETS[0], a);
  const leadsB = leadsAt(MARKETS[1], b);
  const leads = leadsA + leadsB;
  return { a, b, leadsA, leadsB, leads, cpl: leads > 0 ? budget / leads : null };
}

/** The share with the most leads, to the nearest percent. */
export function bestShare(budget: number): number {
  let best = 0;
  let most = -1;
  for (let p = 0; p <= 100; p++) {
    const { leads } = split(budget, p / 100);
    if (leads > most) {
      most = leads;
      best = p / 100;
    }
  }
  return best;
}
