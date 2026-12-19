import { render, screen } from "@testing-library/react";
import { CricketRecordsPage } from "./CricketRecordsPage";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CricketRecordsPage", () => {
  it("shows the h1 title and the coming soon text in a card", () => {
    render(<CricketRecordsPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Cricket Records" })).toBeInTheDocument();
    const message = screen.getByText("Records are coming soon.");
    expect(message.closest(".card")).not.toBeNull();
  });

  it("makes no API request", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<CricketRecordsPage />);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
