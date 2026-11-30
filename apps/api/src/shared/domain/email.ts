/** Los emails se guardan y comparan siempre en minúsculas y sin espacios. */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();
