import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * CHALLENGE: MESSAGING SYSTEM
 * 
 * Your goal is to build a basic communication channel between the Patient and Dentist.
 * 1. Implement the POST handler to save a new message into a Thread.
 * 2. Implement the GET handler to retrieve message history for a given thread.
 * 3. Focus on data integrity and proper relations.
 */

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const threadId = searchParams.get("threadId");

    if (!threadId) {
      return NextResponse.json({ error: "Missing threadId" }, { status: 400 });
    }

    const thread = await prisma.thread.findUnique({
      where: { id: threadId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    return NextResponse.json({ threadId: thread.id, messages: thread.messages });
  } catch (err) {
    console.error("Messaging API Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { threadId, content, sender, patientId } = body;

    if (!content || typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ error: "Missing message content" }, { status: 400 });
    }

    if (!sender || typeof sender !== "string") {
      return NextResponse.json({ error: "Missing sender" }, { status: 400 });
    }

    const normalizedContent = content.trim();
    let activeThreadId = typeof threadId === "string" && threadId.trim() ? threadId : "";

    if (activeThreadId) {
      const existingThread = await prisma.thread.findUnique({
        where: { id: activeThreadId },
      });

      if (!existingThread) {
        return NextResponse.json({ error: "Thread not found" }, { status: 404 });
      }
    } else {
      const thread = await prisma.thread.create({
        data: {
          patientId:
            typeof patientId === "string" && patientId.trim()
              ? patientId
              : "patient-demo",
        },
      });
      activeThreadId = thread.id;
    }

    const message = await prisma.message.create({
      data: {
        threadId: activeThreadId,
        content: normalizedContent,
        sender,
      },
    });

    return NextResponse.json({ ok: true, threadId: activeThreadId, message });
  } catch (err) {
    console.error("Messaging API Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
