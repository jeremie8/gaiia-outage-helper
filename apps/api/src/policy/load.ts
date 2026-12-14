import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { creditPolicyOverrideSchema, mergePolicy, type CreditPolicy } from '@oca/shared';

export const DEFAULT_POLICY_PATH = fileURLToPath(
  new URL('../../../../config/credit-policy.json', import.meta.url),
);

export async function loadPolicy(path = DEFAULT_POLICY_PATH): Promise<CreditPolicy> {
  let contents: string;
  try {
    contents = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return mergePolicy({});
    }
    throw new Error(`Unable to read credit policy ${path}: ${String(error)}`, { cause: error });
  }

  try {
    return mergePolicy(creditPolicyOverrideSchema.parse(JSON.parse(contents)));
  } catch (error) {
    const detail = error instanceof z.ZodError ? z.prettifyError(error) : String(error);
    throw new Error(`Invalid credit policy ${path}: ${detail}`, { cause: error });
  }
}
