import { NextResponse } from "next/server";
import {
  compilerEventChannel,
  compilerJobKey,
  type CompilerJobResult,
} from "@/lib/queue";
import { redis } from "@/lib/redis";
import { canReadRun } from "@/lib/run-access";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await context.params;
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(jobId)) {
    return NextResponse.json({ error: "Invalid job ID." }, { status: 400 });
  }

  try {
    if (!(await canReadRun(request, jobId))) return NextResponse.json({ error: "Job not found or expired." }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "Execution results temporarily unavailable." }, { status: 503 });
  }

  if (redis.status === "wait") {
    await redis.connect();
  }

  const rawInitial = await redis.get(compilerJobKey(jobId));
  if (!rawInitial) {
    return NextResponse.json({ error: "Job not found or expired." }, { status: 404 });
  }

  const encoder = new TextEncoder();
  const initialParsed = JSON.parse(rawInitial) as CompilerJobResult;

  if (initialParsed.status === "COMPLETED") {
    const oneShot = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`data: ${rawInitial}\n\n`));
        controller.close();
      },
    });
    return new Response(oneShot, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  const subscriber = redis.duplicate();
  const channel = compilerEventChannel(jobId);

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const cleanup = async () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        clearTimeout(safetyTimer);
        await subscriber.unsubscribe(channel).catch(() => {});
        subscriber.disconnect();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      const heartbeat = setInterval(() => {
        if (!closed) {
          controller.enqueue(encoder.encode(": ping\n\n"));
        }
      }, 10_000);

      const safetyTimer = setTimeout(() => {
        void cleanup();
      }, 45_000);

      request.signal.addEventListener("abort", () => {
        void cleanup();
      });

      controller.enqueue(encoder.encode(`data: ${rawInitial}\n\n`));

      subscriber.on("message", (_ch, message) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`data: ${message}\n\n`));
        try {
          const parsed = JSON.parse(message) as CompilerJobResult;
          if (parsed.status === "COMPLETED") {
            void cleanup();
          }
        } catch {
          // Ignore malformed event
        }
      });

      await subscriber.subscribe(channel);

      // Re-check Redis in case worker finished between initial GET and SUBSCRIBE
      const latest = await redis.get(compilerJobKey(jobId));
      if (latest && !closed) {
        const latestParsed = JSON.parse(latest) as CompilerJobResult;
        if (latestParsed.status === "COMPLETED") {
          controller.enqueue(encoder.encode(`data: ${latest}\n\n`));
          await cleanup();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
