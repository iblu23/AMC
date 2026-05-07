'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
    CheckCircle,
    XCircle,
    AlertTriangle,
    Clock,
    RotateCcw,
    FileText,
    Brain,
    Shield,
    Activity,
} from 'lucide-react';

// Types matching the API responses
interface GenerationHistoryItem {
    id: number;
    entityType: string;
    entityId: number;
    generationVersion: number;
    promptVersion: string;
    modelVersion: string;
    trustScore: number | null;
    hallucinationRiskLevel: string | null;
    approvalStatus: string;
    medicalReviewStatus: string | null;
    isActive: number;
    createdAt: string;
}

interface GovernanceStats {
    totalGenerations: number;
    pendingApproval: number;
    approved: number;
    rejected: number;
    highRiskCount: number;
    avgTrustScore: number;
    byEntityType: Record<string, number>;
}

interface PendingApproval {
    id: number;
    entityType: string;
    entityId: number;
    generationVersion: number;
    trustScore: number | null;
    hallucinationRiskLevel: string | null;
    approvalStatus: string;
    createdAt: string;
}

export function AiGovernanceDashboard() {
    const [activeTab, setActiveTab] = useState<'overview' | 'approvals' | 'history'>('overview');
    const [stats, setStats] = useState<GovernanceStats | null>(null);
    const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);
    const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchStats = useCallback(async () => {
        try {
            const response = await fetch('/api/ai-governance/history?stats=true');
            const data = await response.json();
            if (data.success) {
                setStats(data.data);
            }
        } catch (err) {
            console.error('Failed to fetch stats:', err);
        }
    }, []);

    const fetchPendingApprovals = useCallback(async () => {
        try {
            const response = await fetch('/api/ai-governance/approvals?status=pending');
            const data = await response.json();
            if (data.success) {
                setPendingApprovals(data.data);
            }
        } catch (err) {
            console.error('Failed to fetch pending approvals:', err);
        }
    }, []);

    const fetchHistory = useCallback(async () => {
        try {
            const url = '/api/ai-governance/history?limit=50';
            const response = await fetch(url);
            const data = await response.json();
            if (data.success && data.data) {
                setHistory(data.data);
            }
        } catch (err) {
            console.error('Failed to fetch history:', err);
        }
    }, []);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            await Promise.all([fetchStats(), fetchPendingApprovals(), fetchHistory()]);
            setLoading(false);
        };
        loadData();
    }, [fetchStats, fetchPendingApprovals, fetchHistory]);

    const handleApprove = async (generationId: number) => {
        try {
            const response = await fetch('/api/ai-governance/approvals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'approve', generation_id: generationId }),
            });
            const data = await response.json();
            if (data.success) {
                await fetchPendingApprovals();
                await fetchStats();
            }
        } catch (err) {
            setError('Failed to approve generation');
        }
    };

    const handleReject = async (generationId: number) => {
        const notes = prompt('Rejection reason:');
        if (!notes) return;
        try {
            const response = await fetch('/api/ai-governance/approvals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'reject', generation_id: generationId, notes }),
            });
            const data = await response.json();
            if (data.success) {
                await fetchPendingApprovals();
                await fetchStats();
            }
        } catch (err) {
            setError('Failed to reject generation');
        }
    };

    const handleRollback = async (generationId: number) => {
        if (!confirm('Are you sure you want to rollback to this generation?')) return;
        try {
            const response = await fetch('/api/ai-governance/rollback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ target_generation_id: generationId, reason: 'Manual rollback' }),
            });
            const data = await response.json();
            if (data.success) {
                await fetchHistory();
                await fetchStats();
            }
        } catch (err) {
            setError('Failed to rollback generation');
        }
    };

    const getRiskBadgeClass = (level: string | null) => {
        switch (level) {
            case 'critical':
                return 'bg-red-600 text-white';
            case 'high':
                return 'bg-orange-500 text-white';
            case 'medium':
                return 'bg-yellow-500 text-black';
            case 'low':
                return 'bg-green-500 text-white';
            default:
                return 'bg-gray-500 text-white';
        }
    };

    const getStatusBadgeClass = (status: string) => {
        switch (status) {
            case 'approved':
                return 'bg-green-500 text-white';
            case 'rejected':
                return 'bg-red-500 text-white';
            case 'pending':
                return 'bg-yellow-100 text-yellow-800 border border-yellow-300';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getTrustScoreColor = (score: number | null) => {
        if (score === null) return 'text-gray-400';
        if (score >= 80) return 'text-green-500';
        if (score >= 60) return 'text-yellow-500';
        if (score >= 40) return 'text-orange-500';
        return 'text-red-500';
    };

    if (loading) {
        return (
            <div className="p-6 space-y-4">
                <div className="h-8 w-64 bg-gray-200 rounded animate-pulse" />
                <div className="grid grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-32 bg-gray-200 rounded animate-pulse" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">AI SEO Governance</h1>
                    <p className="text-gray-500">Monitor, review, and manage AI-generated SEO content</p>
                </div>
                <div className="flex items-center gap-2 text-purple-600">
                    <Brain className="h-5 w-5" />
                    <span className="text-sm">AI Content Oversight</span>
                </div>
            </div>

            {/* Error Alert */}
            {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                    <p className="text-red-700">{error}</p>
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg border p-4">
                    <p className="text-sm text-gray-500">Total Generations</p>
                    <p className="text-2xl font-bold">{stats?.totalGenerations ?? 0}</p>
                </div>
                <div className="bg-white rounded-lg border p-4">
                    <p className="text-sm text-gray-500">Pending Review</p>
                    <p className="text-2xl font-bold text-yellow-600">{stats?.pendingApproval ?? 0}</p>
                </div>
                <div className="bg-white rounded-lg border p-4">
                    <p className="text-sm text-gray-500">Approved</p>
                    <p className="text-2xl font-bold text-green-600">{stats?.approved ?? 0}</p>
                </div>
                <div className="bg-white rounded-lg border p-4">
                    <p className="text-sm text-gray-500">Avg Trust Score</p>
                    <p className={getTrustScoreColor(stats?.avgTrustScore ?? null) + ' text-2xl font-bold'}>
                        {stats?.avgTrustScore ?? 0}%
                    </p>
                </div>
            </div>

            {/* Tabs */}
            <div className="border-b">
                <div className="flex gap-1">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                            activeTab === 'overview'
                                ? 'bg-white border-t border-x text-blue-600'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('approvals')}
                        className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors flex items-center gap-2 ${
                            activeTab === 'approvals'
                                ? 'bg-white border-t border-x text-blue-600'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Approvals
                        {pendingApprovals.length > 0 && (
                            <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                                {pendingApprovals.length}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                            activeTab === 'history'
                                ? 'bg-white border-t border-x text-blue-600'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        History
                    </button>
                </div>
            </div>

            {/* Tab Content */}
            <div className="min-h-[400px]">
                {activeTab === 'overview' && (
                    <div className="space-y-6">
                        {/* Entity Distribution */}
                        <div className="bg-white rounded-lg border p-6">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <Activity className="h-5 w-5" />
                                Generation by Entity Type
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                {Object.entries(stats?.byEntityType ?? {}).map(([type, count]) => (
                                    <div
                                        key={type}
                                        className="flex items-center justify-between p-3 rounded-lg border"
                                    >
                                        <span className="font-medium capitalize">{type}</span>
                                        <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-sm">
                                            {count}
                                        </span>
                                    </div>
                                ))}
                                {Object.keys(stats?.byEntityType ?? {}).length === 0 && (
                                    <p className="text-gray-500 col-span-full text-center py-8">
                                        No generation data available yet
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Trust Score Distribution */}
                        <div className="bg-white rounded-lg border p-6">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <Shield className="h-5 w-5" />
                                Trust Score Overview
                            </h3>
                            <div className="space-y-3">
                                <div className="flex items-center gap-4">
                                    <span className="w-24 text-sm">Excellent (90-100)</span>
                                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-green-500 rounded-full" style={{ width: '30%' }} />
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className="w-24 text-sm">Good (75-89)</span>
                                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-blue-500 rounded-full" style={{ width: '40%' }} />
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className="w-24 text-sm">Fair (60-74)</span>
                                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-yellow-500 rounded-full" style={{ width: '20%' }} />
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className="w-24 text-sm">Poor (&lt;60)</span>
                                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-red-500 rounded-full" style={{ width: '10%' }} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'approvals' && (
                    <div className="bg-white rounded-lg border">
                        <div className="p-6 border-b">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <Clock className="h-5 w-5" />
                                Pending Approvals
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                                Review and approve AI-generated content before publishing
                            </p>
                        </div>
                        <div className="divide-y max-h-[500px] overflow-y-auto">
                            {pendingApprovals.length === 0 ? (
                                <div className="text-center py-12 text-gray-500">
                                    <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                                    <p>No pending approvals</p>
                                    <p className="text-sm">All AI-generated content has been reviewed</p>
                                </div>
                            ) : (
                                pendingApprovals.map((item) => (
                                    <div key={item.id} className="p-4 hover:bg-gray-50">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <FileText className="h-4 w-4 text-gray-400" />
                                                    <span className="font-medium capitalize">
                                                        {item.entityType} #{item.entityId}
                                                    </span>
                                                    <span className="text-gray-400">v{item.generationVersion}</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-sm">
                                                    <span className={`px-2 py-0.5 rounded text-xs ${getRiskBadgeClass(item.hallucinationRiskLevel)}`}>
                                                        {item.hallucinationRiskLevel ?? 'Unknown'} Risk
                                                    </span>
                                                    {item.trustScore !== null && (
                                                        <span className={getTrustScoreColor(item.trustScore)}>
                                                            Trust: {item.trustScore}%
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-400">
                                                    Generated: {new Date(item.createdAt).toLocaleString()}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleApprove(item.id)}
                                                    className="px-3 py-1.5 text-sm bg-green-50 text-green-600 rounded hover:bg-green-100 transition-colors"
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() => handleReject(item.id)}
                                                    className="px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div className="bg-white rounded-lg border">
                        <div className="p-6 border-b">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <RotateCcw className="h-5 w-5" />
                                Generation History
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">
                                View all AI content generations with rollback capability
                            </p>
                        </div>
                        <div className="divide-y max-h-[500px] overflow-y-auto">
                            {history.length === 0 ? (
                                <div className="text-center py-12 text-gray-500">
                                    <FileText className="h-12 w-12 mx-auto mb-4" />
                                    <p>No generation history found</p>
                                </div>
                            ) : (
                                history.map((item) => (
                                    <div
                                        key={item.id}
                                        className={`p-4 hover:bg-gray-50 ${
                                            item.isActive ? 'bg-green-50/50 border-l-4 border-l-green-500' : ''
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <FileText className="h-4 w-4 text-gray-400" />
                                                    <span className="font-medium capitalize">
                                                        {item.entityType} #{item.entityId}
                                                    </span>
                                                    <span className="text-gray-400">v{item.generationVersion}</span>
                                                    {item.isActive === 1 && (
                                                        <span className="px-2 py-0.5 bg-green-500 text-white text-xs rounded">
                                                            Active
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 text-sm">
                                                    <span className={`px-2 py-0.5 rounded text-xs ${getRiskBadgeClass(item.hallucinationRiskLevel)}`}>
                                                        {item.hallucinationRiskLevel ?? 'Unknown'} Risk
                                                    </span>
                                                    <span className={`px-2 py-0.5 rounded text-xs ${getStatusBadgeClass(item.approvalStatus)}`}>
                                                        {item.approvalStatus}
                                                    </span>
                                                    {item.trustScore !== null && (
                                                        <span className={getTrustScoreColor(item.trustScore)}>
                                                            Trust: {item.trustScore}%
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-xs text-gray-400 space-y-0.5">
                                                    <p>Prompt: {item.promptVersion}</p>
                                                    <p>Model: {item.modelVersion}</p>
                                                    <p>Generated: {new Date(item.createdAt).toLocaleString()}</p>
                                                </div>
                                            </div>
                                            <div>
                                                {item.isActive !== 1 && (
                                                    <button
                                                        onClick={() => handleRollback(item.id)}
                                                        className="px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                                                    >
                                                        Rollback
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
