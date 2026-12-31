import { scoped } from "../server/scoped.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  programs: (id) => scoped(id).count("program"),
  people: (id) => scoped(id).count("person"),
  funders: (id) => scoped(id).count("funder"),
};
