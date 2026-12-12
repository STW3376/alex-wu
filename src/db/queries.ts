import { asc, desc, eq } from "drizzle-orm";
import { featuredSlug } from "@/content/catalog";
import { getDb } from "./index";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { type Category, type ChaosItem, type NewWork, works } from "./schema";

export async function listWorks() {
  const db = getDb();
  if (!db) {
    return [];
  }

  try {
    return await db
      .select()
      .from(works)
      .orderBy(asc(works.sortOrder), desc(works.createdAt));
  } catch (error) {
    console.error("Failed to list works", error);
    return [];
  }
}

export async function listWorksByCategory(category: Category) {
  const db = getDb();
  if (!db) {
    return [];
  }

  try {
    return await db
      .select()
      .from(works)
      .where(eq(works.category, category))
      .orderBy(asc(works.sortOrder), desc(works.createdAt));
  } catch (error) {
    console.error("Failed to list works by category", error);
    return [];
  }
}

export async function getWorkBySlug(slug: string) {
  const db = getDb();
  if (!db) {
    return null;
  }

  try {
    const [work] = await db
      .select()
      .from(works)
      .where(eq(works.slug, slug))
      .limit(1);
    return work ?? null;
  } catch (error) {
    console.error("Failed to load work", error);
    return null;
  }
}

export async function countWorksByCategory() {
  const items = await listWorks();
  return items.reduce<Record<Category, number>>(
    (counts, work) => {
      counts[work.category] += 1;
      return counts;
    },
    {
      drawings: 0,
      animations: 0,
      music: 0,
      comics: 0,
      inventions: 0,
      crafts: 0,
      photography: 0,
    },
  );
}

export async function slugExists(slug: string) {
  const existing = await getWorkBySlug(slug);
  return Boolean(existing);
}

export async function insertWork(values: NewWork) {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_URL is not set.");
  }

  const [created] = await db.insert(works).values(values).returning();
  return created;
}

export async function upsertWorkBySlug(values: NewWork) {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_URL is not set.");
  }

  const [saved] = await db
    .insert(works)
    .values(values)
    .onConflictDoUpdate({
      target: works.slug,
      set: {
        title: values.title,
        category: values.category,
        description: values.description,
        year: values.year,
        mediaType: values.mediaType,
        mediaUrls: values.mediaUrls,
        sortOrder: values.sortOrder,
      },
    })
    .returning();

  return saved;
}

export async function getFeaturedWork() {
  return getWorkBySlug(featuredSlug);
}

// The published chaos board lives in src/content/chaos-canvas.json (committed with the site),
// so no database is needed. Saving only works when the site runs on your own computer.
const CANVAS_FILE = path.join(process.cwd(), "src", "content", "chaos-canvas.json");

export async function getChaosItems(): Promise<ChaosItem[]> {
  try {
    if (process.env.NODE_ENV !== "production") {
      return JSON.parse(await readFile(CANVAS_FILE, "utf8")) as ChaosItem[];
    }
    return (await import("@/content/chaos-canvas.json")).default as ChaosItem[];
  } catch (error) {
    console.error("Failed to read chaos canvas", error);
    return [];
  }
}

export async function saveChaosItems(items: ChaosItem[]) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Publishing only works on your own computer.");
  }
  await writeFile(CANVAS_FILE, JSON.stringify(items, null, 2) + "\n");
}
