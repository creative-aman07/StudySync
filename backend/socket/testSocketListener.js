
const { io } = require("socket.io-client");

const socket = io("http://localhost:5000", {
  auth: {
    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMWMwZDQ5ZDE5YTY1NWRiNjMxOTQ3MiIsImlhdCI6MTc5ODAxNDk3OSwiZXhwIjoxNzk4MTAxMzc5fQ.hBpLPDKcBGTpDLeVS-pEOXYm3So5mAKudNKBdJAciI8"
  }
});

socket.on("connect", () => {
  console.log("Listener connected:", socket.id);

  socket.emit("join-room", "6b1e8860ca454678ceca565b");
});

socket.on("connect_error", (error) => {
  console.log("Connection error:", error.message);
});

socket.on("online-users", (data) => {
  console.log("Online users:", data);
});

socket.on("user-joined", (data) => {
  console.log("User joined:", data);
});

socket.on("user-left", (data) => {
  console.log("User left:", data);
});

socket.on("room-error", (data) => {
  console.log("Room error:", data);
});

socket.on("new-message", (message) => {
  console.log("New chat message received:", message);
});

socket.on("chat-error", (error) => {
  console.log("Chat error:", error.message);
});
socket.on("timer-state", (timer) => {
  console.log("Shared timer update:", timer);
});