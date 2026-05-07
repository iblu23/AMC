-- ============================================================================
-- PHASE 6: INTERNAL LINK GRAPH ENGINE
-- Semantic internal linking infrastructure for AMC 21-System
-- System 15: Internal Linking Graph Optimizer
-- ============================================================================

-- ============================================================================
-- LINK GRAPH NODES (Pages/Content entities)
-- ============================================================================
CREATE TABLE IF NOT EXISTS link_graph_nodes (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL CHECK (entity_type IN ('procedure', 'staff', 'news', 'location', 'service', 'page', 'landing')),
    entity_id INTEGER NOT NULL,
    locale VARCHAR(10) NOT NULL DEFAULT 'pl',

    -- Node metadata
    url_path TEXT NOT NULL,
    title TEXT,
    meta_description TEXT,
    content_hash TEXT, -- For change detection

    -- SEO metrics
    authority_score DECIMAL(5,2) DEFAULT 0, -- 0-100
    pagerank_score DECIMAL(8,6) DEFAULT 0,
    click_depth INTEGER DEFAULT 0, -- Distance from homepage

    -- Content analysis
    word_count INTEGER DEFAULT 0,
    topic_keywords TEXT[], -- Extracted key terms
    semantic_vector VECTOR(384), -- For similarity search

    -- Status
    is_orphan BOOLEAN DEFAULT FALSE,
    is_hub BOOLEAN DEFAULT FALSE, -- High authority node
    is_cornerstone BOOLEAN DEFAULT FALSE, -- Pillar content

    -- Analytics
    pageviews_30d INTEGER DEFAULT 0,
    avg_time_on_page INTEGER DEFAULT 0, -- seconds
    bounce_rate DECIMAL(5,2) DEFAULT 0,

    -- Timestamps
    first_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_crawled_at TIMESTAMP,
    last_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Unique constraint per entity per locale
    UNIQUE(entity_type, entity_id, locale)
);

-- Indexes for link graph nodes
CREATE INDEX IF NOT EXISTS idx_link_nodes_type ON link_graph_nodes(entity_type);
CREATE INDEX IF NOT EXISTS idx_link_nodes_locale ON link_graph_nodes(locale);
CREATE INDEX IF NOT EXISTS idx_link_nodes_orphan ON link_graph_nodes(is_orphan) WHERE is_orphan = TRUE;
CREATE INDEX IF NOT EXISTS idx_link_nodes_authority ON link_graph_nodes(authority_score DESC);
CREATE INDEX IF NOT EXISTS idx_link_nodes_hub ON link_graph_nodes(is_hub) WHERE is_hub = TRUE;
CREATE INDEX IF NOT EXISTS idx_link_nodes_cornerstone ON link_graph_nodes(is_cornerstone) WHERE is_cornerstone = TRUE;
CREATE INDEX IF NOT EXISTS idx_link_nodes_pagerank ON link_graph_nodes(pagerank_score DESC);

-- Semantic similarity index (for finding related content)
CREATE INDEX IF NOT EXISTS idx_link_nodes_vector ON link_graph_nodes USING ivfflat (semantic_vector vector_cosine_ops)
    WITH (lists = 100);

-- ============================================================================
-- LINK GRAPH EDGES (Relationships between nodes)
-- ============================================================================
CREATE TABLE IF NOT EXISTS link_graph_edges (
    id SERIAL PRIMARY KEY,
    source_node_id INTEGER NOT NULL REFERENCES link_graph_nodes(id) ON DELETE CASCADE,
    target_node_id INTEGER NOT NULL REFERENCES link_graph_nodes(id) ON DELETE CASCADE,

    -- Link metadata
    link_type VARCHAR(50) NOT NULL DEFAULT 'contextual' CHECK (link_type IN (
        'contextual',      -- In-content link
        'navigational',    -- Menu/nav link
        'related',         -- Related content
        'breadcrumb',      -- Breadcrumb trail
        'authoritative',   -- Authority reference
        'cluster',         -- Same cluster link
        'semantic'         -- AI-detected semantic link
    )),

    -- Anchor text analysis
    anchor_text TEXT,
    anchor_text_hash TEXT, -- For deduplication
    is_optimized BOOLEAN DEFAULT FALSE, -- SEO-optimized anchor

    -- Relationship strength
    relevance_score DECIMAL(5,2) DEFAULT 0, -- 0-100 semantic relevance
    click_probability DECIMAL(5,2) DEFAULT 0, -- Predicted CTR
    traffic_value DECIMAL(10,2) DEFAULT 0, -- Estimated traffic value

    -- Authority flow
    authority_flow DECIMAL(8,6) DEFAULT 0, -- PR flow through this link

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_auto_generated BOOLEAN DEFAULT FALSE,
    is_broken BOOLEAN DEFAULT FALSE,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_validated_at TIMESTAMP,
    last_clicked_at TIMESTAMP,

    -- Unique constraint to prevent duplicate edges
    UNIQUE(source_node_id, target_node_id, link_type)
);

-- Indexes for link graph edges
CREATE INDEX IF NOT EXISTS idx_link_edges_source ON link_graph_edges(source_node_id);
CREATE INDEX IF NOT EXISTS idx_link_edges_target ON link_graph_edges(target_node_id);
CREATE INDEX IF NOT EXISTS idx_link_edges_type ON link_graph_edges(link_type);
CREATE INDEX IF NOT EXISTS idx_link_edges_relevance ON link_graph_edges(relevance_score DESC);
CREATE INDEX IF NOT EXISTS idx_link_edges_active ON link_graph_edges(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_link_edges_broken ON link_graph_edges(is_broken) WHERE is_broken = TRUE;
CREATE INDEX IF NOT EXISTS idx_link_edges_auto ON link_graph_edges(is_auto_generated) WHERE is_auto_generated = TRUE;

-- ============================================================================
-- CONTENT CLUSTERS (Semantic topic groups)
-- ============================================================================
CREATE TABLE IF NOT EXISTS content_clusters (
    id SERIAL PRIMARY KEY,
    cluster_type VARCHAR(50) NOT NULL CHECK (cluster_type IN (
        'procedure',      -- Medical procedures cluster
        'location',       -- Geographic/location cluster
        'doctor',         -- Staff/doctor cluster
        'topic',          -- Topical authority cluster
        'service',        -- Service category cluster
        'patient_journey' -- Patient flow cluster
    )),

    -- Cluster metadata
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    locale VARCHAR(10) NOT NULL DEFAULT 'pl',

    -- Semantic center
    centroid_vector VECTOR(384), -- Average of member vectors
    topic_keywords TEXT[],
    primary_keyword VARCHAR(255),

    -- Cluster metrics
    member_count INTEGER DEFAULT 0,
    total_authority DECIMAL(10,2) DEFAULT 0,
    avg_authority DECIMAL(5,2) DEFAULT 0,
    internal_link_density DECIMAL(5,2) DEFAULT 0, -- Links between members / max possible

    -- Hierarchy
    parent_cluster_id INTEGER REFERENCES content_clusters(id) ON DELETE SET NULL,
    hierarchy_level INTEGER DEFAULT 0,

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_auto_generated BOOLEAN DEFAULT FALSE,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for content clusters
CREATE INDEX IF NOT EXISTS idx_clusters_type ON content_clusters(cluster_type);
CREATE INDEX IF NOT EXISTS idx_clusters_locale ON content_clusters(locale);
CREATE INDEX IF NOT EXISTS idx_clusters_slug ON content_clusters(slug);
CREATE INDEX IF NOT EXISTS idx_clusters_parent ON content_clusters(parent_cluster_id);
CREATE INDEX IF NOT EXISTS idx_clusters_active ON content_clusters(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- CLUSTER MEMBERSHIPS (Node to cluster relationships)
-- ============================================================================
CREATE TABLE IF NOT EXISTS cluster_memberships (
    id SERIAL PRIMARY KEY,
    cluster_id INTEGER NOT NULL REFERENCES content_clusters(id) ON DELETE CASCADE,
    node_id INTEGER NOT NULL REFERENCES link_graph_nodes(id) ON DELETE CASCADE,

    -- Membership metadata
    membership_type VARCHAR(50) DEFAULT 'member' CHECK (membership_type IN (
        'pillar',      -- Central hub content
        'spoke',       -- Supporting content
        'related',     -- Loosely related
        'gateway'      -- Entry point to cluster
    )),

    -- Relevance to cluster
    relevance_score DECIMAL(5,2) DEFAULT 0, -- 0-100
    semantic_distance DECIMAL(8,6) DEFAULT 0, -- Vector distance to centroid

    -- Cluster-specific metrics
    intra_cluster_links INTEGER DEFAULT 0, -- Links to other cluster members
    cluster_authority_contribution DECIMAL(5,2) DEFAULT 0,

    -- Timestamps
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(cluster_id, node_id)
);

-- Indexes for cluster memberships
CREATE INDEX IF NOT EXISTS idx_cluster_members_cluster ON cluster_memberships(cluster_id);
CREATE INDEX IF NOT EXISTS idx_cluster_members_node ON cluster_memberships(node_id);
CREATE INDEX IF NOT EXISTS idx_cluster_members_type ON cluster_memberships(membership_type);
CREATE INDEX IF NOT EXISTS idx_cluster_members_relevance ON cluster_memberships(relevance_score DESC);

-- ============================================================================
-- TOPICAL AUTHORITY PATHS (Content journey sequences)
-- ============================================================================
CREATE TABLE IF NOT EXISTS topical_authority_paths (
    id SERIAL PRIMARY KEY,
    path_name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    locale VARCHAR(10) NOT NULL DEFAULT 'pl',

    -- Path metadata
    description TEXT,
    target_audience VARCHAR(100), -- e.g., 'new_patient', 'researcher', 'international'

    -- Path structure (ordered array of node IDs)
    node_sequence INTEGER[] NOT NULL,
    expected_steps INTEGER DEFAULT 0,

    -- Path metrics
    total_authority_flow DECIMAL(10,2) DEFAULT 0,
    completion_rate DECIMAL(5,2) DEFAULT 0, -- % of users who complete
    avg_completion_time INTEGER DEFAULT 0, -- seconds

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_auto_generated BOOLEAN DEFAULT FALSE,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for authority paths
CREATE INDEX IF NOT EXISTS idx_authority_paths_locale ON topical_authority_paths(locale);
CREATE INDEX IF NOT EXISTS idx_authority_paths_active ON topical_authority_paths(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- ORPHAN DETECTION LOG (Track pages without sufficient internal links)
-- ============================================================================
CREATE TABLE IF NOT EXISTS orphan_detection_log (
    id SERIAL PRIMARY KEY,
    node_id INTEGER NOT NULL REFERENCES link_graph_nodes(id) ON DELETE CASCADE,

    -- Orphan criteria
    detection_reason VARCHAR(100) NOT NULL CHECK (detection_reason IN (
        'no_incoming_links',
        'few_incoming_links',
        'deep_click_depth',
        'low_authority_isolation',
        'broken_all_links'
    )),

    -- Metrics at detection
    incoming_link_count INTEGER DEFAULT 0,
    outgoing_link_count INTEGER DEFAULT 0,
    click_depth_at_detection INTEGER DEFAULT 0,
    authority_score_at_detection DECIMAL(5,2) DEFAULT 0,

    -- Resolution
    resolved_at TIMESTAMP,
    resolution_action VARCHAR(100), -- e.g., 'added_links', 'marked_hub', 'deprecated'
    resolved_by INTEGER, -- admin user ID

    -- Timestamps
    detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for orphan log
CREATE INDEX IF NOT EXISTS idx_orphan_log_node ON orphan_detection_log(node_id);
CREATE INDEX IF NOT EXISTS idx_orphan_log_reason ON orphan_detection_log(detection_reason);
CREATE INDEX IF NOT EXISTS idx_orphan_log_unresolved ON orphan_detection_log(resolved_at) WHERE resolved_at IS NULL;

-- ============================================================================
-- AUTO-LINK RECOMMENDATIONS (AI-generated link suggestions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS auto_link_recommendations (
    id SERIAL PRIMARY KEY,
    source_node_id INTEGER NOT NULL REFERENCES link_graph_nodes(id) ON DELETE CASCADE,
    target_node_id INTEGER NOT NULL REFERENCES link_graph_nodes(id) ON DELETE CASCADE,

    -- Recommendation metadata
    recommendation_type VARCHAR(50) NOT NULL CHECK (recommendation_type IN (
        'semantic_similarity',    -- Similar content
        'authority_boost',        -- Link to increase target authority
        'cluster_completion',     -- Complete cluster linking
        'orphan_rescue',          -- Provide links to orphan
        'user_journey',           -- Support user path
        'content_gap'             -- Fill content gap
    )),

    -- Suggestion details
    suggested_anchor_texts TEXT[], -- Multiple options
    suggested_context TEXT, -- Where to place the link
    relevance_score DECIMAL(5,2) DEFAULT 0,
    expected_traffic_value DECIMAL(10,2) DEFAULT 0,
    authority_impact DECIMAL(5,2) DEFAULT 0, -- Expected PR impact

    -- Status
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'implemented', 'expired')),
    reviewed_by INTEGER, -- admin user ID
    reviewed_at TIMESTAMP,
    implementation_notes TEXT,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP, -- Recommendations expire

    UNIQUE(source_node_id, target_node_id, recommendation_type)
);

-- Indexes for link recommendations
CREATE INDEX IF NOT EXISTS idx_link_rec_source ON auto_link_recommendations(source_node_id);
CREATE INDEX IF NOT EXISTS idx_link_rec_target ON auto_link_recommendations(target_node_id);
CREATE INDEX IF NOT EXISTS idx_link_rec_type ON auto_link_recommendations(recommendation_type);
CREATE INDEX IF NOT EXISTS idx_link_rec_status ON auto_link_recommendations(status);
CREATE INDEX IF NOT EXISTS idx_link_rec_score ON auto_link_recommendations(relevance_score DESC);
CREATE INDEX IF NOT EXISTS idx_link_rec_pending ON auto_link_recommendations(status) WHERE status = 'pending';

-- ============================================================================
-- AUTHORITY FLOW SNAPSHOTS (Historical PageRank/authority tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS authority_flow_snapshots (
    id SERIAL PRIMARY KEY,
    snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,

    node_id INTEGER NOT NULL REFERENCES link_graph_nodes(id) ON DELETE CASCADE,
    authority_score DECIMAL(5,2) NOT NULL,
    pagerank_score DECIMAL(8,6) NOT NULL,
    incoming_links INTEGER NOT NULL,
    outgoing_links INTEGER NOT NULL,

    -- Cluster context
    cluster_ids INTEGER[], -- Clusters this node belonged to
    intra_cluster_authority DECIMAL(5,2) DEFAULT 0,

    -- Change from previous snapshot
    authority_delta DECIMAL(5,2) DEFAULT 0,
    rank_change INTEGER DEFAULT 0 -- Position change in authority ranking
);

-- Indexes for authority snapshots
CREATE INDEX IF NOT EXISTS idx_authority_snap_date ON authority_flow_snapshots(snapshot_date);
CREATE INDEX IF NOT EXISTS idx_authority_snap_node ON authority_flow_snapshots(node_id);
CREATE INDEX IF NOT EXISTS idx_authority_snap_date_node ON authority_flow_snapshots(snapshot_date, node_id);

-- ============================================================================
-- LINK GRAPH COMPUTATION QUEUE (Background processing)
-- ============================================================================
CREATE TABLE IF NOT EXISTS link_graph_computation_queue (
    id SERIAL PRIMARY KEY,
    computation_type VARCHAR(50) NOT NULL CHECK (computation_type IN (
        'pagerank',           -- Recompute PageRank
        'clustering',         -- Detect/update clusters
        'orphan_detection',   -- Find orphaned pages
        'semantic_indexing',  -- Update vector embeddings
        'authority_snapshot', -- Record authority metrics
        'recommendation_gen'  -- Generate link recommendations
    )),

    -- Job metadata
    priority INTEGER DEFAULT 5, -- 1-10, lower = higher priority
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),

    -- Scope (optional filtering)
    entity_type_filter VARCHAR(50),
    cluster_id_filter INTEGER,
    locale_filter VARCHAR(10),

    -- Job data
    job_params JSONB,
    result_data JSONB,
    error_message TEXT,

    -- Processing
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    processed_by VARCHAR(100), -- Worker identifier

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for computation queue
CREATE INDEX IF NOT EXISTS idx_link_queue_status ON link_graph_computation_queue(status);
CREATE INDEX IF NOT EXISTS idx_link_queue_priority ON link_graph_computation_queue(priority);
CREATE INDEX IF NOT EXISTS idx_link_queue_pending ON link_graph_computation_queue(status, priority) WHERE status = 'pending';

-- ============================================================================
-- FUNCTIONS FOR UPDATED_AT TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers
DROP TRIGGER IF EXISTS update_content_clusters_updated_at ON content_clusters;
CREATE TRIGGER update_content_clusters_updated_at
    BEFORE UPDATE ON content_clusters
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_topical_authority_paths_updated_at ON topical_authority_paths;
CREATE TRIGGER update_topical_authority_paths_updated_at
    BEFORE UPDATE ON topical_authority_paths
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SEED DATA: Initial content cluster types
-- ============================================================================
INSERT INTO content_clusters (cluster_type, name, slug, description, is_auto_generated)
VALUES
    ('topic', 'Procedures Hub', 'procedures-hub', 'Central cluster for all medical procedures', FALSE),
    ('topic', 'Staff Directory', 'staff-directory', 'Doctor and staff profiles cluster', FALSE),
    ('topic', 'Patient Resources', 'patient-resources', 'Educational content for patients', FALSE),
    ('location', 'Warsaw Center', 'warsaw-center', 'Main Warsaw location content cluster', FALSE),
    ('patient_journey', 'Consultation Journey', 'consultation-journey', 'Patient consultation flow path', FALSE)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================================

-- Orphan nodes view
CREATE OR REPLACE VIEW v_orphan_nodes AS
SELECT
    n.*,
    COUNT(DISTINCT e.source_node_id) as incoming_link_count,
    COUNT(DISTINCT e2.target_node_id) as outgoing_link_count
FROM link_graph_nodes n
LEFT JOIN link_graph_edges e ON e.target_node_id = n.id AND e.is_active = TRUE
LEFT JOIN link_graph_edges e2 ON e2.source_node_id = n.id AND e2.is_active = TRUE
WHERE n.is_orphan = TRUE
GROUP BY n.id;

-- Cluster summary view
CREATE OR REPLACE VIEW v_cluster_summary AS
SELECT
    c.*,
    COUNT(DISTINCT cm.node_id) as actual_member_count,
    COUNT(DISTINCT CASE WHEN cm.membership_type = 'pillar' THEN cm.node_id END) as pillar_count,
    COUNT(DISTINCT CASE WHEN cm.membership_type = 'spoke' THEN cm.node_id END) as spoke_count
FROM content_clusters c
LEFT JOIN cluster_memberships cm ON cm.cluster_id = c.id
GROUP BY c.id;

-- Authority distribution view
CREATE OR REPLACE VIEW v_authority_distribution AS
SELECT
    entity_type,
    locale,
    COUNT(*) as node_count,
    AVG(authority_score) as avg_authority,
    MAX(authority_score) as max_authority,
    MIN(authority_score) as min_authority,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY authority_score) as median_authority
FROM link_graph_nodes
WHERE is_active = TRUE OR is_active IS NULL
GROUP BY entity_type, locale;

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================
COMMENT ON TABLE link_graph_nodes IS 'Represents pages/content in the internal link graph';
COMMENT ON TABLE link_graph_edges IS 'Represents links between nodes with semantic weights';
COMMENT ON TABLE content_clusters IS 'Semantic topic clusters for content organization';
COMMENT ON TABLE cluster_memberships IS 'Many-to-many relationship between nodes and clusters';
COMMENT ON TABLE topical_authority_paths IS 'Predefined content journeys for users';
COMMENT ON TABLE auto_link_recommendations IS 'AI-generated internal link suggestions';
COMMENT ON TABLE orphan_detection_log IS 'Audit trail for orphaned page detection and resolution';
COMMENT ON TABLE authority_flow_snapshots IS 'Historical snapshots of authority metrics';
