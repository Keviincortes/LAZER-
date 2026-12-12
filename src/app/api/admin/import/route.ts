import { assertAdmin, audit } from "@/lib/auth";
import { getImportProgress, isImportRunning, startImport } from "@/lib/importer";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(getImportProgress(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const admin = await assertAdmin();
    if (isImportRunning()) {
      return Response.json({ started: false, message: "Ya hay una importación en curso" }, { status: 409 });
    }
    const body = (await request.json().catch(() => ({}))) as { limit?: number; downloadImages?: boolean };
    const progress = startImport({
      downloadImages: body.downloadImages !== false,
      limit: typeof body.limit === "number" && body.limit > 0 ? body.limit : undefined,
    });
    audit(admin, "import_start", "catalog", "firestore", { limit: body.limit ?? null });
    return Response.json({ started: true, progress });
  } catch (error) {
    return Response.json({ started: false, error: (error as Error).message }, { status: 401 });
  }
}
