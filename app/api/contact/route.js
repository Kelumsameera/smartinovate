// Kept for backwards compatibility: uses the same validated pipeline as /api/inquiry,
// which only reports success after a delivery channel has accepted the message.
import { handleInquiry } from "@/app/lib/server/inquiryHandler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  return handleInquiry(request);
}
