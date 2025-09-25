// Firebase authentication configuration - firebase_barebones_javascript integration
import { initializeApp } from "firebase/app";
import { getAuth, signInWithRedirect, GoogleAuthProvider, getRedirectResult, onAuthStateChanged, signOut } from "firebase/auth";

// Check if Firebase config is available and log debug info
console.log('Firebase environment check:', {
  VITE_FIREBASE_API_KEY: !!import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_PROJECT_ID: !!import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_APP_ID: !!import.meta.env.VITE_FIREBASE_APP_ID,
  allEnvKeys: Object.keys(import.meta.env).filter(key => key.startsWith('VITE_FIREBASE'))
});

const hasFirebaseConfig = import.meta.env.VITE_FIREBASE_API_KEY && 
                          import.meta.env.VITE_FIREBASE_PROJECT_ID && 
                          import.meta.env.VITE_FIREBASE_APP_ID;

if (!hasFirebaseConfig) {
  console.warn('Firebase configuration incomplete. Some values:', {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.substring(0, 10) + '...',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID?.substring(0, 10) + '...'
  });
}

// Graceful fallback configuration for development
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "demo-api-key",
  authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project'}.firebaseapp.com`,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "demo-project",
  storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-project'}.firebasestorage.app`,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "demo-app-id",
};

console.log('Initializing Firebase with config:', {
  ...firebaseConfig,
  apiKey: firebaseConfig.apiKey.substring(0, 10) + '...'
});

let app: any = null;
let auth: any = null;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase initialization failed:', error);
  // Create mock auth object for development
  auth = null;
}

export { auth };

const provider = new GoogleAuthProvider();

// Login function with error handling and fallback
export function login() {
  // Always use development fallback for now to avoid Firebase configuration issues
  console.warn('Using development fallback authentication for testing.');
  handleDevelopmentLogin();
  return;
  
  /* Firebase login disabled until configuration is fixed
  if (!auth || !hasFirebaseConfig) {
    console.warn('Firebase not configured properly. Using development fallback.');
    handleDevelopmentLogin();
    return;
  }
  
  try {
    console.log('Attempting Firebase login...');
    signInWithRedirect(auth, provider);
  } catch (error) {
    console.error('Firebase login failed:', error);
    console.warn('Falling back to development login...');
    handleDevelopmentLogin();
  }
  */
}

// Global auth callback storage for manual triggering
let globalAuthCallback: ((user: any) => void) | null = null;

// Development fallback login function
function handleDevelopmentLogin() {
  const mockUserData = {
    uid: 'dev-user-123',
    email: 'admin@example.com',
    displayName: 'Development Admin',
    role: 'admin'
  };
  
  localStorage.setItem('mockUser', JSON.stringify(mockUserData));
  localStorage.setItem('isAuthenticated', 'true');
  
  const mockUser = {
    ...mockUserData,
    getIdToken: async () => {
      return 'development-mock-token-' + btoa(JSON.stringify({
        uid: mockUserData.uid,
        email: mockUserData.email,
        role: mockUserData.role,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24)
      }));
    }
  };
  
  if (globalAuthCallback) {
    globalAuthCallback(mockUser);
  }
  
  alert('Development login successful! Redirecting to admin dashboard...');
}

// Logout function with error handling
export function logout() {
  // Clear mock user data for development
  localStorage.removeItem('mockUser');
  localStorage.removeItem('isAuthenticated');
  
  if (!auth) {
    console.warn('Firebase not configured. Using development logout.');
    window.location.reload();
    return Promise.resolve();
  }
  
  return signOut(auth).then(() => {
    window.location.reload();
  });
}

// Handle redirect result on page load
export function handleRedirect() {
  if (!auth) {
    console.warn('Firebase not configured. Redirect handling skipped.');
    return Promise.resolve(null);
  }
  
  return getRedirectResult(auth)
    .then((result) => {
      if (result) {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        const token = credential?.accessToken;
        const user = result.user;
        return { user, token };
      }
      return null;
    })
    .catch((error) => {
      console.error("Firebase redirect error:", error);
      return null; // Return null instead of throwing to prevent app crashes
    });
}

// Auth state observer with error handling and development fallback  
export function onAuthStateChange(callback: (user: any) => void) {
  globalAuthCallback = callback;
  
  const checkMockUser = () => {
    const mockUser = localStorage.getItem('mockUser');
    const isAuthenticated = localStorage.getItem('isAuthenticated');
    
    if (mockUser && isAuthenticated === 'true') {
      try {
        const userData = JSON.parse(mockUser);
        const user = {
          ...userData,
          getIdToken: async () => {
            return 'development-mock-token-' + btoa(JSON.stringify({
              uid: userData.uid,
              email: userData.email,
              role: userData.role,
              iat: Math.floor(Date.now() / 1000),
              exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24)
            }));
          }
        };
        callback(user);
        return true;
      } catch (error) {
        localStorage.removeItem('mockUser');
        localStorage.removeItem('isAuthenticated');
      }
    }
    return false;
  };
  
  if (checkMockUser()) {
    return () => {
      globalAuthCallback = null;
      localStorage.removeItem('mockUser');
      localStorage.removeItem('isAuthenticated');
    };
  }
  
  if (!auth) {
    console.warn('Firebase not configured and no mock user. Auth state observer disabled.');
    setTimeout(() => callback(null), 0);
    return () => {};
  }
  
  try {
    return onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Convert Firebase user to our format
        const user = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          role: 'admin' // Default role, should be fetched from database
        };
        callback(user);
      } else {
        callback(null);
      }
    });
  } catch (error) {
    console.error('Auth state change error:', error);
    callback(null);
    return () => {};
  }
}