import { handleInquiry } from "@/app/lib/server/inquiryHandler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  return handleInquiry(request);
}
