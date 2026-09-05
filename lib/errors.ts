export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public headers?: HeadersInit) {
    super(message);
  }
}
