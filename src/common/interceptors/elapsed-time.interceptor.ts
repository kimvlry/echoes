import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RENDER_METADATA } from "@nestjs/common/constants";
import { GqlExecutionContext } from "@nestjs/graphql";
import type { Observable } from "rxjs";
import { map, finalize } from "rxjs/operators";
import type { Response } from "express";
import type { GqlContext } from "../../graphql/graphql.module";

@Injectable()
export class ElapsedTimeInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ElapsedTimeInterceptor.name);

  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startedAt = Date.now();

    const ctxType = context.getType<string>();
    const isHttp = ctxType === "http";
    const isGraphql = ctxType === "graphql";

    const isRender =
      isHttp && !!this.reflector.get(RENDER_METADATA, context.getHandler());

    const getRes = (): Response | undefined => {
      if (isHttp) {
        return context.switchToHttp().getResponse<Response>();
      }
      if (isGraphql) {
        const gqlCtx = GqlExecutionContext.create(context).getContext<GqlContext>();
        return gqlCtx?.res;
      }
      return undefined;
    };

    const setElapsedHeader = (elapsedMs: number) => {
      const res = getRes();
      if (!res || res.headersSent) return;
      res.setHeader("X-Elapsed-Time", `${elapsedMs}ms`);
    };

    return next.handle().pipe(
      map((data) => {
        const elapsedMs = Date.now() - startedAt;
        setElapsedHeader(elapsedMs);

        if (!isRender) return data;

        // For @Render() handlers we pass the value into the template model.
        if (data && typeof data === "object" && !Array.isArray(data)) {
          return { ...(data as Record<string, unknown>), serverElapsedMs: elapsedMs };
        }
        return { data, serverElapsedMs: elapsedMs };
      }),
      finalize(() => {
        const elapsedMs = Date.now() - startedAt;
        setElapsedHeader(elapsedMs);

        const label = isGraphql ? "graphql" : isHttp ? "http" : ctxType;
        const method = isHttp ? context.switchToHttp().getRequest()?.method : "";
        const url = isHttp ? context.switchToHttp().getRequest()?.url : "";
        this.logger.log(`${label} ${method} ${url} ${elapsedMs}ms`);
      }),
    );
  }
}

