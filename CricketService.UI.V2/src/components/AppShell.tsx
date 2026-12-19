import { useEffect, useState, type ReactNode } from "react";
import { SidebarNav } from "./SidebarNav";

interface AppShellProps {
  currentAddress: string;
  children: ReactNode;
}

const SIDEBAR_ID = "main-sidebar";

export function AppShell({ currentAddress, children }: AppShellProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMenuOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  return (
    <div className="shell">
      <header className="app-header">
        <button
          type="button"
          className="menu-button"
          aria-expanded={isMenuOpen}
          aria-controls={SIDEBAR_ID}
          onClick={() => setIsMenuOpen((wasOpen) => !wasOpen)}
        >
          Menu
        </button>
        <span className="app-name">Cricket Service</span>
      </header>
      <div className="shell-body">
        <SidebarNav
          id={SIDEBAR_ID}
          currentAddress={currentAddress}
          isOpen={isMenuOpen}
          onNavigate={() => setIsMenuOpen(false)}
        />
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
