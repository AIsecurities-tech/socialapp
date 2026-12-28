import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";
import { StorageService } from "@socialapp/core/src/storage/storage.service";
import { BusinessContextService } from "@socialapp/core/src/business/business-context.service";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const context = await requireWorkspaceContext();
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const type = formData.get("type") as string;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!['logo', 'image', 'document'].includes(type)) {
      return NextResponse.json({ error: "Invalid asset type" }, { status: 400 });
    }

    const brand = await prisma.brand.findFirst({
      where: { workspaceId: context.workspaceId }
    });

    if (!brand) {
      return NextResponse.json({ error: "Brand not found" }, { status: 404 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large (max 5MB)" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.name.split('.').pop() || 'png';
    const key = `workspaces/${context.workspaceId}/brands/${brand.id}/${type}s/${crypto.randomUUID()}.${ext}`;

    await StorageService.upload(buffer, key, file.type);

    const asset = await prisma.brandAsset.create({
      data: {
        brandId: brand.id,
        type,
        url: key,
      }
    });

    const displayUrl = await StorageService.getPresignedUrl(key);
    await BusinessContextService.invalidateCache(context.workspaceId);

    return NextResponse.json({ asset: { ...asset, displayUrl } });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    console.error("POST /api/assets/upload error", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const context = await requireWorkspaceContext();
    const brand = await prisma.brand.findFirst({
      where: { workspaceId: context.workspaceId },
      include: { assets: true }
    });

    if (!brand) {
      return NextResponse.json({ error: "Brand not found" }, { status: 404 });
    }

    const assets = await Promise.all(brand.assets.map(async (asset) => {
      const displayUrl = await StorageService.getPresignedUrl(asset.url);
      return { ...asset, displayUrl };
    }));

    return NextResponse.json({ assets });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Failed to list assets" }, { status: 500 });
  }
}
