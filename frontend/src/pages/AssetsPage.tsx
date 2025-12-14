import { useState, useEffect } from 'react'
import { assetsApi, Asset } from '../api/assets'
import { useNavigate } from 'react-router-dom'
import { Trash2, Server, Loader2, Network } from 'lucide-react'

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadAssets()
  }, [])

  const loadAssets = async () => {
    try {
      const response = await assetsApi.getAll()
      setAssets(response.data)
    } catch (error) {
      console.error('Failed to load assets:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this asset?')) return
    try {
      await assetsApi.delete(id)
      loadAssets()
    } catch (error) {
      console.error('Failed to delete asset:', error)
      alert('Failed to delete asset')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-slate-500" />
      </div>
    )
  }

  return (
    <div className="px-4 py-6">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-slate-900 rounded-lg">
            <Server className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-3xl font-semibold text-slate-900">Discovered Assets</h2>
        </div>
        <p className="text-slate-600 ml-14">Manage and monitor your SNMP-enabled network devices</p>
      </div>

      <div className="bg-white shadow-lg rounded-xl border border-slate-200 overflow-hidden">
        {assets.length === 0 ? (
          <div className="text-center py-16">
            <Network className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No assets found</p>
            <p className="text-slate-400 text-sm mt-2">Run a discovery to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">IP Address</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Hostname</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">System Description</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Credential</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {assets.map((asset) => (
                  <tr 
                    key={asset.id} 
                    className="hover:bg-slate-50 cursor-pointer transition-colors" 
                    onClick={() => navigate(`/assets/${asset.id}`)}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Network className="h-4 w-4 text-slate-500" />
                        <span className="text-sm font-medium text-slate-900">{asset.ip_address}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{asset.hostname || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 max-w-md truncate">{asset.sys_descr || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{asset.credential.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleDelete(asset.id)}
                        className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Delete asset"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

