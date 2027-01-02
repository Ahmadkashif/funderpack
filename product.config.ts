/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "FunderPack",
  /** Short, lower case. Used for cookies and file names. */
  slug: "funderpack",
  port: 5221,
  trialDays: 30,
  /** The day it always is in a visitor's sample workspace, so its due dates never pass. Move it together with the dates in src/product/seed.ts. */
  sampleDay: "2027-01-04",
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 5, storageMb: 1000, programs: 5, people: 1000, funders: 10 } } as Plan,
  plans: [
    { id: "small", name: "Small", monthly: 29, currency: "USD", stripePriceEnv: "STRIPE_PRICE_SMALL", limits: { members: 3, storageMb: 5000, programs: 3, people: 1000, funders: 5 } },
    { id: "full", name: "Full", monthly: 49, currency: "USD", stripePriceEnv: "STRIPE_PRICE_FULL", limits: { members: 15, storageMb: 20000, programs: 25, people: 10000, funders: 50 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain"],
  },
};
