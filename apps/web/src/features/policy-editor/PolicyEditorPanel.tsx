import type { CreditPolicy } from '@oca/shared';

export const PolicyEditorPanel: (props: {
  policy: CreditPolicy;
  basePolicy: CreditPolicy;
  onChange: (policy: CreditPolicy) => void;
}) => null = () => null;
