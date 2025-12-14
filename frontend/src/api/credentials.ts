import apiClient from './client'

export interface Credential {
  id?: number
  name: string
  version: 'v2c' | 'v3'
  community?: string
  username?: string
  auth_proto?: string
  auth_key?: string
  priv_proto?: string
  priv_key?: string
}

export const credentialsApi = {
  getAll: () => apiClient.get<Credential[]>('/credentials'),
  getById: (id: number) => apiClient.get<Credential>(`/credentials/${id}`),
  create: (data: Credential) => apiClient.post<Credential>('/credentials', data),
  update: (id: number, data: Partial<Credential>) => apiClient.put<Credential>(`/credentials/${id}`, data),
  delete: (id: number) => apiClient.delete(`/credentials/${id}`),
}

