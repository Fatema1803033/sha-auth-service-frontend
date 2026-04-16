"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card } from '@/components/ui/card'
import { Plus, Edit, Trash2, Key, Shield, CheckCircle, XCircle, Users, ToggleLeft, ToggleRight } from 'lucide-react'
import { roleApi, permissionApi } from '@/lib/api'
import toast from 'react-hot-toast'
import type { Role, Permission } from '@/types'

interface RolePermission {
  id: string | number
  authPermission: Permission
  active: boolean
  assignedDate: string
  assignedBy: number | null
}

interface AuthRole {
  id: string | number
  name: string
  active: boolean
  remarks: string | null
  createdAt: string
  updatedAt: string
  rolePermissions?: RolePermission[]
  userCount?: number
}

export default function RolesPage() {
  const [roles, setRoles] = useState<AuthRole[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | number | null>(null)
  const [deletingId, setDeletingId] = useState<string | number | null>(null)
  const [permissions, setPermissions] = useState<Permission[]>([])

  useEffect(() => {
    fetchRoles()
    fetchPermissions()
  }, [])

  const fetchRoles = async () => {
    try {
      setLoading(true)
      console.log('Fetching roles...')
      
      const response = await roleApi.getAll()
      console.log('API Response:', response)
      console.log('Response data:', response.data)
      
      // Handle different possible response structures
      let rolesData: AuthRole[] = []
      
      if (response.data) {
        const responseData = response.data
        
        // Check different possible structures
        if (responseData.data?.items && Array.isArray(responseData.data.items)) {
          rolesData = responseData.data.items
        } else if (responseData.data && Array.isArray(responseData.data)) {
          rolesData = responseData.data
        } else if (responseData.items && Array.isArray(responseData.items)) {
          rolesData = responseData.items
        } else if (Array.isArray(responseData)) {
          rolesData = responseData
        } else if (responseData.data) {
          rolesData = Array.isArray(responseData.data) ? responseData.data : []
        }
        
        console.log('Extracted roles:', rolesData)
        setRoles(rolesData)
      } else {
        console.error('No data in response:', response)
        toast.error('No data received from server')
      }
    } catch (error: any) {
      console.error('Error fetching roles:', error)
      
      if (error.response) {
        console.error('Error response:', error.response)
        
        if (error.response.status === 401) {
          toast.error('Session expired. Please login again.')
        } else if (error.response.status === 403) {
          toast.error('You do not have permission to view roles.')
        } else {
          toast.error(`Error: ${error.response.data?.message || 'Failed to fetch roles'}`)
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

  const fetchPermissions = async () => {
    try {
      const response = await permissionApi.getAll()
      if (response.data?.data?.items) {
        setPermissions(response.data.data.items)
      } else if (Array.isArray(response.data)) {
        setPermissions(response.data)
      }
    } catch (error) {
      console.error('Error fetching permissions:', error)
    }
  }

  const handleStatusToggle = async (role: AuthRole) => {
    try {
      setUpdatingId(role.id)
      
      console.log('Toggling status for role ID:', role.id)
      
      // Call the update-status API with just the ID as query parameter
      // Based on your backend: @RequestParam Long id
      const response = await roleApi.updateStatus(role.id)
      
      console.log('Status update response:', response)
      
      // Check if the response indicates success
      if (response.data?.responseStatus === 'OK' || response.status === 200) {
        // Update local state
        setRoles(prev => prev.map(r => 
          r.id === role.id ? { ...r, active: !r.active } : r
        ))
        
        toast.success(`Role ${!role.active ? 'activated' : 'deactivated'} successfully`)
      } else {
        toast.error(response.data?.message || 'Failed to update role status')
      }
    } catch (error: any) {
      console.error('Error updating role status:', error)
      
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
      } else if (error.response?.status === 403) {
        toast.error('You do not have permission to update roles.')
      } else if (error.response?.status === 404) {
        toast.error('Role not found')
      } else {
        toast.error(error.response?.data?.message || 'Failed to update role status')
      }
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDelete = async (id: string | number) => {
    if (!confirm('Are you sure you want to delete this role? This action cannot be undone.')) return

    try {
      setDeletingId(id)
      await roleApi.delete(id)
      toast.success('Role deleted successfully')
      
      // Update local state
      setRoles(prev => prev.filter(role => role.id !== id))
    } catch (error: any) {
      console.error('Error deleting role:', error)
      
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
      } else if (error.response?.status === 403) {
        toast.error('You do not have permission to delete roles.')
      } else if (error.response?.status === 400) {
        toast.error(error.response.data?.message || 'Cannot delete role. It may be assigned to users.')
      } else {
        toast.error('Failed to delete role')
      }
    } finally {
      setDeletingId(null)
    }
  }

  const getActivePermissionsCount = (role: AuthRole): number => {
    if (!role.rolePermissions) return 0
    return role.rolePermissions.filter(rp => rp.active).length
  }

  const getAllPermissionsCount = (role: AuthRole): number => {
    return role.rolePermissions?.length || 0
  }

  const formatPermissionsDisplay = (role: AuthRole) => {
    const total = getAllPermissionsCount(role)
    const active = getActivePermissionsCount(role)
    
    if (total === 0) {
      return 'No permissions'
    }
    
    return `${active}/${total} active`
  }

  const getPermissionNames = (role: AuthRole): string[] => {
    if (!role.rolePermissions) return []
    
    return role.rolePermissions
      .filter(rp => rp.active)
      .slice(0, 3) // Show only first 3
      .map(rp => rp.authPermission?.name || 'Unknown')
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Roles Management</h1>
          </div>
          <p className="text-muted-foreground mt-1">
            Manage user roles and their access permissions
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchRoles} disabled={loading}>
            Refresh
          </Button>
          <Link href="/roles/create">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Role
            </Button>
          </Link>
        </div>
      </div>

      <Card className="border shadow-sm">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Key className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">All Roles</h2>
            </div>
            <div className="text-sm text-muted-foreground">
              {roles.length} role{roles.length !== 1 ? 's' : ''} total
            </div>
          </div>
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">Role Name</TableHead>
              <TableHead>Remarks</TableHead>
              <TableHead className="w-[120px]">Status</TableHead>
              <TableHead className="w-[180px]">Permissions</TableHead>
              <TableHead className="w-[150px]">Created</TableHead>
              <TableHead className="w-[250px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell className="text-center py-12">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="text-sm text-muted-foreground">Loading roles...</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : roles.length === 0 ? (
              <TableRow>
                <TableCell className="text-center py-12">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <Shield className="h-12 w-12 text-muted-foreground/50" />
                    <div>
                      <p className="text-lg font-medium">No roles found</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Get started by creating your first role
                      </p>
                    </div>
                    <Link href="/roles/create">
                      <Button className="mt-2">
                        <Plus className="mr-2 h-4 w-4" />
                        Create Role
                      </Button>
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              roles.map((role) => (
                <TableRow key={role.id} className="group hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <div className="flex-shrink-0">
                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                          role.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                        }`}>
                          <Shield className="h-4 w-4" />
                        </div>
                      </div>
                      <div>
                        <div className="font-medium">{role.name}</div>
                        <div className="text-xs text-muted-foreground">ID: {role.id}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[300px]">
                      <p className="text-sm line-clamp-2">{role.remarks || 'No remarks'}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {role.active ? (
                        <>
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="text-sm font-medium text-green-700">Active</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-red-600" />
                          <span className="text-sm font-medium text-red-700">Inactive</span>
                        </>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm font-medium">
                        {formatPermissionsDisplay(role)}
                      </div>
                      {role.rolePermissions && role.rolePermissions.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          <div className="flex flex-wrap gap-1">
                            {getPermissionNames(role).map((name, index) => (
                              <span key={index} className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">
                                {name}
                              </span>
                            ))}
                            {getAllPermissionsCount(role) > 3 && (
                              <span className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">
                                +{getAllPermissionsCount(role) - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm">{formatDate(role.createdAt)}</div>
                      {role.updatedAt && role.updatedAt !== role.createdAt && (
                        <div className="text-xs text-muted-foreground">
                          Updated: {formatDate(role.updatedAt)}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {/* Status Toggle Button */}
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className={`h-8 ${role.active ? 'text-amber-600 hover:text-amber-700' : 'text-green-600 hover:text-green-700'}`}
                        onClick={() => handleStatusToggle(role)}
                        disabled={updatingId === role.id}
                      >
                        {updatingId === role.id ? (
                          <>
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-current mr-1"></div>
                            Updating...
                          </>
                        ) : (
                          <>
                            {role.active ? (
                              <ToggleRight className="h-3.5 w-3.5 mr-1" />
                            ) : (
                              <ToggleLeft className="h-3.5 w-3.5 mr-1" />
                            )}
                            {role.active ? 'Deactivate' : 'Activate'}
                          </>
                        )}
                      </Button>

                      <Link href={`/roles/edit/${role.id}`}>
                        <Button variant="outline" size="sm" className="h-8">
                          <Edit className="h-3.5 w-3.5 mr-1" />
                          Edit
                        </Button>
                      </Link>

                      <Link href={`/roles/${role.id}/permissions`}>
                        <Button variant="secondary" size="sm" className="h-8">
                          <Key className="h-3.5 w-3.5 mr-1" />
                          Perms
                        </Button>
                      </Link>

                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="h-8"
                        onClick={() => handleDelete(role.id)}
                        disabled={deletingId === role.id}
                      >
                        {deletingId === role.id ? (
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
        
        {!loading && roles.length > 0 && (
          <div className="p-4 border-t">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <div>
                Showing {roles.length} role{roles.length !== 1 ? 's' : ''}
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-green-500"></div>
                  <span>Active role</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500"></div>
                  <span>Inactive role</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}




// "use client"

// import { useState, useEffect } from 'react'
// import Link from 'next/link'
// import { Button } from '@/components/ui/button'
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
// import { Card } from '@/components/ui/card'
// import { Plus, Edit, Trash2, Key, Shield, CheckCircle, XCircle, Users } from 'lucide-react'
// import { roleApi, permissionApi } from '@/lib/api'
// import toast from 'react-hot-toast'
// import type { Role, Permission } from '@/types'

// interface RolePermission {
//   id: string | number
//   authPermission: Permission
//   active: boolean
//   assignedDate: string
//   assignedBy: number | null
// }

// interface AuthRole {
//   id: string | number
//   name: string
//   active: boolean
//   remarks: string | null
//   createdAt: string
//   updatedAt: string
//   rolePermissions?: RolePermission[]
//   userCount?: number
// }

// export default function RolesPage() {
//   const [roles, setRoles] = useState<AuthRole[]>([])
//   const [loading, setLoading] = useState(true)
//   const [deletingId, setDeletingId] = useState<string | number | null>(null)
//   const [permissions, setPermissions] = useState<Permission[]>([])

//   useEffect(() => {
//     fetchRoles()
//     fetchPermissions()
//   }, [])

//   const fetchRoles = async () => {
//     try {
//       setLoading(true)
//       console.log('Fetching roles...')
      
//       const response = await roleApi.getAll()
//       console.log('API Response:', response)
//       console.log('Response data:', response.data)
      
//       // Handle different possible response structures
//       let rolesData: AuthRole[] = []
      
//       if (response.data) {
//         const responseData = response.data
        
//         // Check different possible structures
//         if (responseData.data?.items && Array.isArray(responseData.data.items)) {
//           rolesData = responseData.data.items
//         } else if (responseData.data && Array.isArray(responseData.data)) {
//           rolesData = responseData.data
//         } else if (responseData.items && Array.isArray(responseData.items)) {
//           rolesData = responseData.items
//         } else if (Array.isArray(responseData)) {
//           rolesData = responseData
//         } else if (responseData.data) {
//           rolesData = Array.isArray(responseData.data) ? responseData.data : []
//         }
        
//         console.log('Extracted roles:', rolesData)
//         setRoles(rolesData)
//       } else {
//         console.error('No data in response:', response)
//         toast.error('No data received from server')
//       }
//     } catch (error: any) {
//       console.error('Error fetching roles:', error)
      
//       if (error.response) {
//         console.error('Error response:', error.response)
        
//         if (error.response.status === 401) {
//           toast.error('Session expired. Please login again.')
//         } else if (error.response.status === 403) {
//           toast.error('You do not have permission to view roles.')
//         } else {
//           toast.error(`Error: ${error.response.data?.message || 'Failed to fetch roles'}`)
//         }
//       } else if (error.request) {
//         toast.error('No response from server. Check network connection.')
//       } else {
//         toast.error(`Request Error: ${error.message}`)
//       }
//     } finally {
//       setLoading(false)
//     }
//   }

//   const fetchPermissions = async () => {
//     try {
//       const response = await permissionApi.getAll()
//       if (response.data?.data?.items) {
//         setPermissions(response.data.data.items)
//       } else if (Array.isArray(response.data)) {
//         setPermissions(response.data)
//       }
//     } catch (error) {
//       console.error('Error fetching permissions:', error)
//     }
//   }

//   const handleDelete = async (id: string | number) => {
//     if (!confirm('Are you sure you want to delete this role? This action cannot be undone.')) return

//     try {
//       setDeletingId(id)
//       await roleApi.delete(id)
//       toast.success('Role deleted successfully')
      
//       // Update local state
//       setRoles(prev => prev.filter(role => role.id !== id))
//     } catch (error: any) {
//       console.error('Error deleting role:', error)
      
//       if (error.response?.status === 401) {
//         toast.error('Session expired. Please login again.')
//       } else if (error.response?.status === 403) {
//         toast.error('You do not have permission to delete roles.')
//       } else if (error.response?.status === 400) {
//         toast.error(error.response.data?.message || 'Cannot delete role. It may be assigned to users.')
//       } else {
//         toast.error('Failed to delete role')
//       }
//     } finally {
//       setDeletingId(null)
//     }
//   }

//   const getActivePermissionsCount = (role: AuthRole): number => {
//     if (!role.rolePermissions) return 0
//     return role.rolePermissions.filter(rp => rp.active).length
//   }

//   const getAllPermissionsCount = (role: AuthRole): number => {
//     return role.rolePermissions?.length || 0
//   }

//   const formatPermissionsDisplay = (role: AuthRole) => {
//     const total = getAllPermissionsCount(role)
//     const active = getActivePermissionsCount(role)
    
//     if (total === 0) {
//       return 'No permissions'
//     }
    
//     return `${active}/${total} active`
//   }

//   const getPermissionNames = (role: AuthRole): string[] => {
//     if (!role.rolePermissions) return []
    
//     return role.rolePermissions
//       .filter(rp => rp.active)
//       .slice(0, 3) // Show only first 3
//       .map(rp => rp.authPermission?.name || 'Unknown')
//   }

//   const formatDate = (dateString: string | undefined) => {
//     if (!dateString) return 'N/A'
    
//     try {
//       return new Date(dateString).toLocaleDateString('en-US', {
//         year: 'numeric',
//         month: 'short',
//         day: 'numeric'
//       })
//     } catch (error) {
//       return 'Invalid date'
//     }
//   }

//   return (
//     <div className="space-y-6">
//       <div className="flex justify-between items-center">
//         <div>
//           <div className="flex items-center gap-2">
//             <Shield className="h-8 w-8 text-primary" />
//             <h1 className="text-3xl font-bold">Roles Management</h1>
//           </div>
//           <p className="text-muted-foreground mt-1">
//             Manage user roles and their access permissions
//           </p>
//         </div>
//         <div className="flex gap-2">
//           <Button variant="outline" onClick={fetchRoles} disabled={loading}>
//             Refresh
//           </Button>
//           <Link href="/roles/create">
//             <Button>
//               <Plus className="mr-2 h-4 w-4" />
//               Create Role
//             </Button>
//           </Link>
//         </div>
//       </div>

//       <Card className="border shadow-sm">
//         <div className="p-6 border-b">
//           <div className="flex items-center justify-between">
//             <div className="flex items-center gap-2">
//               <Key className="h-5 w-5 text-muted-foreground" />
//               <h2 className="text-lg font-semibold">All Roles</h2>
//             </div>
//             <div className="text-sm text-muted-foreground">
//               {roles.length} role{roles.length !== 1 ? 's' : ''} total
//             </div>
//           </div>
//         </div>
        
//         <Table>
//           <TableHeader>
//             <TableRow>
//               <TableHead className="w-[200px]">Role Name</TableHead>
//               <TableHead>Remarks</TableHead>
//               <TableHead className="w-[150px]">Status</TableHead>
//               <TableHead className="w-[180px]">Permissions</TableHead>
//               <TableHead className="w-[150px]">Created</TableHead>
//               <TableHead className="w-[180px] text-right">Actions</TableHead>
//             </TableRow>
//           </TableHeader>
//           <TableBody>
//             {loading ? (
//               <TableRow>
//                 <TableCell className="text-center py-12">
//                   <div className="flex flex-col items-center justify-center gap-2">
//                     <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
//                     <p className="text-sm text-muted-foreground">Loading roles...</p>
//                   </div>
//                 </TableCell>
//               </TableRow>
//             ) : roles.length === 0 ? (
//               <TableRow>
//                 <TableCell className="text-center py-12">
//                   <div className="flex flex-col items-center justify-center gap-3">
//                     <Shield className="h-12 w-12 text-muted-foreground/50" />
//                     <div>
//                       <p className="text-lg font-medium">No roles found</p>
//                       <p className="text-sm text-muted-foreground mt-1">
//                         Get started by creating your first role
//                       </p>
//                     </div>
//                     <Link href="/roles/create">
//                       <Button className="mt-2">
//                         <Plus className="mr-2 h-4 w-4" />
//                         Create Role
//                       </Button>
//                     </Link>
//                   </div>
//                 </TableCell>
//               </TableRow>
//             ) : (
//               roles.map((role) => (
//                 <TableRow key={role.id} className="group hover:bg-muted/50">
//                   <TableCell className="font-medium">
//                     <div className="flex items-center gap-2">
//                       <div className="flex-shrink-0">
//                         <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
//                           role.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
//                         }`}>
//                           <Shield className="h-4 w-4" />
//                         </div>
//                       </div>
//                       <div>
//                         <div className="font-medium">{role.name}</div>
//                         <div className="text-xs text-muted-foreground">ID: {role.id}</div>
//                       </div>
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     <div className="max-w-[300px]">
//                       <p className="text-sm line-clamp-2">{role.remarks || 'No remarks'}</p>
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     <div className="flex items-center gap-2">
//                       {role.active ? (
//                         <>
//                           <CheckCircle className="h-4 w-4 text-green-600" />
//                           <span className="text-sm font-medium text-green-700">Active</span>
//                         </>
//                       ) : (
//                         <>
//                           <XCircle className="h-4 w-4 text-red-600" />
//                           <span className="text-sm font-medium text-red-700">Inactive</span>
//                         </>
//                       )}
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     <div className="space-y-1">
//                       <div className="text-sm font-medium">
//                         {formatPermissionsDisplay(role)}
//                       </div>
//                       {role.rolePermissions && role.rolePermissions.length > 0 && (
//                         <div className="text-xs text-muted-foreground">
//                           <div className="flex flex-wrap gap-1">
//                             {getPermissionNames(role).map((name, index) => (
//                               <span key={index} className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">
//                                 {name}
//                               </span>
//                             ))}
//                             {getAllPermissionsCount(role) > 3 && (
//                               <span className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">
//                                 +{getAllPermissionsCount(role) - 3} more
//                               </span>
//                             )}
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     <div className="space-y-1">
//                       <div className="text-sm">{formatDate(role.createdAt)}</div>
//                       {role.updatedAt && role.updatedAt !== role.createdAt && (
//                         <div className="text-xs text-muted-foreground">
//                           Updated: {formatDate(role.updatedAt)}
//                         </div>
//                       )}
//                     </div>
//                   </TableCell>
//                   <TableCell className="text-right">
//                     <div className="flex justify-end gap-2">
//                       <Link href={`/roles/edit/${role.id}`}>
//                         <Button variant="outline" size="sm" className="h-8">
//                           <Edit className="h-3.5 w-3.5 mr-1" />
//                           Edit
//                         </Button>
//                       </Link>
//                       <Link href={`/roles/${role.id}/permissions`}>
//                         <Button variant="secondary" size="sm" className="h-8">
//                           <Key className="h-3.5 w-3.5 mr-1" />
//                           Perms
//                         </Button>
//                       </Link>
//                       <Button 
//                         variant="destructive" 
//                         size="sm" 
//                         className="h-8"
//                         onClick={() => handleDelete(role.id)}
//                         disabled={deletingId === role.id}
//                       >
//                         {deletingId === role.id ? (
//                           <>
//                             <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white mr-1"></div>
//                             Deleting...
//                           </>
//                         ) : (
//                           <>
//                             <Trash2 className="h-3.5 w-3.5 mr-1" />
//                             Delete
//                           </>
//                         )}
//                       </Button>
//                     </div>
//                   </TableCell>
//                 </TableRow>
//               ))
//             )}
//           </TableBody>
//         </Table>
        
//         {!loading && roles.length > 0 && (
//           <div className="p-4 border-t">
//             <div className="flex items-center justify-between text-sm text-muted-foreground">
//               <div>
//                 Showing {roles.length} role{roles.length !== 1 ? 's' : ''}
//               </div>
//               <div className="flex items-center gap-4">
//                 <div className="flex items-center gap-2">
//                   <div className="h-2 w-2 rounded-full bg-green-500"></div>
//                   <span>Active role</span>
//                 </div>
//                 <div className="flex items-center gap-2">
//                   <div className="h-2 w-2 rounded-full bg-gray-300"></div>
//                   <span>Inactive role</span>
//                 </div>
//               </div>
//             </div>
//           </div>
//         )}
//       </Card>
//     </div>
//   )
// }