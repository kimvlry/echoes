import type { Request, Response } from "express";

export type PageQuery = {
  page: number;
  pageSize: number;
};

export function clampInt(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.trunc(value)));
}

export function setPaginationLinks(
  req: Request,
  res: Response,
  query: PageQuery,
  totalItems: number,
) {
  const { page, pageSize } = query;
  const lastPage = Math.max(1, Math.ceil(totalItems / pageSize));

  const base = new URL(
    req.originalUrl || req.url || "/",
    `${req.protocol}://${req.get("host")}`,
  );

  const links: string[] = [];
  if (page > 1) {
    base.searchParams.set("page", String(page - 1));
    base.searchParams.set("pageSize", String(pageSize));
    links.push(`<${base.toString()}>; rel="prev"`);
  }
  if (page < lastPage) {
    base.searchParams.set("page", String(page + 1));
    base.searchParams.set("pageSize", String(pageSize));
    links.push(`<${base.toString()}>; rel="next"`);
  }

  if (links.length) {
    res.setHeader("Link", links.join(", "));
  }
}
