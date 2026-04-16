"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card } from '@/components/ui/card'
import { Plus, Edit, Trash2, User, Mail, UserCircle, Shield, CheckCircle, XCircle } from 'lucide-react'
import { userApi } from '@/lib/api'
import toast from 'react-hot-toast'

interface AuthUser {
  id: string | number
  displayName: string
  email?: string
  name?: string
  active: boolean
  mobileNo?: string
  createdAt?: string
  updatedAt?: string
  roles?: any[] // Array of role objects or role IDs
}

export default function UsersPage() {
  const [users, setUsers] = useState<AuthUser[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | number | null>(null)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      console.log('Fetching users...')
      
      const response = await userApi.getAll()
      console.log('API Response:', response)
      console.log('Response data:', response.data)
      
      // Handle different possible response structures
      let usersData: AuthUser[] = []
      
      if (response.data) {
        const responseData = response.data
        
        // Check different possible structures based on your API response
        if (responseData.data?.items && Array.isArray(responseData.data.items)) {
          usersData = responseData.data.items
        } else if (responseData.data && Array.isArray(responseData.data)) {
          usersData = responseData.data
        } else if (responseData.items && Array.isArray(responseData.items)) {
          usersData = responseData.items
        } else if (Array.isArray(responseData)) {
          usersData = responseData
        } else if (responseData.data) {
          usersData = Array.isArray(responseData.data) ? responseData.data : []
        }
        
        console.log('Extracted users:', usersData)
        setUsers(usersData)
      } else {
        console.error('No data in response:', response)
        toast.error('No data received from server')
      }
    } catch (error: any) {
      console.error('Error fetching users:', error)
      
      if (error.response) {
        console.error('Error response:', error.response)
        console.error('Status:', error.response.status)
        console.error('Data:', error.response.data)
        
        if (error.response.status === 401) {
          toast.error('Session expired. Please login again.')
        } else if (error.response.status === 403) {
          toast.error('You do not have permission to view users.')
        } else if (error.response.status === 404) {
          toast.error('API endpoint not found. Please check your API configuration.')
        } else {
          toast.error(`Error ${error.response.status}: ${error.response.data?.message || 'Failed to fetch users'}`)
        }
      } else if (error.request) {
        console.error('No response received:', error.request)
        toast.error('No response from server. Check network connection and API URL.')
      } else {
        console.error('Request setup error:', error.message)
        toast.error(`Request Error: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string | number) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return

    try {
      setDeletingId(id)
      await userApi.delete(id)
      toast.success('User deleted successfully')
      
      // Optimistically update the UI
      setUsers(prev => prev.filter(user => user.id !== id))
    } catch (error: any) {
      console.error('Error deleting user:', error)
      
      if (error.response?.status === 401) {
        toast.error('Session expired. Please login again.')
      } else if (error.response?.status === 403) {
        toast.error('You do not have permission to delete users.')
      } else if (error.response?.status === 400) {
        toast.error(error.response.data?.message || 'Cannot delete user. User may have associated data.')
      } else {
        toast.error('Failed to delete user')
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

  const getRoleNames = (user: AuthUser): string => {
    if (!user.roles || user.roles.length === 0) return 'No roles'
    
    if (Array.isArray(user.roles)) {
      // If roles is an array of role objects
      if (user.roles[0]?.name) {
        const roleNames = user.roles.map(role => role.name).join(', ')
        return user.roles.length > 1 ? `${roleNames} (${user.roles.length})` : roleNames
      }
      // If roles is an array of role IDs
      return `${user.roles.length} role${user.roles.length !== 1 ? 's' : ''}`
    }
    
    return 'No roles'
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <User className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">User Management</h1>
          </div>
          <p className="text-muted-foreground mt-1">
            Manage system users and their access permissions
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchUsers} disabled={loading}>
            Refresh
          </Button>
          <Link href="/users/create">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </Link>
        </div>
      </div>

      <Card className="border shadow-sm">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCircle className="h-5 w-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">All Users</h2>
            </div>
            <div className="text-sm text-muted-foreground">
              {users.length} user{users.length !== 1 ? 's' : ''} total
            </div>
          </div>
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">ID</TableHead>
              <TableHead className="w-[180px]">Name</TableHead>
              <TableHead className="w-[220px]">Email</TableHead>
              <TableHead className="w-[180px]">Mobile No</TableHead>
              <TableHead className="w-[150px]">Roles</TableHead>
              <TableHead className="w-[120px]">Status</TableHead>
              <TableHead className="w-[180px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell className="text-center py-12">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="text-sm text-muted-foreground">Loading users...</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell className="text-center py-12">
                  <div className="flex flex-col items-center justify-center gap-3">
                    <User className="h-12 w-12 text-muted-foreground/50" />
                    <div>
                      <p className="text-lg font-medium">No users found</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Get started by creating your first user
                      </p>
                    </div>
                    <Link href="/users/create">
                      <Button className="mt-2">
                        <Plus className="mr-2 h-4 w-4" />
                        Create User
                      </Button>
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id} className="group hover:bg-muted/50">
                  <TableCell className="font-medium">
                    <div className="text-sm">#{user.id}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex-shrink-0">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                      </div>
                      <div>
                        <div className="font-medium">{user.displayName}</div>
                        {user.createdAt && (
                          <div className="text-xs text-muted-foreground">
                            Joined: {formatDate(user.createdAt)}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{user.email || 'No email'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {user.mobileNo || 'Not specified'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{getRoleNames(user)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {user.active ? (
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
                  
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Link href={`/users/edit/${user.id}`}>
                        <Button variant="outline" size="sm" className="h-8">
                          <Edit className="h-3.5 w-3.5 mr-1" />
                          Edit
                        </Button>
                      </Link>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="h-8"
                        onClick={() => handleDelete(user.id)}
                        disabled={deletingId === user.id}
                      >
                        {deletingId === user.id ? (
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
        
        {!loading && users.length > 0 && (
          <div className="p-4 border-t">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <div>
                Showing {users.length} user{users.length !== 1 ? 's' : ''}
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-green-500"></div>
                  <span>Active user</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500"></div>
                  <span>Inactive user</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-green-500"></div>
                  <span>Password changed</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-amber-500"></div>
                  <span>Default password</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}