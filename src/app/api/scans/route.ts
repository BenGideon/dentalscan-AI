import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * CHALLENGE: SCAN SUBMISSION
 *
 * Stores a completed scan and triggers the clinic notification in the same
 * backend flow so the frontend does not have to coordinate both separately.
 */

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { images, status, userId } = body;

    if (!Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: "Missing scan images" }, { status: 400 });
    }

    if (typeof status !== "string" || status !== "completed") {
      return NextResponse.json({ error: "Invalid scan status" }, { status: 400 });
    }

    const scan = await prisma.$transaction(async (tx) => {
      const createdScan = await tx.scan.create({
        data: {
          status,
          // SQLite starter model stores a single string, so keep the images serialized.
          images: JSON.stringify(images),
        },
      });

      await tx.notification.create({
        data: {
          userId: typeof userId === "string" && userId.trim() ? userId : "clinic-demo",
          title: "Scan Completed",
          message: `Scan ${createdScan.id} was uploaded and is ready for review.`,
          read: false,
        },
      });

      return createdScan;
    });

    return NextResponse.json({ ok: true, scan });
  } catch (err) {
    console.error("Scan submission API Error:", err);
    return NextResponse.json(
      { error: "Failed to submit scan" },
      { status: 500 },
    );
  }
}
