export const MAX_PAGE_SIZE = {
  default: 250,
  billingSubscriptions: 100,
} as const;

export interface Connection<TNode> {
  nodes: TNode[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}

export interface PaginateOptions {
  maxPageSize: number;
  pageSize?: number;
}

export async function paginate<TNode>(
  fetchPage: (page: { first: number; after: string | null }) => Promise<Connection<TNode>>,
  { maxPageSize, pageSize = maxPageSize }: PaginateOptions,
): Promise<TNode[]> {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > maxPageSize) {
    throw new RangeError(`pageSize must be an integer between 1 and ${maxPageSize}`);
  }
  const nodes: TNode[] = [];
  let after: string | null = null;
  for (;;) {
    const page = await fetchPage({ first: pageSize, after });
    nodes.push(...page.nodes);
    if (!page.pageInfo.hasNextPage) return nodes;
    if (!page.pageInfo.endCursor || page.pageInfo.endCursor === after) {
      throw new Error('gaiia reported another page without a new endCursor');
    }
    after = page.pageInfo.endCursor;
  }
}
