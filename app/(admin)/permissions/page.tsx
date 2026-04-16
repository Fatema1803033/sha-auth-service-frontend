"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card } from '@/components/ui/card'
import { Plus, Edit, Trash2, Shield, Key, LinkIcon, Code, Activity } from 'lucide-react'
import { permissionApi } from '@/lib/api'
import toast from 'react-hot-toast'

interface AuthPermission {
  id: string | number
  url: string
  action: string
  code: string
  createdAt: string
  updatedAt: string
  deleted?: boolean
  version?: number
  rolePermissions?: any[]
}

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState<AuthPermission[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | number | null>(null)

  useEffect(() => {
    fetchPermissions()
  }, [])

  const fetchPermissions = async () => {
    try {
      setLoading(true)
      console.log('Fetching permissions...')
      
      const response = await permissionApi.getAll()
      console.log('API Response:', response)
      console.log('Response data:', response.data)
      
      // Handle different possible response structures
      let permissionsData: AuthPermission[] = []
      
      if (response.data) {
        const responseData = response.data
        
        // Check different possible structures
        if (responseData.data?.items && Array.isArray(responseData.data.items)) {
          permissionsData = responseData.data.items
        } else if (responseData.data && Array.isArray(responseData.data)) {
          permissionsData = responseData.data
        } else if (responseData.items && Array.isArray(responseData.items)) {
          permissionsData = responseData.items
        } else if (Array.isArray(responseData)) {
          permissionsData = responseData
        } else if (responseData.data) {
          permissionsData = Array.isArray(responseData.data) ? responseData.data : []
        }
        
        // Filter out deleted permissions if backend doesn't filter them
        const activePermissions = permissionsData.filter(permission => !permission.deleted)
        
        console.log('Extracted permissions:', activePermissions)
        setPermissions(activePermissions)
      } else {
        console.error('No data in response:', response)
        toast.error('No data received from server')
      }
    } catch (error: any) {
      console.error('Error fetching permissions:', error)
      
      if (error.response) {
        console.error('Error response:', error.response)
        
        if (error.response.status === 401) {
          toast.error('Session expired. Please login again.')
        } else if (error.response.status === 403) {
          toast.error('You do not have permission to view permissions.')
        } else {
          toast.error(`Error: ${error.response.data?.message || 'Failed to fetch permissions'}`)
        }
      } else if (error.request) {
        toast.error('No response from server. Check network connection.')
      } else {
        toast.error(`Request Error: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string | number) => {
    if (!confirm('Are you sure you want to delete this permission? This action cannot be undone.')) return

    try {
      setDeletingId(id)
      await permissionApi.delete(id)
      toast.success('Permission deleted successfully')
      
      // Update local state
      setPermissions(prev => prev.filter(permission => permission.id !== id))
    } catch (error: any) {
      console.error('Error deleting permission:', error)
      
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
      } else if (error.response?.status === 403) {
        toast.error('You do not have permission to delete permissions.')
      } else if (error.response?.status === 400) {
        toast.error(error.response.data?.message || 'Cannot delete permission. It may be assigned to roles.')
      } else {
        toast.error('Failed to delete permission')
      }
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A'
    
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch (error) {
      return 'Invalid date'
    }
  }

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'get':
        return 'bg-blue-100 text-blue-800'
      case 'post':
        return 'bg-green-100 text-green-800'
      case 'put':
      case 'patch':
        return 'bg-yellow-100 text-yellow-800'
      case 'delete':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const extractModuleFromUrl = (url: string): string => {
    if (!url) return 'Unknown'
    
    // Extract module from URL pattern
    const parts = url.split('/').filter(part => part.length > 0)
    if (parts.length >= 2) {
      // Return the first meaningful part as module
      return parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
    }
    
    return 'General'
  }

  const truncateUrl = (url: string, maxLength: number = 50) => {
    if (url.length <= maxLength) return url
    return url.substring(0, maxLength) + '...'
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <Key className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">API Permissions</h1>
          </div>
          <p className="text-muted-foreground mt-1">
            Manage API endpoint permissions and access controls
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchPermissions} disabled={loading}>
            Refresh
          </Button>
          <Link href="/permissions/assign">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Assign Permission
            </Button>
          </Link>
        </div>
      </div>

      <Card className="border shadow-sm">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">All Permissions</h2>
            </div>
            <div className="text-sm text-muted-foreground">
              {permissions.length} permission{permissions.length !== 1 ? 's' : ''} total
            </div>
          </div>
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Code</TableHead>
              <TableHead className="w-[100px]">Method</TableHead>
              <TableHead>API Endpoint</TableHead>
              <TableHead className="w-[120px]">Module</TableHead>
              <TableHead className="w-[150px]">Created</TableHead>
              <TableHead className="w-[120px]">Roles</TableHead>
              <TableHead className="w-[150px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell className="text-center py-12">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="text-sm text-muted-foreground">Loading permissions...</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : permissions.length === 0 ? (
              <TableRow>
                <TableCell className="text-center py-12">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <Key className="h-12 w-12 text-muted-foreground/50" />
                    <div>
                      <p className="text-lg font-medium">No permissions found</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Get started by creating your first permission
                      </p>
                    </div>
                    <Link href="/permissions/create">
                      <Button className="mt-2">
                        <Plus className="mr-2 h-4 w-4" />
                        Create Permission
                      </Button>
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              permissions.map((permission) => (
                <TableRow key={permission.id} className="group hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Code className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-mono text-sm">{permission.code}</div>
                        <div className="text-xs text-muted-foreground">ID: {permission.id}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getActionColor(permission.action)}`}>
                      {permission.action.toUpperCase()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <LinkIcon className="h-3 w-3 text-muted-foreground" />
                        <span className="font-mono text-sm" title={permission.url}>
                          {truncateUrl(permission.url, 60)}
                        </span>
                      </div>
                      {permission.version && (
                        <div className="text-xs text-muted-foreground">
                          Version: {permission.version}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {extractModuleFromUrl(permission.url)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm">{formatDate(permission.createdAt)}</div>
                      {permission.updatedAt && permission.updatedAt !== permission.createdAt && (
                        <div className="text-xs text-muted-foreground">
                          Updated: {formatDate(permission.updatedAt)}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {permission.rolePermissions && permission.rolePermissions.length > 0 ? (
                        <div className="flex items-center gap-1">
                          <Activity className="h-3 w-3 text-green-600" />
                          <span>{permission.rolePermissions.length} role{permission.rolePermissions.length !== 1 ? 's' : ''}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">No roles</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`/permissions/edit/${permission.id}`}>
                        <Button variant="outline" size="sm" className="h-8">
                          <Edit className="h-3.5 w-3.5 mr-1" />
                          Edit
                        </Button>
                      </Link>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="h-8"
                        onClick={() => handleDelete(permission.id)}
                        disabled={deletingId === permission.id}
                      >
                        {deletingId === permission.id ? (
                          <>
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white mr-1"></div>
                            Deleting...
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-3.5 w-3.5 mr-1" />
                            Delete
                          </>
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        
        {!loading && permissions.length > 0 && (
          <div className="p-4 border-t">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <div>
                Showing {permissions.length} permission{permissions.length !== 1 ? 's' : ''}
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-800">GET</span>
                  <span>Read</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-800">POST</span>
                  <span>Create</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-xs bg-yellow-100 text-yellow-800">PUT/PATCH</span>
                  <span>Update</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-xs bg-red-100 text-red-800">DELETE</span>
                  <span>Delete</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}