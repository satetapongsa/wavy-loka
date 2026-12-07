import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const staticRoutes = ["", "/search", "/nearby", "/transit", "/routes", "/compare", "/about", "/contact", "/privacy", "/terms", "/help"].map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
    })
  );

  try {
    const accommodations = await prisma.accommodation.findMany({
      where: { deletedAt: null },
      select: { slug: true, updatedAt: true },
      take: 500,
    });

    const accRoutes = accommodations.map((a) => ({
      url: `${baseUrl}/accommodation/${a.slug}`,
      lastModified: a.updatedAt,
    }));

    return [...staticRoutes, ...accRoutes];
  } catch {
    return staticRoutes;
  }
}
