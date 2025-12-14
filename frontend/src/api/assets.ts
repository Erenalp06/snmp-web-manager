import apiClient from './client'
import { Credential } from './credentials'

export interface Asset {
  id: number
  ip_address: string
  hostname: string
  sys_descr: string
  sys_name: string
  sys_object_id?: string
  sys_up_time?: string
  sys_contact?: string
  sys_location?: string
  config?: string
  template_data?: string
  template_id?: number
  template?: {
    id: number
    name: string
    brand: string
    mappings: string
  }
  credential_id: number
  credential: Credential
  created_at: string
  updated_at: string
}

export const assetsApi = {
  getAll: () => apiClient.get<Asset[]>('/assets'),
  getById: (id: number) => apiClient.get<Asset>(`/assets/${id}`),
  delete: (id: number) => apiClient.delete(`/assets/${id}`),
  updateTemplate: (id: number, templateId: number | null) => apiClient.put(`/assets/${id}/template`, { template_id: templateId }),
}

