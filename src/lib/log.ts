import "server-only";

// Logs what went wrong, never what was typed: a database error's details can
// hold a whole row, with the customer's name, phone and address.
export function logError(context: string, error: { code?: string; message: string }) {
  console.error(context, error.code ?? "", error.message);
}
