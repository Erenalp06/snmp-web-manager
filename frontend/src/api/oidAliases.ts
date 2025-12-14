import apiClient from './client'
import { Asset } from './assets'

export interface OIDAlias {
  id: number
  asset_id: number
  asset: Asset
  oid: string
  alias: string
  created_at: string
  updated_at: string
}

export const oidAliasesApi = {
  getByAsset: (assetId: number) => apiClient.get<OIDAlias[]>(`/assets/${assetId}/oid-aliases`),
  create: (assetId: number, data: { oid: string; alias: string }) => apiClient.post<OIDAlias>(`/assets/${assetId}/oid-aliases`, data),
  update: (id: number, data: { alias: string }) => apiClient.put<OIDAlias>(`/oid-aliases/${id}`, data),
  delete: (id: number) => apiClient.delete(`/oid-aliases/${id}`),
}

