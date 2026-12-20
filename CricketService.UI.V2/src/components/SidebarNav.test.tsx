import { fireEvent, render, screen } from "@testing-library/react";
import { SidebarNav } from "./SidebarNav";

function renderSidebar(currentAddress = "#/matches/odi", onNavigate = vi.fn()) {
  render(<SidebarNav id="main-sidebar" currentAddress={currentAddress} isOpen={false} onNavigate={onNavigate} />);
  return onNavigate;
}

const getGroupButton = () => screen.getByRole("button", { name: /Cricket Matches/ });

describe("SidebarNav", () => {
  it("is a nav landmark named Main", () => {
    renderSidebar();
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
  });

  it("shows the group expanded with its link, then the Cricket Records link", () => {
    renderSidebar();
    expect(getGroupButton()).toHaveAttribute("aria-expanded", "true");
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "One Day International",
      "T20 International",
      "One Day International Records",
      "T20 International Records",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#/matches/odi",
      "#/matches/t20i",
      "#/records",
      "#/records/t20i",
    ]);
  });

  it("marks the T20 International link as current on #/matches/t20i", () => {
    renderSidebar("#/matches/t20i");
    expect(screen.getByRole("link", { name: "T20 International" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(getGroupButton()).toHaveClass("sidebar-group-current");
  });

  it("marks the T20 International Records link as current on #/records/t20i", () => {
    renderSidebar("#/records/t20i");
    expect(screen.getByRole("link", { name: "T20 International Records" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("collapses and expands the group on click", () => {
    renderSidebar();
    fireEvent.click(getGroupButton());
    expect(getGroupButton()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "One Day International" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "One Day International Records" })).toBeInTheDocument();
    fireEvent.click(getGroupButton());
    expect(getGroupButton()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "One Day International" })).toBeInTheDocument();
  });

  it("uses a native button so Enter and Space toggle it (the browser turns them into clicks)", () => {
    renderSidebar();
    expect(getGroupButton().tagName).toBe("BUTTON");
    expect(getGroupButton()).toHaveAttribute("type", "button");
  });

  it("points aria-controls at the group's link list", () => {
    renderSidebar();
    const listId = getGroupButton().getAttribute("aria-controls") as string;
    expect(document.getElementById(listId)).toContainElement(screen.getByRole("link", { name: "One Day International" }));
  });

  it("marks only the current link with aria-current=page", () => {
    renderSidebar("#/records");
    expect(screen.getByRole("link", { name: "One Day International Records" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "One Day International" })).not.toHaveAttribute("aria-current");
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  });

  it("highlights the group button only while one of its links is current", () => {
    const { unmount } = render(
      <SidebarNav id="a" currentAddress="#/matches/odi" isOpen={false} onNavigate={vi.fn()} />,
    );
    expect(getGroupButton()).toHaveClass("sidebar-group-current");
    unmount();
    render(<SidebarNav id="b" currentAddress="#/records" isOpen={false} onNavigate={vi.fn()} />);
    expect(getGroupButton()).not.toHaveClass("sidebar-group-current");
  });

  it("calls onNavigate when a link is clicked", () => {
    const onNavigate = renderSidebar();
    fireEvent.click(screen.getByRole("link", { name: "One Day International Records" }));
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it("does not call onNavigate when the group button is clicked", () => {
    const onNavigate = renderSidebar();
    fireEvent.click(getGroupButton());
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("keeps the group state when the current address changes", () => {
    const { rerender } = render(
      <SidebarNav id="main-sidebar" currentAddress="#/matches/odi" isOpen={false} onNavigate={vi.fn()} />,
    );
    fireEvent.click(getGroupButton());
    rerender(<SidebarNav id="main-sidebar" currentAddress="#/records" isOpen={false} onNavigate={vi.fn()} />);
    expect(getGroupButton()).toHaveAttribute("aria-expanded", "false");
  });
});
