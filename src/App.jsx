import { useState, useEffect, useContext } from 'react'
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthContext } from './AuthContext.js'
import { AuthProvider } from './AuthProvider.jsx'
import './App.css'

// Profile data for each section
const csProfiles = [
  { id: 1, name: 'Maya Chen', major: 'Computer Science', year: 2030, bio: 'I love building little web apps and hackathons. Outside of class I bake bread and play piano.' },
  { id: 2, name: 'Jordan Lee', major: 'Computer Science', year: 2030, bio: 'Interested in AI and robotics. I spend weekends hiking and trying new coffee shops.' },
  { id: 3, name: 'Sam Patel', major: 'Computer Science', year: 2030, bio: 'Game dev nerd and board game collector. Always down for a study group!' },
]

const racketProfiles = [
  { id: 4, name: 'Alex Rivera', major: 'Computer Science', year: 2030, bio: 'Tennis player for 8 years. Looking for someone to hit with on weekends.' },
  { id: 5, name: 'Priya Shah', major: 'Computer Science', year: 2030, bio: 'Badminton club member. I also enjoy cooking and watching movies.' },
  { id: 6, name: 'Chris Kim', major: 'Computer Science', year: 2030, bio: 'Just got into pickleball and I am hooked. Also like photography.' },
]

// Our own users API (see the users-api repo). The base URL comes from .env
const API_URL = import.meta.env.VITE_API_URL + '/users'

// Turn a user from the database into the same shape as our profiles above.
// Bio and picture live in the joined user_profiles table.
// The ?. means "if there is no profile, just use undefined instead of crashing".
function toProfile(user) {
  return {
    id: user.id,
    name: user.first_name + ' ' + user.last_name,
    major: user.major,
    year: user.graduation_year,
    bio: user.user_profiles?.bio,
    picture: user.user_profiles?.profile_picture_url,
  }
}

function NavBar() {
  // Read the login state straight from the context (no props needed)
  const { user, isLoggedIn, logout } = useContext(AuthContext)

  return (
    <nav className="navbar">
      <div className="nav-links">
        <Link to="/">Home</Link>
        <a href="#">About</a>
        <Link to="/browse">Browse</Link>
      </div>
      {isLoggedIn ? (
        <div className="nav-auth">
          <span className="nav-email">{user.email}</span>
          <button className="profile-btn" onClick={logout}>
            Log out
          </button>
        </div>
      ) : (
        <div className="nav-auth">
          <Link to="/login">Log in</Link>
          <Link to="/signup" className="profile-btn">
            Sign up
          </Link>
        </div>
      )}
    </nav>
  )
}

// Wrap a page in this to require a login. Logged-out visitors are sent to /login.
function ProtectedRoute({ children }) {
  const { isLoggedIn, loading } = useContext(AuthContext)

  // Wait until we know whether there's a saved login (e.g. after a page refresh)
  if (loading) {
    return (
      <main className="content">
        <p className="status-message">Checking login…</p>
      </main>
    )
  }
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />
  }
  return children
}

function ProfileCard({ profile, isLiked, onClick }) {
  return (
    <div className={isLiked ? 'card liked' : 'card'} onClick={onClick}>
      <div className="card-left">
        {/* Show the user's photo if they have one, otherwise the gray avatar */}
        {profile.picture ? (
          <img className="card-photo" src={profile.picture} alt={profile.name} />
        ) : (
          <div className="avatar">
            <div className="avatar-head"></div>
            <div className="avatar-body"></div>
          </div>
        )}
        <p className="card-name">{profile.name}</p>
      </div>
      <div className="card-right">
        <p className="card-bio">{profile.bio}</p>
        <p className="card-info">
          {profile.major} • CO {profile.year}
        </p>
      </div>
      {isLiked && <span className="heart">♥</span>}
    </div>
  )
}

function ProfileSection({ title, profiles, likedIds, onToggleLike, showFilterIcon }) {
  return (
    <section className="profile-section">
      <h2 className="section-title">
        {showFilterIcon && <span className="filter-icon">⏷</span>}
        {title}
      </h2>
      <div className="card-row">
        {profiles.map((profile) => (
          <ProfileCard
            key={profile.id}
            profile={profile}
            isLiked={likedIds.includes(profile.id)}
            onClick={() => onToggleLike(profile.id)}
          />
        ))}
      </div>
    </section>
  )
}

// The original similarity page
function HomePage({ likedIds, onToggleLike }) {
  return (
    <main className="content">
      <ProfileSection
        title="Similarity: studying computer science:"
        profiles={csProfiles}
        likedIds={likedIds}
        onToggleLike={onToggleLike}
        showFilterIcon={true}
      />
      <ProfileSection
        title="Similarity: playing racket sports:"
        profiles={racketProfiles}
        likedIds={likedIds}
        onToggleLike={onToggleLike}
        showFilterIcon={false}
      />
    </main>
  )
}

// Shows every user with their profile. Protected: only reachable when logged in.
function BrowsePage() {
  const { session } = useContext(AuthContext)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Runs when the page loads, and again whenever the login session changes
  useEffect(() => {
    if (!session) {
      return
    }
    fetch(API_URL + '/profiles', {
      // Send our login token so the API knows we're logged in
      headers: { Authorization: 'Bearer ' + session.access_token },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Server error ' + res.status)
        }
        return res.json()
      })
      .then((data) => setUsers(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [session])

  return (
    <main className="content">
      <h2 className="section-title">Browse all users</h2>

      {loading && <p className="status-message">Loading users…</p>}

      {error && <p className="status-message">Could not load users: {error}</p>}

      <div className="card-row">
        {users.map((user) => (
          <ProfileCard key={user.id} profile={toProfile(user)} />
        ))}
      </div>
    </main>
  )
}

// One form for both pages: mode is "login" or "signup"
function AuthPage({ mode }) {
  const { user, isLoggedIn, login, signUp } = useContext(AuthContext)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const navigate = useNavigate()
  const isSignUp = mode === 'signup'

  async function handleSubmit(event) {
    event.preventDefault() // stop the browser from reloading the page
    const errorMessage = isSignUp ? await signUp(email, password) : await login(email, password)
    if (errorMessage) {
      setError(errorMessage)
    } else {
      navigate('/browse')
    }
  }

  if (isLoggedIn) {
    return (
      <main className="content">
        <p className="status-message">You are logged in as {user.email}.</p>
      </main>
    )
  }

  return (
    <main className="content">
      <h2 className="section-title">{isSignUp ? 'Sign up' : 'Log in'}</h2>
      <form className="login-form" onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" className="profile-btn">
          {isSignUp ? 'Create account' : 'Log in'}
        </button>
        {error && <p className="status-message">{error}</p>}
        <p className="status-message">
          {isSignUp ? (
            <>Already have an account? <Link to="/login">Log in</Link></>
          ) : (
            <>New here? <Link to="/signup">Sign up</Link></>
          )}
        </p>
      </form>
    </main>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <a href="#">Terms of Service</a>
      <a href="#">Privacy Policy</a>
      <a href="#">Contact Us</a>
    </footer>
  )
}

function App() {
  const [likedIds, setLikedIds] = useState([])

  // Log the liked list every time it changes
  useEffect(() => {
    console.log('Liked profiles:', likedIds)
  }, [likedIds])

  function toggleLike(id) {
    if (likedIds.includes(id)) {
      setLikedIds(likedIds.filter((likedId) => likedId !== id))
    } else {
      setLikedIds([...likedIds, id])
    }
  }

  return (
    // AuthProvider wraps everything, so every component can use the login state
    <AuthProvider>
      <BrowserRouter>
        <div className="page">
          <NavBar />
          <Routes>
            <Route
              path="/"
              element={<HomePage likedIds={likedIds} onToggleLike={toggleLike} />}
            />
            <Route
              path="/browse"
              element={
                <ProtectedRoute>
                  <BrowsePage />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
          </Routes>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
