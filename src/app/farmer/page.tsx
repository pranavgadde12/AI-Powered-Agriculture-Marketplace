"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createProduct, updateProduct, deleteProduct, getProducts, getOrders, updateOrderStatus } from "@/lib/api";
import { validateProductForm, hasErrors, type ProductField } from "@/lib/validation";
import { supabase } from "@/lib/supabase";
import { LoadingState, ErrorState, EmptyState, FieldError } from "@/app/_components/PageStates";

interface FormData {
  name: string;
  price: string;
  location: string;
  category: string;
  farming_method: string;
  harvest_date: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  location: string;
  category: string;
  farming_method: string;
  harvest_date: string;
  farmer_id: string | null;
}

interface Order {
  id: number;
  product_id: number;
  customer_id: string;
  status: string;
  created_at: string;
}

export default function Farmer() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: "", price: "", location: "", category: "", farming_method: "", harvest_date: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [errors, setErrors] = useState<Partial<Record<ProductField, string>>>({});
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const emptyForm: FormData = {
    name: "", price: "", location: "", category: "", farming_method: "", harvest_date: "",
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push("/login");
        return;
      }
      setUserId(data.user.id);
      loadDashboardData(data.user.id);
    });
  }, [router]);

  const loadDashboardData = async (uid: string) => {
    setDashboardLoading(true);
    setDashboardError("");
    try {
      const allProducts = await getProducts();
      const farmerProducts = allProducts.filter((p: Product) => p.farmer_id === uid);
      setMyProducts(farmerProducts);

      const allOrders = await getOrders();
      const productIds = farmerProducts.map((p: Product) => p.id);
      const farmerOrders = allOrders.filter((o: Order) => productIds.includes(o.product_id));
      setMyOrders(farmerOrders);
    } catch (err: unknown) {
      setDashboardError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setDashboardLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const next = { ...formData, [name]: value };
    setFormData(next);
    // Re-check a field live once it already shows an error, so the
    // message clears as soon as the input is fixed.
    if (errors[name as ProductField]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateProductForm(next)[name as ProductField],
      }));
    }
  };

  // Validate one field when the user leaves it, so mistakes are caught
  // before submitting.
  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name } = e.target;
    setErrors((prev) => ({
      ...prev,
      [name]: validateProductForm(formData)[name as ProductField],
    }));
  };

  // Red border on a field with an error, green focus ring otherwise.
  const fieldClass = (hasError: boolean) =>
    `border p-3 w-full rounded focus:outline-none ${
      hasError ? "border-red-500 focus:border-red-500" : "focus:border-green-600"
    }`;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!userId) return;

    const fieldErrors = validateProductForm(formData);
    if (hasErrors(fieldErrors)) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});

    setLoading(true);
    setMessage("");

    try {
      if (editingId !== null) {
        const updated = await updateProduct(editingId, {
          ...formData,
          price: parseFloat(formData.price),
        });
        if (updated) {
          setMessage("Product updated!");
          setMessageType("success");
          setFormData(emptyForm);
          setEditingId(null);
          loadDashboardData(userId);
        } else {
          setMessage("Failed to update product. Please try again.");
          setMessageType("error");
        }
        return;
      }

      const response = await createProduct({
        ...formData,
        price: parseFloat(formData.price),
        farmer_id: userId,
      });

      if (response.data) {
        setMessage("Product added to marketplace!");
        setMessageType("success");
        setFormData(emptyForm);
        loadDashboardData(userId);
      } else {
        setMessage("Failed to create product. Please try again.");
        setMessageType("error");
      }
    } catch (error: unknown) {
      setMessage("Error: " + (error instanceof Error ? error.message : "Unknown error"));
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product: Product) => {
    setFormData({
      name: product.name,
      price: String(product.price),
      location: product.location,
      category: product.category,
      farming_method: product.farming_method,
      harvest_date: product.harvest_date,
    });
    setEditingId(product.id);
    setMessage("");
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setMessage("");
    setErrors({});
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setDeletingId(product.id);
    try {
      await deleteProduct(product.id);
      setMyProducts((prev) => prev.filter((p) => p.id !== product.id));
      if (editingId === product.id) handleCancelEdit();
      setMessage(`"${product.name}" deleted.`);
      setMessageType("success");
    } catch (err: unknown) {
      setMessage("Error deleting product: " + (err instanceof Error ? err.message : "Unknown error"));
      setMessageType("error");
    } finally {
      setDeletingId(null);
    }
  };

  const handleOrderAction = async (orderId: number, status: "accepted" | "rejected") => {
    setUpdatingOrder(orderId);
    try {
      await updateOrderStatus(orderId, status);
      setMyOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    } catch (err: unknown) {
      setMessage("Error updating order: " + (err instanceof Error ? err.message : "Unknown error"));
      setMessageType("error");
    } finally {
      setUpdatingOrder(null);
    }
  };

  const getProductName = (productId: number) =>
    myProducts.find((p) => p.id === productId)?.name ?? `Product #${productId}`;

  const statusColor = (status: string) => {
    if (status === "accepted") return "text-green-600 font-semibold";
    if (status === "rejected") return "text-red-500 font-semibold";
    return "text-yellow-600 font-semibold";
  };

  const stats = [
    { label: "Products listed", value: myProducts.length, color: "text-gray-900" },
    { label: "Total orders", value: myOrders.length, color: "text-gray-900" },
    { label: "Pending", value: myOrders.filter((o) => o.status === "pending").length, color: "text-yellow-600" },
    { label: "Accepted", value: myOrders.filter((o) => o.status === "accepted").length, color: "text-green-600" },
    { label: "Rejected", value: myOrders.filter((o) => o.status === "rejected").length, color: "text-red-500" },
  ];

  return (
    <div className="p-10">
      <h1 className="text-3xl font-bold mb-8">Farmer Dashboard</h1>

      {dashboardLoading ? (
        <LoadingState message="Loading your dashboard..." />
      ) : dashboardError ? (
        <ErrorState
          message={`Error loading dashboard: ${dashboardError}`}
          hint="Make sure the backend is running on http://localhost:8000"
          onRetry={userId ? () => loadDashboardData(userId) : undefined}
        />
      ) : (
      <>
      {/* At-a-glance stats, computed from your products and orders */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
        {stats.map((stat) => (
          <div key={stat.label} className="p-4 border rounded shadow-sm bg-white">
            <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* Left: Add Product + My Products */}
        <div>
          <h2 className="text-xl font-semibold mb-4">
            {editingId !== null ? "Edit Product" : "Add New Product"}
          </h2>
          <div className="p-6 border rounded shadow-md">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Product Name *</label>
                <input type="text" name="name" placeholder="e.g., Fresh Tomatoes" value={formData.name} onChange={handleChange} onBlur={handleBlur} aria-invalid={!!errors.name} className={fieldClass(!!errors.name)} />
                <FieldError message={errors.name} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Price ($) *</label>
                <input type="number" name="price" placeholder="e.g., 5.50" step="0.01" value={formData.price} onChange={handleChange} onBlur={handleBlur} aria-invalid={!!errors.price} className={fieldClass(!!errors.price)} />
                <FieldError message={errors.price} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Farm Location *</label>
                <input type="text" name="location" placeholder="e.g., Austin, Texas" value={formData.location} onChange={handleChange} onBlur={handleBlur} aria-invalid={!!errors.location} className={fieldClass(!!errors.location)} />
                <FieldError message={errors.location} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category *</label>
                <select name="category" value={formData.category} onChange={handleChange} onBlur={handleBlur} aria-invalid={!!errors.category} className={fieldClass(!!errors.category)}>
                  <option value="">-- Select Category --</option>
                  <option value="Vegetables">Vegetables</option>
                  <option value="Fruits">Fruits</option>
                  <option value="Dairy">Dairy</option>
                  <option value="Grains">Grains</option>
                  <option value="Livestock">Livestock</option>
                  <option value="Other">Other</option>
                </select>
                <FieldError message={errors.category} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Farming Method *</label>
                <select name="farming_method" value={formData.farming_method} onChange={handleChange} onBlur={handleBlur} aria-invalid={!!errors.farming_method} className={fieldClass(!!errors.farming_method)}>
                  <option value="">-- Select Method --</option>
                  <option value="Organic">Organic</option>
                  <option value="Conventional">Conventional</option>
                  <option value="Hydroponic">Hydroponic</option>
                  <option value="Biodynamic">Biodynamic</option>
                </select>
                <FieldError message={errors.farming_method} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Harvest Date *</label>
                <input type="date" name="harvest_date" value={formData.harvest_date} onChange={handleChange} onBlur={handleBlur} aria-invalid={!!errors.harvest_date} className={fieldClass(!!errors.harvest_date)} />
                <FieldError message={errors.harvest_date} />
              </div>

              {message && (
                <div className={`p-4 rounded text-sm ${messageType === "success" ? "bg-green-100 border border-green-400 text-green-800" : "bg-red-100 border border-red-400 text-red-800"}`}>
                  {message}
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full px-6 py-3 bg-green-600 text-white rounded font-semibold hover:bg-green-700 transition-colors disabled:bg-gray-400">
                {loading ? (editingId !== null ? "Saving..." : "Adding...") : (editingId !== null ? "Save Changes" : "Add Product to Marketplace")}
              </button>
              {editingId !== null && (
                <button type="button" onClick={handleCancelEdit} className="w-full px-6 py-3 border border-gray-300 rounded font-semibold hover:bg-gray-100 transition-colors">
                  Cancel Edit
                </button>
              )}
            </form>
          </div>

          {myProducts.length === 0 ? (
            <div className="mt-8">
              <h2 className="text-xl font-semibold mb-4">Your Products (0)</h2>
              <EmptyState message="You haven't listed any products yet. Add your first one with the form above." />
            </div>
          ) : (
            <div className="mt-8">
              <h2 className="text-xl font-semibold mb-4">Your Products ({myProducts.length})</h2>
              <div className="space-y-2">
                {myProducts.map((p) => (
                  <div key={p.id} className="flex justify-between items-center gap-3 p-3 border rounded bg-gray-50">
                    <div className="min-w-0">
                      <span className="font-medium block truncate">{p.name}</span>
                      <span className="text-xs text-gray-500">{p.category} · {p.location}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-green-600 font-semibold">${p.price.toFixed(2)}</span>
                      <button
                        onClick={() => handleEdit(p)}
                        className="px-3 py-1 text-sm border border-green-600 text-green-700 rounded hover:bg-green-50"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        disabled={deletingId === p.id}
                        className="px-3 py-1 text-sm border border-red-500 text-red-600 rounded hover:bg-red-50 disabled:bg-gray-200 disabled:text-gray-400"
                      >
                        {deletingId === p.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Incoming Orders */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Incoming Orders ({myOrders.length})</h2>

          {myOrders.length === 0 ? (
            <div className="p-6 border rounded bg-gray-50 text-gray-500 text-center">
              No orders yet. Orders appear here when customers request your products.
            </div>
          ) : (
            <div className="space-y-4">
              {myOrders.map((order) => (
                <div key={order.id} className="p-5 border rounded shadow-sm">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-semibold text-gray-800">{getProductName(order.product_id)}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Customer: {order.customer_id.slice(0, 8)}...
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`text-sm capitalize ${statusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>

                  {order.status === "pending" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleOrderAction(order.id, "accepted")}
                        disabled={updatingOrder === order.id}
                        className="flex-1 py-2 bg-green-600 text-white rounded font-semibold hover:bg-green-700 disabled:bg-gray-400 transition-colors text-sm"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleOrderAction(order.id, "rejected")}
                        disabled={updatingOrder === order.id}
                        className="flex-1 py-2 bg-red-500 text-white rounded font-semibold hover:bg-red-600 disabled:bg-gray-400 transition-colors text-sm"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
