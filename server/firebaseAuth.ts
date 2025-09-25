// Firebase authentication middleware for backend
import type { Express, RequestHandler } from "express";
import { storage } from "./storage";

// Custom user interface extending Express.User
declare global {
  namespace Express {
    interface User {
      uid: string;
      email?: string;
      name?: string;
      picture?: string;
    }
  }
}

// Middleware to verify Firebase ID token or development token
export const verifyFirebaseToken: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    console.log('Auth middleware - Authorization header:', authHeader ? 'Bearer ' + authHeader.split('Bearer ')[1]?.substring(0, 20) + '...' : 'None');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('Auth middleware - No valid authorization header');
      return res.status(401).json({ message: 'No valid authorization header' });
    }

    const idToken = authHeader.split('Bearer ')[1];
    
    // Check if this is a development mock token
    if (idToken.startsWith('development-mock-token-')) {
      console.log('Processing development mock token');
      try {
        const tokenData = idToken.replace('development-mock-token-', '');
        const decodedData = JSON.parse(atob(tokenData));
        
        // Validate the development token structure
        if (!decodedData.uid || !decodedData.email) {
          return res.status(401).json({ message: 'Invalid development token structure' });
        }
        
        // Set user info from development token
        req.user = {
          uid: decodedData.uid,
          email: decodedData.email,
          name: 'Development Admin',
          picture: null
        };

        // Upsert development user in our database
        await storage.upsertUser({
          id: decodedData.uid,
          email: decodedData.email,
          firstName: 'Development',
          lastName: 'Admin',
          profileImageUrl: null,
        });

        console.log('Development authentication successful for:', decodedData.email);
        return next();
      } catch (error) {
        console.error('Development token parsing error:', error);
        return res.status(401).json({ message: 'Invalid development token' });
      }
    }
    
    // Verify the Firebase ID token using Firebase Auth REST API
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.VITE_FIREBASE_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idToken: idToken
      })
    });

    if (!response.ok) {
      return res.status(401).json({ message: 'Invalid Firebase token' });
    }

    const data = await response.json();
    if (!data.users || data.users.length === 0) {
      return res.status(401).json({ message: 'User not found' });
    }

    const user = data.users[0];
    
    // Store user info in request for later use
    req.user = {
      uid: user.localId,
      email: user.email,
      name: user.displayName,
      picture: user.photoUrl
    };

    // Upsert user in our database
    await storage.upsertUser({
      id: user.localId,
      email: user.email,
      firstName: user.displayName?.split(' ')[0] || '',
      lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
      profileImageUrl: user.photoUrl,
    });

    next();
  } catch (error) {
    console.error('Firebase token verification error:', error);
    return res.status(401).json({ message: 'Token verification failed' });
  }
};

// Helper function to check if user is authenticated
export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.user) {
    next();
  } else {
    res.status(401).json({ message: 'Authentication required' });
  }
};

// Setup auth routes for Firebase
export async function setupAuth(app: Express) {
  // Endpoint to get current authenticated user
  app.get("/api/auth/user", verifyFirebaseToken, async (req, res) => {
    try {
      if (!req.user?.uid) {
        return res.json(null);
      }

      const user = await storage.getUser(req.user.uid);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Logout endpoint (client should handle token cleanup)
  app.post("/api/auth/logout", (req, res) => {
    res.json({ message: "Logged out successfully" });
  });
}