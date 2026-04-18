import {
  AnyAction,
  createAction,
  Dispatch,
  Middleware,
  MiddlewareAPI,
  PayloadAction
} from "@reduxjs/toolkit";
import { openbooksApi } from "./api";
import { deleteHistoryItem } from "./historySlice";
import {
  ConnectionResponse,
  DownloadResponse,
  MessageType,
  Notification,
  NotificationType,
  Response,
  SearchResponse
} from "./messages";
import { addNotification } from "./notificationSlice";
import {
  removeInFlightDownload,
  sendMessage,
  setConnectionState,
  setSearchResults,
  setUsername
} from "./stateSlice";
import { AppDispatch, RootState } from "./store";
import { displayNotification, downloadFile } from "./util";

// Web socket redux middleware.
// Listens to socket and dispatches handlers.
// Handles send_message actions by sending to socket.
export const connectWebSocket = createAction<string>("socket/connect");

// Web socket redux middleware.
// Listens to socket and dispatches handlers.
// Handles send_message actions by sending to socket.
export const websocketConn: Middleware =
  ({ dispatch, getState }: MiddlewareAPI<AppDispatch, RootState>) => {
    let socket: WebSocket | null = null;

    return (next: Dispatch<AnyAction>) => (action: PayloadAction<any>) => {
      if (connectWebSocket.match(action)) {
        if (socket) {
          socket.close();
        }

        const wsUrl = action.payload;
        socket = new WebSocket(wsUrl);

        socket.onopen = () => onOpen(dispatch);
        socket.onclose = () => onClose(dispatch);
        socket.onmessage = (message) => route(dispatch, message);
        socket.onerror = () => {
          // Only show connection errors if we're actually logged in
          if (getState().auth.isAuthenticated) {
            displayNotification({
              appearance: NotificationType.DANGER,
              title: "Unable to connect to server.",
              timestamp: new Date().getTime()
            });
          }
        };
      }

      // Send Message action? Send data to the socket.
      if (sendMessage.match(action)) {
        if (socket && socket.readyState === socket.OPEN) {
          socket.send(action.payload.message);
        } else if (getState().auth.isAuthenticated) {
          displayNotification({
            appearance: NotificationType.WARNING,
            title: "Server connection lost. Retrying...",
            timestamp: new Date().getTime()
          });
          // Auto-reconnect if authenticated
          // dispatch(connectWebSocket(getWebsocketURL().href));
        }
      }

      return next(action);
    };
  };

const onOpen = (dispatch: AppDispatch): void => {
  console.log("WebSocket connected.");
  dispatch(setConnectionState(true));
  dispatch(sendMessage({ type: MessageType.CONNECT, payload: {} }));
};

const onClose = (dispatch: AppDispatch): void => {
  console.log("WebSocket closed.");
  dispatch(setConnectionState(false));
};

const route = (dispatch: AppDispatch, msg: MessageEvent<any>): void => {
  const response = JSON.parse(msg.data) as Response;
  const timestamp = new Date().getTime();
  const notification: Notification = {
    ...response,
    timestamp
  };

  let shouldShowToast = true;

  switch (response.type) {
    case MessageType.CONNECT:
      dispatch(setUsername((response as ConnectionResponse).name));
      break;
    case MessageType.SEARCH:
      dispatch(setSearchResults(response as SearchResponse));
      break;
    case MessageType.DOWNLOAD:
      downloadFile((response as DownloadResponse)?.downloadPath);
      dispatch(openbooksApi.util.invalidateTags(["books"]));
      dispatch(removeInFlightDownload());
      break;
    case MessageType.RATELIMIT:
      dispatch(deleteHistoryItem());
      break;
    case MessageType.CONSOLE_DATA:
      dispatch({ type: "state/add_console_log", payload: response });
      shouldShowToast = false;
      break;
  }

  if (shouldShowToast && response.title) {
    dispatch(addNotification(notification));
    displayNotification(notification);
  }
};
