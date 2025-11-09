import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { User, EmailTemplate } from '../types';
import { PaperAirplaneIcon } from '../components/icons/Icons';

const MailboxPage: React.FC<{ title: string }> = ({ title }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  
  const fetchData = useCallback(async () => {
    const { data: usersData } = await supabase!.from('profiles').select('id, username, email');
    if (usersData) setUsers(usersData as User[]);
    
    const { data: templatesData } = await supabase!.from('email_templates').select('*');
    if (templatesData) setTemplates(templatesData);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  const handleTemplateChange = (templateId: string) => {
    const template = templates.find(t => t.id.toString() === templateId);
    if (template) {
        setSubject(template.subject);
        setBody(template.body);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !subject || !body) {
        alert("Please select a recipient, and fill in the subject and body.");
        return;
    }
    
    setIsLoading(true);
    setStatusMessage('');

    try {
        const recipientProfile = users.find(u => u.email === selectedUser);
        const finalBody = body.replace(/{{username}}/g, recipientProfile?.username || 'there').replace(/\n/g, '<br>');
    
        // THIS IS THE ONLY CHANGE!
        // We are now calling the database function (RPC) instead of the edge function.
        const { data, error } = await supabase!.rpc('send_email_sendgrid', {
            recipient: selectedUser,
            subject: subject,
            body: finalBody
        });

        if (error) {
            throw new Error(error.message);
        }

        if (data && data.includes('Error')) {
            throw new Error(data);
        }
        
        setStatusMessage('Email sent successfully!');

    } catch (error) {
        setStatusMessage(`Failed to send email: ${(error as Error).message}`);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-text-primary mb-6">{title}</h1>
      <div className="bg-white shadow-md rounded-lg p-6">
        <form onSubmit={handleSendEmail} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="recipient" className="block text-sm font-medium text-gray-700">To:</label>
              <select
                id="recipient"
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                required
              >
                <option value="" disabled>Select a user...</option>
                {users.map(user => (
                  <option key={user.id} value={user.email}>{user.username} ({user.email})</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="template" className="block text-sm font-medium text-gray-700">Use Template:</label>
              <select
                id="template"
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              >
                <option value="">No Template</option>
                {templates.map(template => (
                  <option key={template.id} value={template.id}>{template.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700">Subject:</label>
            <input
              type="text"
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="body" className="block text-sm font-medium text-gray-700">Message:</label>
            <textarea
              id="body"
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              required
            />
          </div>
          <div className="flex items-center justify-end space-x-4">
             {statusMessage && <p className={`text-sm ${statusMessage.includes('Failed') || statusMessage.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>{statusMessage}</p>}
             <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
              >
                <PaperAirplaneIcon className="h-5 w-5 mr-2" />
                {isLoading ? 'Sending...' : 'Send Email'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MailboxPage;