"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { userApi, roleApi } from '@/lib/api'
import toast from 'react-hot-toast'
import { User, Mail, Smartphone, UserCircle, Shield, Lock, UserPlus, Hash } from 'lucide-react'

interface Role {
  id: string | number
  name: string
  active: boolean
}

// Updated schema to match backend DTO field names
const schema = yup.object({
  code: yup.string().max(12, 'Code must be at most 12 characters').optional(),
  displayName: yup.string()
    .required('Display name is required')
    .min(2, 'Display name must be at least 2 characters')
    .max(100, 'Display name must be at most 100 characters'),
  email: yup.string().email('Invalid email format').optional(),
  mobileNo: yup.string().matches(/^\+?[0-9]{10,14}$/, 'Invalid mobile number format').optional(),
  password: yup.string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters'),
  confirmPassword: yup.string()
    .required('Please confirm your password')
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
  name: string  // Changed from userName to name
  displayName: string
  email?: string
  mobileNo?: string
  password: string
  confirmPassword: string
  active: boolean
  accountLocked: boolean
  passwordChangeNeeded: boolean
  remarks?: string
  roleIds: string[]
}

export default function CreateUserPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [roles, setRoles] = useState<Role[]>([])
  const [loadingRoles, setLoadingRoles] = useState(true)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset
  } = useForm<FormData>({
    resolver: yupResolver(schema) as any,
    defaultValues: {
      active: true,
      accountLocked: false,
      passwordChangeNeeded: false,
      roleIds: [],
      code: '',
      email: '',
      mobileNo: '',
      remarks: ''
    }
  })

  const selectedRoleIds = watch('roleIds')
  const isActive = watch('active')
  const passwordChangeNeeded = watch('passwordChangeNeeded')

  useEffect(() => {
    fetchRoles()
  }, [])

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
        const activeRoles = rolesData.filter(role => role.active)
        setRoles(activeRoles)
      }
    } catch (error: any) {
      console.error('Error fetching roles:', error)
      toast.error('Failed to load roles')
    } finally {
      setLoadingRoles(false)
    }
  }

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    try {
      console.log('Creating user with data:', data)
      
      // Prepare the data according to AuthUserSaveDto from your logs
      const userData = {
        code: data.code || null,
        name: data.name,  // Changed from userName to name
        displayName: data.displayName,
        email: data.email || null,
        mobileNo: data.mobileNo || null,
        password: data.password,
        active: data.active,
        accountLocked: data.accountLocked,
        passwordChangeNeeded: data.passwordChangeNeeded,
        remarks: data.remarks || null,
        roleIds: data.roleIds.map(id => Number(id)),
        // These will be set by backend or have defaults
        image: null,
        eSeal: null,
        eSign: null,
        // Not in the DTO based on logs, so likely handled by backend
        accountExpired: false,
        twoFactorEnabled: false
      }
      
      console.log('Sending user data:', userData)
      
      await userApi.create(userData)
      toast.success('User created successfully')
      reset()
      router.push('/users')
    } catch (error: any) {
      console.error('Error creating user:', error)
      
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
          toast.error('You do not have permission to create users')
        } else {
          toast.error(`Error ${error.response.status}: Failed to create user`)
        }
      } else if (error.request) {
        toast.error('No response from server. Please check your connection.')
      } else {
        toast.error('Failed to create user. Please try again.')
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <UserPlus className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Create New User</h1>
          </div>
          <p className="text-muted-foreground mt-1">
            Add a new user to the system with appropriate roles and permissions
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
          <CardDescription>
            Fill in the user details below. All fields marked with * are required.
          </CardDescription>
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

                {/* Username - Changed from userName to name */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <User className="h-4 w-4 text-muted-foreground" />
                    Username *
                  </div>
                  <Input
                    placeholder="john_doe"
                    {...register('name')}  // Changed from userName to name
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

            {/* Password Fields */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-lg font-medium">Password Settings *</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-sm font-medium">Password *</div>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    {...register('password')}
                    className={errors.password ? 'border-destructive' : ''}
                  />
                  {errors.password && (
                    <p className="text-sm text-destructive mt-1">{errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-sm font-medium">Confirm Password *</div>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    {...register('confirmPassword')}
                    className={errors.confirmPassword ? 'border-destructive' : ''}
                  />
                  {errors.confirmPassword && (
                    <p className="text-sm text-destructive mt-1">{errors.confirmPassword.message}</p>
                  )}
                </div>
              </div>

              <div className="bg-muted p-4 rounded-md">
                <h4 className="text-sm font-medium mb-2">Password Requirements:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• At least 8 characters long</li>
                  <li>• Use a combination of letters and numbers</li>
                  <li>• Consider using special characters for added security</li>
                </ul>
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
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {roles.map((role) => (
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
                            <div className="text-xs text-muted-foreground mt-1">
                              ID: {role.id}
                            </div>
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

            {/* Form Actions */}
            <div className="flex gap-4 pt-6 border-t">
              <Button 
                type="submit" 
                disabled={isLoading || loadingRoles}
                className="min-w-[120px]"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </>
                ) : (
                  'Create User'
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
              <Button 
                type="button" 
                variant="secondary" 
                onClick={() => reset()}
                disabled={isLoading}
              >
                Reset Form
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}