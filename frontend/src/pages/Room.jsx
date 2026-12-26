
import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function Room() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  const [room, setRoom] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState("");

  const [timer, setTimer] = useState({
    status: "idle",
    durationSeconds: 1500,
    remainingSeconds: 1500,
    endsAt: null,
  });

  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");

  // Load room details
  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const response = await api.get(`/rooms/${roomId}`);
        setRoom(response.data.room || response.data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load room."
        );
      }
    };

    fetchRoom();
  }, [roomId]);

  // Refresh timer every second
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Connect to Socket.IO
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    const socket = io("http://localhost:5000", {
      auth: { token },
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      setError("");
      socket.emit("join-room", roomId);
    });

    socket.on("connect_error", (err) => {
      setConnected(false);
      setError(err.message || "Socket connection failed.");
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("online-users", (data) => {
      const users = Array.isArray(data)
        ? data
        : data?.users || [];

      setOnlineUsers(users);

      socket.emit("get-messages", roomId);
      socket.emit("get-notes", roomId);
      socket.emit("get-timer", roomId);
    });

    socket.on("user-joined", (data) => {
      console.log("User joined:", data);
    });

    socket.on("user-left", (data) => {
      console.log("User left:", data);
    });

    socket.on("chat-history", (data) => {
      const history = Array.isArray(data)
        ? data
        : data?.messages || [];

      setMessages(history);
    });

    socket.on("new-message", (newMessage) => {
      setMessages((previous) => {
        if (
          previous.some((item) => item._id === newMessage._id)
        ) {
          return previous;
        }

        return [...previous, newMessage];
      });
    });

    // Notes
    socket.on("room-notes", (data) => {
      setNotes(
        typeof data === "string" ? data : data?.notes || ""
      );
    });

    socket.on("notes-updated", (data) => {
      setNotes(
        typeof data === "string" ? data : data?.notes || ""
      );
    });

    // Timer
    socket.on("timer-state", (data) => {
      setTimer(data);
    });

    // Error events
    socket.on("room-error", (data) => {
      setError(data.message || "Room error.");
    });

    socket.on("notes-error", (data) => {
      setError(data.message || "Notes error.");
    });

    socket.on("timer-error", (data) => {
      setError(data.message || "Timer error.");
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId, navigate]);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();

    if (!message.trim() || !socketRef.current) return;

    socketRef.current.emit("send-message", {
      roomId,
      content: message.trim(),
    });

    setMessage("");
  };

  const updateNotes = (value) => {
    setNotes(value);

    socketRef.current?.emit("update-notes", {
      roomId,
      notes: value,
    });
  };

  const startTimer = () => {
    socketRef.current?.emit("start-timer", {
      roomId,
      durationSeconds: 1500,
    });
  };

  const pauseTimer = () => {
    socketRef.current?.emit("pause-timer", roomId);
  };

  const resetTimer = () => {
    socketRef.current?.emit("reset-timer", {
      roomId,
      durationSeconds: 1500,
    });
  };

  const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, seconds || 0);
    const minutes = Math.floor(safeSeconds / 60);
    const remaining = safeSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  };

  const displayedTime =
    timer.status === "running" && timer.endsAt
      ? Math.max(
          0,
          Math.ceil((timer.endsAt - now) / 1000)
        )
      : timer.remainingSeconds;

  const totalDuration = timer.durationSeconds || 1500;

  const progress = Math.min(
    100,
    Math.max(
      0,
      ((totalDuration - displayedTime) / totalDuration) * 100
    )
  );

  const handleLeave = () => {
    socketRef.current?.emit("leave-room", roomId);
    navigate("/dashboard");
  };

  const isMyMessage = (msg) => {
    const senderId =
      typeof msg.sender === "object"
        ? msg.sender?._id
        : msg.sender || msg.senderId;

    return senderId === user?._id;
  };

  const timerStatusText = {
    running: "Focus session in progress",
    paused: "Your session is paused",
    completed: "Session completed!",
    idle: "Ready for a focused session?",
  };

  return (
    <div className="study-room room-modern">

      {/* TOP NAVIGATION */}
      <header className="modern-room-navbar">
        <div className="room-brand">
          <div className="room-brand-icon">S</div>
          <div>
            <h2>StudySync</h2>
            <span>Collaborative Workspace</span>
          </div>
        </div>

        <div className="modern-room-nav-right">
          <div className="connection-indicator">
            <span className={connected ? "connection-dot connected" : "connection-dot"} />
            {connected ? "Connected" : "Disconnected"}
          </div>

          <div className="room-user-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "S"}
          </div>

          <button
            className="modern-leave-btn"
            onClick={handleLeave}
          >
            Leave Room
          </button>
        </div>
      </header>

      <main className="modern-room-content">

        {/* ROOM INFORMATION */}
        <section className="room-hero">
          <div>
            <span className="room-eyebrow">COLLABORATIVE STUDY SPACE</span>

            <h1>{room?.name || "Loading room..."}</h1>

            <p>
              {room?.subject || "Study together and achieve more."}
            </p>
          </div>

          <div className="room-hero-details">
            <div>
              <span>ROOM ID</span>
              <strong>{roomId}</strong>
            </div>

            <div>
              <span>ONLINE NOW</span>
              <strong>{onlineUsers.length} members</strong>
            </div>
          </div>
        </section>

        {error && (
          <div className="error modern-room-error">
            {error}
          </div>
        )}

        {/* MAIN WORKSPACE */}
        <div className="modern-workspace-grid">

          {/* LEFT COLUMN */}
          <div className="workspace-main-column">

            {/* COLLABORATIVE NOTES */}
            <section className="modern-room-panel notes-modern-panel">
              <div className="modern-panel-heading">
                <div className="panel-title-icon notes-title-icon">
                  ✎
                </div>

                <div>
                  <h2>Collaborative Notes</h2>
                  <p>Write and share ideas with your team.</p>
                </div>

                <span className="live-label">LIVE</span>
              </div>

              <textarea
                className="modern-notes-editor"
                value={notes}
                onChange={(e) => updateNotes(e.target.value)}
                placeholder={"Start writing your study notes here...\n\n• Add important concepts\n• Share useful information\n• Work together with your team"}
                maxLength={20000}
                disabled={!connected}
              />

              <div className="notes-footer">
                <span>Shared with everyone in this room</span>
                <span>{notes.length}/20000 characters</span>
              </div>
            </section>

            {/* LIVE CHAT */}
            <section className="modern-room-panel modern-chat-panel">
              <div className="modern-panel-heading">
                <div className="panel-title-icon chat-title-icon">
                  ☏
                </div>

                <div>
                  <h2>Study Room Chat</h2>
                  <p>Discuss, ask questions and share ideas.</p>
                </div>

                <span className="chat-online-label">
                  {onlineUsers.length} online
                </span>
              </div>

              <div className="modern-chat-messages">
                {messages.length === 0 ? (
                  <div className="chat-empty-state">
                    <span>💬</span>
                    <strong>No messages yet</strong>
                    <p>Start the conversation with your study partners.</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const mine = isMyMessage(msg);

                    const senderName =
                      msg.sender?.name ||
                      (mine ? "You" : "Student");

                    return (
                      <div
                        className={`modern-chat-message ${mine ? "my-message" : ""}`}
                        key={msg._id}
                      >
                        <div className="chat-avatar">
                          {senderName.charAt(0).toUpperCase()}
                        </div>

                        <div className="chat-message-content">
                          <div className="chat-message-meta">
                            <strong>{senderName}</strong>
                            <small>
                              {msg.createdAt
                                ? new Date(msg.createdAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : ""}
                            </small>
                          </div>

                          <div className="chat-message-bubble">
                            {msg.content}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                <div ref={bottomRef} />
              </div>

              <form
                className="modern-chat-form"
                onSubmit={sendMessage}
              >
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a message to your team..."
                  maxLength={2000}
                  disabled={!connected}
                />

                <button
                  type="submit"
                  disabled={!connected || !message.trim()}
                >
                  Send Message →
                </button>
              </form>
            </section>
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="workspace-side-column">

            {/* POMODORO */}
            <section className="modern-room-panel modern-timer-panel">
              <div className="timer-heading">
                <span>FOCUS SESSION</span>
                <h2>Pomodoro Timer</h2>
                <p>Stay focused. Make progress.</p>
              </div>

              <div className="timer-circle">
                <svg viewBox="0 0 220 220">
                  <circle
                    className="timer-circle-track"
                    cx="110"
                    cy="110"
                    r="94"
                  />

                  <circle
                    className="timer-circle-progress"
                    cx="110"
                    cy="110"
                    r="94"
                    style={{
                      strokeDasharray: 2 * Math.PI * 94,
                      strokeDashoffset:
                        2 * Math.PI * 94 * (1 - progress / 100),
                    }}
                  />
                </svg>

                <div className="timer-circle-content">
                  <span className="timer-small-label">
                    {timer.status === "running" ? "FOCUSING" : "TIME"}
                  </span>

                  <strong>{formatTime(displayedTime)}</strong>

                  <span className="timer-session-label">
                    {timer.status === "completed" ? "Completed" : "25 minute session"}
                  </span>
                </div>
              </div>

              <p className="timer-status-text">
                {timerStatusText[timer.status] || "Ready to focus?"}
              </p>

              <div className="modern-timer-buttons">
                {timer.status === "running" ? (
                  <button
                    className="timer-pause-btn"
                    onClick={pauseTimer}
                  >
                    Pause
                  </button>
                ) : (
                  <button
                    className="timer-start-btn"
                    onClick={startTimer}
                  >
                    {timer.status === "paused" ? "Resume" : "Start Focus"}
                  </button>
                )}

                <button
                  className="timer-reset-btn"
                  onClick={resetTimer}
                >
                  ↻ Reset
                </button>
              </div>

              <div className="timer-tip">
                <span>💡</span>
                <p>Focus on one task at a time. Take a break after your session.</p>
              </div>
            </section>

            {/* ONLINE MEMBERS */}
            <section className="modern-room-panel modern-members-panel">
              <div className="modern-panel-heading">
                <div className="panel-title-icon members-title-icon">
                  👥
                </div>

                <div>
                  <h2>Online Members</h2>
                  <p>People studying with you.</p>
                </div>
              </div>

              <div className="members-count">
                <span className="members-green-dot" />
                {onlineUsers.length} people online
              </div>

              {onlineUsers.length === 0 ? (
                <p className="no-members">
                  Waiting for members to join...
                </p>
              ) : (
                <div className="modern-members-list">
                  {onlineUsers.map((member, index) => {
                    const isCurrentUser =
                      member.userId === user?._id;

                    return (
                      <div
                        className="modern-member-item"
                        key={member.userId || index}
                      >
                        <div className="member-avatar">
                          {(member.name || "S")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="member-details">
                          <strong>
                            {member.name || "Student"}
                          </strong>
                          <small>
                            {isCurrentUser ? "You" : "Online"}
                          </small>
                        </div>

                        <span className="member-online-dot" />
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ROOM TOOLS */}
            <section className="modern-room-panel room-tools-panel">
              <h2>Workspace Tools</h2>

              <div className="room-tool-item">
                <span>📝</span>
                <div>
                  <strong>Shared Notes</strong>
                  <small>Collaborate in real time</small>
                </div>
              </div>

              <div className="room-tool-item">
                <span>💬</span>
                <div>
                  <strong>Live Chat</strong>
                  <small>Communicate with your team</small>
                </div>
              </div>

              <div className="room-tool-item">
                <span>⏱</span>
                <div>
                  <strong>Pomodoro</strong>
                  <small>Stay productive together</small>
                </div>
              </div>
            </section>
          </aside>
        </div>

        <footer className="modern-room-footer">
          StudySync © 2026 · Learn together. Grow together.
        </footer>
      </main>
    </div>
  );
}

export default Room;
