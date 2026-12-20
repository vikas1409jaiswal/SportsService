export interface NavigationLink {
  label: string;
  address: string;
}

export interface NavigationGroup {
  label: string;
  links: NavigationLink[];
}

export type NavigationEntry =
  | { kind: "group"; group: NavigationGroup }
  | { kind: "link"; link: NavigationLink };

export const ODI_MATCHES_ADDRESS = "#/matches/odi";
export const CRICKET_RECORDS_ADDRESS = "#/records";
export const DEFAULT_ADDRESS = ODI_MATCHES_ADDRESS;

export const NAVIGATION_ENTRIES: NavigationEntry[] = [
  {
    kind: "group",
    group: {
      label: "Cricket Matches",
      links: [{ label: "One Day International", address: ODI_MATCHES_ADDRESS }],
    },
  },
  {
    kind: "group",
    group: {
      label: "Cricket Records",
      links: [{ label: "One Day International Records", address: CRICKET_RECORDS_ADDRESS }],
    },
  },
];

export function getAllNavigationLinks(): NavigationLink[] {
  return NAVIGATION_ENTRIES.flatMap((entry) => (entry.kind === "group" ? entry.group.links : [entry.link]));
}

export function isKnownAddress(address: string): boolean {
  return getAllNavigationLinks().some((link) => link.address === address);
}
