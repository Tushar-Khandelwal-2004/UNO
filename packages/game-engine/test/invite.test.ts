import { afterEach, describe, expect, it, vi } from "vitest";
import { roomCodeSchema } from "@uno/protocol";
import { sendInvite } from "../../../apps/web/app/room/[roomCode]/invite.js";

const url = "https://playuno.xyz/room/0ABCDE";

afterEach(() => { vi.unstubAllGlobals(); });

describe("lobby invites", () => {
  it.each(["OABCDE", "oabcde", " 0abcde "])("normalizes %s before looking up a room", (input) => {
    expect(roomCodeSchema.parse(input)).toBe("0ABCDE");
  });

  it("shares a message and link and ignores cancellation", async () => {
    const share = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new DOMException("Cancelled", "AbortError"));
    const writeText = vi.fn();
    vi.stubGlobal("navigator", { share, clipboard: { writeText } });
    expect(await sendInvite(url, true)).toBeUndefined();
    expect(share).toHaveBeenCalledWith({ text: expect.stringContaining("PlayUNO"), url });
    expect(await sendInvite(url, true)).toBeUndefined();
    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies instead when the browser cannot share the invite", async () => {
    const share = vi.fn();
    const writeText = vi.fn();
    vi.stubGlobal("navigator", { share, canShare: () => false, clipboard: { writeText } });
    await sendInvite(url, true);
    expect(share).not.toHaveBeenCalled();
    expect(writeText).toHaveBeenCalledWith(url);
  });

  it("copies the link when sharing is unavailable", async () => {
    const writeText = vi.fn();
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await sendInvite(url, true)).toBe("Invite link copied.");
    expect(writeText).toHaveBeenCalledWith(url);
  });
});
