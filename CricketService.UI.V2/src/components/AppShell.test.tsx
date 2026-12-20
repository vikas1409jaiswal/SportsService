import { fireEvent, render, screen } from "@testing-library/react";
import { AppShell } from "./AppShell";

function renderShell(currentAddress = "#/matches/odi") {
  render(
    <AppShell currentAddress={currentAddress}>
      <p>Page content</p>
    </AppShell>,
  );
}

const getMenuButton = () => screen.getByRole("button", { name: "Menu" });
const getSidebar = () => screen.getByRole("navigation", { name: "Main" });

describe("AppShell", () => {
  it("shows the header text, the sidebar and the children in the content area", () => {
    renderShell();
    expect(screen.getByRole("banner")).toHaveTextContent("Cricket Service");
    expect(getSidebar()).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Page content");
  });

  it("does not put a heading in the header", () => {
    renderShell();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("starts with the menu closed and links the Menu button to the sidebar", () => {
    renderShell();
    expect(getMenuButton()).toHaveAttribute("aria-expanded", "false");
    expect(getMenuButton()).toHaveAttribute("aria-controls", getSidebar().id);
    expect(getSidebar()).not.toHaveClass("sidebar-open");
  });

  it("opens and closes the sidebar with the Menu button", () => {
    renderShell();
    fireEvent.click(getMenuButton());
    expect(getMenuButton()).toHaveAttribute("aria-expanded", "true");
    expect(getSidebar()).toHaveClass("sidebar-open");
    fireEvent.click(getMenuButton());
    expect(getMenuButton()).toHaveAttribute("aria-expanded", "false");
    expect(getSidebar()).not.toHaveClass("sidebar-open");
  });

  it("closes the menu when a link is chosen", () => {
    renderShell();
    fireEvent.click(getMenuButton());
    fireEvent.click(screen.getByRole("link", { name: "One Day International Records" }));
    expect(getMenuButton()).toHaveAttribute("aria-expanded", "false");
    expect(getSidebar()).not.toHaveClass("sidebar-open");
  });

  it("closes the menu on Escape", () => {
    renderShell();
    fireEvent.click(getMenuButton());
    fireEvent.keyDown(document, { key: "Escape" });
    expect(getMenuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("ignores other keys while the menu is open", () => {
    renderShell();
    fireEvent.click(getMenuButton());
    fireEvent.keyDown(document, { key: "a" });
    expect(getMenuButton()).toHaveAttribute("aria-expanded", "true");
  });

  it("passes the current address on so the current link is marked", () => {
    renderShell("#/records");
    expect(screen.getByRole("link", { name: "One Day International Records" })).toHaveAttribute("aria-current", "page");
  });
});
