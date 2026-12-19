import { useState } from "react";
import {
  NAVIGATION_ENTRIES,
  type NavigationGroup,
  type NavigationLink,
} from "../navigation/navigationItems";

interface SidebarNavProps {
  id: string;
  currentAddress: string;
  isOpen: boolean;
  onNavigate: () => void;
}

interface NavigationLinkItemProps {
  link: NavigationLink;
  currentAddress: string;
  onNavigate: () => void;
}

function NavigationLinkItem({ link, currentAddress, onNavigate }: NavigationLinkItemProps) {
  const isCurrent = link.address === currentAddress;
  return (
    <a
      className={isCurrent ? "sidebar-link sidebar-link-current" : "sidebar-link"}
      href={link.address}
      aria-current={isCurrent ? "page" : undefined}
      onClick={onNavigate}
    >
      {link.label}
    </a>
  );
}

interface NavigationGroupItemProps {
  group: NavigationGroup;
  currentAddress: string;
  onNavigate: () => void;
}

function NavigationGroupItem({ group, currentAddress, onNavigate }: NavigationGroupItemProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasCurrentLink = group.links.some((link) => link.address === currentAddress);
  const listId = `sidebar-group-${group.label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className="sidebar-group">
      <button
        type="button"
        className={hasCurrentLink ? "sidebar-group-button sidebar-group-current" : "sidebar-group-button"}
        aria-expanded={isExpanded}
        aria-controls={listId}
        onClick={() => setIsExpanded((wasExpanded) => !wasExpanded)}
      >
        <span>{group.label}</span>
        <span aria-hidden="true" className="sidebar-chevron">
          {isExpanded ? "▾" : "▸"}
        </span>
      </button>
      <div id={listId} className="sidebar-group-links" hidden={!isExpanded}>
        {group.links.map((link) => (
          <NavigationLinkItem
            key={link.address}
            link={link}
            currentAddress={currentAddress}
            onNavigate={onNavigate}
          />
        ))}
      </div>
    </div>
  );
}

export function SidebarNav({ id, currentAddress, isOpen, onNavigate }: SidebarNavProps) {
  return (
    <nav id={id} aria-label="Main" className={isOpen ? "sidebar sidebar-open" : "sidebar"}>
      {NAVIGATION_ENTRIES.map((entry) =>
        entry.kind === "group" ? (
          <NavigationGroupItem
            key={entry.group.label}
            group={entry.group}
            currentAddress={currentAddress}
            onNavigate={onNavigate}
          />
        ) : (
          <NavigationLinkItem
            key={entry.link.address}
            link={entry.link}
            currentAddress={currentAddress}
            onNavigate={onNavigate}
          />
        ),
      )}
    </nav>
  );
}
