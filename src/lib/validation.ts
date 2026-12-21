// Pure, framework-free validators for the app's forms. These run in the
// browser before anything is submitted, so the user gets inline feedback
// instead of a round-trip error. They mirror the server rules where they
// exist (e.g. the backend already rejects a non-positive product price).

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

export function validateEmail(value: string): string | undefined {
  if (!value.trim()) return "Email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    return "Enter a valid email address.";
  }
  return undefined;
}

export function validatePassword(value: string, minLength = 6): string | undefined {
  if (!value) return "Password is required.";
  if (value.length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return undefined;
}

export interface ProductFormData {
  name: string;
  price: string;
  location: string;
  category: string;
  farming_method: string;
  harvest_date: string;
}

export type ProductField = keyof ProductFormData;

export function validateProductForm(data: ProductFormData): FieldErrors<ProductField> {
  const errors: FieldErrors<ProductField> = {};

  if (!data.name.trim()) errors.name = "Product name is required.";

  if (!data.price.trim()) {
    errors.price = "Price is required.";
  } else {
    const price = Number(data.price);
    if (!Number.isFinite(price)) {
      errors.price = "Price must be a number.";
    } else if (price <= 0) {
      errors.price = "Price must be greater than $0.";
    }
  }

  if (!data.location.trim()) errors.location = "Farm location is required.";
  if (!data.category) errors.category = "Choose a category.";
  if (!data.farming_method) errors.farming_method = "Choose a farming method.";

  if (!data.harvest_date) {
    errors.harvest_date = "Harvest date is required.";
  } else {
    // Compare calendar days in local time so a harvest today is allowed
    // regardless of timezone.
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const harvest = new Date(`${data.harvest_date}T00:00:00`);
    if (Number.isNaN(harvest.getTime())) {
      errors.harvest_date = "Enter a valid harvest date.";
    } else if (harvest > today) {
      errors.harvest_date = "Harvest date cannot be in the future.";
    }
  }

  return errors;
}

export function hasErrors(errors: FieldErrors<string>): boolean {
  return Object.values(errors).some(Boolean);
}
