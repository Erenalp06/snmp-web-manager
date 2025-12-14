import { useState, useEffect } from 'react'
import { templatesApi, OIDTemplate } from '../api/oidMappings'
import { Trash2, Edit, Plus, X, FileText, Loader2 } from 'lucide-react'

interface MappingEntry {
  fieldName: string
  oid: string
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<OIDTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<OIDTemplate | null>(null)
  const [mappingMode, setMappingMode] = useState<'json' | 'manual'>('json')
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    mappings: '{\n  "sysDescr": "1.3.6.1.2.1.1.1.0",\n  "sysObjectID": "1.3.6.1.2.1.1.2.0",\n  "sysUpTime": "1.3.6.1.2.1.1.3.0",\n  "sysContact": "1.3.6.1.2.1.1.4.0",\n  "sysName": "1.3.6.1.2.1.1.5.0",\n  "sysLocation": "1.3.6.1.2.1.1.6.0"\n}',
  })
  const [manualMappings, setManualMappings] = useState<MappingEntry[]>([
    { fieldName: 'sysDescr', oid: '1.3.6.1.2.1.1.1.0' },
    { fieldName: 'sysObjectID', oid: '1.3.6.1.2.1.1.2.0' },
    { fieldName: 'sysUpTime', oid: '1.3.6.1.2.1.1.3.0' },
    { fieldName: 'sysContact', oid: '1.3.6.1.2.1.1.4.0' },
    { fieldName: 'sysName', oid: '1.3.6.1.2.1.1.5.0' },
    { fieldName: 'sysLocation', oid: '1.3.6.1.2.1.1.6.0' },
  ])

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = async () => {
    try {
      const response = await templatesApi.getAll()
      setTemplates(response.data)
    } catch (error) {
      console.error('Failed to load templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      let mappingsJson: string
      
      if (mappingMode === 'json') {
        // Validate JSON
        JSON.parse(formData.mappings)
        mappingsJson = formData.mappings
      } else {
        // Convert manual mappings to JSON
        const mappingsObj: Record<string, string> = {}
        manualMappings.forEach(m => {
          if (m.fieldName.trim() && m.oid.trim()) {
            mappingsObj[m.fieldName.trim()] = m.oid.trim()
          }
        })
        mappingsJson = JSON.stringify(mappingsObj, null, 2)
      }
      
      const submitData = {
        name: formData.name,
        brand: formData.brand,
        mappings: mappingsJson,
      }
      
      if (editing && editing.id) {
        await templatesApi.update(editing.id, submitData)
      } else {
        await templatesApi.create(submitData)
      }
      setShowForm(false)
      setEditing(null)
      setFormData({
        name: '',
        brand: '',
        mappings: '{\n  "sysDescr": "1.3.6.1.2.1.1.1.0",\n  "sysObjectID": "1.3.6.1.2.1.1.2.0",\n  "sysUpTime": "1.3.6.1.2.1.1.3.0",\n  "sysContact": "1.3.6.1.2.1.1.4.0",\n  "sysName": "1.3.6.1.2.1.1.5.0",\n  "sysLocation": "1.3.6.1.2.1.1.6.0"\n}',
      })
      setManualMappings([
        { fieldName: 'sysDescr', oid: '1.3.6.1.2.1.1.1.0' },
        { fieldName: 'sysObjectID', oid: '1.3.6.1.2.1.1.2.0' },
        { fieldName: 'sysUpTime', oid: '1.3.6.1.2.1.1.3.0' },
        { fieldName: 'sysContact', oid: '1.3.6.1.2.1.1.4.0' },
        { fieldName: 'sysName', oid: '1.3.6.1.2.1.1.5.0' },
        { fieldName: 'sysLocation', oid: '1.3.6.1.2.1.1.6.0' },
      ])
      setMappingMode('json')
      loadTemplates()
    } catch (error: any) {
      if (error.message && error.message.includes('JSON')) {
        alert('Invalid JSON format in mappings')
      } else {
        console.error('Failed to save template:', error)
        alert('Failed to save template')
      }
    }
  }

  const handleEdit = (template: OIDTemplate) => {
    setEditing(template)
    const parsedMappings = JSON.parse(template.mappings)
    setFormData({
      name: template.name,
      brand: template.brand,
      mappings: JSON.stringify(parsedMappings, null, 2),
    })
    // Convert to manual mappings format
    const manualEntries: MappingEntry[] = Object.entries(parsedMappings).map(([fieldName, oid]) => ({
      fieldName: fieldName as string,
      oid: oid as string,
    }))
    setManualMappings(manualEntries.length > 0 ? manualEntries : [{ fieldName: '', oid: '' }])
    setMappingMode('json')
    setShowForm(true)
  }

  const addManualMapping = () => {
    setManualMappings([...manualMappings, { fieldName: '', oid: '' }])
  }

  const removeManualMapping = (index: number) => {
    setManualMappings(manualMappings.filter((_, i) => i !== index))
  }

  const updateManualMapping = (index: number, field: 'fieldName' | 'oid', value: string) => {
    const updated = [...manualMappings]
    updated[index] = { ...updated[index], [field]: value }
    setManualMappings(updated)
  }

  const syncModes = (targetMode: 'json' | 'manual') => {
    if (targetMode === 'manual') {
      // Convert JSON to manual mappings
      try {
        const parsed = JSON.parse(formData.mappings)
        const manualEntries: MappingEntry[] = Object.entries(parsed).map(([fieldName, oid]) => ({
          fieldName: fieldName as string,
          oid: oid as string,
        }))
        setManualMappings(manualEntries.length > 0 ? manualEntries : [{ fieldName: '', oid: '' }])
      } catch (e) {
        // Invalid JSON, ignore
      }
    } else {
      // Convert manual mappings to JSON
      const mappingsObj: Record<string, string> = {}
      manualMappings.forEach(m => {
        if (m.fieldName.trim() && m.oid.trim()) {
          mappingsObj[m.fieldName.trim()] = m.oid.trim()
        }
      })
      setFormData({ ...formData, mappings: JSON.stringify(mappingsObj, null, 2) })
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this template?')) return
    try {
      await templatesApi.delete(id)
      loadTemplates()
    } catch (error) {
      console.error('Failed to delete template:', error)
      alert('Failed to delete template')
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
              <FileText className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-3xl font-semibold text-slate-900">OID Templates</h2>
          </div>
          <button
            onClick={() => {
              setShowForm(true)
              setEditing(null)
              setFormData({
                name: '',
                brand: '',
                mappings: '{\n  "sysDescr": "1.3.6.1.2.1.1.1.0",\n  "sysObjectID": "1.3.6.1.2.1.1.2.0",\n  "sysUpTime": "1.3.6.1.2.1.1.3.0",\n  "sysContact": "1.3.6.1.2.1.1.4.0",\n  "sysName": "1.3.6.1.2.1.1.5.0",\n  "sysLocation": "1.3.6.1.2.1.1.6.0"\n}',
              })
              setManualMappings([
                { fieldName: 'sysDescr', oid: '1.3.6.1.2.1.1.1.0' },
                { fieldName: 'sysObjectID', oid: '1.3.6.1.2.1.1.2.0' },
                { fieldName: 'sysUpTime', oid: '1.3.6.1.2.1.1.3.0' },
                { fieldName: 'sysContact', oid: '1.3.6.1.2.1.1.4.0' },
                { fieldName: 'sysName', oid: '1.3.6.1.2.1.1.5.0' },
                { fieldName: 'sysLocation', oid: '1.3.6.1.2.1.1.6.0' },
              ])
              setMappingMode('json')
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition-colors shadow-lg"
          >
            <Plus className="h-4 w-4" />
            New Template
          </button>
        </div>
        <p className="text-slate-600 ml-14">Define custom OID mappings for different device types</p>
      </div>

      {showForm && (
        <div className="bg-white shadow-lg rounded-xl border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-slate-900">
              {editing ? 'Edit Template' : 'New Template'}
            </h3>
            <button
              onClick={() => {
                setShowForm(false)
                setEditing(null)
                setMappingMode('json')
              }}
              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Template Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Cisco Standard"
                className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Brand</label>
              <input
                type="text"
                required
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                placeholder="e.g., Cisco, Aselsan"
                className="w-full border border-slate-300 rounded-lg shadow-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-colors text-slate-900"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">OID Mappings</label>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      syncModes('json')
                      setMappingMode('json')
                    }}
                    className={`px-3 py-1 text-xs rounded ${
                      mappingMode === 'json'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    JSON Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      syncModes('manual')
                      setMappingMode('manual')
                    }}
                    className={`px-3 py-1 text-xs rounded ${
                      mappingMode === 'manual'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    Manual Mode
                  </button>
                </div>
              </div>

              {mappingMode === 'json' ? (
                <>
                  <textarea
                    required
                    value={formData.mappings}
                    onChange={(e) => setFormData({ ...formData, mappings: e.target.value })}
                    rows={12}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm"
                    placeholder='{"sysDescr": "1.3.6.1.2.1.1.1.0", ...}'
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Format: {"{"} "fieldName": "oid", ... {"}"}
                  </p>
                </>
              ) : (
                <div className="mt-1 space-y-2">
                  <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-700 mb-2">
                    <div className="col-span-5">Field Name</div>
                    <div className="col-span-6">OID</div>
                    <div className="col-span-1"></div>
                  </div>
                  {manualMappings.map((mapping, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={mapping.fieldName}
                        onChange={(e) => updateManualMapping(index, 'fieldName', e.target.value)}
                        placeholder="e.g., sysDescr"
                        className="col-span-5 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                      />
                      <input
                        type="text"
                        value={mapping.oid}
                        onChange={(e) => updateManualMapping(index, 'oid', e.target.value)}
                        placeholder="e.g., 1.3.6.1.2.1.1.1.0"
                        className="col-span-6 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => removeManualMapping(index)}
                        className="col-span-1 flex items-center justify-center text-red-600 hover:text-red-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addManualMapping}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Mapping
                  </button>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditing(null)
                  setMappingMode('json')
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
        {templates.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No templates found</p>
            <p className="text-slate-400 text-sm mt-2">Create a template to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Brand</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">Mappings</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {templates.map((template) => (
                  <tr key={template.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{template.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{template.brand}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      <pre className="text-xs bg-slate-50 p-2 rounded max-w-md overflow-auto border border-slate-200">
                        {template.mappings}
                      </pre>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(template)}
                          className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit template"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(template.id)}
                          className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Delete template"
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

