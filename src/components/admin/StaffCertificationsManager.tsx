import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Upload, X, Save, Edit2 } from 'lucide-react';
import TranslationTabs from './TranslationTabs';

interface CertificationPhoto {
    id: number;
    url: string;
    alt_text: string | null;
    filename: string;
    order_index: number;
    size: number;
    mime_type: string;
    width: number | null;
    height: number | null;
}

interface Certification {
    id: number;
    staff_id: number;
    name: string;
    institution: string | null;
    year: number | null;
    order_index: number;
    is_active: number;
    photos: CertificationPhoto[];
}

interface StaffCertificationsManagerProps {
    staffId: number;
    staffName: string;
}

export const StaffCertificationsManager: React.FC<StaffCertificationsManagerProps> = ({
    staffId,
    staffName,
}) => {
    const [certifications, setCertifications] = useState<Certification[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [newCert, setNewCert] = useState({
        name: '',
        institution: '',
        year: new Date().getFullYear(),
    });
    const [showAddForm, setShowAddForm] = useState(false);
    const [uploadingPhotoFor, setUploadingPhotoFor] = useState<number | null>(null);

    useEffect(() => {
        fetchCertifications();
    }, [staffId]);

    const fetchCertifications = async () => {
        try {
            const token = localStorage.getItem('adminToken');
            const response = await fetch(`/api/staff/${staffId}/certifications?active_only=false`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await response.json();
            if (data.success) {
                setCertifications(data.data);
            }
        } catch (error) {
            console.error('Error fetching certifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        if (!newCert.name.trim()) {
            alert('Certification name is required');
            return;
        }

        try {
            const token = localStorage.getItem('adminToken');
            const response = await fetch(`/api/staff/${staffId}/certifications`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(newCert),
            });

            const data = await response.json();
            if (data.success) {
                await fetchCertifications();
                setNewCert({ name: '', institution: '', year: new Date().getFullYear() });
                setShowAddForm(false);
            } else {
                alert('Failed to create certification: ' + data.error);
            }
        } catch (error) {
            console.error('Error creating certification:', error);
            alert('Failed to create certification');
        }
    };

    const handleUpdate = async (cert: Certification) => {
        try {
            const token = localStorage.getItem('adminToken');
            const response = await fetch(`/api/staff/${staffId}/certifications/${cert.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    name: cert.name,
                    institution: cert.institution,
                    year: cert.year,
                    is_active: cert.is_active,
                }),
            });

            const data = await response.json();
            if (data.success) {
                await fetchCertifications();
                setEditingId(null);
            } else {
                alert('Failed to update certification: ' + data.error);
            }
        } catch (error) {
            console.error('Error updating certification:', error);
            alert('Failed to update certification');
        }
    };

    const handleDelete = async (certId: number) => {
        if (!confirm('Are you sure you want to delete this certification and all its photos?')) {
            return;
        }

        try {
            const token = localStorage.getItem('adminToken');
            const response = await fetch(`/api/staff/${staffId}/certifications/${certId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();
            if (data.success) {
                await fetchCertifications();
            } else {
                alert('Failed to delete certification: ' + data.error);
            }
        } catch (error) {
            console.error('Error deleting certification:', error);
            alert('Failed to delete certification');
        }
    };

    const handlePhotoUpload = async (certId: number, file: File) => {
        setUploadingPhotoFor(certId);
        try {
            const token = localStorage.getItem('adminToken');
            const formData = new FormData();
            formData.append('photo', file);
            formData.append(
                'alt_text',
                `${certifications.find((c) => c.id === certId)?.name} certificate`
            );

            const response = await fetch(`/api/staff/${staffId}/certifications/${certId}/photos`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();
            if (data.success) {
                await fetchCertifications();
            } else {
                alert('Failed to upload photo: ' + data.error);
            }
        } catch (error) {
            console.error('Error uploading photo:', error);
            alert('Failed to upload photo');
        } finally {
            setUploadingPhotoFor(null);
        }
    };

    const handlePhotoDelete = async (certId: number, photoId: number) => {
        if (!confirm('Are you sure you want to delete this photo?')) {
            return;
        }

        try {
            const token = localStorage.getItem('adminToken');
            const response = await fetch(
                `/api/staff/${staffId}/certifications/${certId}/photos/${photoId}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();
            if (data.success) {
                await fetchCertifications();
            } else {
                alert('Failed to delete photo: ' + data.error);
            }
        } catch (error) {
            console.error('Error deleting photo:', error);
            alert('Failed to delete photo');
        }
    };

    if (loading) {
        return <div className="text-center py-8">Loading certifications...</div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">
                    Certifications for {staffName}
                </h3>
                <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
                >
                    <Plus className="w-4 h-4" />
                    Add Certification
                </button>
            </div>

            {showAddForm && (
                <div className="bg-card border border-border rounded-lg p-6 space-y-4">
                    <h4 className="font-semibold text-card-foreground">New Certification</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-card-foreground mb-2">
                                Name *
                            </label>
                            <input
                                type="text"
                                value={newCert.name}
                                onChange={(e) => setNewCert({ ...newCert, name: e.target.value })}
                                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                                placeholder="e.g., Board Certification in Plastic Surgery"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-card-foreground mb-2">
                                Institution
                            </label>
                            <input
                                type="text"
                                value={newCert.institution}
                                onChange={(e) =>
                                    setNewCert({ ...newCert, institution: e.target.value })
                                }
                                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                                placeholder="e.g., European Board of Plastic Surgery"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-card-foreground mb-2">
                                Year
                            </label>
                            <input
                                type="number"
                                value={newCert.year}
                                onChange={(e) =>
                                    setNewCert({ ...newCert, year: parseInt(e.target.value) })
                                }
                                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                                min="1950"
                                max={new Date().getFullYear()}
                            />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleCreate}
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90"
                        >
                            Create
                        </button>
                        <button
                            onClick={() => setShowAddForm(false)}
                            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:opacity-90"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            <div className="space-y-4">
                {certifications.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                        No certifications yet. Add one to get started.
                    </div>
                ) : (
                    certifications.map((cert) => (
                        <div
                            key={cert.id}
                            className="bg-card border border-border rounded-lg p-6 space-y-4"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    {editingId === cert.id ? (
                                        <div className="space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium mb-2">
                                                        Name
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={cert.name}
                                                        onChange={(e) =>
                                                            setCertifications(
                                                                certifications.map((c) =>
                                                                    c.id === cert.id
                                                                        ? {
                                                                              ...c,
                                                                              name: e.target.value,
                                                                          }
                                                                        : c
                                                                )
                                                            )
                                                        }
                                                        className="w-full px-3 py-2 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-2">
                                                        Institution
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={cert.institution || ''}
                                                        onChange={(e) =>
                                                            setCertifications(
                                                                certifications.map((c) =>
                                                                    c.id === cert.id
                                                                        ? {
                                                                              ...c,
                                                                              institution:
                                                                                  e.target.value,
                                                                          }
                                                                        : c
                                                                )
                                                            )
                                                        }
                                                        className="w-full px-3 py-2 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-2">
                                                        Year
                                                    </label>
                                                    <input
                                                        type="number"
                                                        value={cert.year || ''}
                                                        onChange={(e) =>
                                                            setCertifications(
                                                                certifications.map((c) =>
                                                                    c.id === cert.id
                                                                        ? {
                                                                              ...c,
                                                                              year: parseInt(
                                                                                  e.target.value
                                                                              ),
                                                                          }
                                                                        : c
                                                                )
                                                            )
                                                        }
                                                        className="w-full px-3 py-2 border rounded-lg"
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleUpdate(cert)}
                                                    className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 flex items-center gap-2"
                                                >
                                                    <Save className="w-4 h-4" />
                                                    Save
                                                </button>
                                                <button
                                                    onClick={() => setEditingId(null)}
                                                    className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:opacity-90"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <h4 className="font-semibold text-lg text-card-foreground">
                                                {cert.name}
                                            </h4>
                                            {cert.institution && (
                                                <p className="text-sm text-muted-foreground">
                                                    {cert.institution}
                                                </p>
                                            )}
                                            {cert.year && (
                                                <p className="text-sm text-muted-foreground">
                                                    Year: {cert.year}
                                                </p>
                                            )}
                                        </>
                                    )}
                                </div>
                                {editingId !== cert.id && (
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setEditingId(cert.id)}
                                            className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                            title="Edit"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(cert.id)}
                                            className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                                            title="Delete"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Translation Tabs */}
                            <TranslationTabs
                                entityType="staff_certification"
                                entityId={cert.id}
                                fields={[
                                    { key: 'name', label: 'Name', type: 'text' },
                                    { key: 'institution', label: 'Institution', type: 'text' },
                                ]}
                                sourceValues={{
                                    name: cert.name,
                                    institution: cert.institution || '',
                                }}
                            />

                            {/* Photos Section */}
                            <div className="border-t border-border pt-4">
                                <div className="flex items-center justify-between mb-4">
                                    <h5 className="font-medium text-card-foreground">
                                        Certificate Photos ({cert.photos.length})
                                    </h5>
                                    <label className="cursor-pointer">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    handlePhotoUpload(cert.id, file);
                                                }
                                            }}
                                            disabled={uploadingPhotoFor === cert.id}
                                        />
                                        <span className="flex items-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 text-sm">
                                            <Upload className="w-4 h-4" />
                                            {uploadingPhotoFor === cert.id
                                                ? 'Uploading...'
                                                : 'Upload Photo'}
                                        </span>
                                    </label>
                                </div>

                                {cert.photos.length > 0 && (
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        {cert.photos.map((photo) => (
                                            <div
                                                key={photo.id}
                                                className="relative group aspect-square rounded-lg overflow-hidden border border-border"
                                            >
                                                <img
                                                    src={photo.url}
                                                    alt={photo.alt_text || 'Certificate'}
                                                    className="w-full h-full object-cover"
                                                />
                                                <button
                                                    onClick={() =>
                                                        handlePhotoDelete(cert.id, photo.id)
                                                    }
                                                    className="absolute top-2 right-2 p-2 bg-destructive text-destructive-foreground rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                                    title="Delete photo"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
