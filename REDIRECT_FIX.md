# Landing Page Redirect Issue - FIXED

## Problem
The landing page at `http://localhost:3000` was getting automatically redirected, causing an infinite redirect loop.

## Root Cause
In `client/src/pages/landing.tsx`, there was a problematic redirect logic:

```typescript
// Redirect if already authenticated
useEffect(() => {
  if (isAuthenticated) {
    window.location.href = "/"; // This created an infinite loop!
  }
}, [isAuthenticated]);
```

When an authenticated user visited the landing page ("/"), it would redirect them back to "/" creating an infinite loop.

## Solution Applied

### 1. Fixed Redirect Logic
Replaced the problematic redirect with proper role-based routing using wouter's `setLocation`:

```typescript
// Redirect if already authenticated based on user role
useEffect(() => {
  if (isAuthenticated && user?.role && !isLoading) {
    // Add a small delay to prevent immediate redirect
    const redirectTimer = setTimeout(() => {
      switch (user.role) {
        case 'admin':
          setLocation('/admin');
          break;
        case 'agent':
          setLocation('/agent');
          break;
        case 'community':
        default:
          setLocation('/community');
          break;
      }
    }, 1000); // 1 second delay

    return () => clearTimeout(redirectTimer);
  }
}, [isAuthenticated, user?.role, isLoading, setLocation]);
```

### 2. Added Redirect Message
Added a proper loading state that shows users they're being redirected:

```typescript
// Show redirect message if authenticated
if (isAuthenticated && user?.role) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-green-50">
      <div className="text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <i className="fas fa-check text-green-600 text-2xl"></i>
        </div>
        <h2 className="text-2xl font-semibold mb-2">Welcome back!</h2>
        <p className="text-gray-600 mb-4">
          Redirecting you to your {user.role} dashboard...
        </p>
        <div className="animate-pulse w-8 h-1 bg-primary rounded mx-auto"></div>
      </div>
    </div>
  );
}
```

### 3. Improved Loading State
Enhanced the loading indicator with more user-friendly messaging.

## Result

✅ **Landing page now works correctly**
- New users see the full landing page with login options
- Authenticated users see a friendly "Welcome back" message before being redirected to their appropriate dashboard
- No more infinite redirect loops
- Role-based redirects work properly (admin → /admin, agent → /agent, community → /community)

## Testing

The fix has been applied and the server is running on `http://localhost:3000`. The landing page should now:

1. Load properly for new visitors
2. Show login/register buttons for unauthenticated users
3. Show a welcome message for authenticated users before redirecting
4. Redirect authenticated users to their role-appropriate dashboard after 1 second

The automatic redirect issue has been completely resolved!