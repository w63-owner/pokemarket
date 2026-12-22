"use server";

import { revalidatePath } from "next/cache";
import {
  collectionItemPatchSchema,
  collectionItemWriteSchema,
  collectionPreferencesSchema,
} from "@deckdealr/shared";

import { createClient } from "@/lib/supabase/server";
import type { CollectionDb } from "@/lib/collection/db";
import {
  addCollectionItem,
  attachCollectionListing,
  CollectionMutationError,
  deleteCollectionItem,
  patchCollectionItem,
  restoreCollectionItem,
} from "@/lib/collection/mutations";

export type CollectionActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase: null, user: null };
  return { supabase: supabase as unknown as CollectionDb, user };
}

function fail(error: unknown, fallback: string): CollectionActionResult<never> {
  if (error instanceof CollectionMutationError) {
    return { success: false, error: error.message };
  }
  return { success: false, error: fallback };
}

function revalidateCollection() {
  revalidatePath("/profile");
  revalidatePath("/profile/collection");
}

export async function addCollectionItemAction(
  input: unknown,
): Promise<CollectionActionResult> {
  const parsed = collectionItemWriteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Données invalides",
    };
  }
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { success: false, error: "Non authentifié" };

  try {
    const data = await addCollectionItem(supabase, user.id, parsed.data);
    revalidateCollection();
    return { success: true, data };
  } catch (error) {
    return fail(error, "La carte n'a pas pu être ajoutée.");
  }
}

export async function patchCollectionItemAction(
  itemId: string,
  input: unknown,
): Promise<CollectionActionResult> {
  const parsed = collectionItemPatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Modification invalide",
    };
  }
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { success: false, error: "Non authentifié" };

  try {
    const data = await patchCollectionItem(
      supabase,
      user.id,
      itemId,
      parsed.data,
    );
    revalidateCollection();
    return { success: true, data };
  } catch (error) {
    return fail(error, "L'exemplaire n'a pas pu être modifié.");
  }
}

export async function deleteCollectionItemAction(
  itemId: string,
): Promise<CollectionActionResult> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { success: false, error: "Non authentifié" };

  try {
    const data = await deleteCollectionItem(supabase, user.id, itemId);
    revalidateCollection();
    return { success: true, data };
  } catch (error) {
    return fail(error, "L'exemplaire n'a pas pu être retiré.");
  }
}

export async function restoreCollectionItemAction(
  itemId: string,
): Promise<CollectionActionResult> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { success: false, error: "Non authentifié" };

  try {
    const data = await restoreCollectionItem(supabase, user.id, itemId);
    revalidateCollection();
    return { success: true, data };
  } catch (error) {
    return fail(error, "Le retrait n'a pas pu être annulé.");
  }
}

export async function updateCollectionPreferencesAction(
  input: unknown,
): Promise<CollectionActionResult> {
  const parsed = collectionPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Réglage de collection invalide." };
  }
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { success: false, error: "Non authentifié" };

  const { error } = await supabase.from("collection_preferences").upsert(
    {
      user_id: user.id,
      auto_add_purchases: parsed.data.auto_add_purchases,
    },
    { onConflict: "user_id" },
  );
  if (error) {
    return { success: false, error: "Impossible d'enregistrer vos réglages." };
  }
  revalidateCollection();
  return {
    success: true,
    data: { auto_add_purchases: parsed.data.auto_add_purchases },
  };
}

export async function attachCollectionListingAction(
  itemId: string,
  listingId: string,
): Promise<CollectionActionResult> {
  const { supabase, user } = await requireUser();
  if (!supabase || !user) return { success: false, error: "Non authentifié" };

  try {
    const listedId = await attachCollectionListing(supabase, itemId, listingId);
    revalidateCollection();
    return { success: true, data: { listed_id: listedId } };
  } catch (error) {
    return fail(error, "L'annonce n'a pas pu être liée à la collection.");
  }
}
