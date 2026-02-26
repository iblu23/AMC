import { useState, useEffect } from 'react';
import { useDataItems, useContactForm, useHealthCheck } from '../hooks/useApi';

export function ApiDemo() {
    const { data: items, loading, error, fetchItems, createItem, deleteItem } = useDataItems();
    const { submitForm, loading: submitting } = useContactForm();
    const { healthy, checking, checkHealth } = useHealthCheck();

    const [newItemTitle, setNewItemTitle] = useState('');
    const [newItemDescription, setNewItemDescription] = useState('');
    const [useGeminiDescription, setUseGeminiDescription] = useState(false);
    const [aiProvider, setAiProvider] = useState<'gemini' | 'openai'>('gemini');
    const [contactForm, setContactForm] = useState({
        name: '',
        email: '',
        message: '',
    });
    const [formMessage, setFormMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);

    useEffect(() => {
        checkHealth();
        fetchItems();
    }, [checkHealth, fetchItems]);

    const handleCreateItem = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newItemTitle.trim()) return;

        try {
            await createItem({
                title: newItemTitle,
                description: newItemDescription.trim() || undefined,
                useGemini: useGeminiDescription,
                useAI: useGeminiDescription,
                aiProvider,
            });
            setNewItemTitle('');
            setNewItemDescription('');
            setUseGeminiDescription(false);
            setAiProvider('gemini');
        } catch (err) {
            console.error('Failed to create item:', err);
        }
    };

    const handleContactSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormMessage(null);

        try {
            const response = await submitForm(contactForm);
            setFormMessage({
                type: 'success',
                text: response.message || 'Message sent successfully!',
            });
            setContactForm({ name: '', email: '', message: '' });
        } catch (err) {
            setFormMessage({
                type: 'error',
                text: err instanceof Error ? err.message : 'Failed to send message',
            });
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-8">
            <h1 className="text-3xl font-bold text-gray-900">API Demo</h1>

            {/* Health Status */}
            <div className="bg-white rounded-lg shadow p-4">
                <h2 className="text-xl font-semibold mb-2">Backend Status</h2>
                <div className="flex items-center gap-2">
                    <span
                        className={`w-3 h-3 rounded-full ${
                            checking ? 'bg-yellow-400' : healthy ? 'bg-green-500' : 'bg-red-500'
                        }`}
                    />
                    <span>{checking ? 'Checking...' : healthy ? 'Connected' : 'Disconnected'}</span>
                    <button
                        onClick={checkHealth}
                        className="ml-4 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {/* Data Items CRUD */}
            <div className="bg-white rounded-lg shadow p-4">
                <h2 className="text-xl font-semibold mb-4">Data Items (CRUD Demo)</h2>

                <form onSubmit={handleCreateItem} className="space-y-3 mb-4">
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newItemTitle}
                            onChange={(e) => setNewItemTitle(e.target.value)}
                            placeholder="New item title..."
                            className="flex-1 px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                            Add Item
                        </button>
                    </div>

                    <input
                        type="text"
                        value={newItemDescription}
                        onChange={(e) => setNewItemDescription(e.target.value)}
                        placeholder="Optional description..."
                        className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                            type="checkbox"
                            checked={useGeminiDescription}
                            onChange={(e) => setUseGeminiDescription(e.target.checked)}
                        />
                        Generate description with AI when description is empty
                    </label>

                    {useGeminiDescription && (
                        <select
                            value={aiProvider}
                            onChange={(e) =>
                                setAiProvider(e.target.value === 'openai' ? 'openai' : 'gemini')
                            }
                            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="gemini">Gemini</option>
                            <option value="openai">OpenAI</option>
                        </select>
                    )}
                </form>

                {loading && <p className="text-gray-500">Loading...</p>}
                {error && <p className="text-red-500">{error}</p>}

                <ul className="space-y-2">
                    {items?.map((item) => (
                        <li
                            key={item.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded"
                        >
                            <div>
                                <span className="font-medium">{item.title}</span>
                                <span className="text-gray-500 text-sm ml-2">
                                    ({item.description})
                                </span>
                            </div>
                            <button
                                onClick={() => deleteItem(item.id)}
                                className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
                            >
                                Delete
                            </button>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Contact Form */}
            <div className="bg-white rounded-lg shadow p-4">
                <h2 className="text-xl font-semibold mb-4">Contact Form Demo</h2>

                {formMessage && (
                    <div
                        className={`p-3 rounded mb-4 ${
                            formMessage.type === 'success'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                        }`}
                    >
                        {formMessage.text}
                    </div>
                )}

                <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                        <input
                            type="text"
                            value={contactForm.name}
                            onChange={(e) =>
                                setContactForm((prev) => ({ ...prev, name: e.target.value }))
                            }
                            required
                            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Email
                        </label>
                        <input
                            type="email"
                            value={contactForm.email}
                            onChange={(e) =>
                                setContactForm((prev) => ({ ...prev, email: e.target.value }))
                            }
                            required
                            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Message
                        </label>
                        <textarea
                            value={contactForm.message}
                            onChange={(e) =>
                                setContactForm((prev) => ({ ...prev, message: e.target.value }))
                            }
                            required
                            rows={4}
                            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                    >
                        {submitting ? 'Sending...' : 'Send Message'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default ApiDemo;
