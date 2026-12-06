import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

type ClearCacheInput = {
  all?: boolean;
  path?: string;
  type?: "layout" | "page";
  tag?: string;
  profile?: string;
};

function getProvidedSecret(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    return token || null;
  }

  const headerSecret = request.headers.get("x-cache-clear-secret")?.trim();
  if (headerSecret) return headerSecret;

  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret")?.trim();
  return querySecret || null;
}

function isAuthorized(request: Request): boolean {
  const expected = process.env.CACHE_CLEAR_SECRET?.trim();
  if (!expected) return false;
  return getProvidedSecret(request) === expected;
}

async function readInput(request: Request): Promise<ClearCacheInput> {
  const url = new URL(request.url);
  const input: ClearCacheInput = {
    all: url.searchParams.get("all") === "true" ? true : undefined,
    path: url.searchParams.get("path") ?? undefined,
    type:
      url.searchParams.get("type") === "page" || url.searchParams.get("type") === "layout"
        ? (url.searchParams.get("type") as "layout" | "page")
        : undefined,
    tag: url.searchParams.get("tag") ?? undefined,
    profile: url.searchParams.get("profile") ?? undefined,
  };

  if (request.method !== "GET") {
    try {
      const body = (await request.json()) as Partial<ClearCacheInput>;
      if (typeof body.all === "boolean") input.all = body.all;
      if (typeof body.path === "string" && body.path.trim()) input.path = body.path.trim();
      if (body.type === "layout" || body.type === "page") input.type = body.type;
      if (typeof body.tag === "string" && body.tag.trim()) input.tag = body.tag.trim();
      if (typeof body.profile === "string" && body.profile.trim()) input.profile = body.profile.trim();
    } catch {
      // No JSON body; query params are enough.
    }
  }

  return input;
}

async function handle(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const input = await readInput(request);
  const cleared: { paths: string[]; tags: string[] } = { paths: [], tags: [] };

  const wantsAll = input.all === true || (!input.path && !input.tag);
  if (wantsAll) {
    revalidatePath("/", "layout");
    cleared.paths.push("/ (layout)");
  }

  if (input.path) {
    const type = input.type === "page" ? "page" : "layout";
    revalidatePath(input.path, type);
    cleared.paths.push(`${input.path} (${type})`);
  }

  if (input.tag) {
    revalidateTag(input.tag, input.profile ?? "max");
    cleared.tags.push(input.tag);
  }

  return NextResponse.json({ ok: true, cleared });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
