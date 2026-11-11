import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Response, Request } from "express";
import { randomUUID } from "node:crypto";
import type { ApiError } from "@orbit/contracts";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const correlationId =
      (request.headers["x-correlation-id"] as string) || randomUUID();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_SERVER_ERROR";
    let message = "An unexpected error occurred";
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === "string") {
        message = res;
        code = HttpStatus[status] ?? "HTTP_ERROR";
      } else if (typeof res === "object" && res !== null) {
        const resObj = res as Record<string, unknown>;
        message = (resObj.message as string) || message;
        code = (resObj.code as string) || HttpStatus[status] || "HTTP_ERROR";
        details = resObj.details || (resObj.error ? resObj.error : undefined);
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      code = exception.name || "ERROR";
    }

    const errorResponse: ApiError = {
      code,
      message,
      details,
      correlationId,
    };

    response.status(status).json(errorResponse);
  }
}

