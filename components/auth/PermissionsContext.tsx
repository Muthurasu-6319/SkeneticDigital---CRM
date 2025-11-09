// src/components/auth/PermissionsContext.tsx

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '../../supabaseClient';
import { User as AuthUser } from '@supabase/supabase-js';
import { User as Profile, PageId } from '../../types';

type Action = 'view' | 'create' | 'edit' | 'delete';

interface PermissionsContextType {
  currentUser: AuthUser | null;
  currentProfile: Profile | null;
  loading: boolean;
  hasPermission: (pageId: string, action: Action) => boolean;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined);

export const PermissionsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // This function is now self-contained and doesn't need parameters.
  const fetchUserData = useCallback(async () => {
    // We only set loading to true when we START a fetch from scratch.
    setLoading(true); 
    
    const { data: { session } } = await supabase!.auth.getSession();
    
    if (session?.user) {
      setCurrentUser(session.user);
      const { data: profile, error } = await supabase!
        .from('profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single();
      
      if (error) {
        console.error("Error fetching user profile:", error.message);
        setCurrentProfile(null);
      } else {
        setCurrentProfile(profile);
      }
    } else {
        setCurrentUser(null);
        setCurrentProfile(null);
    }
    setLoading(false);
  }, []);

  // THIS IS THE NEW, STABILIZED useEffect LOGIC
  useEffect(() => {
    // 1. Initial fetch on mount
    fetchUserData();
    
    // 2. Listen for login/logout events
    const { data: { subscription: authSubscription } } = supabase!.auth.onAuthStateChange((event, session) => {
      // Re-fetch everything when user logs in or out
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        fetchUserData();
      }
    });

    // 3. Listen for ANY profile update in the database
    const profileSubscription = supabase!
        .channel('public:profiles')
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'profiles' }, // Listen to INSERT, UPDATE, DELETE
            (payload) => {
                console.log("Realtime profile change detected! Re-validating current user data...");
                // Just re-run the whole fetch function to get the latest state.
                // This is safer and handles all cases (e.g. your own profile was updated by an admin).
                fetchUserData(); 
            }
        )
        .subscribe();
    
    // 4. Listen for when the user comes back to the tab
    window.addEventListener('focus', fetchUserData);

    // Cleanup function to remove all listeners
    return () => {
      authSubscription.unsubscribe();
      supabase!.removeChannel(profileSubscription);
      window.removeEventListener('focus', fetchUserData);
    };
  }, [fetchUserData]); // The dependency array is now much cleaner and more stable


  const hasPermission = useCallback((pageId: string, action: Action): boolean => {
    if (!currentProfile) {
      return false; // If no profile, always deny
    }
    if (currentProfile.role === 'Admin') {
      return true; // If Admin, always allow
    }
    if (currentProfile.role === 'Staff') {
      if (!currentProfile.permissions) return false;
      const pagePermissions = currentProfile.permissions[pageId as PageId];
      if (!pagePermissions) return false;
      return pagePermissions[action] === true;
    }
    return false;
  }, [currentProfile]);


  const value = { currentUser, currentProfile, loading, hasPermission };

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissions = (): PermissionsContextType => {
  const context = useContext(PermissionsContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return context;
};