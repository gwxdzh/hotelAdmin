import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/user/home'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/auth/Login.vue')
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/auth/Register.vue')
  },
  {
    path: '/admin',
    name: 'AdminLayout',
    component: () => import('../layouts/AdminLayout.vue'),
    redirect: '/admin/dashboard',
    meta: { requiresAuth: true, isAdmin: true },
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('../views/admin/Dashboard.vue')
      },
      {
        path: 'rooms',
        name: 'AdminRooms',
        component: () => import('../views/admin/Rooms.vue')
      },
      {
        path: 'room-booking',
        name: 'AdminRoomBooking',
        component: () => import('../views/admin/RoomBooking.vue')
      },
      {
        path: 'check-in',
        name: 'AdminCheckIn',
        component: () => import('../views/admin/CheckIn.vue')
      },
      {
        path: 'check-out',
        name: 'AdminCheckOut',
        component: () => import('../views/admin/CheckOut.vue')
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('../views/admin/Users.vue')
      },
      {
        path: 'logs',
        name: 'AdminLogs',
        component: () => import('../views/admin/Logs.vue')
      },
      {
        path: 'banners',
        name: 'AdminBanners',
        component: () => import('../views/admin/Banners.vue')
      }
    ]
  },
  {
    path: '/user',
    name: 'UserLayout',
    component: () => import('../layouts/UserLayout.vue'),
    redirect: '/user/home',
    children: [
      {
        path: 'home',
        name: 'UserHome',
        component: () => import('../views/user/Home.vue'),
        meta: { requiresAuth: false }
      },
      {
        path: 'rooms',
        name: 'UserRooms',
        component: () => import('../views/user/Rooms.vue'),
        meta: { requiresAuth: false }
      },
      {
        path: 'bookings',
        name: 'UserBookings',
        component: () => import('../views/user/Bookings.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'profile',
        name: 'UserProfile',
        component: () => import('../views/user/Profile.vue'),
        meta: { requiresAuth: true }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/NotFound.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})


router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const requiresAuth = to.meta.requiresAuth
  const isAdmin = to.meta.isAdmin
  
  
  const isAdminUser = localStorage.getItem('userRole') === 'admin'

  
  if (isAdminUser && to.path.startsWith('/user/')) {
    
    const pathSegment = to.path.split('/user/')[1]
    
    
    const redirectMap: Record<string, string> = {
      'rooms': '/admin/rooms',
      'bookings': '/admin/room-booking',
      'profile': '/admin/users'
      
    }
    
    const redirectPath = redirectMap[pathSegment]
    if (redirectPath) {
      next(redirectPath)
      return
    }
    
    
    if (pathSegment !== 'home') {
      next('/admin/dashboard')
      return
    }
  }

  
  if (requiresAuth === false) {
    next()
    return
  }

  
  if (requiresAuth && !token) {
    next({ path: '/login', query: { redirect: to.fullPath } })
    return
  }

  
  if (isAdmin) {
    if (!isAdminUser) {
      next({ path: '/user/home' })
      return
    }
  }

  next()
})

export default router 
 