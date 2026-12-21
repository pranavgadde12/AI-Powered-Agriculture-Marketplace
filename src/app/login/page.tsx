"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { validateEmail } from "@/lib/validation";
import { FieldError } from "@/app/_components/PageStates";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validateField = (field: "email" | "password", value: string) => {
    if (field === "email") return validateEmail(value);
    return value ? undefined : "Password is required.";
  };

  const handleBlur = (field: "email" | "password", value: string) => {
    setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
  };

  const handleChange = (
    field: "email" | "password",
    value: string,
    setValue: (v: string) => void
  ) => {
    setValue(value);
    setError("");
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    }
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const fieldErrors = {
      email: validateEmail(email),
      password: validateField("password", password),
    };
    if (fieldErrors.email || fieldErrors.password) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});

    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
    } else {
      router.push("/");
      router.refresh();
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold mb-2">Welcome Back</h1>
        <p className="text-gray-500 mb-6 text-sm">Log in to your FarmIQ account</p>

        <form onSubmit={handleLogin} noValidate className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => handleChange("email", e.target.value, setEmail)}
              onBlur={(e) => handleBlur("email", e.target.value)}
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              className={`w-full border p-3 rounded focus:outline-none ${errors.email ? "border-red-500 focus:border-red-500" : "focus:border-green-600"}`}
            />
            <FieldError message={errors.email} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => handleChange("password", e.target.value, setPassword)}
              onBlur={(e) => handleBlur("password", e.target.value)}
              placeholder="Your password"
              aria-invalid={!!errors.password}
              className={`w-full border p-3 rounded focus:outline-none ${errors.password ? "border-red-500 focus:border-red-500" : "focus:border-green-600"}`}
            />
            <FieldError message={errors.password} />
          </div>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-green-600 text-white rounded font-semibold hover:bg-green-700 disabled:bg-gray-400 transition-colors"
          >
            {loading ? "Logging in..." : "Log In"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="text-green-600 font-semibold hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
