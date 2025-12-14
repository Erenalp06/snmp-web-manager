import { useState, useEffect } from 'react'
import { credentialsApi, Credential } from '../api/credentials'
import { discoveryApi } from '../api/discovery'
import { templatesApi, OIDTemplate } from '../api/oidMappings'
import { useNavigate } from 'react-router-dom'
import { Search, Key, FileText, Network, Loader2 } from 'lucide-react'

export default function DiscoveryPage() {
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [templates, setTemplates] = useState<OIDTemplate[]>([])
  const [selectedCredential, setSelectedCredential] = useState<number>(0)
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null)
  const [ipAddress, setIpAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    loadCredentials()
    loadTemplates()
  }, [])

  const loadCredentials = async () => {
    try {
      const response = await credentialsApi.getAll()
      setCredentials(response.data)
      if (response.data.length > 0) {
        setSelectedCredential(response.data[0].id || 0)
      }
    } catch (error) {
      console.error('Failed to load credentials:', error)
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

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCredential || !ipAddress) {
      alert('Please select a credential and enter an IP address')
      return
    }

    setLoading(true)
    try {
      const response = await discoveryApi.run({
        ip: ipAddress,
        credential_id: selectedCredential,
        template_id: selectedTemplate || undefined,
      })
      // Automatically navigate to asset detail page
      navigate(`/assets/${response.data.id}`)
    } catch (error: any) {
      console.error('Discovery failed:', error)
      alert(`Discovery failed: ${error.response?.data?.error || error.message || 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="px-4 py-6">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-slate-900 rounded-lg">
            <Search className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-3xl font-semibold text-slate-900">Device Discovery</h2>
        </div>
        <p className="text-slate-600 ml-14">Discover and collect information from SNMP-enabled devices</p>
      </div>

      <div className="bg-white shadow-lg rounded-xl border border-slate-200 p-8 max-w-2xl">
        <form onSubmit={handleDiscover} className="space-y-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <Key className="h-4 w-4 text-slate-500" />
              Credential
            </label>
            <select
              value={selectedCredential}
              onChange={(e) => setSelectedCredential(Number(e.target.value))}
              required
              className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors bg-white text-slate-900"
            >
              <option value={0}>Select a credential</option>
              {credentials.map((cred) => (
                <option key={cred.id} value={cred.id}>
                  {cred.name} ({cred.version})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <Network className="h-4 w-4 text-slate-500" />
              IP Address
            </label>
            <input
              type="text"
              required
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
              placeholder="192.168.1.1"
              className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900 placeholder-slate-400"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <FileText className="h-4 w-4 text-slate-500" />
              Template (Optional)
            </label>
            <select
              value={selectedTemplate || ''}
              onChange={(e) => setSelectedTemplate(e.target.value ? Number(e.target.value) : null)}
              className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors bg-white text-slate-900"
            >
              <option value="">None (Use Default MIB-2)</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name} ({template.brand})
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">
              Select a template to use custom OID mappings for this device type
            </p>
          </div>
          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Discovering...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Run Discovery
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

