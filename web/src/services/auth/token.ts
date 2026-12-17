type AccessTokenProvider = () => Promise<string | undefined>;

let provider: AccessTokenProvider | null = null;

export function setAccessTokenProvider(next: AccessTokenProvider | null): void {
  provider = next;
}

export async function getAccessToken(): Promise<string | null> {
  if (!provider) return null;
  try {
    return (await provider()) ?? null;
  } catch {
    return null;
  }
}
