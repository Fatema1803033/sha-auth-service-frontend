"use client"

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { userApi, roleApi } from '@/lib/api'
import toast from 'react-hot-toast'
import { User, Mail, Smartphone, UserCircle, Shield, Lock, UserPlus, Hash, Edit } from 'lucide-react'

interface Role {
  id: string | number
  name: string
  active: boolean
}

interface UserRole {
  id: string | number
  name: string
  // Add other role properties if needed
}

interface AuthUser {
  id: string | number
  name: string
  displayName: string
  email?: string
  mobileNo?: string
  code?: string
  active: boolean
  accountLocked: boolean
  passwordChangeNeeded: boolean
  remarks?: string
  roles?: UserRole[]
}

// Updated schema to match backend DTO field names
const schema = yup.object({
  code: yup.string().max(12, 'Code must be at most 12 characters').optional(),
  name: yup.string()
    .required('Username is required')
    .min(2, 'Username must be at least 2 characters')
    .max(50, 'Username must be at most 50 characters'),
  displayName: yup.string()
    .required('Display name is required')
    .min(2, 'Display name must be at least 2 characters')
    .max(100, 'Display name must be at most 100 characters'),
  email: yup.string().email('Invalid email format').optional(),
  mobileNo: yup.string().matches(/^\+?[0-9]{10,14}$/, 'Invalid mobile number format').optional(),
  password: yup.string()
    .when('$isEdit', {
      is: true,
      then: (schema) => schema.optional(),
      otherwise: (schema) => schema.required('Password is required').min(8, 'Password must be at least 8 characters')
    }),
  confirmPassword: yup.string()
    .when('$isEdit', {
      is: true,
      then: (schema) => schema.optional(),
      otherwise: (schema) => schema.required('Please confirm your password')
    })
    .oneOf([yup.ref('password')], 'Passwords must match'),
  active: yup.boolean().default(true),
  accountLocked: yup.boolean().default(false),
  passwordChangeNeeded: yup.boolean().default(false),
  remarks: yup.string().optional(),
  roleIds: yup.array()
    .of(yup.string().required())
    .min(1, 'Select at least one role')
    .required('Role is required'),
})

type FormData = {
  code?: string
  name: string
  displayName: string
  email?: string
  mobileNo?: string
  password?: string
  confirmPassword?: string
  active: boolean
  accountLocked: boolean
  passwordChangeNeeded: boolean
  remarks?: string
  roleIds: string[]
}

export default function CreateUserPage() {
  const router = useRouter()
  const params = useParams()
  const userId = params?.id as string | undefined
  
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingUser, setIsFetchingUser] = useState(false)
  const [roles, setRoles] = useState<Role[]>([])
  const [loadingRoles, setLoadingRoles] = useState(true)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  
  const isEditMode = !!userId

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
    trigger
  } = useForm<FormData>({
    resolver: yupResolver(schema) as any,
    context: { isEdit: isEditMode },
    defaultValues: {
      active: true,
      accountLocked: false,
      passwordChangeNeeded: false,
      roleIds: [],
      code: '',
      email: '',
      mobileNo: '',
      remarks: '',
      password: '',
      confirmPassword: ''
    }
  })

  const selectedRoleIds = watch('roleIds')
  const isActive = watch('active')
  const passwordChangeNeeded = watch('passwordChangeNeeded')

  useEffect(() => {
    fetchRoles()
  }, [])

  useEffect(() => {
    if (isEditMode && userId) {
      fetchUserDetails(userId)
    }
  }, [isEditMode, userId])

  const fetchRoles = async () => {
    try {
      setLoadingRoles(true)
      const response = await roleApi.getAll()
      
      let rolesData: Role[] = []
      if (response.data) {
        const responseData = response.data
        
        if (responseData.data?.items && Array.isArray(responseData.data.items)) {
          rolesData = responseData.data.items
        } else if (responseData.data && Array.isArray(responseData.data)) {
          rolesData = responseData.data
        } else if (responseData.items && Array.isArray(responseData.items)) {
          rolesData = responseData.items
        } else if (Array.isArray(responseData)) {
          rolesData = responseData
        }
        
        // Filter only active roles
        const activeRoles = rolesData.filter((role: Role) => role.active)
        setRoles(activeRoles)
      }
    } catch (error: any) {
      console.error('Error fetching roles:', error)
      toast.error('Failed to load roles')
    } finally {
      setLoadingRoles(false)
    }
  }

  const fetchUserDetails = async (id: string) => {
    try {
      setIsFetchingUser(true)
      const response = await userApi.getById(id)
      
      if (response.data) {
        const userData = response.data.data || response.data
        setCurrentUser(userData)
        
        // Populate form with user data
        setValue('code', userData.code || '')
        setValue('name', userData.name || '')
        setValue('displayName', userData.displayName || '')
        setValue('email', userData.email || '')
        setValue('mobileNo', userData.mobileNo || '')
        setValue('active', userData.active !== undefined ? userData.active : true)
        setValue('accountLocked', userData.accountLocked || false)
        setValue('passwordChangeNeeded', userData.passwordChangeNeeded || false)
        setValue('remarks', userData.remarks || '')
        
        // Extract role IDs from user roles
        if (userData.roles && Array.isArray(userData.roles)) {
          const roleIds = userData.roles
            .map((role: UserRole) => role.id?.toString())
            .filter((id: string | undefined): id is string => id !== undefined)
          setValue('roleIds', roleIds)
        }
      }
    } catch (error: any) {
      console.error('Error fetching user details:', error)
      toast.error('Failed to load user details')
      router.push('/users')
    } finally {
      setIsFetchingUser(false)
    }
  }

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    try {
      console.log(`${isEditMode ? 'Updating' : 'Creating'} user with data:`, data)
      
      // Prepare the data according to AuthUserSaveDto
      const userData: any = {
        code: data.code || null,
        name: data.name,
        displayName: data.displayName,
        email: data.email || null,
        mobileNo: data.mobileNo || null,
        active: data.active,
        accountLocked: data.accountLocked,
        passwordChangeNeeded: data.passwordChangeNeeded,
        remarks: data.remarks || null,
        roleIds: data.roleIds.map(id => Number(id)),
        image: null,
        eSeal: null,
        eSign: null
      }
      
      // Only include password if provided (for edit mode)
      if (data.password) {
        userData.password = data.password
      }
      
      // Add ID for update mode
      if (isEditMode && userId) {
        userData.id = Number(userId)
      }
      
      console.log('Sending user data:', userData)
      
      if (isEditMode && userId) {
        await userApi.update(userId, userData)
        toast.success('User updated successfully')
      } else {
        await userApi.create(userData)
        toast.success('User created successfully')
      }
      
      reset()
      router.push('/users')
    } catch (error: any) {
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} user:`, error)
      
      if (error.response) {
        console.error('Error response:', error.response)
        
        if (error.response.status === 400) {
          if (error.response.data?.message?.includes('name') || error.response.data?.message?.includes('Username')) {
            toast.error('Username already exists')
          } else if (error.response.data?.message?.includes('email') || error.response.data?.message?.includes('Email')) {
            toast.error('Email already exists')
          } else if (error.response.data?.message?.includes('mobileNo') || error.response.data?.message?.includes('Mobile')) {
            toast.error('Mobile number already exists')
          } else if (error.response.data?.message?.includes('code') || error.response.data?.message?.includes('Code')) {
            toast.error('Code already exists')
          } else {
            toast.error(error.response.data?.message || 'Invalid user data')
          }
        } else if (error.response.status === 401) {
          toast.error('Session expired. Please login again.')
        } else if (error.response.status === 403) {
          toast.error('You do not have permission to perform this action')
        } else {
          toast.error(`Error ${error.response.status}: Failed to ${isEditMode ? 'update' : 'create'} user`)
        }
      } else if (error.request) {
        toast.error('No response from server. Please check your connection.')
      } else {
        toast.error(`Failed to ${isEditMode ? 'update' : 'create'} user. Please try again.`)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleRoleSelect = (roleId: string) => {
    const currentRoles = [...selectedRoleIds]
    if (currentRoles.includes(roleId)) {
      setValue('roleIds', currentRoles.filter(id => id !== roleId))
    } else {
      setValue('roleIds', [...currentRoles, roleId])
    }
  }

  const toggleBoolean = (field: keyof FormData) => {
    const currentValue = watch(field) as boolean
    setValue(field, !currentValue)
  }

  if (isFetchingUser) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading user details...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            {isEditMode ? (
              <Edit className="h-8 w-8 text-primary" />
            ) : (
              <UserPlus className="h-8 w-8 text-primary" />
            )}
            <h1 className="text-3xl font-bold">
              {isEditMode ? 'Edit User' : 'Create New User'}
            </h1>
          </div>
          <p className="text-muted-foreground mt-1">
            {isEditMode 
              ? 'Modify user details and permissions' 
              : 'Add a new user to the system with appropriate roles and permissions'}
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push('/users')}>
          Back to Users
        </Button>
      </div>

      <Card className="border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-5 w-5" />
            User Information
          </CardTitle>
          
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Basic Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Code */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    Code
                  </div>
                  <Input
                    placeholder="EMP001"
                    {...register('code')}
                    className={errors.code ? 'border-destructive' : ''}
                  />
                  {errors.code && (
                    <p className="text-sm text-destructive mt-1">{errors.code.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Optional. Unique code for the user (max 12 chars)
                  </p>
                </div>

                {/* Username */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <User className="h-4 w-4 text-muted-foreground" />
                    Username *
                  </div>
                  <Input
                    placeholder="john_doe"
                    {...register('name')}
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive mt-1">{errors.name.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Used for login. Must be unique.
                  </p>
                </div>

                {/* Display Name */}
                <div className="space-y-2">
                  <div className="text-sm font-medium">Display Name *</div>
                  <Input
                    placeholder="John Doe"
                    {...register('displayName')}
                    className={errors.displayName ? 'border-destructive' : ''}
                  />
                  {errors.displayName && (
                    <p className="text-sm text-destructive mt-1">{errors.displayName.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    User's full name for display purposes
                  </p>
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    Email Address
                  </div>
                  <Input
                    type="email"
                    placeholder="john@example.com"
                    {...register('email')}
                    className={errors.email ? 'border-destructive' : ''}
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive mt-1">{errors.email.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Optional. Must be unique if provided.
                  </p>
                </div>

                {/* Mobile Number */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Smartphone className="h-4 w-4 text-muted-foreground" />
                    Mobile Number
                  </div>
                  <Input
                    placeholder="+1234567890"
                    {...register('mobileNo')}
                    className={errors.mobileNo ? 'border-destructive' : ''}
                  />
                  {errors.mobileNo && (
                    <p className="text-sm text-destructive mt-1">{errors.mobileNo.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Optional. Must be unique if provided.
                  </p>
                </div>

                {/* Remarks */}
                <div className="space-y-2">
                  <div className="text-sm font-medium">Remarks</div>
                  <Input
                    placeholder="Additional notes..."
                    {...register('remarks')}
                    className={errors.remarks ? 'border-destructive' : ''}
                  />
                  {errors.remarks && (
                    <p className="text-sm text-destructive mt-1">{errors.remarks.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Role Selection */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-lg font-medium">Role Assignment *</h3>
              </div>
              
              {loadingRoles ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  <span className="ml-2 text-sm text-muted-foreground">Loading roles...</span>
                </div>
              ) : roles.length === 0 ? (
                <div className="text-center p-6 border rounded-md">
                  <p className="text-muted-foreground">No roles available. Please create roles first.</p>
                  <Button 
                    variant="outline" 
                    className="mt-2"
                    onClick={() => router.push('/roles/create')}
                  >
                    Create Role
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {roles.map((role: Role) => (
                      <div
                        key={role.id}
                        className={`p-4 border rounded-md cursor-pointer transition-all ${
                          selectedRoleIds.includes(role.id.toString())
                            ? 'border-primary bg-primary/5'
                            : 'hover:border-muted-foreground/30'
                        }`}
                        onClick={() => handleRoleSelect(role.id.toString())}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{role.name}</div>
                            {/* <div className="text-xs text-muted-foreground mt-1">
                              ID: {role.id}
                            </div> */}
                          </div>
                          <div className={`h-4 w-4 rounded-full border ${
                            selectedRoleIds.includes(role.id.toString())
                              ? 'bg-primary border-primary'
                              : 'border-muted-foreground'
                          }`}>
                            {selectedRoleIds.includes(role.id.toString()) && (
                              <div className="h-2 w-2 rounded-full bg-white m-0.5"></div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {errors.roleIds && (
                    <p className="text-sm text-destructive mt-1">{errors.roleIds.message}</p>
                  )}
                  
                  <div className="text-sm text-muted-foreground">
                    Selected: {selectedRoleIds.length} role{selectedRoleIds.length !== 1 ? 's' : ''}
                  </div>
                </div>
              )}
            </div>

            {/* Account Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Account Settings</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Account Status */}
                <div className="space-y-2">
                  <div className="text-sm font-medium">Account Status</div>
                  <div className="flex items-center gap-3 p-3 border rounded-md">
                    <div 
                      className={`relative inline-flex h-6 w-11 items-center rounded-full cursor-pointer ${
                        isActive ? 'bg-green-500' : 'bg-gray-300'
                      }`}
                      onClick={() => toggleBoolean('active')}
                    >
                      <span 
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                          isActive ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="font-medium">
                        {isActive ? 'Active Account' : 'Inactive Account'}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {isActive 
                          ? 'User can login immediately' 
                          : 'User account is disabled'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Password Change Required */}
                <div className="space-y-2">
                  <div className="text-sm font-medium">Password Change</div>
                  <div className="flex items-center gap-3 p-3 border rounded-md">
                    <div 
                      className={`relative inline-flex h-6 w-11 items-center rounded-full cursor-pointer ${
                        passwordChangeNeeded ? 'bg-amber-500' : 'bg-gray-300'
                      }`}
                      onClick={() => toggleBoolean('passwordChangeNeeded')}
                    >
                      <span 
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                          passwordChangeNeeded ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="font-medium">
                        {passwordChangeNeeded ? 'Change Required' : 'No Change Required'}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {passwordChangeNeeded 
                          ? 'User must change password on first login' 
                          : 'Password change not required'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex gap-4 pt-6 border-t">
              <Button 
                type="submit" 
                disabled={isLoading || loadingRoles || isFetchingUser}
                className="min-w-[120px]"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {isEditMode ? 'Updating...' : 'Creating...'}
                  </>
                ) : (
                  isEditMode ? 'Update User' : 'Create User'
                )}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => router.push('/users')}
                disabled={isLoading}
              >
                Cancel
              </Button>
              {!isEditMode && (
                <Button 
                  type="button" 
                  variant="secondary" 
                  onClick={() => reset()}
                  disabled={isLoading}
                >
                  Reset Form
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}