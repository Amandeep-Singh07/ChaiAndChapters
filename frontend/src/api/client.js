export class ApiError extends Error {
  constructor(message, { status = 0, isTimeout = false, isAborted = false } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isTimeout = isTimeout;
    this.isAborted = isAborted;
  }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const FRIENDLY_SERVER_ERROR =
  "Something went wrong on our end. Please try again in a moment.";
const FRIENDLY_NETWORK_ERROR =
  "Unable to reach the server. Please check your connection and try again.";
const FRIENDLY_TIMEOUT_ERROR =
  "The server took too long to respond. It may still be waking up — please try again.";
const FRIENDLY_RATE_LIMIT_ERROR =
  "You are making requests a bit too quickly. Please wait a moment and try again.";

function extractFriendlyMessage(status, data) {
  if (status === 429) {
    return FRIENDLY_RATE_LIMIT_ERROR;
  }
  if (status >= 500) {
    return FRIENDLY_SERVER_ERROR;
  }
  if (status === 401) {
    if (
      data &&
      typeof data.message === "string" &&
      data.message.length > 0 &&
      data.message.length <= 140
    ) {
      return data.message;
    }
    return "Your session has expired. Please log in again.";
  }
  if (data && typeof data === "object") {
    const candidate = data.message || data.error;
    if (
      typeof candidate === "string" &&
      candidate.trim().length > 0 &&
      candidate.trim().length <= 160 &&
      !candidate.includes("Traceback") &&
      !candidate.includes("Exception")
    ) {
      return candidate.trim();
    }
  }
  return "Request could not be completed. Please check your input and try again.";
}

export async function apiFetch(
  path,
  {
    method = "GET",
    body,
    headers = {},
    timeoutMs = 15000,
    signal: externalSignal,
    skipAuthRedirect = false,
  } = {}
) {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timeoutId =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  const requestHeaders = { ...headers };
  let requestBody = body;

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  try {
    const response = await fetch(path, {
      method,
      headers: requestHeaders,
      body: requestBody,
      credentials: "include",
      signal: controller.signal,
    });

    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    }

    if (response.status === 401 && !skipAuthRedirect && unauthorizedHandler) {
      unauthorizedHandler();
    }

    if (!response.ok) {
      throw new ApiError(extractFriendlyMessage(response.status, data), {
        status: response.status,
      });
    }

    if (data && typeof data === "object" && data.success === false) {
      throw new ApiError(extractFriendlyMessage(response.status, data), {
        status: response.status,
      });
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err && err.name === "AbortError") {
      if (timedOut) {
        throw new ApiError(FRIENDLY_TIMEOUT_ERROR, { isTimeout: true });
      }
      throw new ApiError("Request cancelled.", { isAborted: true });
    }
    throw new ApiError(FRIENDLY_NETWORK_ERROR);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
