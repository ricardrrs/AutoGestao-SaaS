/** Compat: status do banco é gerido pela API Python/SQLite. */
export const sqliteService = {
  isReady: () => true,
  status: () => 'api' as const,
};
