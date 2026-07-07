import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

function Dashboard() {
  const { user, token, logout } = useAuth()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)

  // Fetch user's rooms on mount
  useEffect(() => {
    fetchRooms()
  }, [])

  const fetchRooms = async () => {
    try {
      const res = await fetch("/api/rooms", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setRooms(data)
    } catch (err) {
      console.error("Failed to fetch rooms:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateRoom = async () => {
    const roomId = crypto.randomUUID()
    try {
      await fetch("/api/rooms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ roomId }),
      })
    } catch (err) {
      console.error("Failed to create room:", err)
    }
    navigate(`/room/${roomId}`)
  }

  const handleDeleteRoom = async (roomId) => {
    try {
      await fetch(`/api/rooms/${roomId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      setRooms((prev) => prev.filter((r) => r.roomId !== roomId))
    } catch (err) {
      console.error("Failed to delete room:", err)
    }
  }

  const handleLogout = () => {
    logout()
    navigate("/")
  }

  const formatTime = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return "just now"
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    return `${days}d ago`
  }

  return (
    <main className="min-h-screen w-full bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">
            <span className="text-blue-500">&lt;</span>
            CollabCode
            <span className="text-blue-500">/&gt;</span>
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-400 text-sm">
              👋 {user?.name || "User"}
            </span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300
                         text-sm transition-colors cursor-pointer"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Welcome + Create */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white">
              Welcome back, {user?.name || "User"}!
            </h2>
            <p className="text-gray-400 mt-1">Manage your coding rooms</p>
          </div>
          <button
            onClick={handleCreateRoom}
            className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white
                       font-semibold transition-colors cursor-pointer flex items-center gap-2"
          >
            <span className="text-lg">+</span> New Room
          </button>
        </div>

        {/* Rooms Grid */}
        {loading ? (
          <div className="text-gray-400 text-center py-12">Loading rooms...</div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-gray-600 text-6xl mb-4">📂</div>
            <h3 className="text-xl text-gray-400 mb-2">No rooms yet</h3>
            <p className="text-gray-500 mb-6">Create your first coding room to get started</p>
            <button
              onClick={handleCreateRoom}
              className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white
                         font-semibold transition-colors cursor-pointer"
            >
              + Create Room
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => (
              <div
                key={room.roomId}
                className="bg-gray-900 rounded-xl border border-gray-800 p-5
                           hover:border-gray-700 transition-colors group"
              >
                {/* Room Name */}
                <h3 className="text-white font-semibold text-lg mb-2 truncate">
                  {room.name || "Untitled Room"}
                </h3>

                {/* Meta */}
                <div className="flex items-center gap-3 text-sm text-gray-500 mb-4">
                  <span className="px-2 py-0.5 rounded bg-gray-800 text-gray-400">
                    {room.language || "javascript"}
                  </span>
                  <span>
                    {formatTime(room.lastActive)}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/room/${room.roomId}`)}
                    className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white
                               text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/room/${room.roomId}`)
                    }}
                    className="py-2 px-3 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400
                               text-sm transition-colors cursor-pointer"
                    title="Copy link"
                  >
                    🔗
                  </button>
                  <button
                    onClick={() => handleDeleteRoom(room.roomId)}
                    className="py-2 px-3 rounded-lg bg-gray-800 hover:bg-red-900/30 text-gray-400
                               hover:text-red-400 text-sm transition-colors cursor-pointer"
                    title="Delete room"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Join Room Section */}
        <div className="mt-10 pt-8 border-t border-gray-800">
          <JoinRoomInput token={token} navigate={navigate} />
        </div>
      </div>
    </main>
  )
}

// Sub-component for joining an existing room
function JoinRoomInput({ token, navigate }) {
  const [joinId, setJoinId] = useState("")

  const handleJoin = async (e) => {
    e.preventDefault()
    const trimmed = joinId.trim()
    if (!trimmed) return

    const match = trimmed.match(/\/room\/(.+)$/)
    const id = match ? match[1] : trimmed

    // Register room in user's list
    try {
      await fetch("/api/rooms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ roomId: id }),
      })
    } catch (err) {
      console.error("Failed to register room:", err)
    }

    navigate(`/room/${id}`)
  }

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-300 mb-3">Join an existing room</h3>
      <form onSubmit={handleJoin} className="flex gap-3">
        <input
          type="text"
          value={joinId}
          onChange={(e) => setJoinId(e.target.value)}
          placeholder="Paste room ID or link..."
          className="flex-1 p-3 rounded-lg bg-gray-800 text-white border border-gray-700
                     focus:border-blue-500 focus:outline-none placeholder-gray-500"
        />
        <button
          type="submit"
          className="px-6 py-3 rounded-lg bg-gray-700 hover:bg-gray-600 text-white
                     font-semibold transition-colors cursor-pointer"
        >
          Join
        </button>
      </form>
    </div>
  )
}

export default Dashboard
