import { io } from "socket.io-client";
import { useAuthStore } from "@/stores/authStore";

const options = {
  autoConnect: false,
  // Called on every (re)connect attempt, so it always sends the current token.
  auth: (cb: (data: object) => void) =>
    cb({ token: useAuthStore.getState().accessToken }),
};

// Unset = same origin; Vite proxies /socket.io to Flask.
const url = import.meta.env.VITE_SOCKET_URL as string | undefined;
export const socket = url ? io(url, options) : io(options);

export const connectSocket = () => {
  if (!socket.connected && !socket.active) socket.connect();
};

// The server refuses expired tokens and socket.io won't retry a refused
// connection on its own, so refresh once and reconnect.
let retriedAuth = false;
socket.on("connect", () => {
  retriedAuth = false;
});
socket.on("connect_error", async (err) => {
  if (err.message !== "unauthorized" || retriedAuth) return;
  retriedAuth = true;
  const token = await useAuthStore.getState().refresh();
  if (token) socket.connect();
});

useAuthStore.subscribe((state, prev) => {
  if (prev.status === "authenticated" && state.status !== "authenticated") {
    socket.disconnect();
  }
});