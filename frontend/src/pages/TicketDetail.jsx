import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  getTicket, getComments, addComment,
  updateStatus, assignTicket,
} from '../api/tickets'
import { getAgents } from '../api/users'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import PriorityBadge from '../components/PriorityBadge'

export default function TicketDetail() {
  const { id } = useParams()
  const { user } = useAuth()

  const [ticket, setTicket] = useState(null)
  const [comments, setComments] = useState([])
  const [agents, setAgents] = useState([])
  const [commentText, setCommentText] = useState('')
  const [newStatus, setNewStatus] = useState('')
  const [selectedAgent, setSelectedAgent] = useState('')
  const [loading, setLoading] = useState(true)
  const [commentLoading, setCommentLoading] = useState(false)
  const [statusLoading, setStatusLoading] = useState(false)
  const [assignLoading, setAssignLoading] = useState(false)
  const [error, setError] = useState('')
  const [commentError, setCommentError] = useState('')
  const [statusError, setStatusError] = useState('')
  const [assignError, setAssignError] = useState('')

  const fetchData = async () => {
    try {
      const [ticketRes, commentsRes] = await Promise.all([
        getTicket(id),
        getComments(id),
      ])
      setTicket(ticketRes.data)
      setComments(commentsRes.data)
      setNewStatus(ticketRes.data.status)
    } catch {
      setError('Failed to load ticket.')
    } finally {
      setLoading(false)
    }
  }

  const fetchAgents = async () => {
    try {
      const res = await getAgents()
      setAgents(res.data)
    } catch {
      // silently fail
    }
  }

  useEffect(() => {
    fetchData()
    if (user?.role === 'admin') fetchAgents()
  }, [id])

  const handleAddComment = async (e) => {
    e.preventDefault()
    setCommentError('')
    if (!commentText.trim()) return
    setCommentLoading(true)

    try {
      await addComment(id, commentText)
      setCommentText('')
      const res = await getComments(id)
      setComments(res.data)
    } catch (err) {
      setCommentError(err.response?.data?.error || 'Failed to add comment.')
    } finally {
      setCommentLoading(false)
    }
  }

  const handleStatusUpdate = async () => {
    setStatusError('')
    if (newStatus === ticket.status) return
    setStatusLoading(true)

    try {
      const res = await updateStatus(id, newStatus)
      setTicket(res.data)
    } catch (err) {
      setStatusError(err.response?.data?.error || 'Failed to update status.')
      setNewStatus(ticket.status)
    } finally {
      setStatusLoading(false)
    }
  }

  const handleAssign = async () => {
    setAssignError('')
    if (!selectedAgent) return
    setAssignLoading(true)

    try {
      const res = await assignTicket(id, selectedAgent)
      setTicket(res.data)
      setSelectedAgent('')
    } catch (err) {
      setAssignError(err.response?.data?.error || 'Failed to assign ticket.')
    } finally {
      setAssignLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8 text-gray-500">Loading...</div>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8 text-red-600">{error || 'Ticket not found.'}</div>
      </div>
    )
  }

  const isClosed = ticket.status === 'closed'

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link to="/tickets" className="hover:text-indigo-600">Tickets</Link>
          <span>/</span>
          <span className="truncate max-w-xs">{ticket.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main ticket content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <h1 className="text-xl font-bold text-gray-800 leading-snug">{ticket.title}</h1>
                <StatusBadge status={ticket.status} />
              </div>

              <p className="text-gray-600 text-sm whitespace-pre-wrap leading-relaxed">{ticket.description}</p>

              <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-400 text-xs uppercase font-medium">Priority</span>
                  <div className="mt-1"><PriorityBadge priority={ticket.priority} /></div>
                </div>
                <div>
                  <span className="text-gray-400 text-xs uppercase font-medium">Assigned To</span>
                  <p className="mt-1 text-gray-700 font-medium">{ticket.assigned_to_name || 'Unassigned'}</p>
                </div>
                <div>
                  <span className="text-gray-400 text-xs uppercase font-medium">Created By</span>
                  <p className="mt-1 text-gray-700">{ticket.created_by_name}</p>
                </div>
                <div>
                  <span className="text-gray-400 text-xs uppercase font-medium">Created</span>
                  <p className="mt-1 text-gray-700">{new Date(ticket.created_at).toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Comments */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-700">Comments ({comments.length})</h2>
              </div>

              {comments.length === 0 ? (
                <p className="px-6 py-6 text-sm text-gray-400">No comments yet.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {comments.map(comment => (
                    <div key={comment.id} className="px-6 py-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-800">{comment.author_name}</span>
                        <span className="text-xs text-gray-400">
                          {new Date(comment.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed">{comment.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="px-6 py-4 border-t border-gray-100">
                {isClosed ? (
                  <p className="text-sm text-gray-400 italic">This ticket is closed. Comments are disabled.</p>
                ) : (
                  <form onSubmit={handleAddComment}>
                    {commentError && (
                      <p className="text-red-600 text-sm mb-2">{commentError}</p>
                    )}
                    <textarea
                      value={commentText}
                      onChange={e => setCommentText(e.target.value)}
                      placeholder="Add a comment..."
                      rows={3}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    />
                    <button
                      type="submit"
                      disabled={commentLoading || !commentText.trim()}
                      className="mt-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm px-4 py-2 rounded-lg transition-colors"
                    >
                      {commentLoading ? 'Posting...' : 'Post Comment'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar actions */}
          <div className="space-y-4">
            {/* Status update */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Update Status</h3>
              {statusError && (
                <p className="text-red-600 text-xs mb-2">{statusError}</p>
              )}
              <select
                value={newStatus}
                onChange={e => setNewStatus(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-3"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              <button
                onClick={handleStatusUpdate}
                disabled={statusLoading || newStatus === ticket.status}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm py-2 rounded-lg transition-colors"
              >
                {statusLoading ? 'Updating...' : 'Update Status'}
              </button>
              {ticket.status !== 'resolved' && newStatus === 'closed' && (
                <p className="text-xs text-amber-600 mt-2">
                  Note: ticket must be resolved before closing.
                </p>
              )}
            </div>

            {/* Assign agent (admin only) */}
            {user?.role === 'admin' && (
              <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Assign Agent</h3>
                {assignError && (
                  <p className="text-red-600 text-xs mb-2">{assignError}</p>
                )}
                {agents.length === 0 ? (
                  <p className="text-xs text-gray-400">No agents available.</p>
                ) : (
                  <>
                    <select
                      value={selectedAgent}
                      onChange={e => setSelectedAgent(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-3"
                    >
                      <option value="">Select agent...</option>
                      {agents.map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                    <button
                      onClick={handleAssign}
                      disabled={assignLoading || !selectedAgent}
                      className="w-full bg-gray-700 hover:bg-gray-800 disabled:bg-gray-300 text-white text-sm py-2 rounded-lg transition-colors"
                    >
                      {assignLoading ? 'Assigning...' : 'Assign'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
