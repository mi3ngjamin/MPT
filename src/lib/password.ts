const MIN_PASSWORD_LENGTH = 10;

export function passwordUpdateError(password: string, confirmation: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return 'Use at least 10 characters.';
  if (password !== confirmation) return 'Those passwords do not match.';
  return null;
}
