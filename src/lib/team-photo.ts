import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_FILE_RE = /^[A-Za-z0-9._-]{1,120}$/;

export function extractTeamPhotoPath(value?: string | null): string | null {
  if (!value) return null;
  const s = value.trim();
  if (s.startsWith("team-photo:")) {
    const p = s.slice("team-photo:".length).trim();
    return SAFE_FILE_RE.test(p) && !p.includes("..") ? p : null;
  }
  const match = /\/storage\/v1\/object\/sign\/team-photos\/([^/?#]+)/.exec(s);
  if (match?.[1]) {
    try {
      const decoded = decodeURIComponent(match[1]);
      return SAFE_FILE_RE.test(decoded) && !decoded.includes("..") ? decoded : null;
    } catch {
      return null;
    }
  }
  return null;
}

export function teamPhotoProxyUrl(memberId: string, value?: string | null): string | null {
  if (!value) return null;
  const path = extractTeamPhotoPath(value);
  if (!path) return value;
  if (!UUID_RE.test(memberId)) return null;
  const base = import.meta.env["VITE_SUPABASE_URL"];
  if (!base) return null;
  return `${base}/functions/v1/team-photo?member=${encodeURIComponent(memberId)}&path=${encodeURIComponent(path)}`;
}

export function useTeamPhotoUrl(memberId: string | undefined, value?: string | null, isActive = true): string | null {
  const path = extractTeamPhotoPath(value);
  const directUrl = !value
    ? null
    : !path
      ? value
      : isActive && memberId && UUID_RE.test(memberId)
        ? teamPhotoProxyUrl(memberId, value)
        : null;

  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!path || directUrl) {
      setBlobUrl(null);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;

    supabase.storage
      .from("team-photos")
      .download(path)
      .then(({ data, error }) => {
        if (!active || error || !data || !data.type.startsWith("image/")) {
          if (active) setBlobUrl(null);
          return;
        }
        objectUrl = URL.createObjectURL(data);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setBlobUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, directUrl]);

  return directUrl ?? blobUrl;
}