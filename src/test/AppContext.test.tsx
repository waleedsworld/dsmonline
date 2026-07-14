import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { AppProvider, useApp } from "@/contexts/AppContext";

const wrapper = ({ children }: { children: ReactNode }) => (
  <AppProvider>{children}</AppProvider>
);

function render() {
  return renderHook(() => useApp(), { wrapper });
}

describe("AppContext", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("throws when useApp is used outside of AppProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useApp())).toThrow(
      "useApp must be used within AppProvider"
    );
    spy.mockRestore();
  });

  it("starts with sensible defaults", () => {
    const { result } = render();
    expect(result.current.state.selectedProduct).toBeNull();
    expect(result.current.state.searchQuery).toBe("");
    expect(result.current.state.filters).toEqual({
      brand: [],
      category: [],
      licenseType: [],
    });
    expect(result.current.state.sortBy).toBe("popular");
    expect(result.current.state.marketingMode).toBe(true);
    expect(result.current.state.theme).toBe("dark");
  });

  it("updates the search query", () => {
    const { result } = render();
    act(() => result.current.setSearchQuery("lamp"));
    expect(result.current.state.searchQuery).toBe("lamp");
  });

  it("merges filters without dropping untouched keys", () => {
    const { result } = render();
    act(() => result.current.setFilters({ brand: ["Acme"] }));
    act(() => result.current.setFilters({ category: ["Chairs"] }));
    expect(result.current.state.filters).toEqual({
      brand: ["Acme"],
      category: ["Chairs"],
      licenseType: [],
    });
  });

  it("updates the sort order", () => {
    const { result } = render();
    act(() => result.current.setSortBy("newest"));
    expect(result.current.state.sortBy).toBe("newest");
  });

  it("toggles marketing mode and persists it", () => {
    const { result } = render();
    act(() => result.current.setMarketingMode(false));
    expect(result.current.state.marketingMode).toBe(false);
    const saved = JSON.parse(localStorage.getItem("dsm-preferences")!);
    expect(saved.marketingMode).toBe(false);
  });

  it("switches theme and reflects it on the document root", () => {
    const { result } = render();
    act(() => result.current.setTheme("light"));
    expect(result.current.state.theme).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    act(() => result.current.setTheme("dark"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
  });

  it("hydrates preferences from localStorage on mount", () => {
    localStorage.setItem(
      "dsm-preferences",
      JSON.stringify({ marketingMode: false, theme: "light" })
    );
    const { result } = render();
    expect(result.current.state.marketingMode).toBe(false);
    expect(result.current.state.theme).toBe("light");
  });

  it("falls back to defaults when stored preferences are corrupt", () => {
    localStorage.setItem("dsm-preferences", "{not-json");
    const { result } = render();
    expect(result.current.state.marketingMode).toBe(true);
    expect(result.current.state.theme).toBe("dark");
  });

  it("opens a product passed as an object and updates state", () => {
    const { result } = render();
    const product = {
      id: 3,
      name: "Chair",
      folder: "",
      filename: "",
      link: "",
      viewer: "",
      category: "",
      brand: "",
      licenseType: "",
      price: "",
      description: "",
      tags: [],
      status: "",
    };
    act(() => {
      void result.current.openProduct(product);
    });
    expect(result.current.state.selectedProduct?.id).toBe(3);
  });

  it("closes an open product", () => {
    const { result } = render();
    const product = {
      id: 3,
      name: "Chair",
      folder: "",
      filename: "",
      link: "",
      viewer: "",
      category: "",
      brand: "",
      licenseType: "",
      price: "",
      description: "",
      tags: [],
      status: "",
    };
    act(() => {
      void result.current.openProduct(product);
    });
    act(() => result.current.closeProduct());
    expect(result.current.state.selectedProduct).toBeNull();
  });

  it("APPLY_FILTERS action updates the active filters", () => {
    const { result } = render();
    act(() =>
      result.current.applyAIAction({
        type: "APPLY_FILTERS",
        payload: { brand: ["Globex"] },
      })
    );
    expect(result.current.state.filters.brand).toEqual(["Globex"]);
  });

  it("SET_SEARCH action updates the search query", () => {
    const { result } = render();
    act(() =>
      result.current.applyAIAction({
        type: "SET_SEARCH",
        payload: { query: "desk" },
      })
    );
    expect(result.current.state.searchQuery).toBe("desk");
  });
});
