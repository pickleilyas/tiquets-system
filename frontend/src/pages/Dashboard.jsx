import { useEffect, useState } from 'react'
import { getDashboard } from '../api/dashboard'
import Navbar from '../components/Navbar'

function StatCard({ label, value, color }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  }
  return (
    <div className={`rounded-xl border p-6 ${colors[color]}`}>
      <p className="text-sm font-medium opacity-70">{label}</p>
      <p className="text-4xl font-bold mt-1">{value}</p>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboard()
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load dashboard data.'))
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {!data ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <StatCard label="Total Tickets" value={data.totalTickets} color="indigo" />
              <StatCard label="Open Tickets" value={data.openTickets} color="blue" />
              <StatCard label="In Progress" value={data.inProgressTickets} color="yellow" />
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-700">Top Agents by Resolved Tickets</h2>
              </div>
              {data.topAgents.length === 0 ? (
                <p className="px-6 py-8 text-gray-400 text-sm">No resolved tickets yet.</p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-xs font-medium text-gray-500 uppercase bg-gray-50">
                      <th className="px-6 py-3">Rank</th>
                      <th className="px-6 py-3">Agent Name</th>
                      <th className="px-6 py-3">Resolved Tickets</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.topAgents.map((agent, i) => (
                      <tr key={agent.agentId} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-500">#{i + 1}</td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-800">{agent.name}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {agent.resolvedCount} resolved
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
