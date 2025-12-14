import apiClient from './client'
import { Asset } from './assets'

export type QueryType = 'GET' | 'WALK'

export interface Query {
  id: number
  asset_id: number
  asset: Asset
  name: string
  oid: string
  type: QueryType
  result: string
  success: boolean
  error_msg: string
  created_at: string
  updated_at: string
}

export interface QueryRequest {
  name: string
  oid: string
  type: QueryType
}

export const queriesApi = {
  getByAsset: (assetId: number) => apiClient.get<Query[]>(`/assets/${assetId}/queries`),
  execute: (assetId: number, data: QueryRequest) => apiClient.post<Query>(`/assets/${assetId}/queries`, data),
  getById: (id: number) => apiClient.get<Query>(`/queries/${id}`),
  delete: (id: number) => apiClient.delete(`/queries/${id}`),
}

