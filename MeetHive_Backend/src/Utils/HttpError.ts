/**
 * @module src/Utils/httpError.ts
 * @description Custom application error with an HTTP status code.
 */

class HttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);

    if (!Number.isInteger(status) || status < 400 || status > 599) {
      throw new RangeError(
        "HTTP error status must be an integer between 400 and 599."
      );
    }

    this.name = "HttpError";
    this.status = status;

    Object.setPrototypeOf(this, new.target.prototype);

    Error.captureStackTrace?.(this, HttpError);
  }
}

export default HttpError;
