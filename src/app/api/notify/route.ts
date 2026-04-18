import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * CHALLENGE: NOTIFICATION SYSTEM
 *
 * Creates a notification record when a scan is completed. This route is kept
 * in place to match the starter challenge structure and setup guide.
 *
 * Note: the end-to-end scan completion flow currently submits through
 * `/api/scans`, where the notification creation is also triggered as part of
 * the scan submission transaction.
 */

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { scanId, status, userId } = body;

    if (!scanId || typeof scanId !== "string") {
      return NextResponse.json({ error: "Missing or invalid scanId" }, { status: 400 });
    }

    if (!status || typeof status !== "string") {
      return NextResponse.json({ error: "Missing or invalid status" }, { status: 400 });
    }

    if (status !== "completed") {
      return NextResponse.json({ ok: true, message: "No notification created" });
    }

    const notification = await prisma.notification.create({
      data: {
        userId: typeof userId === "string" && userId.trim() ? userId : "clinic-demo",
        title: "Scan Completed",
        message: `Scan ${scanId} was uploaded and is ready for review.`,
        read: false,
      },
    });

    return NextResponse.json({
      ok: true,
      message: "Notification created",
      notification,
    });
  } catch (err) {
    console.error("Notification API Error:", err);
    return NextResponse.json(
      { error: "Failed to create notification" },
      { status: 500 },
    );
  }
}
