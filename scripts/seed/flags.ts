import { parseArgs } from 'node:util';

export function parseSeedFlags(args: string[]) {
  const { values } = parseArgs({
    args,
    options: {
      resolve: { type: 'boolean', default: false },
      'check-notes': { type: 'boolean', default: false },
      'reset-notes': { type: 'boolean', default: false },
    },
  });
  if (values['reset-notes'] && (values.resolve || values['check-notes'])) {
    throw new Error('--reset-notes cannot be combined with --resolve or --check-notes');
  }
  return values;
}
