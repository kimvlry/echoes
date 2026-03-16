import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import type { Request, Response } from "express";
import type { Observable } from "rxjs";
import { EMPTY, of } from "rxjs";
import { mergeMap } from "rxjs/operators";
import { createHash } from "crypto";

@Injectable()
export class EtagInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType<string>() !== "http") {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();

    if (req.method !== "GET" && req.method !== "HEAD") {
      return next.handle();
    }

    return next.handle().pipe(
      mergeMap((data) => {
        if (res.headersSent) return of(data);

        const body =
          typeof data === "string"
            ? data
            : data === undefined
              ? ""
              : JSON.stringify(data);

        const hash = createHash("sha1").update(body).digest("base64url");
        const etag = `"${hash}"`;
        res.setHeader("ETag", etag);

        const ifNoneMatch = req.headers["if-none-match"];
        if (typeof ifNoneMatch === "string" && ifNoneMatch === etag) {
          res.status(304).end();
          return EMPTY;
        }

        return of(data);
      }),
    );
  }
}

