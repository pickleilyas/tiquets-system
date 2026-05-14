import api from './axiosInstance'

export const login = (email, password) =>
  api.post('/api/auth/login', { email, password })

export const getMe = () =>
  api.get('/api/auth/me')
