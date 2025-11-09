// src/pages/TeamChatPage.tsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { PaperAirplaneIcon } from '../components/icons/Icons';
import { User } from '@supabase/supabase-js';
import { usePermissions } from '../components/auth/PermissionsContext'; // <-- IMPORT usePermissions

interface Message {
  id: string;
  content: string;
  created_at: string;
  profile_id: string;
  profiles: { username: string; };
}

interface Profile {
  id: string;
  username: string;
  user_id: string;
}

const TeamChatPage: React.FC<{ title: string }> = ({ title }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // THIS IS THE FIX: Get the permission check
  const { hasPermission } = usePermissions();
  const canSendMessage = hasPermission('team-chat', 'create');

  // ... (rest of the functions like scrollToBottom, fetchInitialData, useEffects remain the same)
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: { session } } = await supabase!.auth.getSession();
    if (!session?.user) {
      setError("You must be logged in to chat.");
      setLoading(false);
      return;
    }
    setCurrentUser(session.user);
    const { data: profile, error: profileError } = await supabase!.from('profiles').select('*').eq('user_id', session.user.id).single();
    if (profileError || !profile) {
      setError(`Could not find your user profile: ${profileError?.message || 'Profile not found.'}`);
      setLoading(false);
      return;
    }
    setCurrentProfile(profile);
    const { data: messagesData, error: messagesError } = await supabase!.from('messages').select('*, profiles(username)').order('created_at', { ascending: true }).limit(100);
    if (messagesError) {
      setError(`Failed to load messages: ${messagesError.message}`);
    } else {
      setMessages(messagesData as Message[]);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    fetchInitialData();
    const channel = supabase!.channel('public:messages').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
          const fetchNewMessageWithProfile = async () => {
            const { data, error } = await supabase!.from('messages').select('*, profiles(username)').eq('id', payload.new.id).single();
            if (!error && data) {
              setMessages((prevMessages) => [...prevMessages, data as Message]);
            }
          };
          fetchNewMessageWithProfile();
        }
      ).subscribe();
    return () => { supabase!.removeChannel(channel); };
  }, [fetchInitialData]);
  useEffect(() => { scrollToBottom(); }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === '' || !currentProfile) return;
    const messageToSend = { content: newMessage.trim(), profile_id: currentProfile.id };
    setNewMessage('');
    const { error } = await supabase!.from('messages').insert(messageToSend);
    if (error) {
      setNewMessage(messageToSend.content);
      alert("Failed to send message.");
    }
  };
  const formatDate = (dateString: string) => new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (loading) return <div className="p-8 text-center">Loading chat...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <div className="flex h-[calc(100vh-128px)] bg-white rounded-lg shadow-md">
      <div className="w-64 bg-sidebar-bg text-sidebar-text p-4 border-r border-gray-700 flex-shrink-0">
        <h2 className="text-lg font-bold text-white mb-4">Channels</h2>
        <ul>
          <li className="p-2 rounded-md bg-sidebar-active text-white font-semibold cursor-pointer"># general</li>
          <li className="p-2 rounded-md hover:bg-gray-700 text-gray-400 cursor-pointer"># random</li>
        </ul>
      </div>
      <div className="flex flex-col flex-1">
        <div className="border-b p-4"><h1 className="text-xl font-bold text-text-primary"># general</h1></div>
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex items-end gap-2 ${message.profile_id === currentProfile?.id ? 'justify-end' : 'justify-start'}`}>
                {message.profile_id !== currentProfile?.id && (<div className="w-8 h-8 rounded-full bg-gray-300 flex-shrink-0"></div>)}
                <div className={`max-w-md p-3 rounded-lg ${message.profile_id === currentProfile?.id ? 'bg-primary text-white' : 'bg-gray-100 text-text-primary'}`}>
                  {message.profile_id !== currentProfile?.id && (<p className="text-sm font-semibold mb-1">{message.profiles?.username || 'Unknown'}</p>)}
                  <p>{message.content}</p>
                   <p className={`text-xs mt-1 ${message.profile_id === currentProfile?.id ? 'text-indigo-200' : 'text-gray-500'}`}>{formatDate(message.created_at)}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* THIS IS THE FIX: Only show the input box if the user has 'create' permission */}
        {canSendMessage && (
            <div className="border-t p-4 bg-gray-50">
                <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
                    <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 block w-full px-4 py-2 border border-gray-300 rounded-full shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                    autoFocus
                    />
                    <button type="submit" className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-primary text-white hover:bg-primary-dark" aria-label="Send message">
                    <PaperAirplaneIcon className="h-5 w-5" />
                    </button>
                </form>
            </div>
        )}
      </div>
    </div>
  );
};

export default TeamChatPage;