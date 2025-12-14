import apiClient from './client'
import { Asset } from './assets'

export interface DiscoveryRequest {
  ip: string
  credential_id: number
  template_id?: number | null
}

export const discoveryApi = {
  run: (data: DiscoveryRequest) => apiClient.post<Asset>('/discovery', data),
}

