import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  getFilters,
  getTopProducts,
  getProducts,
  getProductById,
  searchProducts,
  aiSearch,
  aiChat,
  productChat,
} from "@/lib/api";

const API_BASE = "https://aidsm.techrealm.ai";

function mockFetchOnce(body: unknown, ok = true, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => body,
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function lastUrl(fetchMock: ReturnType<typeof vi.fn>): string {
  return String(fetchMock.mock.calls[0][0]);
}

function lastInit(fetchMock: ReturnType<typeof vi.fn>): RequestInit | undefined {
  return fetchMock.mock.calls[0][1];
}

describe("api client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("getFilters", () => {
    it("requests the filters endpoint and returns parsed json", async () => {
      const payload = { brands: [], categories: [], licenseTypes: [] };
      const fetchMock = mockFetchOnce(payload);
      const result = await getFilters();
      expect(lastUrl(fetchMock)).toBe(`${API_BASE}/filters`);
      expect(result).toEqual(payload);
    });

    it("throws a descriptive error on a non-ok response", async () => {
      mockFetchOnce({}, false, 500);
      await expect(getFilters()).rejects.toThrow("Failed to fetch filters");
    });
  });

  describe("getTopProducts", () => {
    it("defaults the limit to 10", async () => {
      const fetchMock = mockFetchOnce({ count: 0, products: [] });
      await getTopProducts();
      expect(lastUrl(fetchMock)).toBe(`${API_BASE}/products/top?limit=10`);
    });

    it("honours a custom limit", async () => {
      const fetchMock = mockFetchOnce({ count: 0, products: [] });
      await getTopProducts(5);
      expect(lastUrl(fetchMock)).toBe(`${API_BASE}/products/top?limit=5`);
    });

    it("throws on failure", async () => {
      mockFetchOnce({}, false);
      await expect(getTopProducts()).rejects.toThrow("Failed to fetch top products");
    });
  });

  describe("getProducts", () => {
    it("serialises scalar params into the query string", async () => {
      const fetchMock = mockFetchOnce({ count: 0, products: [] });
      await getProducts({ page: 2, limit: 24, sort: "price", q: "chair & table" });
      const url = new URL(lastUrl(fetchMock));
      expect(url.pathname).toBe("/products");
      expect(url.searchParams.get("page")).toBe("2");
      expect(url.searchParams.get("limit")).toBe("24");
      expect(url.searchParams.get("sort")).toBe("price");
      expect(url.searchParams.get("q")).toBe("chair & table");
    });

    it("appends repeated array filters", async () => {
      const fetchMock = mockFetchOnce({ count: 0, products: [] });
      await getProducts({
        brand: ["Acme", "Globex"],
        category: ["Furniture"],
        licenseType: ["Free", "Pro"],
      });
      const url = new URL(lastUrl(fetchMock));
      expect(url.searchParams.getAll("brand")).toEqual(["Acme", "Globex"]);
      expect(url.searchParams.getAll("category")).toEqual(["Furniture"]);
      expect(url.searchParams.getAll("licenseType")).toEqual(["Free", "Pro"]);
    });

    it("omits params that were not supplied", async () => {
      const fetchMock = mockFetchOnce({ count: 0, products: [] });
      await getProducts({});
      const url = new URL(lastUrl(fetchMock));
      expect(url.search).toBe("");
    });

    it("throws on failure", async () => {
      mockFetchOnce({}, false);
      await expect(getProducts({})).rejects.toThrow("Failed to fetch products");
    });
  });

  describe("getProductById", () => {
    it("builds the by-id path", async () => {
      const product = { id: 42, name: "Widget" };
      const fetchMock = mockFetchOnce(product);
      const result = await getProductById(42);
      expect(lastUrl(fetchMock)).toBe(`${API_BASE}/products/42`);
      expect(result).toEqual(product);
    });

    it("includes the id in the error message", async () => {
      mockFetchOnce({}, false);
      await expect(getProductById("abc")).rejects.toThrow("Failed to fetch product abc");
    });
  });

  describe("searchProducts", () => {
    it("url-encodes the query", async () => {
      const fetchMock = mockFetchOnce({ count: 0, products: [], suggestions: [] });
      await searchProducts("red sofa & lamp");
      expect(lastUrl(fetchMock)).toBe(
        `${API_BASE}/search?q=red%20sofa%20%26%20lamp`
      );
    });

    it("throws on failure", async () => {
      mockFetchOnce({}, false);
      await expect(searchProducts("x")).rejects.toThrow("Search failed");
    });
  });

  describe("aiSearch", () => {
    it("url-encodes the query against the ai-search endpoint", async () => {
      const fetchMock = mockFetchOnce({
        intent: "",
        filters: {},
        productIds: [],
        suggestions: [],
      });
      await aiSearch("something cozy");
      expect(lastUrl(fetchMock)).toBe(`${API_BASE}/ai-search?q=something%20cozy`);
    });

    it("throws on failure", async () => {
      mockFetchOnce({}, false);
      await expect(aiSearch("x")).rejects.toThrow("AI search failed");
    });
  });

  describe("aiChat", () => {
    it("posts json with the message and context", async () => {
      const fetchMock = mockFetchOnce({ message: "hi", actions: [], suggestions: [] });
      await aiChat("hello", { page: "home" });
      expect(lastUrl(fetchMock)).toBe(`${API_BASE}/ai/chat`);
      const init = lastInit(fetchMock)!;
      expect(init.method).toBe("POST");
      expect((init.headers as Record<string, string>)["Content-Type"]).toBe(
        "application/json"
      );
      expect(JSON.parse(init.body as string)).toEqual({
        message: "hello",
        context: { page: "home" },
      });
    });

    it("throws on failure", async () => {
      mockFetchOnce({}, false);
      await expect(aiChat("x")).rejects.toThrow("AI chat failed");
    });
  });

  describe("productChat", () => {
    it("posts the message and product id", async () => {
      const fetchMock = mockFetchOnce({ message: "hi", actions: [], suggestions: [] });
      await productChat("does it ship?", 7);
      expect(lastUrl(fetchMock)).toBe(`${API_BASE}/ai/product-chat`);
      const init = lastInit(fetchMock)!;
      expect(init.method).toBe("POST");
      expect(JSON.parse(init.body as string)).toEqual({
        message: "does it ship?",
        productId: 7,
      });
    });

    it("throws on failure", async () => {
      mockFetchOnce({}, false);
      await expect(productChat("x", 1)).rejects.toThrow("Product chat failed");
    });
  });
});
