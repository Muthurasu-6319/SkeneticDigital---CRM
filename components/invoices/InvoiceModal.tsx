// src/components/invoices/InvoiceModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal';
import { supabase } from '../../supabaseClient';
import { User, LineItem } from '../../types';
import { TrashIcon, PlusIcon } from '../icons/Icons';
import { useSettings } from '../auth/SettingsContext';
import { InvoiceWithRelations } from '../../pages/InvoicesPage';

interface InvoiceClientDetails {
    username: string;
    address: string;
    mobile: string;
    id?: string;
}

interface InvoiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSaveSuccess: () => void;
    invoiceToEdit?: InvoiceWithRelations | null;
    isDuplicate?: boolean;
}

const InvoiceModal: React.FC<InvoiceModalProps> = ({ isOpen, onClose, onSaveSuccess, invoiceToEdit, isDuplicate }) => {
    const { settings } = useSettings();
    const [clients, setClients] = useState<User[]>([]);
    const [clientDetails, setClientDetails] = useState<InvoiceClientDetails>({ username: '', address: '', mobile: '', id: undefined });
    const [paidAmount, setPaidAmount] = useState(0);
    const [paymentMethod, setPaymentMethod] = useState('GPay');
    const [lineItems, setLineItems] = useState<Omit<LineItem, 'id' | 'invoice_id'>[]>([{ description: '', quantity: 1, price: 0 }]);
    const [isSaving, setIsSaving] = useState(false);
    
    useEffect(() => {
        if (isOpen) {
            const fetchClients = async () => {
                const { data } = await supabase.from('profiles').select('*').eq('role', 'Client');
                if (data) setClients(data as User[]);
            };
            fetchClients();

            if (invoiceToEdit) {
                const client = invoiceToEdit.profiles;
                setClientDetails({
                    username: client?.username || invoiceToEdit.client_name_override || '',
                    address: client?.address || '',
                    mobile: client?.mobile || '',
                    id: client?.id,
                });
                setPaidAmount(isDuplicate ? 0 : invoiceToEdit.paid_amount);
                setPaymentMethod(invoiceToEdit.payment_method || 'GPay');
                setLineItems(invoiceToEdit.invoice_items.map(({ description, quantity, price }) => ({ description, quantity, price })));
            } else {
                setClientDetails({ username: '', address: '', mobile: '', id: undefined });
                setPaidAmount(0);
                setPaymentMethod('GPay');
                setLineItems([{ description: '', quantity: 1, price: 0 }]);
            }
        }
    }, [isOpen, invoiceToEdit, isDuplicate]);
    
    const handleClientNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newUsername = e.target.value;
        setClientDetails(prev => ({ ...prev, username: newUsername, id: undefined, address: '', mobile: '' })); // Reset details on name change
        const matchingClient = clients.find(c => c.username.toLowerCase() === newUsername.toLowerCase());
        if (matchingClient) {
            setClientDetails({
                username: matchingClient.username,
                address: (matchingClient.address as string) || '',
                mobile: (matchingClient.mobile as string) || '',
                id: matchingClient.id,
            });
        }
    };

    const handleItemChange = (index: number, field: keyof Omit<LineItem, 'id' | 'invoice_id'>, value: string | number) => {
        const updatedItems = [...lineItems];
        if (field === 'quantity') updatedItems[index].quantity = parseInt(value as string) || 0;
        else if (field === 'price') updatedItems[index].price = parseFloat(value as string) || 0;
        else (updatedItems[index] as any)[field] = value;
        setLineItems(updatedItems);
    };

    const addItem = () => setLineItems([...lineItems, { description: '', quantity: 1, price: 0 }]);
    const removeItem = (index: number) => setLineItems(lineItems.filter((_, i) => i !== index));

    const total = useMemo(() => lineItems.reduce((sum, item) => sum + item.quantity * item.price, 0), [lineItems]);
    const pending = useMemo(() => total - paidAmount, [total, paidAmount]);

    const handleSave = async () => {
        if (!clientDetails.username) return alert("Please enter a client name.");
        
        setIsSaving(true);
        try {
            // v-- THIS IS THE FIX: Logic is now simplified. --v
            // We use clientDetails.id if a client was selected from the list.
            // If it's a new name, client_id will be null, and we use client_name_override.
            const invoiceData = {
                client_id: clientDetails.id || null,
                client_name_override: clientDetails.id ? null : clientDetails.username,
                total_amount: total,
                paid_amount: paidAmount,
                payment_method: paymentMethod,
                status: pending <= 0 ? 'Paid' : 'Pending',
            };

            if (invoiceToEdit && !isDuplicate) {
                // UPDATE LOGIC
                const { error } = await supabase.from('invoices').update(invoiceData).eq('id', invoiceToEdit.id);
                if (error) throw error;
                await supabase.from('invoice_items').delete().eq('invoice_id', invoiceToEdit.id);
                const itemsToInsert = lineItems.filter(item => item.description).map(item => ({ ...item, invoice_id: invoiceToEdit.id }));
                if(itemsToInsert.length > 0) await supabase.from('invoice_items').insert(itemsToInsert);
            } else {
                // CREATE or DUPLICATE LOGIC
                const invoicePrefix = settings?.invoice_prefix || 'INV_';
                const { data: invNumData, error: invNumError } = await supabase.rpc('get_next_invoice_number', { prefix: invoicePrefix });
                if (invNumError) throw invNumError;
                
                const finalInvoiceData = { ...invoiceData, invoice_number: invNumData, issue_date: new Date().toISOString().slice(0, 10) };
                const { data: newInvoice, error: invoiceError } = await supabase.from('invoices').insert(finalInvoiceData).select().single();
                if (invoiceError) throw invoiceError;

                const itemsToInsert = lineItems.filter(item => item.description).map(item => ({ ...item, invoice_id: newInvoice.id }));
                if(itemsToInsert.length > 0) await supabase.from('invoice_items').insert(itemsToInsert);
            }
            
            onSaveSuccess();
            onClose();

        } catch (error) {
            alert(`Error saving invoice: ${(error as Error).message}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={invoiceToEdit ? (isDuplicate ? "Duplicate Invoice" : "Edit Invoice") : "Create New Invoice"}>
            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                <InputField label="Client Name" type="text" value={clientDetails.username} onChange={handleClientNameChange} list="client-list" placeholder="Type or select an existing client" required />
                <datalist id="client-list">
                    {clients.map(client => <option key={client.id} value={client.username} />)}
                </datalist>
                
                {/* These fields are now only for the PDF, not for creating a new user */}
                <InputField label="Client Address (for PDF)" type="text" value={clientDetails.address} onChange={e => setClientDetails(prev => ({ ...prev, address: e.target.value }))} placeholder="Enter client address" />
                <InputField label="Client Mobile (for PDF)" type="text" value={clientDetails.mobile} onChange={e => setClientDetails(prev => ({ ...prev, mobile: e.target.value }))} placeholder="Enter client mobile"/>
                
                <hr/>
                <h3 className="font-semibold">Line Items</h3>
                {lineItems.map((item, index) => (
                    <div key={index} className="flex items-center space-x-2">
                        <input type="text" placeholder="Item Description" value={item.description} onChange={e => handleItemChange(index, 'description', e.target.value)} className="flex-grow p-2 border rounded-md" />
                        <input type="number" placeholder="Qty" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} className="w-16 p-2 border rounded-md" />
                        <input type="number" placeholder="Price" value={item.price} onChange={e => handleItemChange(index, 'price', e.target.value)} className="w-24 p-2 border rounded-md" />
                        <button onClick={() => removeItem(index)} className="p-2 text-red-500 hover:bg-red-100 rounded-full"><TrashIcon className="h-5 w-5"/></button>
                    </div>
                ))}
                <button onClick={addItem} className="text-sm text-primary flex items-center"><PlusIcon className="h-4 w-4 mr-1"/> Add Item</button>
                <hr/>
                <div className="grid grid-cols-2 gap-4">
                    <InputField label="Paid Amount (₹)" type="number" value={paidAmount} onChange={e => setPaidAmount(parseFloat(e.target.value) || 0)} />
                    <SelectField label="Payment Method" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                        <option value="GPay">GPay</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cash in Hand">Cash in Hand</option>
                    </SelectField>
                </div>
                <div className="pt-4 text-right space-y-2 font-medium">
                    <p>Total: ₹{total.toLocaleString()}</p>
                    <p>Pending: ₹{pending.toLocaleString()}</p>
                </div>
            </div>
            <div className="flex justify-end pt-6">
                <button onClick={handleSave} disabled={isSaving} className="px-4 py-2 text-sm text-white bg-primary rounded-md">
                    {isSaving ? 'Saving...' : 'Save Invoice'}
                </button>
            </div>
        </Modal>
    );
};

const SelectField: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }> = ({ label, children, ...props }) => (
    <div><label className="block text-sm font-medium text-gray-700">{label}</label><select {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm">{children}</select></div>
);
const InputField: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, ...props }) => (
    <div><label className="block text-sm font-medium text-gray-700">{label}</label><input {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm"/></div>
);

export default InvoiceModal;