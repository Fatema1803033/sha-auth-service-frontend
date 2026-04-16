"use client"

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Shield, 
  Save, 
  RotateCcw, 
  Users, 
  LayoutGrid,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Loader2
} from 'lucide-react'
import { permissionApi, roleApi } from '@/lib/api'
import toast from 'react-hot-toast'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

interface Role {
  id: number
  name: string
  description?: string
}

interface Permission {
  id: number
  url: string
  action: string
  code: string
  selected?: boolean
}

// Permission mapping configuration - Updated to match your actual columns (Create, List, Edit)
const PERMISSION_MAPPINGS = [
  { ids: [1, 2, 3], pageName: 'User' },
  { ids: [4, 5, 6], pageName: 'Role' },
  { ids: [null, 7, 8], pageName: 'Permission' },
]

// Column headers for the permission table - Exactly matching your UI
const COLUMN_HEADERS = ['Page', 'Create', 'List', 'Edit']

export default function PermissionAssignPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roleIdFromUrl = searchParams.get('roleId')
  
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  // Fetch roles and permissions on mount
  useEffect(() => {
    fetchInitialData()
  }, [])

  // Fetch permissions when role is selected
  useEffect(() => {
    if (selectedRoleId) {
      fetchPermissionsByRole(selectedRoleId)
    } else {
      // Reset selections when no role is selected
      setPermissions(prev => prev.map(p => ({ ...p, selected: false })))
    }
  }, [selectedRoleId])

  // Set role from URL if provided
  useEffect(() => {
    if (roleIdFromUrl && roles.length > 0) {
      setSelectedRoleId(roleIdFromUrl)
    }
  }, [roleIdFromUrl, roles])

  const fetchInitialData = async () => {
    try {
      setInitialLoading(true)
      await Promise.all([fetchRoles(), fetchAllPermissions()])
    } catch (error) {
      console.error('Error fetching initial data:', error)
    } finally {
      setInitialLoading(false)
    }
  }

  const fetchRoles = async () => {
    try {
      const response = await roleApi.getAll()
      let rolesData: Role[] = []
      
      if (response.data?.data) {
        rolesData = response.data.data
      } else if (response.data && Array.isArray(response.data)) {
        rolesData = response.data
      }
      
      setRoles(rolesData)
    } catch (error) {
      console.error('Error fetching roles:', error)
      toast.error('Failed to fetch roles')
    }
  }

  const fetchAllPermissions = async () => {
    try {
      const response = await permissionApi.getAll()
      let permissionsData: Permission[] = []
      
      if (response.data?.data) {
        permissionsData = response.data.data
      } else if (response.data && Array.isArray(response.data)) {
        permissionsData = response.data
      }
      
      setPermissions(permissionsData.map(p => ({ ...p, selected: false })))
    } catch (error) {
      console.error('Error fetching permissions:', error)
      toast.error('Failed to fetch permissions')
    }
  }

  const fetchPermissionsByRole = async (roleId: string) => {
    if (!roleId) return
    
    try {
      setLoading(true)
      const response = await permissionApi.getByRole(Number(roleId))
      
      let rolePermissions: Permission[] = []
      
      if (response.data?.data) {
        rolePermissions = response.data.data
      } else if (response.data && Array.isArray(response.data)) {
        rolePermissions = response.data
      }
      
      // Update permissions with selected state
      setPermissions(prev => 
        prev.map(permission => ({
          ...permission,
          selected: rolePermissions.some(rp => rp.id === permission.id)
        }))
      )
    } catch (error) {
      console.error('Error fetching permissions by role:', error)
      toast.error('Failed to fetch role permissions')
    } finally {
      setLoading(false)
    }
  }

  const handleCheckboxChange = (permissionId: number) => {
    setPermissions(prev =>
      prev.map(p => 
        p.id === permissionId ? { ...p, selected: !p.selected } : p
      )
    )
  }

  const handleSelectAll = (checked: boolean) => {
    setPermissions(prev =>
      prev.map(p => ({ ...p, selected: checked }))
    )
  }

  const handleSelectPagePermissions = (pageName: string, checked: boolean) => {
    const pageConfig = PERMISSION_MAPPINGS.find(p => p.pageName === pageName)
    if (!pageConfig) return
    
    const pagePermissionIds = pageConfig.ids.filter((id): id is number => id !== null)
    
    setPermissions(prev =>
      prev.map(p => 
        pagePermissionIds.includes(p.id) ? { ...p, selected: checked } : p
      )
    )
  }

  const handleSubmit = async () => {
    if (!selectedRoleId) {
      toast.error('Please select a role')
      return
    }

    const selectedPermissionIds = permissions
      .filter(p => p.selected)
      .map(p => p.id)

    if (selectedPermissionIds.length === 0) {
      if (!confirm('No permissions selected. This will remove all permissions from this role. Continue?')) {
        return
      }
    }

    const payload = {
      roleIds: [Number(selectedRoleId)],
      permissionIds: selectedPermissionIds
    }

    try {
      setSubmitting(true)
      const response = await permissionApi.assignToRole(payload)
      
      if (response.status === 200) {
        toast.success('Permissions assigned successfully')
        // Refresh the permissions list
        await fetchPermissionsByRole(selectedRoleId)
      } else {
        toast.error('Failed to assign permissions')
      }
    } catch (error: any) {
      console.error('Error assigning permissions:', error)
      toast.error(error.response?.data?.message || 'Failed to assign permissions')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (selectedRoleId) {
      fetchPermissionsByRole(selectedRoleId)
    } else {
      setPermissions(prev => prev.map(p => ({ ...p, selected: false })))
    }
    toast.success('Reset completed')
  }

  const getPermissionById = (id: number | null) => {
    if (id === null) return null
    return permissions.find(p => p.id === id)
  }

  const getActionColor = (action: string) => {
    switch (action?.toLowerCase()) {
      case 'get': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
      case 'post': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
      case 'put':
      case 'patch': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
      case 'delete': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
    }
  }

  // Pagination
  const paginatedMappings = PERMISSION_MAPPINGS.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  )

  const selectedCount = permissions.filter(p => p.selected).length
  const totalCount = permissions.length
  const totalPages = Math.ceil(PERMISSION_MAPPINGS.length / rowsPerPage)

  if (initialLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-20" />
        </div>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Assign Permissions</h1>
          </div>
          <p className="text-muted-foreground mt-1">
            Manage role-based access control by assigning permissions to roles
          </p>
        </div>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>

      {/* Main Card */}
      <Card className="border shadow-sm">
        <div className="p-6 border-b">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Role Selection */}
            <div className="space-y-2">
              <Label htmlFor="role" className="text-sm font-medium">
                Select Role <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedRoleId}
                onValueChange={setSelectedRoleId}
                disabled={loading}
              >
                <SelectTrigger id="role" className="w-full">
                  <SelectValue placeholder="Choose a role to assign permissions" />
                </SelectTrigger>
                <SelectContent className="bg-gray-100">
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id.toString()}>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>{role.name}</span>
                        {role.description && (
                          <span className="text-xs text-muted-foreground">
                            - {role.description}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Selection Summary */}
            <div className="flex items-end justify-end gap-4">
              {selectedRoleId && (
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="px-3 py-1">
                    Selected: {selectedCount} / {totalCount}
                  </Badge>
                  {selectedCount > 0 && (
                    <Badge className="bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-300">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Ready to assign
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>

          {!selectedRoleId && (
            <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-md flex items-center gap-2 text-yellow-800 dark:text-yellow-300">
              <AlertCircle className="h-4 w-4" />
              <p className="text-sm">Please select a role to view and assign permissions</p>
            </div>
          )}
        </div>

        {/* Permissions Table */}
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Loading permissions...</p>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {COLUMN_HEADERS.map((header, index) => (
                    <TableHead key={index} className="whitespace-nowrap bg-muted/50">
                      {header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedMappings.length > 0 ? (
                  paginatedMappings.map((mapping, index) => (
                    <TableRow key={index} className="group hover:bg-muted/50">
                      <TableCell className="font-medium whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <LayoutGrid className="h-4 w-4 text-muted-foreground" />
                          {mapping.pageName}
                        </div>
                      </TableCell>

                      {mapping.ids.map((id, i) => {
                        const permission = getPermissionById(id)
                        
                        if (id === null) {
                          return (
                            <TableCell key={`empty-${i}`} className="text-center">
                              <span className="text-muted-foreground text-xs">—</span>
                            </TableCell>
                          )
                        }

                        if (!permission) {
                          return (
                            <TableCell key={id} className="text-center">
                              <Badge variant="outline" className="text-xs opacity-50">
                                Not found
                              </Badge>
                            </TableCell>
                          )
                        }

                        return (
                          <TableCell key={id} className="text-center">
                            <div className="flex flex-col items-center gap-1">
                              <Checkbox
                                checked={permission.selected || false}
                                onCheckedChange={() => handleCheckboxChange(permission.id)}
                                disabled={!selectedRoleId}
                                className="data-[state=checked]:bg-primary"
                              />
                              <Badge 
                                className={`text-xs ${getActionColor(permission.action)}`}
                                variant="secondary"
                              >
                                {permission.action}
                              </Badge>
                              {/* <span className="text-xs text-muted-foreground hidden group-hover:inline-block">
                                {permission.code}
                              </span> */}
                            </div>
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="text-center py-12">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Shield className="h-12 w-12 text-muted-foreground/50" />
                        <p className="text-lg font-medium">No permission mappings found</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {PERMISSION_MAPPINGS.length > rowsPerPage && (
            <div className="p-4 border-t flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Page {page + 1} of {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= totalPages - 1}
                >
                  Next
                </Button>
                <select
                  className="ml-2 p-1 text-sm border rounded bg-background"
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value))
                    setPage(0)
                  }}
                >
                  <option value={10}>10 rows</option>
                  <option value={25}>25 rows</option>
                  <option value={50}>50 rows</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        {selectedRoleId && (
          <div className="p-4 border-t bg-muted/20">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-sm font-medium mr-2">Quick Select:</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectAll(true)}
              >
                All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectAll(false)}
              >
                None
              </Button>
              <div className="h-4 w-px bg-border mx-2" />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectPagePermissions('User', true)}
              >
                User
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectPagePermissions('Role', true)}
              >
                Role
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSelectPagePermissions('Permission', true)}
              >
                Permission
              </Button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="p-6 border-t bg-muted/10 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={!selectedRoleId || submitting || loading}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedRoleId || submitting || loading}
            className="min-w-[120px]"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Permissions
              </>
            )}
          </Button>
        </div>
      </Card>

    </div>
  )
}