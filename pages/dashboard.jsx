import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link'; // Import Link for navigation

// Tailwind CSS classes are assumed to be available
const API_BASE_URL = 'http://localhost:4000/api';

// --- State Management for Items ---
const useItemsCRUD = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [token, setToken] = useState(null);

    // Initial check for stored token
    useEffect(() => {
        const storedToken = localStorage.getItem('token');
        if (storedToken) {
            setToken(storedToken);
        }
        setLoading(false);
    }, []);

    // Helper to build headers with the JWT
    const getAuthHeaders = useCallback(() => ({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
    }), [token]);

    // READ: Fetch all items for the logged-in user
    const fetchItems = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_BASE_URL}/items`, {
                headers: getAuthHeaders(),
            });

            if (response.status === 401 || response.status === 403) {
                // Token expired or invalid
                localStorage.removeItem('token');
                setToken(null);
                return;
            }

            if (!response.ok) {
                throw new Error('Failed to fetch user items.');
            }

            const data = await response.json();
            setItems(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [token, getAuthHeaders]);

    // Effect to run fetch when component loads or token changes
    useEffect(() => {
        if (token) {
            fetchItems();
        }
    }, [token, fetchItems]);

    // CREATE: Add a new item
    const createItem = async (newItem) => {
        try {
            const response = await fetch(`${API_BASE_URL}/items`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(newItem),
            });
            if (!response.ok) throw new Error('Failed to create item.');
            await fetchItems(); // Refresh the list
        } catch (err) {
            setError(err.message);
        }
    };

    // UPDATE: Update an existing item (partial update)
    const updateItem = async (id, updatedFields) => {
        try {
            const response = await fetch(`${API_BASE_URL}/items/${id}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(updatedFields),
            });
            if (!response.ok) throw new Error('Failed to update item.');
            await fetchItems();
        } catch (err) {
            setError(err.message);
        }
    };

    // DELETE: Delete an item
    const deleteItem = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/items/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
            });
            if (!response.ok) throw new Error('Failed to delete item.');
            setItems(items.filter(item => item.id !== id));
        } catch (err) {
            setError(err.message);
        }
    };

    return { items, loading, error, token, setToken, fetchItems, createItem, updateItem, deleteItem };
};


// --- Main Dashboard Component ---
const Dashboard = () => {
    const { items, loading, error, token, setToken, createItem, updateItem, deleteItem } = useItemsCRUD();
    const [newItemName, setNewItemName] = useState('');
    const [newItemDesc, setNewItemDesc] = useState('');
    const [isEditing, setIsEditing] = useState(null); // ID of the item being edited

    if (loading) return (
        <div className="flex justify-center items-center h-screen bg-gray-900 text-white">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mr-3"></div>
            Loading authentication status...
        </div>
    );

    // Redirect or show login message if not authenticated
    if (!token) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white p-6">
                <div className="bg-gray-800 p-8 rounded-lg shadow-2xl max-w-sm w-full text-center">
                    <h1 className="text-2xl font-bold mb-4 text-blue-400">Access Denied</h1>
                    <p className="mb-6">Please log in to view your private data.</p>
                    {/* Link to the new Login component */}
                    <Link href="/login">
                        <button 
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-full transition duration-300"
                        >
                            Go to Login
                        </button>
                    </Link>
                </div>
            </div>
        );
    }

    // --- CRUD Handlers ---
    const handleCreate = async (e) => {
        e.preventDefault();
        if (!newItemName.trim()) return;

        await createItem({ name: newItemName.trim(), description: newItemDesc.trim() });
        setNewItemName('');
        setNewItemDesc('');
    };

    const handleToggleComplete = (item) => {
        updateItem(item.id, { is_completed: !item.is_completed });
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        setToken(null);
    };

    const ItemCard = ({ item }) => {
        const [editName, setEditName] = useState(item.name);
        const [editDesc, setEditDesc] = useState(item.description);

        const handleSave = () => {
            updateItem(item.id, { name: editName, description: editDesc });
            setIsEditing(null);
        };

        return (
            <div className={`p-4 rounded-xl shadow-lg border-2 transition-all duration-300
                ${item.is_completed ? 'bg-green-900/20 border-green-500/50' : 'bg-gray-700 border-gray-600 hover:bg-gray-600/70'}`}
            >
                {isEditing === item.id ? (
                    // EDIT FORM
                    <div className="flex flex-col gap-3">
                        <input 
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="text-lg font-bold bg-gray-800 border-b border-blue-500 focus:outline-none p-1 rounded"
                        />
                        <textarea
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            className="text-sm bg-gray-800 border-b border-gray-500 focus:outline-none p-1 rounded resize-none"
                            rows="2"
                        />
                        <div className="flex gap-2 mt-2">
                            <button onClick={handleSave} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-1 rounded text-sm font-semibold">Save</button>
                            <button onClick={() => setIsEditing(null)} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-1 rounded text-sm font-semibold">Cancel</button>
                        </div>
                    </div>
                ) : (
                    // DISPLAY MODE
                    <>
                        <h3 className={`text-xl font-extrabold mb-1 ${item.is_completed ? 'text-green-400 line-through' : 'text-blue-400'}`}>{item.name}</h3>
                        <p className={`text-sm mb-3 ${item.is_completed ? 'text-gray-400 line-through' : 'text-gray-300'}`}>{item.description}</p>
                        
                        <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
                            <span>ID: {item.id}</span>
                            <span>Created: {new Date(item.created_at).toLocaleDateString()}</span>
                        </div>

                        <div className="flex gap-2">
                            <button 
                                onClick={() => handleToggleComplete(item)} 
                                className={`flex-1 py-1 rounded text-sm font-semibold transition-colors ${item.is_completed ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-green-600 hover:bg-green-700'}`}
                            >
                                {item.is_completed ? 'Undo' : 'Complete'}
                            </button>
                            <button 
                                onClick={() => setIsEditing(item.id)} 
                                className="flex-1 bg-blue-600 hover:bg-blue-700 py-1 rounded text-sm font-semibold"
                            >
                                Edit
                            </button>
                            <button 
                                onClick={() => deleteItem(item.id)} 
                                className="flex-1 bg-red-600 hover:bg-red-700 py-1 rounded text-sm font-semibold"
                            >
                                Delete
                            </button>
                        </div>
                    </>
                )}
            </div>
        );
    };

    // --- Render Dashboard ---
    return (
        <div className="min-h-screen bg-gray-900 text-white p-4 md:p-10 font-inter">
            <header className="flex justify-between items-center border-b border-gray-700 pb-4 mb-8">
                <h1 className="text-3xl md:text-4xl font-black text-blue-500">
                    ShoeVerse CRUD Dashboard
                </h1>
                <button 
                    onClick={handleLogout} 
                    className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-full transition duration-300"
                >
                    Logout
                </button>
            </header>

            <div className="grid md:grid-cols-3 gap-8">
                {/* CREATE Form */}
                <div className="md:col-span-1 bg-gray-800 p-6 rounded-xl shadow-2xl h-fit sticky top-10">
                    <h2 className="text-2xl font-bold mb-4 text-gray-200">Create New Item</h2>
                    <p className="text-sm text-gray-400 mb-4">This item will only be visible to you (User ID: {token.split('.')[1].substring(0, 10)}...)</p>
                    <form onSubmit={handleCreate} className="flex flex-col gap-4">
                        <input 
                            type="text" 
                            placeholder="Item Name (e.g., Running Shoe Concept)"
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            className="bg-gray-700 border border-gray-600 p-3 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-white"
                            required
                        />
                        <textarea
                            placeholder="Description (e.g., Lightweight foam, mesh upper)"
                            value={newItemDesc}
                            onChange={(e) => setNewItemDesc(e.target.value)}
                            className="bg-gray-700 border border-gray-600 p-3 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-white h-24 resize-none"
                        />
                        <button 
                            type="submit" 
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition duration-300 transform hover:scale-[1.01]"
                        >
                            Create Item
                        </button>
                    </form>
                </div>

                {/* READ/UPDATE/DELETE Grid */}
                <div className="md:col-span-2">
                    <h2 className="text-2xl font-bold mb-6 text-gray-200">Your Private Items ({items.length})</h2>
                    {error && <p className="text-red-500 mb-4 p-3 bg-red-900/20 rounded">Error: {error}</p>}

                    <div className="grid sm:grid-cols-2 gap-6">
                        {items.length > 0 ? (
                            items.map(item => (
                                <ItemCard key={item.id} item={item} />
                            ))
                        ) : (
                            <p className="col-span-2 text-center text-gray-500 text-lg p-10 bg-gray-800/50 rounded-xl">
                                You have no items yet. Create one on the left!
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;