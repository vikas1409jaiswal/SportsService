import { CRICKET_FORMATS, ODI_FORMAT } from "../cricketFormats";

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

export const ODI_MATCHES_ADDRESS = ODI_FORMAT.matchesAddress;
export const CRICKET_RECORDS_ADDRESS = ODI_FORMAT.recordsAddress;
export const DEFAULT_ADDRESS = ODI_MATCHES_ADDRESS;

export const NAVIGATION_ENTRIES: NavigationEntry[] = [
  {
    kind: "group",
    group: {
      label: "Cricket Matches",
      links: CRICKET_FORMATS.map((format) => ({ label: format.matchesLinkLabel, address: format.matchesAddress })),
    },
  },
  {
    kind: "group",
    group: {
      label: "Cricket Records",
      links: CRICKET_FORMATS.map((format) => ({ label: format.recordsLinkLabel, address: format.recordsAddress })),
    },
  },
];

export function getAllNavigationLinks(): NavigationLink[] {
  return NAVIGATION_ENTRIES.flatMap((entry) => (entry.kind === "group" ? entry.group.links : [entry.link]));
}

export function isKnownAddress(address: string): boolean {
  return getAllNavigationLinks().some((link) => link.address === address);
}
