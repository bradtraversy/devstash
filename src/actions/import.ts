'use server';

import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { VALID_ITEM_TYPES, isFileType, nextPosition } from '@/lib/db/items';
import { collectionSlugBase, uniqueSlug } from '@/lib/slugs';
import { generateShortId } from '@/lib/short-id';
import { maxCollections, maxItems } from '@/lib/constants/limits';
import { hasFileAccess, isProUser } from '@/lib/plans';
import { getAuthedSession, type ActionResult } from '@/lib/action-utils';
import { isOwnedFileUrl } from '@/lib/file-urls';
import { publicPathsForCollections } from '@/lib/db/public';
import { revalidateAfterWrite } from '@/lib/public/revalidate';

const importItemSchema = z.object({
  title: z.string().min(1),
  type: z.enum(VALID_ITEM_TYPES),
  content: z.string().nullable().optional().default(null),
  language: z.string().nullable().optional().default(null),
  description: z.string().nullable().optional().default(null),
  url: z.string().nullable().optional().default(null),
  fileName: z.string().nullable().optional().default(null),
  fileSize: z.number().nullable().optional().default(null),
  fileUrl: z.string().nullable().optional().default(null),
  tags: z.array(z.string()).optional().default([]),
  collections: z.array(z.string()).optional().default([]),
  isFavorite: z.boolean().optional().default(false),
  isPinned: z.boolean().optional().default(false),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importCollectionSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional().default(null),
  isFavorite: z.boolean().optional().default(false),
});

const importDataSchema = z.object({
  version: z.number(),
  exportedAt: z.string().optional(),
  items: z.array(importItemSchema),
  collections: z.array(importCollectionSchema),
});

export type ImportInput = z.infer<typeof importDataSchema>;

export interface ImportPreview {
  itemCountsByType: Record<string, number>;
  collectionCount: number;
  tagCount: number;
  totalItems: number;
}

export interface ImportResult {
  itemsImported: number;
  collectionsImported: number;
  itemsSkipped: number;
  collectionsSkipped: number;
}

interface ItemContent {
  content: string | null;
  url: string | null;
  fileUrl: string | null;
}

/**
 * The one field that holds an item's content for its type, so the fields a type
 * leaves empty never count as a match. Null and an empty string are the same.
 */
function contentForType(type: string, item: ItemContent): string | null {
  if (type === 'link') return item.url || null;
  if (isFileType(type)) return item.fileUrl || null;
  return item.content || null;
}

/**
 * Parse and preview an import file without importing
 */
export async function previewImport(
  jsonString: string
): Promise<ActionResult<ImportPreview>> {
  const { session, unauthorized } = await getAuthedSession();
  if (unauthorized) return unauthorized;
  // session used for auth check only
  void session;

  let raw: unknown;
  try {
    raw = JSON.parse(jsonString);
  } catch {
    return { success: false, error: 'Invalid JSON file' };
  }

  const parsed = importDataSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: 'Invalid export format. Please use a file exported from DevStash.' };
  }

  const data = parsed.data;
  const itemCountsByType: Record<string, number> = {};
  const allTags = new Set<string>();

  for (const item of data.items) {
    itemCountsByType[item.type] = (itemCountsByType[item.type] || 0) + 1;
    for (const tag of item.tags) {
      allTags.add(tag);
    }
  }

  return {
    success: true,
    data: {
      itemCountsByType,
      collectionCount: data.collections.length,
      tagCount: allTags.size,
      totalItems: data.items.length,
    },
  };
}

/**
 * Import data from a DevStash export JSON
 */
export async function importData(
  jsonString: string,
  skipDuplicates: boolean
): Promise<ActionResult<ImportResult>> {
  const { session, unauthorized } = await getAuthedSession();
  if (unauthorized) return unauthorized;

  let raw: unknown;
  try {
    raw = JSON.parse(jsonString);
  } catch {
    return { success: false, error: 'Invalid JSON file' };
  }

  const parsed = importDataSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: 'Invalid export format. Please use a file exported from DevStash.' };
  }

  const data = parsed.data;
  const userId = session.user.id;
  const isPro = session.user.isPro ?? false;

  // Get current usage for free tier limits
  const [currentItemCount, currentCollectionCount] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.collection.count({ where: { userId } }),
  ]);

  // Filter out file/image types for anyone without file access
  let importableItems = data.items;
  if (!hasFileAccess(isPro)) {
    importableItems = importableItems.filter(
      (item) => item.type !== 'file' && item.type !== 'image'
    );
  }

  // Enforce free tier limits
  let itemLimit = importableItems.length;
  let collectionLimit = data.collections.length;

  if (!isProUser(isPro)) {
    const remainingItems = Math.max(0, maxItems() - currentItemCount);
    const remainingCollections = Math.max(0, maxCollections() - currentCollectionCount);
    itemLimit = Math.min(itemLimit, remainingItems);
    collectionLimit = Math.min(collectionLimit, remainingCollections);
  }

  // Get existing items for duplicate detection
  let existingItems: { title: string; typeName: string; content: string | null }[] = [];
  if (skipDuplicates) {
    existingItems = await prisma.item.findMany({
      where: { userId },
      select: {
        title: true,
        content: true,
        url: true,
        fileUrl: true,
        itemType: { select: { name: true } },
      },
    }).then((items) =>
      items.map((i) => ({
        title: i.title,
        typeName: i.itemType.name,
        content: contentForType(i.itemType.name, i),
      }))
    );
  }

  // Get existing collection names for duplicate detection
  const existingCollections = await prisma.collection.findMany({
    where: { userId },
    select: { name: true },
  });
  const existingCollectionNames = new Set(existingCollections.map((c) => c.name));

  // Fetch system item types
  const systemTypes = await prisma.itemType.findMany({
    where: { isSystem: true },
  });
  const typeMap = new Map(systemTypes.map((t) => [t.name, t.id]));

  let itemsImported = 0;
  let collectionsImported = 0;
  // File and image items filtered out above count as skipped so the summary adds up.
  let itemsSkipped = data.items.length - importableItems.length;
  let collectionsSkipped = 0;
  const touchedCollectionIds = new Set<string>();

  await prisma.$transaction(async (tx) => {
    // 1. Create collections first
    const collectionNameToId = new Map<string, string>();

    // Map existing collections
    const allExistingCollections = await tx.collection.findMany({
      where: { userId },
      select: { id: true, name: true, slug: true },
    });
    const takenSlugs = allExistingCollections.map((c) => c.slug);
    for (const c of allExistingCollections) {
      collectionNameToId.set(c.name, c.id);
    }

    // Next free position per collection, so imported items append in file order.
    const nextPositions = new Map<string, number>();
    const takePosition = async (collectionId: string): Promise<number> => {
      const position = nextPositions.get(collectionId) ?? (await nextPosition(tx, collectionId));
      nextPositions.set(collectionId, position + 1);
      return position;
    };

    for (let i = 0; i < data.collections.length; i++) {
      const collection = data.collections[i];

      if (existingCollectionNames.has(collection.name)) {
        collectionsSkipped++;
        continue;
      }

      if (collectionsImported >= collectionLimit) {
        collectionsSkipped++;
        continue;
      }

      const slug = uniqueSlug(collectionSlugBase(collection.name), takenSlugs);
      const created = await tx.collection.create({
        data: {
          userId,
          name: collection.name,
          description: collection.description,
          isFavorite: collection.isFavorite,
          slug,
          shortId: generateShortId(),
        },
      });

      takenSlugs.push(slug);
      nextPositions.set(created.id, 0);
      collectionNameToId.set(collection.name, created.id);
      collectionsImported++;
    }

    // 2. Create items with tags and collection assignments
    for (let i = 0; i < importableItems.length; i++) {
      if (itemsImported >= itemLimit) {
        itemsSkipped++;
        continue;
      }

      const item = importableItems[i];

      // Preserve file references for file/image types (Pro users only), and only
      // when the URL points at this user's own upload namespace.
      const keepFile = isFileType(item.type) && isOwnedFileUrl(item.fileUrl, userId);
      const fileUrl = keepFile ? item.fileUrl : null;

      // Check for duplicates against what this item would be saved as
      if (skipDuplicates) {
        const content = contentForType(item.type, { ...item, fileUrl });
        const isDuplicate = existingItems.some(
          (existing) =>
            existing.title === item.title &&
            existing.typeName === item.type &&
            existing.content === content
        );
        if (isDuplicate) {
          itemsSkipped++;
          continue;
        }
      }

      const itemTypeId = typeMap.get(item.type);
      if (!itemTypeId) {
        itemsSkipped++;
        continue;
      }

      // Determine contentType
      let contentType: 'TEXT' | 'FILE' | 'URL' = 'TEXT';
      if (item.type === 'link') contentType = 'URL';
      else if (isFileType(item.type)) contentType = 'FILE';

      // Resolve collection IDs for this item
      const itemCollectionIds: string[] = [];
      for (const collName of item.collections) {
        const collId = collectionNameToId.get(collName);
        if (collId && !itemCollectionIds.includes(collId)) itemCollectionIds.push(collId);
      }
      const memberships: { collectionId: string; position: number }[] = [];
      for (const collectionId of itemCollectionIds) {
        memberships.push({ collectionId, position: await takePosition(collectionId) });
        touchedCollectionIds.add(collectionId);
      }

      await tx.item.create({
        data: {
          userId,
          itemTypeId,
          shortId: generateShortId(),
          title: item.title,
          content: item.content,
          language: item.language,
          description: item.description,
          url: item.url,
          contentType,
          isFavorite: item.isFavorite,
          isPinned: item.isPinned,
          fileUrl,
          fileName: keepFile ? item.fileName : null,
          fileSize: keepFile ? item.fileSize : null,
          tags: {
            connectOrCreate: item.tags.map((tagName) => ({
              where: { name: tagName },
              create: { name: tagName },
            })),
          },
          collections: memberships.length > 0
            ? {
                create: memberships,
              }
            : undefined,
        },
      });

      itemsImported++;
    }
  });

  // Imported collections start private; this covers items imported into collections already shared.
  await revalidateAfterWrite([], () => publicPathsForCollections([...touchedCollectionIds]));

  return {
    success: true,
    data: {
      itemsImported,
      collectionsImported,
      itemsSkipped,
      collectionsSkipped,
    },
  };
}
