import { characterSchema, type Character } from "@uno/protocol";

const storageKey = "uno-character";

export function readCharacter(): Character | undefined {
  try {
    const stored = window.localStorage.getItem(storageKey);
    return stored ? characterSchema.safeParse(JSON.parse(stored)).data : undefined;
  } catch {
    return undefined;
  }
}

export function rememberCharacter(character: Character) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(character));
  } catch {
    // Room updates still work when browser storage is unavailable.
  }
}
