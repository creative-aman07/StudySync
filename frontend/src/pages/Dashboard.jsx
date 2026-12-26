import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const [joinRoomId, setJoinRoomId] = useState("");
  const [joining, setJoining] = useState(false);

  const [form, setForm] = useState({
    name: "",
    subject: "",
    description: "",
  });

  // FETCH STUDY ROOMS
  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/rooms");
      const data = response.data;

      const roomList = Array.isArray(data)
        ? data
        : Array.isArray(data.rooms)
          ? data.rooms
          : Array.isArray(data.data)
            ? data.data
            : [];

      setRooms(roomList);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load study rooms."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // CREATE STUDY ROOM
  const handleCreateRoom = async (e) => {
    e.preventDefault();

    setError("");
    setIsCreating(true);

    try {
      const response = await api.post("/rooms", form);

      const newRoom = response.data.room || response.data;

      setForm({
        name: "",
        subject: "",
        description: "",
      });

      setShowForm(false);

      if (newRoom?._id) {
        navigate(`/room/${newRoom._id}`);
      } else {
        await fetchRooms();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create study room."
      );
    } finally {
      setIsCreating(false);
    }
  };

  // JOIN STUDY ROOM
  const handleJoinRoom = async (e) => {
    e.preventDefault();

    const id = joinRoomId.trim();

    if (!id) {
      setError("Please enter a Room ID.");
      return;
    }

    setJoining(true);
    setError("");

    try {
      await api.post(`/rooms/${id}/join`);
      navigate(`/room/${id}`);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || "";

      if (
        errorMessage.toLowerCase().includes("already a member")
      ) {
        navigate(`/room/${id}`);
      } else {
        setError(
          errorMessage || "Unable to join this room."
        );
      }
    } finally {
      setJoining(false);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const firstName = user?.name?.split(" ")[0] || "Student";
  const userInitial =
    user?.name?.charAt(0)?.toUpperCase() || "S";

  return (
    <div className="dashboard dashboard-modern">

      {/* SIDEBAR */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">S</div>
          <span>StudySync</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-navigation">
          <a href="#overview" className="sidebar-link active">
            <span>▦</span> Overview
          </a>

          <a href="#my-rooms" className="sidebar-link">
            <span>▣</span> My Study Rooms
          </a>

          <a href="#join-room" className="sidebar-link">
            <span>＋</span> Join a Room
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-profile">
            <div className="profile-avatar">
              {userInitial}
            </div>

            <div className="profile-details">
              <strong>{user?.name || "Student"}</strong>
              <small>Student Account</small>
            </div>
          </div>

          <button
            className="sidebar-logout"
            onClick={handleLogout}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* TOPBAR */}
        <header className="dashboard-topbar">
          <div>
            <span className="topbar-label">
              YOUR WORKSPACE
            </span>
            <h2>Dashboard</h2>
          </div>

          <div className="topbar-user">
            <div className="profile-avatar">
              {userInitial}
            </div>
            <span>{user?.name || "Student"}</span>
          </div>
        </header>

        <div className="dashboard-main-content">

          {/* WELCOME BANNER */}
          <section className="welcome-banner" id="overview">
            <div className="welcome-content">
              <span className="welcome-tag">
                YOUR LEARNING SPACE
              </span>

              <h1>
                Welcome back, {firstName}! 👋
              </h1>

              <p>
                Bring your friends together, share knowledge,
                and make every study session productive.
              </p>

              <button
                className="welcome-button"
                onClick={() => {
                  setError("");
                  setShowForm(true);
                }}
              >
                + Create a Study Room
              </button>
            </div>

            <div className="welcome-decoration">
              <div className="decoration-circle circle-one"></div>
              <div className="decoration-circle circle-two"></div>
              <div className="decoration-book">📚</div>
            </div>
          </section>

          {/* STATISTICS */}
          <section className="dashboard-stats">
            <div className="stat-card">
              <div className="stat-icon purple-icon">▣</div>

              <div>
                <span>Total Study Rooms</span>
                <h2>{loading ? "..." : rooms.length}</h2>
                <small>Your available rooms</small>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon blue-icon">👥</div>

              <div>
                <span>Collaboration</span>
                <h2>Live</h2>
                <small>Study together in real time</small>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon orange-icon">⏱</div>

              <div>
                <span>Study Tools</span>
                <h2>3+</h2>
                <small>Notes, chat and Pomodoro</small>
              </div>
            </div>
          </section>

          {/* JOIN ROOM */}
          <section className="modern-join-card" id="join-room">
            <div className="join-card-icon">🔗</div>

            <div className="join-card-content">
              <h2>Join your friends</h2>

              <p>
                Have a study room ID? Enter it below to join
                an existing room.
              </p>

              <form
                onSubmit={handleJoinRoom}
                className="modern-join-form"
              >
                <input
                  type="text"
                  placeholder="Paste your Study Room ID here"
                  value={joinRoomId}
                  onChange={(e) =>
                    setJoinRoomId(e.target.value)
                  }
                  required
                />

                <button type="submit" disabled={joining}>
                  {joining ? "Joining..." : "Join Room →"}
                </button>
              </form>
            </div>
          </section>

          {/* CREATE ROOM FORM */}
          {showForm && (
            <section className="modern-create-card">
              <div className="create-card-heading">
                <div>
                  <span className="welcome-tag">
                    GET STARTED
                  </span>

                  <h2>Create a Study Room</h2>

                  <p>
                    Set up a space for your next study session.
                  </p>
                </div>

                <button
                  type="button"
                  className="close-form-btn"
                  onClick={() => setShowForm(false)}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateRoom}>
                <label>Room Name</label>

                <input
                  placeholder="e.g. Advanced JavaScript"
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  required
                />

                <label>Subject</label>

                <input
                  placeholder="e.g. JavaScript"
                  value={form.subject}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      subject: e.target.value,
                    })
                  }
                  required
                />

                <label>Description</label>

                <textarea
                  placeholder="What will you study in this room?"
                  value={form.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value,
                    })
                  }
                />

                <div className="create-form-actions">
                  <button
                    type="button"
                    className="cancel-create-btn"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="submit-create-btn"
                    disabled={isCreating}
                  >
                    {isCreating
                      ? "Creating..."
                      : "Create Room →"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* ERROR */}
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}

          {/* STUDY ROOMS */}
          <section
            className="modern-rooms-section"
            id="my-rooms"
          >
            <div className="modern-section-heading">
              <div>
                <span className="welcome-tag">
                  YOUR WORKSPACE
                </span>

                <h2>My Study Rooms</h2>

                <p>Continue where you left off.</p>
              </div>

              <button
                className="modern-refresh-btn"
                onClick={fetchRooms}
                disabled={loading}
              >
                {loading ? "Loading..." : "↻ Refresh"}
              </button>
            </div>

            {loading ? (
              <div className="modern-empty-state">
                <h3>Loading your study rooms...</h3>
              </div>
            ) : rooms.length === 0 ? (
              <div className="modern-empty-state">
                <div className="empty-icon">📚</div>

                <h3>No study rooms yet</h3>

                <p>
                  Create your first room and invite your friends
                  to start learning together.
                </p>

                <button
                  onClick={() => setShowForm(true)}
                >
                  + Create Your First Room
                </button>
              </div>
            ) : (
              <div className="modern-room-grid">
                {rooms.map((room, index) => (
                  <article
                    className="modern-room-card"
                    key={room._id}
                  >
                    <div className="modern-room-card-top">
                      <div
                        className={`room-card-icon room-icon-${index % 3}`}
                      >
                        {["📘", "💻", "🧠"][index % 3]}
                      </div>

                      <span className="room-card-status">
                        ● Available
                      </span>
                    </div>

                    <span className="modern-room-subject">
                      {room.subject}
                    </span>

                    <h3>{room.name}</h3>

                    <p className="modern-room-description">
                      {room.description ||
                        "Let's study together!"}
                    </p>

                    <div className="modern-room-card-footer">
                      <span>
                        👥{" "}
                        {Array.isArray(room.members)
                          ? room.members.length
                          : 0}{" "}
                        members
                      </span>

                      <button
                        onClick={() =>
                          navigate(`/room/${room._id}`)
                        }
                      >
                        Open Room →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* FOOTER */}
          <footer className="dashboard-footer">
            <span>StudySync © 2026</span>
            <span>
              Learn together. Grow together. 🚀
            </span>
          </footer>

        </div>
      </main>
    </div>
  );
}

export default Dashboard;