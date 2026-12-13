import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_POLICY } from '@oca/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { loadPolicy } from './load.js';

const dirs: string[] = [];
async function policyFile(contents: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'credit-policy-'));
  dirs.push(dir);
  const path = join(dir, 'policy.json');
  await writeFile(path, contents);
  return path;
}
afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('loadPolicy', () => {
  it('uses defaults for a missing file', async () => {
    const path = await policyFile('{}');
    expect(await loadPolicy(`${path}.missing`)).toEqual(DEFAULT_POLICY);
  });

  it('merges a partial override', async () => {
    const path = await policyFile('{"minimumOutageHours": 8}');
    expect(await loadPolicy(path)).toEqual({ ...DEFAULT_POLICY, minimumOutageHours: 8 });
  });

  it('names the file and unknown key', async () => {
    const path = await policyFile('{"unknownKey": true}');
    await expect(loadPolicy(path)).rejects.toThrow(path);
    await expect(loadPolicy(path)).rejects.toThrow('unknownKey');
  });

  it('rejects malformed JSON with the file name', async () => {
    const path = await policyFile('{');
    await expect(loadPolicy(path)).rejects.toThrow(path);
  });

  it('names an invalid value', async () => {
    const path = await policyFile('{"minimumOutageHours": -1}');
    await expect(loadPolicy(path)).rejects.toThrow('minimumOutageHours');
  });

  it('rejects read errors other than a missing file', async () => {
    const path = await policyFile('{}');
    await expect(loadPolicy(join(path, 'child'))).rejects.toThrow('Unable to read credit policy');
  });

  it('commits the complete default policy', async () => {
    const path = fileURLToPath(new URL('../../../../config/credit-policy.json', import.meta.url));
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(DEFAULT_POLICY);
  });
});
