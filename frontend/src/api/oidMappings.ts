import apiClient from './client'
import { Asset } from './assets'

export interface OIDMapping {
  id: number
  asset_id: number
  asset: Asset
  field_name: string
  oid: string
  template_name?: string
  created_at: string
  updated_at: string
}

export interface OIDTemplate {
  id: number
  name: string
  brand: string
  mappings: string
  created_at: string
  updated_at: string
}

export const oidMappingsApi = {
  getByAsset: (assetId: number) => apiClient.get<OIDMapping[]>(`/assets/${assetId}/oid-mappings`),
  create: (assetId: number, data: { field_name: string; oid: string; template_name?: string }) => apiClient.post<OIDMapping>(`/assets/${assetId}/oid-mappings`, data),
  update: (id: number, data: { oid: string; template_name?: string }) => apiClient.put<OIDMapping>(`/oid-mappings/${id}`, data),
  delete: (id: number) => apiClient.delete(`/oid-mappings/${id}`),
  applyTemplate: (assetId: number, templateName: string) => apiClient.post<OIDMapping[]>(`/assets/${assetId}/oid-mappings/apply-template`, { template_name: templateName }),
}

export const templatesApi = {
  getAll: () => apiClient.get<OIDTemplate[]>('/templates'),
  getById: (id: number) => apiClient.get<OIDTemplate>(`/templates/${id}`),
  create: (data: { name: string; mappings: string }) => apiClient.post<OIDTemplate>('/templates', data),
  update: (id: number, data: { name: string; mappings: string }) => apiClient.put<OIDTemplate>(`/templates/${id}`, data),
  delete: (id: number) => apiClient.delete(`/templates/${id}`),
}

