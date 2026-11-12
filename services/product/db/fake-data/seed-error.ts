const codeOf = (value: unknown): string | undefined => {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const { code } = value as { code?: unknown };
  return typeof code === 'string' ? code : undefined;
};

const databaseCodeOf = (error: unknown): string | undefined => {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }
  const { original, parent } = error as {
    original?: unknown;
    parent?: unknown;
  };
  return codeOf(original) ?? codeOf(parent) ?? codeOf(error);
};

export class SeedFailure extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SeedFailure';
  }

  static from(error: unknown): SeedFailure {
    const name = error instanceof Error ? error.name : 'UnknownError';
    const code = databaseCodeOf(error);
    return new SeedFailure(
      code ? `Seed failed: ${name} (code ${code})` : `Seed failed: ${name}`,
    );
  }
}
