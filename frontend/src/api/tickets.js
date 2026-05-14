import api from './axiosInstance'

export const getTickets = (params) =>
  api.get('/api/tickets', { params })

export const getTicket = (id) =>
  api.get(`/api/tickets/${id}`)

export const createTicket = (data) =>
  api.post('/api/tickets', data)

export const updateTicket = (id, data) =>
  api.put(`/api/tickets/${id}`, data)

export const updateStatus = (id, status) =>
  api.patch(`/api/tickets/${id}/status`, { status })

export const assignTicket = (id, assignedTo) =>
  api.patch(`/api/tickets/${id}/assign`, { assignedTo })

export const getComments = (id) =>
  api.get(`/api/tickets/${id}/comments`)

export const addComment = (id, message) =>
  api.post(`/api/tickets/${id}/comments`, { message })
