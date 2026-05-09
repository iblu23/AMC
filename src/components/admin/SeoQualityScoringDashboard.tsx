'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '@/services/adminApi';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts';
import {
    QualityAssessment,
    QualityScoringStats,
    TriggerScoringRequest,
    QualityScoreTier,
} from '@/lib/seoQualityScoring';
import {
    Play,
    RefreshCw,
    TrendingUp,
    AlertTriangle,
    CheckCircle,
    Clock,
    FileText,
} from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

interface AssessmentFilters {
    minScore?: number;
    maxScore?: number;
    tier?: QualityScoreTier;
    reviewStatus?: string;
    search?: string;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const TIER_COLORS: Record<QualityScoreTier, string> = {
    excellent: '#10b981',
    good: '#3b82f6',
    fair: '#f59e0b',
    poor: '#ef4444',
    critical: '#991b1b',
};

const TIER_ICONS = {
    excellent: CheckCircle,
    good: CheckCircle,
    fair: AlertTriangle,
    poor: AlertTriangle,
    critical: AlertTriangle,
};

// ============================================================================
// COMPONENTS
// ============================================================================

export default function SeoQualityScoringDashboard() {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'overview' | 'assessments' | 'queue' | 'settings'>('overview');
    const [assessments, setAssessments] = useState<QualityAssessment[]>([]);
    const [stats, setStats] = useState<QualityScoringStats | null>(null);
    const [filters, setFilters] = useState<AssessmentFilters>({});
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    // Load assessments and stats
    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            
            const assessmentsResponse = await adminApi.listSeoQualityAssessments({
                ...(filters.minScore !== undefined ? { minScore: filters.minScore } : {}),
                ...(filters.maxScore !== undefined ? { maxScore: filters.maxScore } : {}),
                ...(filters.tier ? { tier: filters.tier } : {}),
                ...(filters.reviewStatus ? { reviewStatus: filters.reviewStatus } : {}),
                limit: 50,
            });
            
            if (assessmentsResponse.success && assessmentsResponse.data) {
                setAssessments(assessmentsResponse.data.assessments);
                setStats(assessmentsResponse.data.stats);
            }
        } catch (error) {
            console.error('Failed to load quality scoring data:', error);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    // Trigger scoring assessment
    const _triggerScoring = async (request: TriggerScoringRequest) => {
        try {
            setProcessing(true);
            const response = await adminApi.triggerSeoQualityAssessment(request);
            if (response.success) {
                // Refresh data after a delay
                setTimeout(loadData, 2000);
            }
        } catch (error) {
            console.error('Failed to trigger scoring:', error);
        } finally {
            setProcessing(false);
        }
    };

    // Load initial data
    useEffect(() => {
        loadData();
    }, [loadData]);

    // ============================================================================
    // OVERVIEW TAB
    // ============================================================================

    if (activeTab === 'overview') {
        if (!stats) {
            return (
                <div className="flex items-center justify-center h-64">
                    <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
                </div>
            );
        }

        const tierData = Object.entries(stats.byTier).map(([tier, count]) => ({
            tier: tier.charAt(0).toUpperCase() + tier.slice(1),
            count,
            color: TIER_COLORS[tier as QualityScoreTier],
        }));

        return (
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            {t('admin.seoQualityScoring.title', { defaultValue: 'SEO Quality Scoring' })}
                        </h2>
                        <p className="text-gray-600">
                            {t('admin.seoQualityScoring.subtitle', { defaultValue: 'Monitor and improve page quality scores' })}
                        </p>
                    </div>
                    <div className="flex items-center space-x-3">
                        <button
                            onClick={loadData}
                            className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            <RefreshCw className="w-4 h-4" />
                            <span>{t('common.refresh', { defaultValue: 'Refresh' })}</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('queue')}
                            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            <Play className="w-4 h-4" />
                            <span>{t('admin.seoQualityScoring.triggerScoring', { defaultValue: 'Trigger Scoring' })}</span>
                        </button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">
                                    {t('admin.seoQualityScoring.totalAssessed', { defaultValue: 'Total Assessed' })}
                                </p>
                                <p className="text-2xl font-bold text-gray-900">{stats.totalAssessed.toLocaleString()}</p>
                            </div>
                            <FileText className="w-8 h-8 text-blue-600" />
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">
                                    {t('admin.seoQualityScoring.averageScore', { defaultValue: 'Average Score' })}
                                </p>
                                <p className="text-2xl font-bold text-gray-900">{stats.averageScore.toFixed(1)}</p>
                            </div>
                            <TrendingUp className="w-8 h-8 text-green-600" />
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">
                                    {t('admin.seoQualityScoring.pendingReviews', { defaultValue: 'Pending Reviews' })}
                                </p>
                                <p className="text-2xl font-bold text-gray-900">{stats.pendingReviews.toLocaleString()}</p>
                            </div>
                            <Clock className="w-8 h-8 text-amber-600" />
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">
                                    {t('admin.seoQualityScoring.queueDepth', { defaultValue: 'Queue Depth' })}
                                </p>
                                <p className="text-2xl font-bold text-gray-900">{stats.queueDepth.toLocaleString()}</p>
                            </div>
                            <AlertTriangle className="w-8 h-8 text-red-600" />
                        </div>
                    </div>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Tier Distribution */}
                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            {t('admin.seoQualityScoring.tierDistribution', { defaultValue: 'Score Tier Distribution' })}
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={tierData}
                                    dataKey="count"
                                    nameKey="tier"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={100}
                                    label={(props) => {
                                        const entry = props.payload as
                                            | { tier: string; count: number }
                                            | undefined;
                                        if (!entry) return '';
                                        return `${entry.tier}: ${entry.count}`;
                                    }}
                                >
                                    {tierData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Score Breakdown */}
                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            {t('admin.seoQualityScoring.scoreBreakdown', { defaultValue: 'Score Breakdown' })}
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={tierData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="tier" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="count" fill="#3b82f6" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        );
    }

    // ============================================================================
    // ASSESSMENTS TAB
    // ============================================================================

    if (activeTab === 'assessments') {
        return (
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            {t('admin.seoQualityScoring.assessments', { defaultValue: 'Quality Assessments' })}
                        </h2>
                        <p className="text-gray-600">
                            {t('admin.seoQualityScoring.assessmentsSubtitle', { defaultValue: 'Review individual page quality scores' })}
                        </p>
                    </div>
                    <button
                        onClick={loadData}
                        className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        <RefreshCw className="w-4 h-4" />
                        <span>{t('common.refresh', { defaultValue: 'Refresh' })}</span>
                    </button>
                </div>

                {/* Filters */}
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {t('admin.seoQualityScoring.minScore', { defaultValue: 'Min Score' })}
                            </label>
                            <input
                                type="number"
                                min="0"
                                max="100"
                                value={filters.minScore || ''}
                                onChange={(e) => setFilters(prev => ({
                                    ...prev,
                                    minScore: e.target.value ? parseInt(e.target.value) : undefined
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {t('admin.seoQualityScoring.maxScore', { defaultValue: 'Max Score' })}
                            </label>
                            <input
                                type="number"
                                min="0"
                                max="100"
                                value={filters.maxScore || ''}
                                onChange={(e) => setFilters(prev => ({
                                    ...prev,
                                    maxScore: e.target.value ? parseInt(e.target.value) : undefined
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {t('admin.seoQualityScoring.tier', { defaultValue: 'Tier' })}
                            </label>
                            <select
                                value={filters.tier || ''}
                                onChange={(e) => {
                                    const v = e.target.value;
                                    setFilters((prev) => ({
                                        ...prev,
                                        tier: v === '' ? undefined : (v as QualityScoreTier),
                                    }));
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="">All Tiers</option>
                                <option value="excellent">Excellent</option>
                                <option value="good">Good</option>
                                <option value="fair">Fair</option>
                                <option value="poor">Poor</option>
                                <option value="critical">Critical</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {t('admin.seoQualityScoring.reviewStatus', { defaultValue: 'Review Status' })}
                            </label>
                            <select
                                value={filters.reviewStatus || ''}
                                onChange={(e) => setFilters(prev => ({
                                    ...prev,
                                    reviewStatus: e.target.value || undefined
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="">All Status</option>
                                <option value="auto_resolved">Auto Resolved</option>
                                <option value="pending">Pending Review</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Assessments List */}
                <div className="bg-white rounded-lg border border-gray-200">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {t('admin.seoQualityScoring.url', { defaultValue: 'URL' })}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {t('admin.seoQualityScoring.score', { defaultValue: 'Score' })}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {t('admin.seoQualityScoring.tier', { defaultValue: 'Tier' })}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {t('admin.seoQualityScoring.indexing', { defaultValue: 'Indexing' })}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {t('admin.seoQualityScoring.reviewStatus', { defaultValue: 'Review Status' })}
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            {t('admin.seoQualityScoring.assessedAt', { defaultValue: 'Assessed At' })}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {assessments.map((assessment) => {
                                        const TierIcon = TIER_ICONS[assessment.tier];
                                        return (
                                            <tr key={assessment.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {assessment.url}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center space-x-2">
                                                        <span className="text-lg font-semibold text-gray-900">
                                                            {assessment.overallScore}
                                                        </span>
                                                        <div className="w-16 bg-gray-200 rounded-full h-2">
                                                            <div
                                                                className="h-2 rounded-full"
                                                                style={{
                                                                    width: `${assessment.overallScore}%`,
                                                                    backgroundColor: TIER_COLORS[assessment.tier],
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center space-x-2">
                                                        <TierIcon
                                                            className="w-4 h-4"
                                                            style={{ color: TIER_COLORS[assessment.tier] }}
                                                        />
                                                        <span
                                                            className="text-sm font-medium"
                                                            style={{ color: TIER_COLORS[assessment.tier] }}
                                                        >
                                                            {assessment.tier.charAt(0).toUpperCase() + assessment.tier.slice(1)}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                                        assessment.indexingRecommendation === 'index'
                                                            ? 'bg-green-100 text-green-800'
                                                            : assessment.indexingRecommendation === 'noindex'
                                                            ? 'bg-red-100 text-red-800'
                                                            : 'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                        {assessment.indexingRecommendation}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                                        assessment.reviewStatus === 'auto_resolved'
                                                            ? 'bg-green-100 text-green-800'
                                                            : assessment.reviewStatus === 'pending'
                                                            ? 'bg-yellow-100 text-yellow-800'
                                                            : 'bg-gray-100 text-gray-800'
                                                    }`}>
                                                        {assessment.reviewStatus.replace('_', ' ')}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(assessment.assessedAt).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // ============================================================================
    // QUEUE TAB
    // ============================================================================

    if (activeTab === 'queue') {
        return (
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            {t('admin.seoQualityScoring.scoringQueue', { defaultValue: 'Scoring Queue' })}
                        </h2>
                        <p className="text-gray-600">
                            {t('admin.seoQualityScoring.scoringQueueSubtitle', { defaultValue: 'Trigger and monitor quality scoring jobs' })}
                        </p>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            {t('admin.seoQualityScoring.quickScore', { defaultValue: 'Quick Score' })}
                        </h3>
                        <p className="text-gray-600 mb-4">
                            {t('admin.seoQualityScoring.quickScoreDesc', { defaultValue: 'Score specific URLs immediately' })}
                        </p>
                        <button
                            onClick={() => {
                                // TODO: Implement URL input modal
                                alert('URL input modal to be implemented');
                            }}
                            disabled={processing}
                            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                            <Play className="w-4 h-4" />
                            <span>{t('admin.seoQualityScoring.scoreUrls', { defaultValue: 'Score URLs' })}</span>
                        </button>
                    </div>

                    <div className="bg-white p-6 rounded-lg border border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            {t('admin.seoQualityScoring.batchScore', { defaultValue: 'Batch Score' })}
                        </h3>
                        <p className="text-gray-600 mb-4">
                            {t('admin.seoQualityScoring.batchScoreDesc', { defaultValue: 'Score pages matching specific criteria' })}
                        </p>
                        <button
                            onClick={() => {
                                // TODO: Implement batch scoring modal
                                alert('Batch scoring modal to be implemented');
                            }}
                            disabled={processing}
                            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                        >
                            <RefreshCw className="w-4 h-4" />
                            <span>{t('admin.seoQualityScoring.batchScore', { defaultValue: 'Batch Score' })}</span>
                        </button>
                    </div>
                </div>

                {/* Queue Status */}
                <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        {t('admin.seoQualityScoring.queueStatus', { defaultValue: 'Queue Status' })}
                    </h3>
                    {stats ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="text-center">
                                <p className="text-2xl font-bold text-blue-600">{stats.queueDepth}</p>
                                <p className="text-sm text-gray-600">
                                    {t('admin.seoQualityScoring.pendingJobs', { defaultValue: 'Pending Jobs' })}
                                </p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-green-600">{stats.last24Hours.assessed}</p>
                                <p className="text-sm text-gray-600">
                                    {t('admin.seoQualityScoring.assessed24h', { defaultValue: 'Assessed (24h)' })}
                                </p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-amber-600">
                                    {Math.round(stats.avgProcessingTimeMs)}ms
                                </p>
                                <p className="text-sm text-gray-600">
                                    {t('admin.seoQualityScoring.avgProcessingTime', { defaultValue: 'Avg Processing Time' })}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-32">
                            <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // ============================================================================
    // SETTINGS TAB
    // ============================================================================

    if (activeTab === 'settings') {
        return (
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            {t('admin.seoQualityScoring.settings', { defaultValue: 'Scoring Settings' })}
                        </h2>
                        <p className="text-gray-600">
                            {t('admin.seoQualityScoring.settingsSubtitle', { defaultValue: 'Configure quality scoring parameters' })}
                        </p>
                    </div>
                </div>

                {/* Settings Content */}
                <div className="bg-white p-6 rounded-lg border border-gray-200">
                    <div className="space-y-6">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                {t('admin.seoQualityScoring.scoringWeights', { defaultValue: 'Scoring Weights' })}
                            </h3>
                            <p className="text-gray-600">
                                {t('admin.seoQualityScoring.scoringWeightsDesc', { defaultValue: 'Configure the weight of each scoring dimension' })}
                            </p>
                            <button className="mt-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                                {t('admin.seoQualityScoring.configureWeights', { defaultValue: 'Configure Weights' })}
                            </button>
                        </div>

                        <div className="border-t pt-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                {t('admin.seoQualityScoring.thresholds', { defaultValue: 'Scoring Thresholds' })}
                            </h3>
                            <p className="text-gray-600">
                                {t('admin.seoQualityScoring.thresholdsDesc', { defaultValue: 'Set thresholds for automated decisions' })}
                            </p>
                            <button className="mt-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                                {t('admin.seoQualityScoring.configureThresholds', { defaultValue: 'Configure Thresholds' })}
                            </button>
                        </div>

                        <div className="border-t pt-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                {t('admin.seoQualityScoring.aiSettings', { defaultValue: 'AI Settings' })}
                            </h3>
                            <p className="text-gray-600">
                                {t('admin.seoQualityScoring.aiSettingsDesc', { defaultValue: 'Configure AI-powered scoring features' })}
                            </p>
                            <button className="mt-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                                {t('admin.seoQualityScoring.configureAi', { defaultValue: 'Configure AI' })}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ============================================================================
    // TAB NAVIGATION
    // ============================================================================

    return (
        <div className="space-y-6">
            {/* Tab Navigation */}
            <div className="border-b border-gray-200">
                <nav className="flex space-x-8">
                    {[
                        { id: 'overview', label: t('admin.seoQualityScoring.overview', { defaultValue: 'Overview' }) },
                        { id: 'assessments', label: t('admin.seoQualityScoring.assessments', { defaultValue: 'Assessments' }) },
                        { id: 'queue', label: t('admin.seoQualityScoring.queue', { defaultValue: 'Queue' }) },
                        { id: 'settings', label: t('admin.seoQualityScoring.settings', { defaultValue: 'Settings' }) },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`py-2 px-1 border-b-2 font-medium text-sm ${
                                activeTab === tab.id
                                    ? 'border-blue-500 text-blue-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>
        </div>
    );
}
