import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { Prisma } from "@prisma/client";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    // Some flows (e.g., conditional GET with 304 via ETag) may end the response early.
    // In that case we must not attempt to write headers/body again.
    if (res.headersSent || res.writableEnded) {
      return;
    }

    const { status, body } = this.toHttp(exception);
    res.status(status).json({
      ...body,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }

  private toHttp(exception: unknown): {
    status: number;
    body: { error: string; message: string | string[] };
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();

      const fallbackError = HttpStatus[status] ?? "Error";
      const fallbackMessage = exception.message || fallbackError;

      let error = fallbackError;
      let message: string | string[] = fallbackMessage;

      if (typeof response === "string") {
        message = response;
      } else if (isRecord(response)) {
        const respError = response["error"];
        if (typeof respError === "string") {
          error = respError;
        } else {
          error = exception.name || fallbackError;
        }

        const respMessage = response["message"];
        if (typeof respMessage === "string") {
          message = respMessage;
        } else if (isStringArray(respMessage)) {
          message = respMessage;
        }
      } else {
        error = exception.name || fallbackError;
      }

      return { status, body: { error, message } };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === "P2011") {
        const constraint = Array.isArray((exception.meta as any)?.constraint)
          ? String(((exception.meta as any).constraint as unknown[]).join(","))
          : "";
        if (constraint.toLowerCase().includes("password")) {
          return {
            status: HttpStatus.SERVICE_UNAVAILABLE,
            body: {
              error: "Service Unavailable",
              message:
                "Database migration required (users.password still NOT NULL). Apply latest Prisma migrations.",
            },
          };
        }
        return {
          status: HttpStatus.BAD_REQUEST,
          body: { error: "Bad Request", message: "Null constraint violation" },
        };
      }
      if (exception.code === "P2002") {
        return {
          status: HttpStatus.CONFLICT,
          body: { error: "Conflict", message: "Unique constraint failed" },
        };
      }
      if (exception.code === "P2025") {
        return {
          status: HttpStatus.NOT_FOUND,
          body: { error: "Not Found", message: "Record not found" },
        };
      }
      return {
        status: HttpStatus.BAD_REQUEST,
        body: { error: "Bad Request", message: "Database query error" },
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { error: "Internal Server Error", message: "Unexpected error" },
    };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === "string")
  );
}
