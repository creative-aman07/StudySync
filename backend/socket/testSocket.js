
const { io } = require("socket.io-client");

const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMWMwZDQ5ZDE5YTY1NWRiNjMxOTQ3MiIsImlhdCI6MTc5ODAxNDk3OSwiZXhwIjoxNzk4MTAxMzc5fQ.hBpLPDKcBGTpDLeVS-pEOXYm3So5mAKudNKBdJAciI8";
const roomId = "6b1e8860ca454678ceca565b";

const socket = io("http://localhost:5000", {
  auth: { token },
});

let joined = false;
let started = false;
let paused = false;
let reset = false;

socket.on("connect", () => {
  console.log("Connected:", socket.id);
  socket.emit("join-room", roomId);
});

socket.on("online-users", () => {
  if (!joined) {
    joined = true;
    socket.emit("get-timer", roomId);
  }
});

socket.on("timer-state", (timer) => {
  console.log("Timer state:", timer);

  if (timer.status === "idle" && !started) {
    started = true;

    console.log("Starting Pomodoro...");
    socket.emit("start-timer", {
      roomId,
      durationSeconds: 1500,
    });
  } 
  else if (timer.status === "running" && !paused) {
    paused = true;

    console.log("Pausing Pomodoro...");
    socket.emit("pause-timer", roomId);
  } 
  else if (timer.status === "paused" && !reset) {
    reset = true;

    console.log("Resetting Pomodoro...");
    socket.emit("reset-timer", {
      roomId,
      durationSeconds: 1500,
    });
  } 
  else if (timer.status === "idle" && reset) {
    console.log("Pomodoro test completed successfully!");

    socket.disconnect();
  }
});

socket.on("timer-error", (error) => {
  console.log("Timer error:", error.message);
});

socket.on("connect_error", (error) => {
  console.log("Connection error:", error.message);
});
