import { vi } from "vitest";

/** Test double for Next.js cache revalidation, without a request store. */
export const revalidatePath = vi.fn();
