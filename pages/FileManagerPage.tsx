// src/pages/FileManagerPage.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { usePermissions } from '../components/auth/PermissionsContext';
import { FolderIcon, DocumentTextIcon, LinkIcon, UploadIcon, TrashIcon, DownloadIcon } from '../components/icons/Icons';

interface FileOrFolder {
    id: string;
    name: string;
    type: 'folder' | 'file';
    file_type: 'image' | 'document' | 'link' | null;
    url: string | null;
    path_tokens: string[];
}

const FileManagerPage: React.FC<{ title: string }> = ({ title }) => {
    const { hasPermission } = usePermissions();
    const [items, setItems] = useState<FileOrFolder[]>([]);
    const [currentPath, setCurrentPath] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    const canCreate = hasPermission('file-manager', 'create');
    const canDelete = hasPermission('file-manager', 'delete');

    const fetchItems = useCallback(async () => {
        setLoading(true);
        const parentId = currentPath.length > 0 ? (await getFolderId(currentPath)) : null;

        const { data, error } = await supabase!
            .from('files')
            .select('*')
            .match(parentId ? { parent_id: parentId } : { parent_id: null })
            .order('type', { ascending: false });

        if (data) setItems(data);
        setLoading(false);
    }, [currentPath]);

    useEffect(() => { fetchItems(); }, [fetchItems]);
    
    const getFolderId = async (path: string[]) => {
        let parentId = null;
        for (const folderName of path) {
            const { data } = await supabase!.from('files').select('id').match({ name: folderName, type: 'folder', parent_id: parentId }).single();
            if (!data) return null;
            parentId = data.id;
        }
        return parentId;
    };

    const handleCreateFolder = async () => {
        const folderName = prompt("Enter new folder name:");
        if (!folderName) return;
        
        const parentId = currentPath.length > 0 ? await getFolderId(currentPath) : null;
        
        await supabase!.from('files').insert({
            name: folderName,
            type: 'folder',
            path_tokens: [...currentPath, folderName],
            parent_id: parentId
        });
        fetchItems();
    };
    
    const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const parentId = currentPath.length > 0 ? await getFolderId(currentPath) : null;
        const filePath = [...currentPath, file.name].join('/');

        const { data: uploadData, error: uploadError } = await supabase!.storage.from('assets').upload(filePath, file);
        if (uploadError) return alert(`Upload Error: ${uploadError.message}`);

        const { data: urlData } = supabase!.storage.from('assets').getPublicUrl(uploadData.path);

        await supabase!.from('files').insert({
            name: file.name,
            type: 'file',
            file_type: file.type.startsWith('image/') ? 'image' : 'document',
            path_tokens: [...currentPath, file.name],
            parent_id: parentId,
            mime_type: file.type,
            size: file.size,
            url: urlData.publicUrl
        });
        fetchItems();
    };

    const handleLinkFile = async () => {
        const url = prompt("Enter the URL to link:");
        if (!url) return;
        const name = prompt("Enter a name for this link:");
        if (!name) return;

        const parentId = currentPath.length > 0 ? await getFolderId(currentPath) : null;
        
        await supabase!.from('files').insert({
            name: name,
            type: 'file',
            file_type: 'link',
            path_tokens: [...currentPath, name],
            parent_id: parentId,
            url: url
        });
        fetchItems();
    };

    const handleDelete = async (item: FileOrFolder) => {
        if (!window.confirm(`Delete '${item.name}'?`)) return;

        if (item.type === 'file' && item.file_type !== 'link') {
            const filePath = item.path_tokens.join('/');
            await supabase!.storage.from('assets').remove([filePath]);
        }
        await supabase!.from('files').delete().eq('id', item.id);
        fetchItems();
    };

    const renderIcon = (item: FileOrFolder) => {
        if (item.type === 'folder') return <FolderIcon className="w-12 h-12 text-yellow-500" />;
        if (item.file_type === 'link') return <LinkIcon className="w-12 h-12 text-blue-500" />;
        if (item.file_type === 'image') return <img src={item.url!} alt={item.name} className="w-12 h-12 object-cover" />;
        return <DocumentTextIcon className="w-12 h-12 text-gray-500" />;
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-text-primary">{title}</h1>
                {canCreate && (
                    <div className="flex space-x-2">
                        <button onClick={handleCreateFolder} className="inline-flex items-center bg-white text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-50 border transition-colors">New Folder</button>
                        <button onClick={handleLinkFile} className="inline-flex items-center bg-blue-500 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-600 transition-colors">Link URL</button>
                        <label className="inline-flex items-center bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors cursor-pointer">
                            <UploadIcon className="h-5 w-5 mr-2" /> Upload File
                            <input type="file" className="hidden" onChange={handleUploadFile} />
                        </label>
                    </div>
                )}
            </div>

            <div className="text-sm text-gray-500 mb-4">
                <span onClick={() => setCurrentPath([])} className="cursor-pointer hover:underline">Root</span>
                {currentPath.map((p, i) => (
                    <span key={i}> / <span onClick={() => setCurrentPath(currentPath.slice(0, i + 1))} className="cursor-pointer hover:underline">{p}</span></span>
                ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {loading ? <p>Loading...</p> : items.map(item => (
                    <div key={item.id} className="relative group p-4 border rounded-lg text-center flex flex-col items-center bg-white hover:shadow-md transition-shadow">
                        <div 
                            className="h-16 flex items-center justify-center cursor-pointer"
                            onDoubleClick={() => item.type === 'folder' && setCurrentPath([...currentPath, item.name])}
                        >
                            {renderIcon(item)}
                        </div>
                        <p className="mt-2 text-sm font-medium truncate w-full" title={item.name}>{item.name}</p>

                        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex space-x-1 bg-white/50 backdrop-blur-sm rounded-full">
                            {item.url && item.file_type !== 'link' && (
                                <a href={supabase.storage.from('assets').getPublicUrl(item.path_tokens.join('/')).data.publicUrl} download={item.name} className="p-1 text-gray-500 hover:text-primary"><DownloadIcon className="h-4 w-4"/></a>
                            )}
                             {item.url && item.file_type === 'link' && (
                                <a href={item.url} target="_blank" rel="noopener noreferrer" className="p-1 text-gray-500 hover:text-blue-600"><LinkIcon className="h-4 w-4"/></a>
                            )}
                            {canDelete && <button onClick={() => handleDelete(item)} className="p-1 text-gray-500 hover:text-red-600"><TrashIcon className="h-4 w-4"/></button>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default FileManagerPage;