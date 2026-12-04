import { DerivSession } from "@/lib/deriv";

export interface RegisteredDerivApp {
  appId: string;
  name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getApiError(value: unknown): Error | null {
  if (!isRecord(value) || !isRecord(value.error)) return null;
  const message = value.error.message;
  return new Error(
    typeof message === "string" && message.trim()
      ? message
      : "Deriv rejected the registered-app request.",
  );
}

function parseRegisteredApps(value: unknown): RegisteredDerivApp[] {
  if (!Array.isArray(value)) {
    throw new Error("Deriv returned an invalid registered-app list.");
  }

  return value.map((entry) => {
    if (!isRecord(entry)) {
      throw new Error("Deriv returned an invalid registered-app entry.");
    }
    const rawAppId = entry.app_id;
    const appId =
      typeof rawAppId === "number" && Number.isSafeInteger(rawAppId)
        ? String(rawAppId)
        : typeof rawAppId === "string"
          ? rawAppId.trim()
          : "";
    if (!appId || typeof entry.name !== "string") {
      throw new Error("Deriv returned an incomplete registered-app entry.");
    }
    return { appId, name: entry.name };
  });
}

export function fetchRegisteredApps(
  session: DerivSession,
): Promise<RegisteredDerivApp[]> {
  return new Promise((resolve, reject) => {
    const socketUrl = `wss://ws.derivws.com/websockets/v3?app_id=${encodeURIComponent(session.appId)}`;
    let socket: WebSocket;
    try {
      socket = new WebSocket(socketUrl);
    } catch (error) {
      reject(
        error instanceof Error
          ? error
          : new Error("Could not connect to Deriv."),
      );
      return;
    }

    let settled = false;
    let authorized = false;
    const timeout = setTimeout(() => {
      finishWithError(new Error("Timed out while loading registered apps."));
    }, 15_000);

    const finishWithError = (error: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      socket.close();
      reject(error);
    };

    socket.onopen = () => {
      try {
        socket.send(JSON.stringify({ authorize: session.token, req_id: 1 }));
      } catch {
        finishWithError(new Error("Could not send the Deriv authorization request."));
      }
    };

    socket.onmessage = (event) => {
      if (settled) return;
      let payload: unknown;
      try {
        payload = JSON.parse(String(event.data));
      } catch {
        finishWithError(new Error("Deriv returned an invalid response."));
        return;
      }

      const apiError = getApiError(payload);
      if (apiError) {
        finishWithError(apiError);
        return;
      }
      if (!isRecord(payload)) {
        finishWithError(new Error("Deriv returned an invalid response."));
        return;
      }

      if (payload.msg_type === "authorize" && isRecord(payload.authorize)) {
        if (authorized) {
          finishWithError(new Error("Deriv returned an unexpected response."));
          return;
        }
        authorized = true;
        try {
          socket.send(JSON.stringify({ app_list: 1, req_id: 2 }));
        } catch {
          finishWithError(new Error("Could not request the registered app list."));
        }
        return;
      }

      if (payload.msg_type === "app_list" && authorized) {
        try {
          const apps = parseRegisteredApps(payload.app_list);
          settled = true;
          clearTimeout(timeout);
          socket.close();
          resolve(apps);
        } catch (error) {
          finishWithError(
            error instanceof Error
              ? error
              : new Error("Could not read Deriv registered apps."),
          );
        }
        return;
      }

      finishWithError(new Error("Deriv returned an unexpected response."));
    };

    socket.onerror = () => {
      finishWithError(new Error("Unable to reach Deriv to load registered apps."));
    };

    socket.onclose = () => {
      if (!settled) {
        finishWithError(
          new Error("Deriv closed the connection before returning registered apps."),
        );
      }
    };
  });
}
