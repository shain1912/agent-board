import { llmsTxt, originOf } from "@/lib/llms";

export async function GET(request: Request) {
  return new Response(llmsTxt(originOf(request)), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
