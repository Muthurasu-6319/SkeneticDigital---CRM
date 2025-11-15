// src/pages/FileManagerPage.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../supabaseClient';
import { usePermissions } from '../components/auth/PermissionsContext';
import { 
    FolderIcon, DocumentTextIcon, LinkIcon, UploadIcon, TrashIcon, DownloadIcon, 
    MenuIcon, CubeIcon 
} from '../components/icons/Icons';

// Helper to format file size
const formatBytes = (bytes: number, decimals = 2) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

interface FileOrFolder {
    id: string; name: string; type: 'folder' | 'file';
    file_type: 'image' | 'document' | 'link' | null;
    url: string | null; path_tokens: string[]; size: number | null;
    mime_type: string | null; updated_at: string;
}

const FileManagerPage: React.FC<{ title: string }> = ({ title }) => {
    const { hasPermission } = usePermissions();
    const [items, setItems] = useState<FileOrFolder[]>([]);
    const [currentPath, setCurrentPath] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState<'grid' | 'list'>('grid');
    const [searchTerm, setSearchTerm] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [uploading, setUploading] = useState(false);

    const canCreate = hasPermission('file-manager', 'create');
    const canDelete = hasPermission('file-manager', 'delete');

    const fetchItems = useCallback(async () => {
        setLoading(true);
        try {
            // Assuming get_folder_id_by_path RPC is defined correctly in Supabase
            const { data: parentFolderId, error: rpcError } = await supabase.rpc('get_folder_id_by_path', { p_path_tokens: currentPath });
            if (rpcError) throw rpcError;
            
            const query = supabase
                .from('files')
                .select('*')
                .order('type', { ascending: false }) // Folders first
                .order('name', { ascending: true });

            if (currentPath.length > 0) {
                // Ensure parentFolderId is a valid ID if currentPath is not empty
                query.eq('parent_id', parentFolderId);
            } else {
                query.is('parent_id', null);
            }

            const { data, error: queryError } = await query;
            if (queryError) throw queryError;

            setItems(data as FileOrFolder[] || []);
        } catch (error) {
            console.error("Error fetching files:", (error as Error).message);
            alert(`Failed to load files: ${(error as Error).message}`);
        } finally {
            setLoading(false);
        }
    }, [currentPath]);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    const addFileRecordToDB = async (fileData: Partial<FileOrFolder>) => {
        const { data: parentFolderId } = await supabase.rpc('get_folder_id_by_path', { p_path_tokens: currentPath });
        const { error } = await supabase.from('files').insert({
            ...fileData,
            parent_id: parentFolderId,
            path_tokens: [...currentPath, fileData.name!], // name should be present for file
        });
        if (error) {
            throw new Error(`Database Error: ${error.message}`);
        }
    };

    const handleCreateFolder = async () => {
        if (!canCreate) return;
        const folderName = prompt("Enter the new folder name:");
        if (!folderName || folderName.trim() === '') return;
        
        setLoading(true);
        try {
            // Assuming create_folder RPC is defined correctly in Supabase
            const { error } = await supabase.rpc('create_folder', {
                p_folder_name: folderName.trim(),
                p_parent_path_tokens: currentPath
            });
            if (error) throw error;
            await fetchItems();
        } catch (error) {
            alert(`Failed to create folder: ${(error as Error).message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleDragEnter = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); if (canCreate) setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };
    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault(); e.stopPropagation(); setIsDragging(false);
        if (canCreate && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            setUploading(true);
            try {
                await Promise.all(Array.from(e.dataTransfer.files).map(file => handleFileUpload(file)));
                await fetchItems();
            } catch (error) {
                alert(`An error occurred during upload: ${(error as Error).message}`);
            } finally {
                setUploading(false);
            }
            e.dataTransfer.clearData();
        }
    };

    const handleFileUpload = async (file: File) => {
        if (!file || !canCreate) return;

        try {
            const filePath = [...currentPath, file.name].join('/');
            const { error: uploadError } = await supabase.storage.from('assets').upload(filePath, file, { upsert: true });
            if (uploadError) throw uploadError;

            const { data: urlData } = supabase.storage.from('assets').getPublicUrl(filePath);
            await addFileRecordToDB({
                name: file.name, type: 'file', file_type: file.type.startsWith('image/') ? 'image' : 'document',
                mime_type: file.type, size: file.size, url: urlData.publicUrl
            });
        } catch (error) {
            console.error(`Upload failed for ${file.name}:`, error);
            throw new Error(`Upload failed for ${file.name}: ${(error as Error).message}`);
        }
    };
    
    const handleLinkImage = async () => {
        if (!canCreate) return;
        const imageUrl = prompt("Enter the image URL to link:");
        if (!imageUrl) return;

        try {
            let fileName = `linked-image-${Date.now()}.jpg`;
            try {
                const urlParts = new URL(imageUrl).pathname.split('/');
                const potentialName = urlParts[urlParts.length - 1];
                if (potentialName) fileName = potentialName;
            } catch (e) { /* Invalid URL, use default name */ }

            await addFileRecordToDB({
                name: fileName, type: 'file', file_type: 'link', url: imageUrl
            });
            await fetchItems();
        } catch (error) {
            alert(`Failed to link image: ${(error as Error).message}`);
        }
    };

    const handleDelete = async (item: FileOrFolder) => {
        if (!canDelete || !window.confirm(`Are you sure you want to delete '${item.name}'?`)) return;
        
        try {
            if (item.type === 'file' && item.file_type !== 'link') {
                const { error } = await supabase.storage.from('assets').remove([item.path_tokens.join('/')]);
                if (error) throw error;
            }
            
            const { error: dbError } = await supabase.from('files').delete().eq('id', item.id);
            if (dbError) throw dbError;

            await fetchItems();
        } catch (error) {
            alert(`Failed to delete: ${(error as Error).message}`);
        }
    };

    const filteredItems = useMemo(() => items.filter(item => item.name.toLowerCase().includes(searchTerm.toLowerCase())), [items, searchTerm]);

    const renderIcon = (item: FileOrFolder, sizeClass = "w-12 h-12") => {
        if (item.type === 'folder') return <FolderIcon className={`${sizeClass} text-yellow-500`} />;
        if (item.file_type === 'link') return <img src={item.url!} alt={item.name} className={`${sizeClass} object-cover rounded-md border`} />;
        if (item.file_type === 'image' && item.url) return <img src={item.url} alt={item.name} className={`${sizeClass} object-cover rounded-md`} />;
        return <DocumentTextIcon className={`${sizeClass} text-gray-500`} />;
    };

    const handleFileInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            setUploading(true);
            try {
                await Promise.all(Array.from(event.target.files).map(file => handleFileUpload(file)));
                await fetchItems();
            } catch (error) {
                alert(`An error occurred during upload: ${(error as Error).message}`);
            } finally {
                setUploading(false);
            }
        }
    };

    return (
        <div className="flex flex-col h-full" onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragOver} onDrop={handleDrop}>
            {isDragging && (
                <div className="absolute inset-0 bg-primary bg-opacity-50 z-50 flex items-center justify-center text-white text-2xl font-bold border-4 border-dashed border-white rounded-lg">
                    Drop to Upload
                </div>
            )}
            {uploading && (
                   <div className="absolute inset-0 bg-gray-800 bg-opacity-70 z-50 flex flex-col items-center justify-center text-white text-xl font-bold">
                        <svg className="animate-spin h-8 w-8 text-white mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                       Uploading...
                   </div>
            )}

            <header className="flex-shrink-0 flex justify-between items-center mb-4">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">{title}</h1>
                    <div className="text-sm text-gray-500 mt-1">
                        <span onClick={() => setCurrentPath([])} className="cursor-pointer hover:underline text-primary">Root</span>
                        {currentPath.map((p, i) => (
                            <span key={i}> / <span onClick={() => setCurrentPath(currentPath.slice(0, i + 1))} className="cursor-pointer hover:underline">{p}</span></span>
                        ))}
                    </div>
                </div>
                <div className="flex items-center space-x-2">
                    <input type="search" placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="px-3 py-1.5 border rounded-md shadow-sm focus:ring-primary focus:border-primary"/>
                    <div className="flex bg-gray-200 rounded-md p-0.5">
                        <button onClick={() => setView('grid')} className={`p-1.5 rounded-md ${view === 'grid' ? 'bg-white shadow-sm' : ''}`}><CubeIcon className="h-5 w-5"/></button>
                        <button onClick={() => setView('list')} className={`p-1.5 rounded-md ${view === 'list' ? 'bg-white shadow-sm' : ''}`}><MenuIcon className="h-5 w-5"/></button>
                    </div>
                    {canCreate && (
                        <>
                            <button onClick={handleCreateFolder} title="New Folder" className="p-2 bg-white border rounded-md hover:bg-gray-50"><FolderIcon className="h-5 w-5"/></button>
                            <button onClick={handleLinkImage} title="Link Image from URL" className="p-2 bg-white border rounded-md hover:bg-gray-50"><LinkIcon className="h-5 w-5"/></button>
                            <label title="Upload File" className="p-2 bg-primary text-white rounded-md hover:bg-primary-dark cursor-pointer">
                                <UploadIcon className="h-5 w-5" />
                                <input type="file" multiple className="hidden" onChange={handleFileInputChange} />
                            </label>
                        </>
                    )}
                </div>
            </header>
            
            <main className="flex-1 bg-white p-4 rounded-lg shadow-md overflow-y-auto">
                    {!filteredItems.length ? (
                        <div className="text-center py-10">
                            <p className="text-gray-500">{loading ? 'Loading...' : 'This folder is empty.'}</p>
                        </div>
                    ) : view === 'grid' ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                            {filteredItems.map(item => (
                                <div key={item.id} onDoubleClick={() => item.type === 'folder' && setCurrentPath([...currentPath, item.name])}
                                    className="relative group p-4 border rounded-lg text-center flex flex-col items-center bg-white hover:shadow-lg hover:border-primary transition-all cursor-pointer">
                                    <div className="h-16 flex items-center justify-center">{renderIcon(item)}</div>
                                    <p className="mt-2 text-sm font-medium truncate w-full" title={item.name}>{item.name}</p>
                                    <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex space-x-1 bg-white/50 backdrop-blur-sm rounded-full p-0.5">
                                        {item.url && <a href={item.url} download={item.name} target="_blank" rel="noopener noreferrer" className="p-1 text-gray-500 hover:text-blue-600"><DownloadIcon className="h-4 w-4"/></a>}
                                        {canDelete && <button onClick={() => handleDelete(item)} className="p-1 text-gray-500 hover:text-red-600"><TrashIcon className="h-4 w-4"/></button>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <table className="min-w-full">
                            <thead><tr className="border-b"><th className="py-2 px-4 text-left text-xs font-medium uppercase">Name</th><th className="py-2 px-4 text-left text-xs font-medium uppercase">Size</th><th className="py-2 px-4 text-left text-xs font-medium uppercase">Last Modified</th><th></th></tr></thead>
                            <tbody>
                                {filteredItems.map(item => (
                                    <tr key={item.id} onDoubleClick={() => item.type === 'folder' && setCurrentPath([...currentPath, item.name])} className="border-b hover:bg-gray-50 cursor-pointer group">
                                        <td className="py-2 px-4 flex items-center">{renderIcon(item, "w-6 h-6 mr-3")}<span className="text-sm">{item.name}</span></td>
                                        <td className="py-2 px-4 text-sm">{item.type === 'file' ? formatBytes(item.size ?? 0) : '—'}</td>
                                        <td className="py-2 px-4 text-sm">{new Date(item.updated_at).toLocaleDateString()}</td>
                                        <td className="py-2 px-4 text-right">
                                            <div className="opacity-0 group-hover:opacity-100 flex justify-end">
                                                {item.url && <a href={item.url} download={item.name} target="_blank" rel="noopener noreferrer" className="p-1 hover:text-blue-600"><DownloadIcon className="h-5 w-5"/></a>}
                                                {canDelete && <button onClick={() => handleDelete(item)} className="p-1 hover:text-red-600"><TrashIcon className="h-5 w-5"/></button>}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
            </main>
        </div>
    );
};

export default FileManagerPage;