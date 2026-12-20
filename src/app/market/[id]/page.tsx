"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getProductById, createOrder } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { LoadingState, ErrorState } from "@/app/_components/PageStates";

interface Product {
  id: number;
  name: string;
  price: number;
  location: string;
  category: string;
  farming_method: string;
  harvest_date: string;
  farmer_id?: string | null;
  created_at?: string | null;
}

export default function ProductDetail() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    if (!Number.isInteger(id) || id <= 0) {
      setError("Invalid product id.");
      setLoading(false);
      return;
    }
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getProductById(id);
      setProduct(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      router.push("/login");
      return;
    }

    setRequesting(true);
    setSuccessMsg("");
    setOrderError("");
    try {
      await createOrder({ product_id: id, customer_id: data.user.id });
      setSuccessMsg("Order placed! The farmer will review your request.");
    } catch (err: unknown) {
      setOrderError("Error placing order: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setRequesting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10">
        <h1 className="text-3xl font-bold mb-6">Product details</h1>
        <LoadingState message="Loading product..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="p-10">
        <Link href="/market" className="text-green-700 hover:underline">
          &larr; Back to Marketplace
        </Link>
        <h1 className="text-3xl font-bold mt-6 mb-6">Product details</h1>
        <ErrorState
          message={`Could not load this product: ${error || "Product not found"}`}
          hint="Make sure the backend is running on http://localhost:8000"
          onRetry={loadProduct}
        />
      </div>
    );
  }

  return (
    <div className="p-10 max-w-3xl mx-auto">
      <Link href="/market" className="text-green-700 hover:underline">
        &larr; Back to Marketplace
      </Link>

      {successMsg && (
        <div className="mt-6 bg-green-100 border border-green-400 text-green-800 px-4 py-3 rounded">
          {successMsg}
        </div>
      )}

      {orderError && (
        <div className="mt-6">
          <ErrorState message={orderError} />
        </div>
      )}

      <div className="mt-6 p-8 border rounded shadow-md">
        <p className="text-gray-500 text-xs uppercase tracking-wide">{product.category}</p>
        <h1 className="text-3xl font-bold text-gray-800 mt-1">{product.name}</h1>
        <p className="text-green-600 font-bold mt-4 text-3xl">${product.price.toFixed(2)}</p>

        <dl className="mt-6 space-y-3 text-gray-700">
          <div className="flex gap-2">
            <dt className="font-medium w-32 shrink-0">Location</dt>
            <dd>{product.location}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium w-32 shrink-0">Farming method</dt>
            <dd>{product.farming_method}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium w-32 shrink-0">Harvest date</dt>
            <dd>{product.harvest_date}</dd>
          </div>
          {product.created_at && (
            <div className="flex gap-2">
              <dt className="font-medium w-32 shrink-0">Listed on</dt>
              <dd>{new Date(product.created_at).toLocaleDateString()}</dd>
            </div>
          )}
        </dl>

        <button
          onClick={handleRequest}
          disabled={requesting}
          className="mt-8 w-full px-4 py-3 bg-green-600 text-white rounded hover:bg-green-700 transition-colors font-semibold disabled:bg-gray-400"
        >
          {requesting ? "Requesting..." : "Request Product"}
        </button>
      </div>
    </div>
  );
}
