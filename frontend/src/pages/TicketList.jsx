import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTickets } from '../api/tickets'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import PriorityBadge from '../components/PriorityBadge'

export default function TicketList() {
  const [tickets, setTickets] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ status: '', priority: '', search: '' })
  const [appliedFilters, setAppliedFilters] = useState({ status: '', priority: '', search: '' })

  const LIMIT = 8

  const fetchTickets = (currentPage, currentFilters) => {
    setLoading(true)
    const params = { page: currentPage, limit: LIMIT }
    if (currentFilters.status) params.status = currentFilters.status
    if (currentFilters.priority) params.priority = currentFilters.priority
    if (currentFilters.search) params.search = currentFilters.search

    getTickets(params)
      .then(res => {
        setTickets(res.data.data)
        setTotal(res.data.total)
        setTotalPages(res.data.totalPages)
      })
      .catch(() => setError('Failed to load tickets.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchTickets(page, appliedFilters)
  }, [page, appliedFilters])

  const handleFilter = (e) => {
    e.preventDefault()
    setPage(1)
    setAppliedFilters({ ...filters })
  }

  const handleReset = () => {
    const empty = { status: '', priority: '', search: '' }
    setFilters(empty)
    setAppliedFilters(empty)
    setPage(1)
  }

  const goToPage = (p) => {
    if (p < 1 || p > totalPages) return
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const pageNumbers = () => {
    const pages = []
    const delta = 2
    for (let i = Math.max(1, page - delta); i <= Math.min(totalPages, page + delta); i++) {
      pages.push(i)
    }
    return pages
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Tickets</h1>
            {!loading && (
              <p className="text-sm text-gray-400 mt-0.5">{total} ticket{total !== 1 ? 's' : ''} found</p>
            )}
          </div>
          <Link
            to="/tickets/new"
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            + New Ticket
          </Link>
        </div>

        {/* Filter bar */}
        <form onSubmit={handleFilter} className="bg-white border border-gray-200 rounded-xl p-4 mb-6 flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-medium text-gray-600 mb-1">Priority</label>
            <select
              value={filters.priority}
              onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="flex-[2] min-w-[200px]">
            <label className="block text-xs font-medium text-gray-600 mb-1">Search</label>
            <input
              type="text"
              value={filters.search}
              onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
              placeholder="Search title or description..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-4 py-2 rounded-lg transition-colors">
            Filter
          </button>
          <button type="button" onClick={handleReset} className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm px-4 py-2 rounded-lg transition-colors">
            Reset
          </button>
        </form>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
        )}

        {/* Table */}
        {loading ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-400">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-400">
            <p className="text-lg">No tickets found.</p>
            <Link to="/tickets/new" className="text-indigo-600 hover:underline text-sm mt-2 inline-block">
              Create the first ticket
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-medium text-gray-500 uppercase bg-gray-50 border-b border-gray-100">
                  <th className="px-6 py-3">Title</th>
                  <th className="px-6 py-3">Priority</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Assigned To</th>
                  <th className="px-6 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tickets.map(ticket => (
                  <tr key={ticket.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <Link to={`/tickets/${ticket.id}`} className="font-medium text-gray-800 hover:text-indigo-600 transition-colors">
                        {ticket.title}
                      </Link>
                    </td>
                    <td className="px-6 py-4"><PriorityBadge priority={ticket.priority} /></td>
                    <td className="px-6 py-4"><StatusBadge status={ticket.status} /></td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {ticket.assigned_to_name || <span className="text-gray-300">Unassigned</span>}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Page <span className="font-medium">{page}</span> of <span className="font-medium">{totalPages}</span>
                  <span className="ml-2 text-gray-400">— {total} total</span>
                </p>

                <div className="flex items-center gap-1">
                  {/* Prev */}
                  <button
                    onClick={() => goToPage(page - 1)}
                    disabled={page === 1}
                    className="px-2.5 py-1.5 rounded-md text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    ← Prev
                  </button>

                  {/* First page if not in range */}
                  {pageNumbers()[0] > 1 && (
                    <>
                      <button onClick={() => goToPage(1)} className="px-3 py-1.5 rounded-md text-sm text-gray-600 hover:bg-gray-100 transition-colors">1</button>
                      {pageNumbers()[0] > 2 && <span className="px-1 text-gray-400 text-sm">…</span>}
                    </>
                  )}

                  {/* Page numbers */}
                  {pageNumbers().map(p => (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                        p === page
                          ? 'bg-indigo-600 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {p}
                    </button>
                  ))}

                  {/* Last page if not in range */}
                  {pageNumbers()[pageNumbers().length - 1] < totalPages && (
                    <>
                      {pageNumbers()[pageNumbers().length - 1] < totalPages - 1 && <span className="px-1 text-gray-400 text-sm">…</span>}
                      <button onClick={() => goToPage(totalPages)} className="px-3 py-1.5 rounded-md text-sm text-gray-600 hover:bg-gray-100 transition-colors">{totalPages}</button>
                    </>
                  )}

                  {/* Next */}
                  <button
                    onClick={() => goToPage(page + 1)}
                    disabled={page === totalPages}
                    className="px-2.5 py-1.5 rounded-md text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
