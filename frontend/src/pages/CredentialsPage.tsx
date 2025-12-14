import { useState, useEffect } from 'react'
import { credentialsApi, Credential } from '../api/credentials'
import { Trash2, Edit, Plus, Key, Loader2, X } from 'lucide-react'

export default function CredentialsPage() {
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Credential | null>(null)
  const [formData, setFormData] = useState<Partial<Credential>>({
    name: '',
    version: 'v2c',
    community: '',
    username: '',
    auth_proto: '',
    auth_key: '',
    priv_proto: '',
    priv_key: '',
  })

  useEffect(() => {
    loadCredentials()
  }, [])

  const loadCredentials = async () => {
    try {
      const response = await credentialsApi.getAll()
      setCredentials(response.data)
    } catch (error) {
      console.error('Failed to load credentials:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editing && editing.id) {
        await credentialsApi.update(editing.id, formData)
      } else {
        await credentialsApi.create(formData as Credential)
      }
      setShowForm(false)
      setEditing(null)
      setFormData({
        name: '',
        version: 'v2c',
        community: '',
        username: '',
        auth_proto: '',
        auth_key: '',
        priv_proto: '',
        priv_key: '',
      })
      loadCredentials()
    } catch (error) {
      console.error('Failed to save credential:', error)
      alert('Failed to save credential')
    }
  }

  const handleEdit = (credential: Credential) => {
    setEditing(credential)
    setFormData(credential)
    setShowForm(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this credential?')) return
    try {
      await credentialsApi.delete(id)
      loadCredentials()
    } catch (error) {
      console.error('Failed to delete credential:', error)
      alert('Failed to delete credential')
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
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-900 rounded-lg">
              <Key className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-3xl font-semibold text-slate-900">SNMP Credentials</h2>
          </div>
          <button
            onClick={() => {
              setShowForm(true)
              setEditing(null)
              setFormData({
                name: '',
                version: 'v2c',
                community: '',
                username: '',
                auth_proto: '',
                auth_key: '',
                priv_proto: '',
                priv_key: '',
              })
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition-colors shadow-lg"
          >
            <Plus className="h-4 w-4" />
            New Credential
          </button>
        </div>
        <p className="text-slate-600 ml-14">Manage SNMP authentication credentials for device access</p>
      </div>

      {showForm && (
        <div className="bg-white shadow-lg rounded-xl border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-slate-900">
              {editing ? 'Edit Credential' : 'New Credential'}
            </h3>
            <button
              onClick={() => {
                setShowForm(false)
                setEditing(null)
              }}
              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Version</label>
              <select
                value={formData.version}
                onChange={(e) => setFormData({ ...formData, version: e.target.value as 'v2c' | 'v3' })}
                className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors bg-white text-slate-900"
              >
                <option value="v2c">v2c</option>
                <option value="v3">v3</option>
              </select>
            </div>
            {formData.version === 'v2c' ? (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Community</label>
                <input
                  type="text"
                  required
                  value={formData.community}
                  onChange={(e) => setFormData({ ...formData, community: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Username</label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Auth Protocol</label>
                  <select
                    value={formData.auth_proto}
                    onChange={(e) => setFormData({ ...formData, auth_proto: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors bg-white text-slate-900"
                  >
                    <option value="">None</option>
                    <option value="MD5">MD5</option>
                    <option value="SHA">SHA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Auth Key</label>
                  <input
                    type="password"
                    value={formData.auth_key}
                    onChange={(e) => setFormData({ ...formData, auth_key: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Privacy Protocol</label>
                  <select
                    value={formData.priv_proto}
                    onChange={(e) => setFormData({ ...formData, priv_proto: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors bg-white text-slate-900"
                  >
                    <option value="">None</option>
                    <option value="DES">DES</option>
                    <option value="AES">AES</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Privacy Key</label>
                  <input
                    type="password"
                    value={formData.priv_key}
                    onChange={(e) => setFormData({ ...formData, priv_key: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900"
                  />
                </div>
              </>
            )}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditing(null)
                }}
                className="px-6 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors shadow-lg"
              >
                {editing ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white shadow-lg rounded-xl border border-slate-200 overflow-hidden">
        {credentials.length === 0 ? (
          <div className="text-center py-16">
            <Key className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No credentials found</p>
            <p className="text-slate-400 text-sm mt-2">Create a credential to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Version</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Community/Username</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {credentials.map((cred) => (
                  <tr key={cred.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{cred.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{cred.version}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {cred.version === 'v2c' ? cred.community : cred.username}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(cred)}
                          className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit credential"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => cred.id && handleDelete(cred.id)}
                          className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Delete credential"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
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

