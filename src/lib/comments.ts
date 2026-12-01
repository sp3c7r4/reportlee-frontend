import type { Comment } from "../data/reports.ts";
import { api, type ApiResult } from "./api.ts";

/**
 * Discussion on one Report: `GET` and `POST /reports/:id/comments`.
 *
 * The server decides who may read and write a thread and stores the body as typed. A comment
 * is shown only after the server answered, so a refused post leaves the text in the box.
 */

/** One row as the server sends it, with the author named from the roster. */
export type CommentDto = {
  id: string;
  reportId: string;
  authorMembershipId: string;
  authorName: string;
  body: string;
  createdAt: string;
};

const toComment = (dto: CommentDto): Comment => ({
  id: dto.id,
  reportId: dto.reportId,
  authorMembershipId: dto.authorMembershipId,
  body: dto.body,
  at: dto.createdAt,
  kind: "comment",
});

export const createCommentsApi = (client: typeof api) => ({
  list: async (
    reportId: string,
  ): Promise<
    ApiResult<{ comments: Comment[]; names: Record<string, string> }>
  > => {
    const result = await client.get<CommentDto[] | null>(
      `/reports/${reportId}/comments`,
    );
    if (!result.ok) return result;
    const rows = result.data ?? [];
    return {
      ok: true,
      data: {
        comments: rows.map(toComment),
        names: Object.fromEntries(
          rows.map((row) => [row.authorMembershipId, row.authorName]),
        ),
      },
    };
  },

  post: async (
    reportId: string,
    body: string,
  ): Promise<ApiResult<{ comment: Comment; name: string }>> => {
    const result = await client.post<CommentDto>(
      `/reports/${reportId}/comments`,
      { body },
    );
    if (!result.ok) return result;
    return {
      ok: true,
      data: { comment: toComment(result.data), name: result.data.authorName },
    };
  },
});

export const commentsApi = createCommentsApi(api);
