import { Prisma } from '@prisma/client';

const SERIALIZATION_ERROR = '40001';
const MAX_ATTEMPTS = 3;

/**
 * Runs fn(), retrying up to MAX_ATTEMPTS times when PostgreSQL raises a
 * serialization failure (SQLSTATE 40001).  Any other error — including
 * business / validation errors — is re-thrown immediately without retrying.
 *
 * Only SERIALIZABLE transactions can produce 40001, so this wrapper is only
 * meaningful when the caller uses Prisma.TransactionIsolationLevel.Serializable.
 */
export async function withSerializableRetry<T>(fn: () => Promise<T>): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      const msg = (err instanceof Error ? err.message : '') ?? '';
      const isSerializationFailure =
        (err instanceof Prisma.PrismaClientKnownRequestError &&
          (err.meta?.code === SERIALIZATION_ERROR || msg.includes('could not serialize'))) ||
        (err instanceof Prisma.PrismaClientUnknownRequestError &&
          msg.includes('could not serialize'));

      attempt++;
      if (!isSerializationFailure || attempt >= MAX_ATTEMPTS) {
        throw err;
      }
      // Brief exponential back-off: 20 ms, 40 ms before the third attempt.
      await new Promise((r) => setTimeout(r, 20 * attempt));
    }
  }
}
