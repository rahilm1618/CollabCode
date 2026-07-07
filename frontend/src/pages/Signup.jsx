import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

function Signup() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { signup } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      await signup(name, email, password)
      navigate("/dashboard")
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="h-screen w-full bg-gray-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-6 max-w-md w-full px-6">

        {/* Logo */}
        <div className="text-center mb-2">
          <h1 className="text-4xl font-bold text-white mb-1">
            <span className="text-blue-500">&lt;</span>
            CollabCode
            <span className="text-blue-500">/&gt;</span>
          </h1>
          <p className="text-gray-400">Create your account</p>
        </div>

        {/* Error */}
        {error && (
          <div className="w-full px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <div>
            <label className="text-sm text-gray-400 block mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Atharva"
              required
              className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700
                         focus:border-blue-500 focus:outline-none placeholder-gray-500"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700
                         focus:border-blue-500 focus:outline-none placeholder-gray-500"
            />
          </div>

          <div>
            <label className="text-sm text-gray-400 block mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              required
              minLength={6}
              className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700
                         focus:border-blue-500 focus:outline-none placeholder-gray-500"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-3 rounded-lg font-semibold text-lg transition-colors cursor-pointer
              ${isLoading
                ? "bg-blue-800 text-blue-300 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-500 text-white"
              }`}
          >
            {isLoading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        {/* Link to login */}
        <p className="text-gray-500 text-sm">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-400 hover:text-blue-300 underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  )
}

export default Signup
