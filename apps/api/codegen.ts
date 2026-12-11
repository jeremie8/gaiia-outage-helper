import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: '../../docs/schema.graphql',
  documents: 'src/gaiia/operations/**/*.graphql',
  generates: {
    'src/gaiia/generated/graphql.ts': {
      plugins: ['typescript-operations', 'typed-document-node'],
      config: {
        useTypeImports: true,
        defaultScalarType: 'unknown',
        scalars: {
          BigInt: 'string',
          Date: 'string',
          DateTime: 'string',
          GlobalID: 'string',
          JSON: 'unknown',
          JSONObject: 'Record<string, unknown>',
          UUID: 'string',
          WorkforceCalendarDate: 'string',
        },
      },
    },
  },
};

export default config;
