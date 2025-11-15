// src/pages/TeamChatPage.tsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { PaperAirplaneIcon } from '../components/icons/Icons';
import { usePermissions } from '../components/auth/PermissionsContext';
import { RealtimeChannel } from '@supabase/supabase-js';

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
}

// Pudhu types
interface PresenceState {
  [key: string]: { presence_ref: string; username: string; online_at: string }[];
}

const TeamChatPage: React.FC<{ title: string }> = ({ title }) => {
  const { currentProfile, hasPermission } = usePermissions();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // v-- PUDHU STATES FOR NEW FEATURES --v
  const [onlineUsers, setOnlineUsers] = useState<Map<string, string>>(new Map());
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  // ^-- PUDHU STATES MUDINJATHU --^

  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const canSendMessage = hasPermission('team-chat', 'create');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  useEffect(() => {
    // Namma realtime logic ah inga move panrom, because ithu profile load aana apram thaan start aaganum.
    if (!currentProfile) return;

    setLoading(true);
    setError(null);
    
    // 1. Initial messages ah fetch panrom
    supabase.from('messages').select('*, profiles(username)').order('created_at', { ascending: true }).limit(100)
    .then(({ data: messagesData, error: messagesError }) => {
        if (messagesError) {
          setError(`Failed to load messages: ${messagesError.message}`);
        } else {
          setMessages(messagesData as Message[]);
        }
        setLoading(false);
    });

    // 2. REALTIME LOGIC: Oru thani channel create panrom
    const channel = supabase.channel('team-chat', {
        config: {
            // Presence vechi yaaru online la irukka nu track panrom
            presence: { key: currentProfile.id }, 
        },
    });

    // 2a. DB Changes (pudhu message vantha)
    channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, 
        (payload) => {
            const fetchNewMessageWithProfile = async () => {
                const { data } = await supabase.from('messages').select('*, profiles(username)').eq('id', payload.new.id).single();
                if (data) setMessages(prev => [...prev, data as Message]);
            };
            fetchNewMessageWithProfile();
        }
    );

    // 2b. Presence Events (yaaru online/offline)
    channel.on('presence', { event: 'sync' }, () => {
        const newState = channel.presenceState<PresenceState>();
        const userMap = new Map<string, string>();
        for (const id in newState) {
            newState[id].forEach(presence => {
                userMap.set(presence.username, id);
            });
        }
        setOnlineUsers(userMap);
    });

    // 2c. Broadcast Events (typing status)
    channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.profileId !== currentProfile.id) {
            setTypingUsers(prev => [...new Set([...prev, payload.username])]);
            // 3 seconds la antha user ah typing list la irunthu remove pannidalam
            setTimeout(() => {
                setTypingUsers(prev => prev.filter(user => user !== payload.username));
            }, 3000);
        }
    });

    // Channel ah subscribe panrom
    channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
            // Namma online la irukkom nu mathavangalukku solrom
            await channel.track({ online_at: new Date().toISOString(), username: currentProfile.username });
        }
    });

    channelRef.current = channel;

    // Cleanup
    return () => {
        if (channelRef.current) {
            supabase.removeChannel(channelRef.current);
            channelRef.current = null;
        }
    };
  }, [currentProfile]); // `currentProfile` maarum podhu ithu re-run aagum

  useEffect(scrollToBottom, [messages]);

  // v-- TYPING INDICATOR LOGIC --v
  const handleTyping = () => {
    if (channelRef.current && currentProfile) {
        channelRef.current.send({
            type: 'broadcast',
            event: 'typing',
            payload: { profileId: currentProfile.id, username: currentProfile.username },
        });
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === '' || !currentProfile) return;
    const { error } = await supabase.from('messages').insert({ content: newMessage.trim(), profile_id: currentProfile.id });
    if (error) alert("Failed to send message.");
    setNewMessage('');
  };

  if (loading) return <div className="p-8 text-center">Loading chat...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <div className="flex h-[calc(100vh-128px)] bg-white rounded-lg shadow-md">
      {/* Online Users Sidebar */}
      <div className="w-64 bg-sidebar-bg text-sidebar-text p-4 border-r border-gray-700 flex-shrink-0">
        <h2 className="text-lg font-bold text-white mb-4">Online ({onlineUsers.size})</h2>
        <ul>
          {Array.from(onlineUsers.keys()).map(username => (
            <li key={username} className="flex items-center p-2 rounded-md text-gray-300">
              <span className="h-2 w-2 bg-green-400 rounded-full mr-3"></span>
              {username}
            </li>
          ))}
        </ul>
      </div>
      
      <div className="flex flex-col flex-1">
        <div className="border-b p-4"><h1 className="text-xl font-bold text-text-primary"># General Chat</h1></div>
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="space-y-4">
            {messages.map(message => (
              <div key={message.id} className={`flex items-end gap-2 ${message.profile_id === currentProfile?.id ? 'justify-end' : 'justify-start'}`}>
                {message.profile_id !== currentProfile?.id && (<div className="w-8 h-8 rounded-full bg-gray-300 flex-shrink-0"></div>)}
                <div className={`max-w-md p-3 rounded-lg ${message.profile_id === currentProfile?.id ? 'bg-primary text-white' : 'bg-gray-100 text-text-primary'}`}>
                  {message.profile_id !== currentProfile?.id && (<p className="text-sm font-semibold mb-1">{message.profiles?.username || 'Unknown'}</p>)}
                  <p>{message.content}</p>
                   <p className={`text-xs mt-1 ${message.profile_id === currentProfile?.id ? 'text-indigo-200' : 'text-gray-500'}`}>{new Date(message.created_at).toLocaleTimeString()}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>
        
        {/* Typing Indicator */}
        <div className="h-6 px-6 text-sm text-gray-500 italic">
            {typingUsers.length > 0 && `${typingUsers.join(', ')} is typing...`}
        </div>

        {canSendMessage && (
            <div className="border-t p-4 bg-gray-50">
                <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => {
                            setNewMessage(e.target.value);
                            handleTyping(); // Ovvoru thadavayum type pannum podhu call panrom
                        }}
                        placeholder="Type a message..."
                        className="flex-1 block w-full px-4 py-2 border border-gray-300 rounded-full shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                    />
                    <button type="submit" className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-primary text-white hover:bg-primary-dark">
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