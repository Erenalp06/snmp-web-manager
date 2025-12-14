import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { assetsApi, Asset } from '../api/assets'
import { queriesApi, Query, QueryRequest } from '../api/queries'
import { discoveryApi } from '../api/discovery'
import { configApi } from '../api/config'
import { oidAliasesApi, OIDAlias } from '../api/oidAliases'
import { templatesApi, OIDTemplate } from '../api/oidMappings'
import { Trash2, Eye, Copy, X, RefreshCw, Settings } from 'lucide-react'

export default function AssetDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [asset, setAsset] = useState<Asset | null>(null)
  const [queries, setQueries] = useState<Query[]>([])
  const [loading, setLoading] = useState(true)
  const [queryLoading, setQueryLoading] = useState(false)
  const [rediscoverLoading, setRediscoverLoading] = useState(false)
  const [selectedQuery, setSelectedQuery] = useState<Query | null>(null)
  const [activeTab, setActiveTab] = useState<'details' | 'queries' | 'config'>('details')
  const [editingAlias, setEditingAlias] = useState<{ oid: string; alias: string } | null>(null)
  const [config, setConfig] = useState('')
  const [configLoading, setConfigLoading] = useState(false)
  const [oidAliases, setOidAliases] = useState<OIDAlias[]>([])
  const [templates, setTemplates] = useState<OIDTemplate[]>([])
  const [templateLoading, setTemplateLoading] = useState(false)
  const [formData, setFormData] = useState<QueryRequest>({
    name: '',
    oid: '',
    type: 'WALK',
  })

  useEffect(() => {
    if (id) {
      loadAsset()
      loadQueries()
      loadConfig()
      loadOIDAliases()
      loadTemplates()
    }
  }, [id])

  const loadAsset = async () => {
    if (!id) return
    try {
      const response = await assetsApi.getById(Number(id))
      setAsset(response.data)
    } catch (error) {
      console.error('Failed to load asset:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadQueries = async () => {
    if (!id) return
    try {
      const response = await queriesApi.getByAsset(Number(id))
      setQueries(response.data)
    } catch (error) {
      console.error('Failed to load queries:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !formData.name || !formData.oid) {
      alert('Please fill in all fields')
      return
    }

    setQueryLoading(true)
    try {
      await queriesApi.execute(Number(id), formData)
      setFormData({ name: '', oid: '', type: 'WALK' })
      loadQueries()
    } catch (error: any) {
      console.error('Query failed:', error)
      alert(`Query failed: ${error.response?.data?.error || error.message || 'Unknown error'}`)
      loadQueries() // Still reload to show the failed query
    } finally {
      setQueryLoading(false)
    }
  }

  const handleDeleteQuery = async (queryId: number) => {
    if (!confirm('Are you sure you want to delete this query?')) return
    try {
      await queriesApi.delete(queryId)
      loadQueries()
    } catch (error) {
      console.error('Failed to delete query:', error)
      alert('Failed to delete query')
    }
  }

  const loadConfig = async () => {
    if (!id) return
    try {
      const response = await configApi.get(Number(id))
      setConfig(response.data.config || '')
    } catch (error) {
      console.error('Failed to load config:', error)
    }
  }

  const loadOIDAliases = async () => {
    if (!id) return
    try {
      const response = await oidAliasesApi.getByAsset(Number(id))
      setOidAliases(response.data)
    } catch (error) {
      console.error('Failed to load OID aliases:', error)
    }
  }

  const loadTemplates = async () => {
    try {
      const response = await templatesApi.getAll()
      setTemplates(response.data)
    } catch (error) {
      console.error('Failed to load templates:', error)
    }
  }

  const handleUpdateTemplate = async (templateId: number | null) => {
    if (!id) return
    setTemplateLoading(true)
    try {
      await assetsApi.updateTemplate(Number(id), templateId)
      await loadAsset()
      alert('Template updated successfully!')
    } catch (error: any) {
      console.error('Failed to update template:', error)
      alert(`Failed to update template: ${error.response?.data?.error || error.message || 'Unknown error'}`)
    } finally {
      setTemplateLoading(false)
    }
  }

  const handleSaveConfig = async () => {
    if (!id) return
    setConfigLoading(true)
    try {
      await configApi.update(Number(id), config)
      alert('Config saved successfully!')
    } catch (error: any) {
      console.error('Failed to save config:', error)
      alert(`Failed to save config: ${error.response?.data?.error || error.message || 'Unknown error'}`)
    } finally {
      setConfigLoading(false)
    }
  }


  const handleRediscover = async () => {
    if (!asset) return
    
    setRediscoverLoading(true)
    try {
      await discoveryApi.run({
        ip: asset.ip_address,
        credential_id: asset.credential_id,
        template_id: asset.template_id || undefined,
      })
      // Reload asset to show updated information
      await loadAsset()
      alert('Asset rediscovered successfully!')
    } catch (error: any) {
      console.error('Rediscovery failed:', error)
      alert(`Rediscovery failed: ${error.response?.data?.error || error.message || 'Unknown error'}`)
    } finally {
      setRediscoverLoading(false)
    }
  }

  const handleCopyResult = (text: string) => {
    navigator.clipboard.writeText(text)
    alert('Result copied to clipboard!')
  }

  const getResultPreview = (result: string, maxLines: number = 3): string => {
    if (!result) return '-'
    const lines = result.split('\n')
    if (lines.length <= maxLines) return result
    return lines.slice(0, maxLines).join('\n') + '\n...'
  }

  if (loading) {
    return <div className="text-center py-8">Loading...</div>
  }

  if (!asset) {
    return <div className="text-center py-8">Asset not found</div>
  }

  return (
    <div className="px-4 py-6">
      <button
        onClick={() => navigate('/assets')}
        className="text-indigo-600 hover:text-indigo-900 mb-4"
      >
        ← Back to Assets
      </button>

      <div className="bg-white shadow rounded-lg mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('details')}
              className={`py-4 px-6 text-sm font-medium border-b-2 ${
                activeTab === 'details'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Details
            </button>
            <button
              onClick={() => setActiveTab('queries')}
              className={`py-4 px-6 text-sm font-medium border-b-2 ${
                activeTab === 'queries'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Queries
            </button>
            <button
              onClick={() => setActiveTab('config')}
              className={`py-4 px-6 text-sm font-medium border-b-2 ${
                activeTab === 'config'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Settings className="h-4 w-4 inline mr-1" />
              Config
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'details' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-900">Asset Details</h2>
                <button
                  onClick={handleRediscover}
                  disabled={rediscoverLoading || !asset}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${rediscoverLoading ? 'animate-spin' : ''}`} />
                  {rediscoverLoading ? 'Rediscovering...' : 'Re-discover'}
                </button>
              </div>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-gray-500">IP Address</dt>
            <dd className="mt-1 text-sm text-gray-900">{asset.ip_address}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Hostname</dt>
            <dd className="mt-1 text-sm text-gray-900">{asset.hostname || '-'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">System Name</dt>
            <dd className="mt-1 text-sm text-gray-900">{asset.sys_name || '-'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">System Description</dt>
            <dd className="mt-1 text-sm text-gray-900 break-words">{asset.sys_descr || '-'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">System Object ID</dt>
            <dd className="mt-1 text-sm text-gray-900 font-mono">{asset.sys_object_id || '-'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">System Uptime</dt>
            <dd className="mt-1 text-sm text-gray-900">{asset.sys_up_time || '-'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">System Contact</dt>
            <dd className="mt-1 text-sm text-gray-900">{asset.sys_contact || '-'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">System Location</dt>
            <dd className="mt-1 text-sm text-gray-900">{asset.sys_location || '-'}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Credential</dt>
            <dd className="mt-1 text-sm text-gray-900">{asset.credential.name} ({asset.credential.version})</dd>
          </div>
        </dl>

              <div className="mt-8 border-t border-gray-200 pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Template Selection</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Select a template to use custom OID mappings for this device type. The template will be used during discovery and query operations.
                </p>

                <div className="bg-gray-50 p-4 rounded-lg mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Template</label>
                  <select
                    value={asset.template_id || ''}
                    onChange={(e) => handleUpdateTemplate(e.target.value ? Number(e.target.value) : null)}
                    disabled={templateLoading}
                    className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50"
                  >
                    <option value="">None (Use Default MIB-2)</option>
                    {templates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name} ({template.brand})
                      </option>
                    ))}
                  </select>
                  {asset.template && (
                    <div className="mt-3 text-sm text-gray-600">
                      <p className="font-medium">Template: {asset.template.name}</p>
                      <p className="text-xs mt-1">Brand: {asset.template.brand}</p>
                    </div>
                  )}
                </div>

                {/* Template OID Values Table */}
                {asset.template && asset.template.mappings && (
                  <div className="mt-6">
                    <h4 className="text-md font-medium text-gray-900 mb-3">Template OID Values</h4>
                    <div className="bg-white shadow overflow-hidden sm:rounded-md">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Field Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">OID</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {(() => {
                            try {
                              const mappings = JSON.parse(asset.template.mappings)
                              // Parse template_data if available
                              let templateData: Record<string, any> = {}
                              if (asset.template_data) {
                                try {
                                  templateData = JSON.parse(asset.template_data)
                                } catch (e) {
                                  // Ignore parse errors
                                }
                              }
                              return Object.entries(mappings).map(([fieldName, oid]) => {
                                // First try template_data (includes custom fields), then fallback to asset properties
                                let value: any = templateData[fieldName]
                                if (!value) {
                                  // Map field names to asset properties
                                  switch (fieldName) {
                                    case 'sysDescr':
                                      value = asset.sys_descr || '-'
                                      break
                                    case 'sysObjectID':
                                      value = asset.sys_object_id || '-'
                                      break
                                    case 'sysUpTime':
                                      value = asset.sys_up_time || '-'
                                      break
                                    case 'sysContact':
                                      value = asset.sys_contact || '-'
                                      break
                                    case 'sysName':
                                      value = asset.sys_name || '-'
                                      break
                                    case 'sysLocation':
                                      value = asset.sys_location || '-'
                                      break
                                    default:
                                      value = '-'
                                  }
                                }
                                
                                // Handle array format (WALK results)
                                const isArray = Array.isArray(value)
                                const displayValue = isArray 
                                  ? value.map((item: any) => {
                                      if (typeof item === 'object' && item.oid && item.value) {
                                        return `${item.oid} = ${item.value}`
                                      }
                                      return String(item)
                                    }).join('\n')
                                  : String(value)
                                
                                return (
                                  <tr key={fieldName}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{fieldName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500">{oid as string}</td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                      <div className="max-w-2xl">
                                        <pre className="whitespace-pre-wrap break-words font-mono text-xs bg-gray-50 p-2 rounded border border-gray-200 overflow-auto max-h-96">
                                          {displayValue}
                                        </pre>
                                        {isArray && (
                                          <div className="mt-1 text-xs text-gray-400">
                                            {value.length} result(s) from WALK
                                          </div>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                )
                              })
                            } catch (e) {
                              return (
                                <tr>
                                  <td colSpan={3} className="px-6 py-4 text-sm text-gray-500 text-center">
                                    Invalid template mappings format
                                  </td>
                                </tr>
                              )
                            }
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'queries' && (
            <div>
              <h3 className="text-lg font-medium mb-4">Execute SNMP Query</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Query Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., System Uptime"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">OID</label>
            <input
              type="text"
              required
              value={formData.oid}
              onChange={(e) => setFormData({ ...formData, oid: e.target.value })}
              placeholder="e.g., 1.3.6.1.2.1.1.3.0"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Query Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as 'GET' | 'WALK' })}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="WALK">WALK</option>
            </select>
          </div>
          <div>
            <button
              type="submit"
              disabled={queryLoading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {queryLoading ? 'Executing...' : 'Execute Query'}
            </button>
          </div>
        </form>

              <div className="mt-6">
                <h3 className="text-lg font-medium mb-4">Query History</h3>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">OID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Result</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {queries.map((query) => (
              <tr key={query.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{query.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">{query.oid}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{query.type}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {query.success ? (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      Success
                    </span>
                  ) : (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                      Failed
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {query.success ? (
                    <div className="space-y-2">
                      <pre className="whitespace-pre-wrap text-xs bg-gray-50 p-2 rounded max-w-md max-h-24 overflow-auto border border-gray-200">
                        {getResultPreview(query.result || '-')}
                      </pre>
                      {query.result && query.result.split('\n').length > 3 && (
                        <button
                          onClick={() => setSelectedQuery(query)}
                          className="inline-flex items-center px-2 py-1 text-xs font-medium text-indigo-600 hover:text-indigo-900"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View Full Result
                        </button>
                      )}
                    </div>
                  ) : (
                    <div>
                      <span className="text-red-600 text-xs">{query.error_msg}</span>
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(query.created_at).toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => handleDeleteQuery(query.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    <Trash2 className="h-4 w-4 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {queries.length === 0 && (
          <div className="text-center py-8 text-gray-500">No queries yet. Execute a query to get started.</div>
        )}
              </div>
            </div>
          )}

          {activeTab === 'config' && (
            <div>
              <h3 className="text-lg font-medium mb-4">Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Config Content</label>
                  <textarea
                    value={config}
                    onChange={(e) => setConfig(e.target.value)}
                    rows={20}
                    className="block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm"
                    placeholder="Paste your configuration here..."
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={handleSaveConfig}
                    disabled={configLoading}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    {configLoading ? 'Saving...' : 'Save Config'}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Result Modal */}
      {selectedQuery && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" onClick={() => { setSelectedQuery(null); setEditingAlias(null) }}>
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Query Result: {selectedQuery.name}
              </h3>
              <button
                onClick={() => { setSelectedQuery(null); setEditingAlias(null) }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mb-2 text-sm text-gray-600">
              <span className="font-mono">{selectedQuery.oid}</span> ({selectedQuery.type})
            </div>
            <div className="relative mb-4">
              <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded border border-gray-200 max-h-96 overflow-auto font-mono">
                {selectedQuery.success ? (() => {
                  // Apply aliases to the result in real-time
                  if (!selectedQuery.result) return selectedQuery.result
                  let formattedResult = selectedQuery.result
                  oidAliases.forEach(alias => {
                    if (alias.oid && alias.alias) {
                      // Replace OID with alias (OID) format: OID = Value -> alias (OID) = Value
                      // Match OID at the start of line or after newline, followed by " = "
                      const oidPattern = new RegExp(`^(${alias.oid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}) = `, 'gm')
                      formattedResult = formattedResult.replace(oidPattern, `${alias.alias} (${alias.oid}) = `)
                    }
                  })
                  return formattedResult
                })() : selectedQuery.error_msg}
              </pre>
              <button
                onClick={() => {
                  const result = selectedQuery.success ? (() => {
                    let formattedResult = selectedQuery.result || ''
                    oidAliases.forEach(alias => {
                      if (alias.oid && alias.alias) {
                        const oidPattern = new RegExp(`^(${alias.oid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}) = `, 'gm')
                        formattedResult = formattedResult.replace(oidPattern, `${alias.alias} (${alias.oid}) = `)
                      }
                    })
                    return formattedResult
                  })() : selectedQuery.error_msg
                  handleCopyResult(result)
                }}
                className="absolute top-2 right-2 inline-flex items-center px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded shadow-sm"
              >
                <Copy className="h-3 w-3 mr-1" />
                Copy
              </button>
            </div>
            
            {/* Alias Editor */}
            {selectedQuery.success && (
              <div className="border-t border-gray-200 pt-4 mt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Quick Alias Editor</h4>
                <div className="bg-gray-50 p-3 rounded">
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">OID</label>
                      <input
                        type="text"
                        value={editingAlias?.oid || ''}
                        onChange={(e) => setEditingAlias({ ...(editingAlias || { oid: '', alias: '' }), oid: e.target.value })}
                        placeholder="e.g., 1.3.6.1.2.1.1.1.0"
                        className="block w-full border border-gray-300 rounded-md shadow-sm py-1 px-2 text-xs focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Alias Name</label>
                      <input
                        type="text"
                        value={editingAlias?.alias || ''}
                        onChange={(e) => setEditingAlias({ ...(editingAlias || { oid: '', alias: '' }), alias: e.target.value })}
                        placeholder="e.g., System Description"
                        className="block w-full border border-gray-300 rounded-md shadow-sm py-1 px-2 text-xs focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      />
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      if (!id || !editingAlias?.oid || !editingAlias?.alias) {
                        alert('Please fill in both OID and Alias')
                        return
                      }
                      try {
                        await oidAliasesApi.create(Number(id), editingAlias)
                        setEditingAlias(null)
                        await loadOIDAliases()
                        // Refresh the query list to get updated results with aliases
                        await loadQueries()
                        // Update the selected query if modal is open
                        if (selectedQuery) {
                          const updatedQueries = await queriesApi.getByAsset(Number(id))
                          const updatedQuery = updatedQueries.data.find(q => q.id === selectedQuery.id)
                          if (updatedQuery) {
                            setSelectedQuery(updatedQuery)
                          }
                        }
                        alert('Alias saved! Result updated.')
                      } catch (error: any) {
                        alert(`Failed to save alias: ${error.response?.data?.error || error.message}`)
                      }
                    }}
                    className="px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded"
                  >
                    Save Alias
                  </button>
                </div>
              </div>
            )}
            
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => { setSelectedQuery(null); setEditingAlias(null) }}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

