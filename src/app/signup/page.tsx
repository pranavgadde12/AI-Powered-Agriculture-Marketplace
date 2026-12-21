"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { validateEmail, validatePassword } from "@/lib/validation";
import { FieldError } from "@/app/_components/PageStates";

export default function Signup() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validateField = (field: "email" | "password", value: string) => {
    if (field === "email") return validateEmail(value);
    return validatePassword(value, 6);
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
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    }
  };

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const fieldErrors = {
      email: validateEmail(email),
      password: validatePassword(password, 6),
    };
    if (fieldErrors.email || fieldErrors.password) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setMessage(error.message);
      setIsError(true);
    } else {
      setMessage("Account created! You can now log in.");
      setIsError(false);
      setTimeout(() => router.push("/login"), 2000);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold mb-2">Create Account</h1>
        <p className="text-gray-500 mb-6 text-sm">Join FarmIQ</p>

        <form onSubmit={handleSignup} noValidate className="space-y-4">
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
              placeholder="At least 6 characters"
              aria-invalid={!!errors.password}
              className={`w-full border p-3 rounded focus:outline-none ${errors.password ? "border-red-500 focus:border-red-500" : "focus:border-green-600"}`}
            />
            <FieldError message={errors.password} />
          </div>

          {message && (
            <div
              className={`px-4 py-3 rounded text-sm ${
                isError
                  ? "bg-red-100 text-red-700 border border-red-400"
                  : "bg-green-100 text-green-700 border border-green-400"
              }`}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-green-600 text-white rounded font-semibold hover:bg-green-700 disabled:bg-gray-400 transition-colors"
          >
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link href="/login" className="text-green-600 font-semibold hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
