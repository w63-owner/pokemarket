import { beforeEach, describe, expect, it, vi } from "vitest";

const BUYER_ID = "10000000-0000-4000-8000-000000000001";
const SELLER_ID = "10000000-0000-4000-8000-000000000002";
const TRANSACTION_ID = "20000000-0000-4000-8000-000000000001";
const CONVERSATION_ID = "30000000-0000-4000-8000-000000000001";
const LISTING_ID = "40000000-0000-4000-8000-000000000001";

let authenticated = true;
let transactionStatus: "SHIPPED" | "COMPLETED" = "SHIPPED";
let conversationMatches = true;
let rpcError: { code: string; message: string } | null = null;
let existingCompletionMessage = false;
let reviewError: { code: string; message: string } | null = null;
let reviewInserts: Record<string, unknown>[] = [];
let messageInserts: Record<string, unknown>[] = [];
const rpc = vi.fn();

function query(result: () => { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    in: vi.fn(() => builder),
    single: vi.fn(async () => result()),
  };
  return builder;
}

const userClient = {
  from: vi.fn((table: string) => {
    if (table === "transactions") {
      return query(() => ({
        data: {
          buyer_id: BUYER_ID,
          seller_id: SELLER_ID,
          listing_id: LISTING_ID,
          status: transactionStatus,
        },
        error: null,
      }));
    }
    if (table === "conversations") {
      return query(() =>
        conversationMatches
          ? { data: { id: CONVERSATION_ID }, error: null }
          : { data: null, error: { code: "PGRST116" } },
      );
    }
    if (table === "reviews") {
      return {
        insert: vi.fn(async (value: Record<string, unknown>) => {
          reviewInserts.push(value);
          return { error: reviewError };
        }),
      };
    }
    throw new Error(`Unexpected user table: ${table}`);
  }),
  rpc,
};

const adminClient = {
  from: vi.fn((table: string) => {
    if (table !== "messages")
      throw new Error(`Unexpected admin table: ${table}`);
    const builder = {
      select: vi.fn(() => builder),
      eq: vi.fn(() => builder),
      contains: vi.fn(() => builder),
      maybeSingle: vi.fn(async () => ({
        data: existingCompletionMessage ? { id: "message-1" } : null,
        error: null,
      })),
      insert: vi.fn(async (value: Record<string, unknown>) => {
        messageInserts.push(value);
        return { error: null };
      }),
    };
    return builder;
  }),
};

vi.mock("@/lib/auth/api", () => ({
  getRequestUserClient: async () =>
    authenticated
      ? { user: { id: BUYER_ID }, supabase: userClient }
      : { user: null, supabase: null },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => adminClient,
}));
vi.mock("@/lib/collection/purchase", () => ({
  autoAddPurchaseToCollection: vi.fn(async () => ({ added: false })),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

import { POST } from "./route";

function request(body: Record<string, unknown>) {
  return new Request("http://localhost/api/transactions/confirm-reception", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  authenticated = true;
  transactionStatus = "SHIPPED";
  conversationMatches = true;
  rpcError = null;
  existingCompletionMessage = false;
  reviewError = null;
  reviewInserts = [];
  messageInserts = [];
  rpc.mockReset();
  rpc.mockImplementation(async () => ({ data: true, error: rpcError }));
});

describe("transactions/confirm-reception", () => {
  it("requires authentication", async () => {
    authenticated = false;

    const response = await POST(
      request({
        transactionId: TRANSACTION_ID,
        conversationId: CONVERSATION_ID,
      }),
    );

    expect(response.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("confirms reception without forcing a review", async () => {
    const response = await POST(
      request({
        transactionId: TRANSACTION_ID,
        conversationId: CONVERSATION_ID,
      }),
    );

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("release_escrow_funds", {
      p_transaction_id: TRANSACTION_ID,
      p_buyer_id: BUYER_ID,
    });
    expect(reviewInserts).toHaveLength(0);
    expect(messageInserts[0]?.metadata).toEqual({
      transaction_id: TRANSACTION_ID,
    });
  });

  it("validates and stores a supplied review", async () => {
    const response = await POST(
      request({
        transactionId: TRANSACTION_ID,
        conversationId: CONVERSATION_ID,
        rating: 5,
        comment: "  Excellent vendeur  ",
      }),
    );

    expect(response.status).toBe(200);
    expect(reviewInserts).toEqual([
      {
        transaction_id: TRANSACTION_ID,
        reviewer_id: BUYER_ID,
        reviewee_id: SELLER_ID,
        rating: 5,
        comment: "Excellent vendeur",
      },
    ]);
  });

  it("rejects an invalid review before releasing escrow", async () => {
    const response = await POST(
      request({
        transactionId: TRANSACTION_ID,
        conversationId: CONVERSATION_ID,
        comment: "Commentaire sans note",
      }),
    );

    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects a conversation unrelated to the transaction", async () => {
    conversationMatches = false;

    const response = await POST(
      request({
        transactionId: TRANSACTION_ID,
        conversationId: CONVERSATION_ID,
      }),
    );

    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("allows an idempotent retry without duplicating the completion message", async () => {
    transactionStatus = "COMPLETED";
    existingCompletionMessage = true;

    const response = await POST(
      request({
        transactionId: TRANSACTION_ID,
        conversationId: CONVERSATION_ID,
      }),
    );

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledOnce();
    expect(messageInserts).toHaveLength(0);
  });

  it("keeps payment release failures blocking", async () => {
    rpc.mockResolvedValueOnce({
      data: null,
      error: { code: "P0001", message: "INVALID_STATUS" },
    });

    const response = await POST(
      request({
        transactionId: TRANSACTION_ID,
        conversationId: CONVERSATION_ID,
      }),
    );

    expect(response.status).toBe(409);
    expect(reviewInserts).toHaveLength(0);
    expect(messageInserts).toHaveLength(0);
  });
});
