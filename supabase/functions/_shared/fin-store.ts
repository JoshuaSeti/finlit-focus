// Shared helpers for the Gemini File Search store that holds everything Fin can read:
// the FinLit lessons (kind "lesson") and admin-uploaded reference documents (kind "reference").
// The store lives on Google's side; the code below creates it on demand, so nothing is set up by hand.

export const GEN = "https://generativelanguage.googleapis.com";
export const STORE_DISPLAY_NAME = "finlit-guides";

const H = (apiKey: string, extra: Record<string, string> = {}) => ({ "x-goog-api-key": apiKey, ...extra });

export type StoreDoc = { name: string; displayName?: string; customMetadata?: { key: string; stringValue?: string }[] };
export type Meta = { key: string; stringValue: string }[];

export const metaOf = (d: StoreDoc, key: string) => d.customMetadata?.find((m) => m.key === key)?.stringValue;

/** Find the store by its display name. Returns e.g. "fileSearchStores/finlit-guides-abc123" or null. */
export async function findStore(apiKey: string): Promise<string | null> {
  let pageToken = "";
  do {
    const res = await fetch(`${GEN}/v1beta/fileSearchStores?pageSize=20${pageToken ? `&pageToken=${pageToken}` : ""}`, { headers: H(apiKey) });
    if (!res.ok) throw new Error(`Could not list File Search stores (${res.status}): ${await res.text()}`);
    const body = await res.json();
    const hit = (body.fileSearchStores ?? []).find((s: { displayName?: string }) => s.displayName === STORE_DISPLAY_NAME);
    if (hit) return hit.name as string;
    pageToken = body.nextPageToken ?? "";
  } while (pageToken);
  return null;
}

/** Find the store, or create it the first time. */
export async function ensureStore(apiKey: string): Promise<string> {
  const existing = await findStore(apiKey);
  if (existing) return existing;
  const res = await fetch(`${GEN}/v1beta/fileSearchStores`, {
    method: "POST",
    headers: H(apiKey, { "Content-Type": "application/json" }),
    body: JSON.stringify({ displayName: STORE_DISPLAY_NAME }),
  });
  if (!res.ok) throw new Error(`Could not create File Search store (${res.status}): ${await res.text()}`);
  return (await res.json()).name as string;
}

export async function listStoreDocs(store: string, apiKey: string): Promise<StoreDoc[]> {
  const docs: StoreDoc[] = [];
  let pageToken = "";
  do {
    const res = await fetch(`${GEN}/v1beta/${store}/documents?pageSize=20${pageToken ? `&pageToken=${pageToken}` : ""}`, { headers: H(apiKey) });
    if (!res.ok) { console.warn("Could not list store documents:", res.status); break; }
    const body = await res.json();
    docs.push(...(body.documents ?? []));
    pageToken = body.nextPageToken ?? "";
  } while (pageToken);
  return docs;
}

export async function deleteDocs(docs: StoreDoc[], apiKey: string) {
  for (const d of docs) {
    const res = await fetch(`${GEN}/v1beta/${d.name}?force=true`, { method: "DELETE", headers: H(apiKey) });
    if (!res.ok) console.warn("Could not delete document", d.name, res.status);
  }
}

const enc = new TextEncoder();
const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};

/** Upload bytes to the (temporary, 48h) Files API. Binary-safe, so PDFs and Word files survive intact. */
export async function uploadFile(apiKey: string, displayName: string, mimeType: string, bytes: Uint8Array): Promise<{ fileName?: string; error?: string }> {
  const boundary = "----FinLitSyncBoundary7MA4YWxkTrZu0gW";
  const metadata = JSON.stringify({ file: { display_name: displayName, mime_type: mimeType } });
  const body = concat(
    enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`),
    enc.encode(`--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`),
    bytes,
    enc.encode(`\r\n--${boundary}--\r\n`),
  );
  const res = await fetch(`${GEN}/upload/v1beta/files`, {
    method: "POST",
    headers: H(apiKey, { "X-Goog-Upload-Protocol": "multipart", "Content-Type": `multipart/related; boundary=${boundary}` }),
    body,
  });
  const json = await res.json().catch(() => ({}));
  const fileName: string | undefined = json.file?.name;
  if (!res.ok || !fileName) return { error: json.error?.message ?? `Upload failed (${res.status})` };
  return { fileName };
}

/** Copy an uploaded file into the File Search store (what Fin actually searches; it persists). */
export async function importIntoStore(apiKey: string, store: string, fileName: string, metadata: Meta): Promise<{ operation?: string; error?: string }> {
  const res = await fetch(`${GEN}/v1beta/${store}:importFile`, {
    method: "POST",
    headers: H(apiKey, { "Content-Type": "application/json" }),
    body: JSON.stringify({ fileName, customMetadata: metadata }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { error: json.error?.message ?? `Import failed (${res.status})` };
  return { operation: json.name };
}
