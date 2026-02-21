'use client';

import { useState } from 'react';
import { adminApi } from '@/services/adminApi';

export default function ImageUploadTest() {
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState<string>('');
    const [error, setError] = useState<string>('');

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setError('');
        setResult('');

        try {
            console.log('Starting upload for:', file.name);
            console.log('Token exists:', !!localStorage.getItem('admin_token'));

            const response = await adminApi.uploadImage(file, 'test');
            console.log('Upload response:', response);

            setResult(`Success! Image uploaded with ID: ${response.data?.id}`);
        } catch (err) {
            console.error('Upload error:', err);
            setError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="p-6 max-w-md mx-auto">
            <h2 className="text-xl font-bold mb-4">Image Upload Test</h2>

            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Choose an image to upload
                    </label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleUpload}
                        disabled={uploading}
                        className="w-full px-3 py-2 border rounded-lg"
                    />
                </div>

                {uploading && <div className="text-blue-600">Uploading...</div>}

                {result && (
                    <div className="p-3 bg-green-100 text-green-700 rounded-lg">{result}</div>
                )}

                {error && <div className="p-3 bg-red-100 text-red-700 rounded-lg">{error}</div>}

                <div className="text-sm text-gray-500">
                    <p>
                        Current token:{' '}
                        {localStorage.getItem('admin_token') ? '✅ Set' : '❌ Not set'}
                    </p>
                    <p>API URL: {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}</p>
                </div>
            </div>
        </div>
    );
}
