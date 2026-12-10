import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { budgetState, BUDGET_MESSAGES } from "@/lib/ai/budget";
import { clientIp } from "@/lib/upstash";

// Shared checks for the AI routes: is the AI switched on and within this
// month's budget, and has this student reached today's limit? Returns a
// response to send back, or null to carry on.
export async function aiGuard(req: NextRequest, limiter: Ratelimit | null): Promise<NextResponse | null> {
  const state = await budgetState();
  if (state !== "ok") {
    return NextResponse.json({ error: BUDGET_MESSAGES[state], paused: true }, { status: 503 });
  }
  if (limiter) {
    const { success } = await limiter.limit(clientIp(req));
    if (!success) {
      return NextResponse.json(
        {
          error:
            "You have reached today's limit for this AI tool. It resets within 24 hours. In the meantime, read the article itself: that is where your argument comes from.",
          paused: true,
        },
        { status: 429 }
      );
    }
  }
  return null;
}
