import apiClient from './client'

export const configApi = {
  get: (assetId: number) => apiClient.get<{ config: string }>(`/assets/${assetId}/config`),
  update: (assetId: number, config: string) => apiClient.put(`/assets/${assetId}/config`, { config }),
}

