import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../utils/supabase'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

export function AdminPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [rooms, setRooms] = useState([])
  const [users, setUsers] = useState([])
  const [actions, setActions] = useState([])
  const [activeTab, setActiveTab] = useState('rooms')
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    checkAdminStatus()
  }, [user])

  useEffect(() => {
    if (isAdmin) {
      fetchData()
      const interval = setInterval(fetchData, 5000)
      return () => clearInterval(interval)
    }
  }, [isAdmin, activeTab])

  const checkAdminStatus = async () => {
    if (!user) {
      navigate('/signin')
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single()

    if (error || !data?.is_admin) {
      navigate('/')
      return
    }

    setIsAdmin(true)
    setLoading(false)
  }

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        console.warn('No active session in admin page')
        return
      }

      const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
      const headers = {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      }

      if (activeTab === 'rooms') {
        const res = await fetch(`${API_URL}/api/admin/rooms`, { headers })
        if (!res.ok) throw new Error('Failed to fetch rooms')
        const data = await res.json()
        setRooms(data.rooms || [])
      } else if (activeTab === 'users') {
        const res = await fetch(`${API_URL}/api/admin/users`, { headers })
        if (!res.ok) throw new Error('Failed to fetch users')
        const data = await res.json()
        setUsers(data.users || [])
      } else if (activeTab === 'actions') {
        const res = await fetch(`${API_URL}/api/admin/actions`, { headers })
        if (!res.ok) throw new Error('Failed to fetch actions')
        const data = await res.json()
        setActions(data.actions || [])
      }
    } catch (error) {
      console.error('Error fetching admin data:', error)
    }
  }

  const banUser = async (userId, username) => {
    const reason = prompt(`Enter reason for banning ${username}:`)
    if (!reason) return

    const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch(`${API_URL}/api/admin/users/${userId}/ban`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ reason })
    })

    if (res.ok) {
      alert('User banned successfully')
      fetchData()
    }
  }

  const unbanUser = async (userId, username) => {
    if (!confirm(`Unban ${username}?`)) return

    const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch(`${API_URL}/api/admin/users/${userId}/unban`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      }
    })

    if (res.ok) {
      alert('User unbanned successfully')
      fetchData()
    }
  }

  const togglePremium = async (userId, username, currentStatus) => {
    if (!confirm(`${currentStatus ? 'Remove' : 'Make'} ${username} premium?`)) return

    const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch(`${API_URL}/api/admin/users/${userId}/premium`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ isPremium: !currentStatus })
    })

    if (res.ok) {
      alert('Premium status updated')
      fetchData()
    }
  }

  const banRoom = async (roomId) => {
    const reason = prompt(`Enter reason for banning room ${roomId}:`)
    if (!reason) return

    const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch(`${API_URL}/api/admin/rooms/${roomId}/ban`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ reason })
    })

    if (res.ok) {
      alert('Room banned successfully')
      fetchData()
    }
  }

  const joinRoom = (roomId) => {
    navigate(`/room/${roomId}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-bg-primary via-bg-secondary to-bg-primary flex items-center justify-center">
        <div className="text-primary text-xl">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-bg-primary via-bg-secondary to-bg-primary p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-7xl mx-auto"
      >
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Admin Portal</h1>
          <p className="text-gray-400">Manage rooms, users, and platform settings</p>
        </div>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('rooms')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all ${
              activeTab === 'rooms'
                ? 'bg-primary text-white shadow-glow'
                : 'bg-bg-card text-gray-400 hover:bg-bg-card/80'
            }`}
          >
            Rooms ({rooms.length})
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all ${
              activeTab === 'users'
                ? 'bg-primary text-white shadow-glow'
                : 'bg-bg-card text-gray-400 hover:bg-bg-card/80'
            }`}
          >
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('actions')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all ${
              activeTab === 'actions'
                ? 'bg-primary text-white shadow-glow'
                : 'bg-bg-card text-gray-400 hover:bg-bg-card/80'
            }`}
          >
            Action Log
          </button>
        </div>

        {activeTab === 'rooms' && (
          <div className="grid gap-4">
            {rooms.length === 0 ? (
              <div className="bg-bg-card p-8 rounded-2xl text-center text-gray-400">
                No active rooms
              </div>
            ) : (
              rooms.map((room) => (
                <motion.div
                  key={room.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-bg-card p-6 rounded-2xl border border-white/5"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white mb-1">Room {room.id}</h3>
                      <p className="text-sm text-gray-400">
                        {room.userCount} participant{room.userCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => joinRoom(room.id)}
                        className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors"
                      >
                        Join Room
                      </button>
                      <button
                        onClick={() => banRoom(room.id)}
                        className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                      >
                        Ban Room
                      </button>
                    </div>
                  </div>

                  {room.users.length > 0 && (
                    <div className="border-t border-white/5 pt-4">
                      <h4 className="text-sm font-semibold text-gray-400 mb-3">Participants:</h4>
                      <div className="flex flex-wrap gap-2">
                        {room.users.map((user) => (
                          <div
                            key={user.id}
                            className="px-3 py-1 bg-primary/20 text-primary rounded-full text-sm"
                          >
                            {user.username}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {room.videoState?.url && (
                    <div className="border-t border-white/5 pt-4 mt-4">
                      <p className="text-sm text-gray-400">
                        Video: <span className="text-white">{room.videoState.url}</span>
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Status: {room.videoState.isPlaying ? '▶ Playing' : '⏸ Paused'} at{' '}
                        {Math.floor(room.videoState.timestamp)}s
                      </p>
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-bg-card rounded-2xl border border-white/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-white/5">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Username</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Display Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Premium</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 text-white">{user.username}</td>
                      <td className="px-6 py-4 text-gray-400">{user.display_name || '-'}</td>
                      <td className="px-6 py-4">
                        {user.is_admin ? (
                          <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-xs font-semibold">
                            ADMIN
                          </span>
                        ) : user.is_banned ? (
                          <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs font-semibold">
                            BANNED
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-semibold">
                            ACTIVE
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {user.is_premium ? (
                          <span className="text-yellow-400">⭐ Premium</span>
                        ) : (
                          <span className="text-gray-500">Standard</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {!user.is_admin && (
                          <div className="flex gap-2">
                            {user.is_banned ? (
                              <button
                                onClick={() => unbanUser(user.id, user.username)}
                                className="px-3 py-1 bg-green-500/20 text-green-400 rounded hover:bg-green-500/30 transition-colors text-sm"
                              >
                                Unban
                              </button>
                            ) : (
                              <button
                                onClick={() => banUser(user.id, user.username)}
                                className="px-3 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 transition-colors text-sm"
                              >
                                Ban
                              </button>
                            )}
                            <button
                              onClick={() => togglePremium(user.id, user.username, user.is_premium)}
                              className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded hover:bg-yellow-500/30 transition-colors text-sm"
                            >
                              {user.is_premium ? 'Remove Premium' : 'Make Premium'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'actions' && (
          <div className="bg-bg-card rounded-2xl border border-white/5 p-6">
            <h2 className="text-xl font-bold text-white mb-4">Recent Admin Actions</h2>
            <div className="space-y-3">
              {actions.map((action) => (
                <div
                  key={action.id}
                  className="p-4 bg-white/5 rounded-lg border border-white/5"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="font-semibold text-primary">{action.action_type}</span>
                      <span className="text-gray-400 text-sm ml-2">
                        by {action.profiles?.username || 'Unknown'}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(action.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400">
                    Target: <span className="text-white">{action.target_type}</span> -{' '}
                    <span className="text-white">{action.target_id}</span>
                  </p>
                  {action.reason && (
                    <p className="text-sm text-gray-400 mt-1">
                      Reason: <span className="text-white">{action.reason}</span>
                    </p>
                  )}
                </div>
              ))}
              {actions.length === 0 && (
                <p className="text-center text-gray-400 py-8">No admin actions recorded</p>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}