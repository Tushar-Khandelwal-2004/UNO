export async function sendInvite(url: string, share: boolean): Promise<string | undefined> {
  const invite = { text: "Join my PlayUNO game!", url };
  if (share && navigator.share && (!navigator.canShare || navigator.canShare(invite))) {
    try {
      await navigator.share(invite);
      return;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      if (!(error instanceof Error) || !["NotAllowedError", "NotSupportedError"].includes(error.name)) {
        return "Could not share the invite.";
      }
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "Invite link copied.";
  } catch {
    return "Could not copy the link. Share the room code instead.";
  }
}
