"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProducts, createOrder } from "@/lib/api";
import { supabase } from "@/lib/supabase";

interface Product {
  id: number;
  name: string;
  price: number;
  location: string;
  category: string;
  farming_method: string;
  harvest_date: string;
}

export default function Market() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requesting, setRequesting] = useState<number | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [location, setLocation] = useState("all");
  const [sort, setSort] = useState<"newest" | "price-asc" | "price-desc">("newest");

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort(),
    [products]
  );
  const locations = useMemo(
    () => Array.from(new Set(products.map((p) => p.location))).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter((p) => {
      if (query && !p.name.toLowerCase().includes(query)) return false;
      if (category !== "all" && p.category !== category) return false;
      if (location !== "all" && p.location !== location) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      return b.harvest_date.localeCompare(a.harvest_date);
    });
  }, [products, search, category, location, sort]);

  const hasActiveFilters =
    search.trim() !== "" || category !== "all" || location !== "all";

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setLocation("all");
    setSort("newest");
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getProducts();
      setProducts(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (productId: number) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      router.push("/login");
      return;
    }

    setRequesting(productId);
    setSuccessMsg("");
    try {
      await createOrder({ product_id: productId, customer_id: data.user.id });
      setSuccessMsg("Order placed! The farmer will review your request.");
    } catch (err: unknown) {
      alert("Error placing order: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setRequesting(null);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center">
        <h1 className="text-3xl font-bold mb-6">Marketplace</h1>
        <p className="text-gray-600">Loading products...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-10">
        <h1 className="text-3xl font-bold mb-6">Marketplace</h1>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p>Error loading products: {error}</p>
          <p className="text-sm mt-1">Make sure the backend is running on http://localhost:8000</p>
        </div>
        <button onClick={loadProducts} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-10">
      <h1 className="text-3xl font-bold mb-2">Marketplace</h1>
      <p className="mb-6 text-gray-600">
        {filteredProducts.length} of {products.length} product{products.length !== 1 ? "s" : ""} available from local farmers
      </p>

      <div className="mb-6 flex flex-wrap gap-3 items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name..."
          aria-label="Search products by name"
          className="flex-1 min-w-52 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-green-600"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="px-4 py-2 border rounded bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Filter by location"
          className="px-4 py-2 border rounded bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
        >
          <option value="all">All locations</option>
          {locations.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          aria-label="Sort products"
          className="px-4 py-2 border rounded bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
        >
          <option value="newest">Newest first</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
          >
            Clear filters
          </button>
        )}
      </div>

      {successMsg && (
        <div className="mb-6 bg-green-100 border border-green-400 text-green-800 px-4 py-3 rounded">
          {successMsg}
        </div>
      )}

      {products.length === 0 ? (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded">
          No products yet. Farmers can add products from the Farmer Dashboard.
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded">
          No products match your search. Try a different name, category, or location.
          <button onClick={clearFilters} className="ml-2 underline font-semibold">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <div key={product.id} className="p-6 border rounded shadow-md hover:shadow-lg transition-shadow">
              <h2 className="text-xl font-semibold text-gray-800">
                <Link href={`/market/${product.id}`} className="hover:text-green-700 hover:underline">
                  {product.name}
                </Link>
              </h2>
              <p className="text-gray-500 text-xs mt-1 uppercase tracking-wide">{product.category}</p>
              <div className="mt-3 space-y-1 text-sm text-gray-600">
                <p><span className="font-medium">Location:</span> {product.location}</p>
                <p><span className="font-medium">Method:</span> {product.farming_method}</p>
                <p><span className="font-medium">Harvested:</span> {product.harvest_date}</p>
              </div>
              <p className="text-green-600 font-bold mt-4 text-2xl">${product.price.toFixed(2)}</p>
              <Link
                href={`/market/${product.id}`}
                className="inline-block mt-3 text-sm text-green-700 hover:underline"
              >
                View details &rarr;
              </Link>
              <button
                onClick={() => handleRequest(product.id)}
                disabled={requesting === product.id}
                className="mt-4 w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors font-semibold disabled:bg-gray-400"
              >
                {requesting === product.id ? "Requesting..." : "Request Product"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
