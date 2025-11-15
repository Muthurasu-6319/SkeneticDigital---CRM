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

  const fetchUserData = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.user) {
      if (currentUser?.id !== session.user.id) {
        setCurrentUser(session.user);
      }
      
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single();
      
      if (error) {
        console.error("Error fetching user profile:", error.message);
        setCurrentProfile(null);
      } else {
        if (JSON.stringify(currentProfile) !== JSON.stringify(profile)) {
            console.log("Profile data has changed. Updating context."); // DEBUG LOG
            setCurrentProfile(profile);
        }
      }
    } else {
        setCurrentUser(null);
        setCurrentProfile(null);
    }
    setLoading(false);
  }, [currentUser, currentProfile]);

  useEffect(() => {
    fetchUserData();
    
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        setLoading(true);
        fetchUserData();
      }
    });

    const profileSubscription = supabase
        .channel('public:profiles')
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'profiles' },
            (payload) => {
                // v-- IPPO NAMMA DEBUG PANNURATHUKKU LOGS ADD PANROM --v
                console.log('Realtime Change Received!', payload); // Intha log varutha nu paakanum
                if (currentUser && payload.new.user_id === currentUser.id) {
                    console.log("It's for the current user! Refetching..."); // Intha log varutha nu paakanum
                    fetchUserData();
                } else {
                    console.log("Change was for another user, ignoring.");
                }
                // ^-- DEBUG LOGS MUDINJATHU --^
            }
        )
        .subscribe();
    
    window.addEventListener('focus', fetchUserData);

    return () => {
      authSubscription.unsubscribe();
      supabase.removeChannel(profileSubscription);
      window.removeEventListener('focus', fetchUserData);
    };
  }, [fetchUserData, currentUser]);

  const hasPermission = useCallback((pageId: string, action: Action): boolean => {
    if (!currentProfile) {
      return false;
    }
    if (currentProfile.role === 'Admin') {
      return true;
    }
    if (currentProfile.role === 'Staff') {
      if (!currentProfile.permissions) {
        return false;
      }
      const pagePermissions = currentProfile.permissions[pageId as PageId];
      if (!pagePermissions) {
        return false;
      }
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