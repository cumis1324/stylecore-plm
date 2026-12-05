/**
 * Password policy (V4 security hardening): minimum 10 characters with
 * mixed case and at least one digit. Enforced on registration, admin
 * user creation and password changes. Seeded demo accounts predate the
 * policy and are grandfathered until their password is changed.
 */
export function validatePassword(password: string): string[] {
  const errors: string[] = [];
  if (password.length < 10) errors.push("at least 10 characters");
  if (!/[a-z]/.test(password)) errors.push("a lowercase letter");
  if (!/[A-Z]/.test(password)) errors.push("an uppercase letter");
  if (!/[0-9]/.test(password)) errors.push("a number");
  return errors;
}

export function passwordPolicyMessage(password: string): string | null {
  const errors = validatePassword(password);
  if (errors.length === 0) return null;
  return `Password must contain ${errors.join(", ")}.`;
}
