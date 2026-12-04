// @ts-expect-error bun test runtime module
import { describe, expect, it } from "bun:test";
import { extractTeamPhotoPath, teamPhotoProxyUrl } from "./team-photo";

describe("team-photo reference handling", () => {
  it("extracts paths from opaque team-photo references and legacy signed URLs", () => {
    expect(extractTeamPhotoPath("team-photo:feae1fec-4de7-45d7-8d78-272bddca6f1b.jpeg")).toBe(
      "feae1fec-4de7-45d7-8d78-272bddca6f1b.jpeg",
    );
    expect(
      extractTeamPhotoPath(
        "https://example.supabase.co/storage/v1/object/sign/team-photos/69c7d3e3-55a8-45d3-8347-38e2a238e91d.jpeg?token=abc",
      ),
    ).toBe("69c7d3e3-55a8-45d3-8347-38e2a238e91d.jpeg");
  });

  it("rejects traversal and non-team-photo URLs", () => {
    expect(extractTeamPhotoPath("team-photo:../secret.jpg")).toBeNull();
    expect(extractTeamPhotoPath("team-photo:dir/nested.jpg")).toBeNull();
    expect(extractTeamPhotoPath("https://cdn.example.com/photo.jpg")).toBeNull();
  });

  it("leaves external image links untouched while routing private team photos through team-photo", () => {
    expect(teamPhotoProxyUrl("14e6403d-7c0c-4de7-a75b-155fbf548165", "https://cdn.example.com/a.jpg")).toBe(
      "https://cdn.example.com/a.jpg",
    );
    expect(teamPhotoProxyUrl("not-a-uuid", "team-photo:test.jpg")).toBeNull();
  });
});