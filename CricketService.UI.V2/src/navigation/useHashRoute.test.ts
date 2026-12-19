import { act, renderHook, waitFor } from "@testing-library/react";
import { useHashRoute } from "./useHashRoute";

function changeHash(newHash: string) {
  act(() => {
    window.location.hash = newHash;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

beforeEach(() => {
  window.location.hash = "";
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useHashRoute", () => {
  it("returns the default address and replaces an empty hash", () => {
    const { result } = renderHook(() => useHashRoute());
    expect(result.current).toBe("#/matches/odi");
    expect(window.location.hash).toBe("#/matches/odi");
  });

  it("replaces an unknown hash with the default address", () => {
    window.location.hash = "#/nope";
    const { result } = renderHook(() => useHashRoute());
    expect(result.current).toBe("#/matches/odi");
    expect(window.location.hash).toBe("#/matches/odi");
  });

  it("uses location.replace, not a new history entry, for the fix-up", () => {
    window.location.hash = "#/nope";
    const historyLengthBefore = window.history.length;
    renderHook(() => useHashRoute());
    expect(window.history.length).toBe(historyLengthBefore);
  });

  it("returns a known hash without changing it", () => {
    window.location.hash = "#/records";
    const { result } = renderHook(() => useHashRoute());
    expect(result.current).toBe("#/records");
    expect(window.location.hash).toBe("#/records");
  });

  it("follows hashchange events", () => {
    window.location.hash = "#/records";
    const { result } = renderHook(() => useHashRoute());
    changeHash("#/matches/odi");
    expect(result.current).toBe("#/matches/odi");
    changeHash("#/records");
    expect(result.current).toBe("#/records");
  });

  it("replaces an unknown hash set after mount", async () => {
    const { result } = renderHook(() => useHashRoute());
    await waitFor(() => expect(window.location.hash).toBe("#/matches/odi"));
    changeHash("#/bad");
    expect(result.current).toBe("#/matches/odi");
    await waitFor(() => expect(window.location.hash).toBe("#/matches/odi"));
  });

  it("removes the hashchange listener on unmount", () => {
    const removeListenerSpy = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useHashRoute());
    unmount();
    expect(removeListenerSpy).toHaveBeenCalledWith("hashchange", expect.any(Function));
  });
});
