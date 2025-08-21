import { useState, useEffect } from 'react';

const Content = ({ selectedSource, onSourceSelect, activeFilters }) => {
  const [models, setModels] = useState([]);
  const [sourcesOverview, setSourcesOverview] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modelMetricIndex, setModelMetricIndex] = useState({});
  const [expandedTags, setExpandedTags] = useState({});

  // Helper function to build query parameters from active filters
  const buildModelQueryParams = () => {
    const params = new URLSearchParams();

    // Add composite filter parameters (like Max Latency)
    Object.entries(activeFilters).forEach(([filterName, filterData]) => {
      if (filterName === 'latencyComposite') {
        if (filterData.metric) {
          params.append('metric', filterData.metric);
          if (filterData.maxLatency !== undefined) {
            params.append('maxLatency', String(filterData.maxLatency));
          }
        }
      }
    });

    // requestsPerSecond range -> maxRequestsPerSecond query param
    const rps = activeFilters.requestsPerSecond;
    if (rps && typeof rps === 'object' && rps.max !== undefined) {
      params.append('maxRequestsPerSecond', String(rps.max));
    }

    // accuracy range -> minAccuracy query param
    const acc = activeFilters.accuracy;
    if (acc && typeof acc === 'object') {
      // Try min first, then max, then value as fallback
      const minAccuracy =
        acc.min !== undefined
          ? acc.min
          : acc.max !== undefined
            ? acc.max
            : acc.value;
      if (minAccuracy !== undefined) {
        params.append('minAccuracy', String(minAccuracy));
      }
    }

    // hardware string array -> comma-separated string
    const hw = activeFilters.hardware;
    if (Array.isArray(hw) && hw.length > 0) {
      params.append('hardware', hw.join(','));
    }

    // compressionType string array -> comma-separated string
    const ct = activeFilters.compressionType;
    if (Array.isArray(ct) && ct.length > 0) {
      params.append('compressionType', ct.join(','));
    }

    // task string array -> comma-separated string
    const tasks = activeFilters.task;
    if (Array.isArray(tasks) && tasks.length > 0) {
      params.append('task', tasks.join(','));
    }

    // provider string array -> comma-separated string
    const providers = activeFilters.provider;
    if (Array.isArray(providers) && providers.length > 0) {
      params.append('provider', providers.join(','));
    }

    // license string array -> comma-separated string
    const licenses = activeFilters.license;
    if (Array.isArray(licenses) && licenses.length > 0) {
      params.append('license', licenses.join(','));
    }

    // language string array -> comma-separated string
    const languages = activeFilters.language;
    if (Array.isArray(languages) && languages.length > 0) {
      params.append('language', languages.join(','));
    }

    return params.toString();
  };

  useEffect(() => {
    if (selectedSource) {
      // Single source view - fetch all models for this source
      setSourcesOverview([]);
      setLoading(true);

      const queryParams = buildModelQueryParams();
      const url = queryParams
        ? `/api/model_catalog/v1alpha1/sources/${selectedSource.id}/models?${queryParams}`
        : `/api/model_catalog/v1alpha1/sources/${selectedSource.id}/models`;

      fetch(url)
        .then((res) => res.json())
        .then((data) => {
          setModels(data);
          setLoading(false);
        })
        .catch(() => {
          setModels([]);
          setLoading(false);
        });
    } else {
      // Overview mode - fetch all sources and first 5 models for each
      setModels([]);
      setLoading(true);
      fetch('/api/model_catalog/v1alpha1/sources')
        .then((res) => res.json())
        .then(async (sourcesData) => {
          const sourcesWithModels = await Promise.all(
            sourcesData.items
              .filter((source) => source.enabled)
              .map(async (source) => {
                try {
                  const queryParams = buildModelQueryParams();
                  const url = queryParams
                    ? `/api/model_catalog/v1alpha1/sources/${source.id}/models?${queryParams}`
                    : `/api/model_catalog/v1alpha1/sources/${source.id}/models`;

                  const modelsRes = await fetch(url);
                  const models = await modelsRes.json();
                  return {
                    ...source,
                    models: models.slice(0, 5), // First 5 models only
                  };
                } catch {
                  return {
                    ...source,
                    models: [],
                  };
                }
              }),
          );
          setSourcesOverview(sourcesWithModels);
          setLoading(false);
        })
        .catch(() => {
          setSourcesOverview([]);
          setLoading(false);
        });
    }
  }, [selectedSource, activeFilters]);

  // Get hardware configurations from metrics data
  const getHardwareConfigs = (model) => {
    if (model.metrics && model.metrics.length > 0) {
      // Use actual metrics data for hardware configs
      return model.metrics.map((metric) => ({
        replica: metric.hardwareCount,
        requestsPerSeconds: metric.requestsPerSecond,
        throughput: Math.round(metric.throughput),
        hardware: metric.hardware,
        hardwareCount: metric.hardwareCount,
      }));
    }

    return [];
  };

  const handleHardwareNavigation = (modelId, direction, model) => {
    setModelMetricIndex((prev) => {
      const currentIndex = prev[modelId] || 0;
      const configs = getHardwareConfigs(model);
      const maxIndex = configs.length - 1;
      let newIndex;

      if (direction === 'next') {
        newIndex = currentIndex >= maxIndex ? 0 : currentIndex + 1;
      } else {
        newIndex = currentIndex <= 0 ? maxIndex : currentIndex - 1;
      }

      return { ...prev, [modelId]: newIndex };
    });
  };

  const toggleTags = (modelId) => {
    setExpandedTags((prev) => ({
      ...prev,
      [modelId]: !prev[modelId],
    }));
  };

  // Helper function to get selected metric info from active filters
  const getSelectedMetricInfo = () => {
    // Check if we have a latencyComposite filter active
    const latencyFilter = activeFilters?.latencyComposite;
    if (latencyFilter?.metric) {
      const metricMap = {
        ttft: 'TTFT',
        e2e: 'E2E',
        itl: 'ITL',
      };
      const percentileMap = {
        Mean: 'Mean',
        P90: 'P90',
        P95: 'P95',
        P99: 'P99',
      };

      // Extract metric and percentile from the composed metric (e.g., "ttftP90")
      const composedMetric = latencyFilter.metric;
      let metricType = 'e2e'; // default
      let percentile = 'Mean'; // default

      // Parse the composed metric
      for (const [key, label] of Object.entries(metricMap)) {
        if (composedMetric.startsWith(key)) {
          metricType = key;
          percentile = composedMetric.substring(key.length);
          break;
        }
      }

      return {
        metricKey: composedMetric,
        displayName: `${metricMap[metricType]} ${percentileMap[percentile] || percentile}`,
        fallbackValue: Math.floor(((parseInt('1') * 347) % 1500) + 500), // fallback calculation
      };
    }

    // Default to E2E Mean if no filter is active
    return {
      metricKey: 'e2eMean',
      displayName: 'E2E latency',
      fallbackValue: Math.floor(((parseInt('1') * 347) % 1500) + 500),
    };
  };

  // Helper function to get metric value from model based on current hardware selection
  const getMetricValue = (model, metricInfo) => {
    if (model.metrics && model.metrics.length > 0) {
      // Get the value from the current hardware configuration (respects navigation arrows)
      const currentMetricIndex = modelMetricIndex[model.id] || 0;
      const currentMetric = model.metrics[currentMetricIndex];

      if (currentMetric && currentMetric[metricInfo.metricKey] !== undefined) {
        return Math.round(currentMetric[metricInfo.metricKey]);
      }

      // Fallback: try to get from first available metric
      for (const metric of model.metrics) {
        if (metric[metricInfo.metricKey] !== undefined) {
          return Math.round(metric[metricInfo.metricKey]);
        }
      }
    }

    // Fallback to deterministic calculation based on model ID
    return Math.floor(((parseInt(model.id) * 347) % 1500) + 500);
  };

  const renderTags = (model) => {
    const tasks = model.tasks || [];
    const provider = model.provider ? [model.provider] : [];
    const license = model.license ? [model.license] : [];
    const language = model.language ? [model.language] : [];
    
    // Get compression type from model level
    const compressionType = [];
    if (model.compressionType) {
      compressionType.push(model.compressionType);
    }
    
    const allTags = [...tasks, ...provider, ...license, ...language, ...compressionType];
    const isExpanded = expandedTags[model.id];
    const shouldShowSeeMore = allTags.length > 3;

    if (shouldShowSeeMore && !isExpanded) {
      const visibleTags = allTags.slice(0, 2);
      const remainingCount = allTags.length - 2;

      return (
        <>
          {visibleTags.map((tag, index) => (
            <span key={index} className="tag">
              {tag}
            </span>
          ))}
          <span className="tag more-tag" onClick={() => toggleTags(model.id)}>
            +{remainingCount} more
          </span>
        </>
      );
    }

    return (
      <>
        {allTags.map((tag, index) => (
          <span key={index} className="tag">
            {tag}
          </span>
        ))}
        {shouldShowSeeMore && isExpanded && (
          <span className="tag more-tag" onClick={() => toggleTags(model.id)}>
            show less
          </span>
        )}
      </>
    );
  };

  return (
    <div className="content">
      {selectedSource ? (
        // Single source view
        <div>
          <h2>{selectedSource.name}</h2>

          <div className="models-section">
            {loading ? (
              <p>Loading models...</p>
            ) : models.length > 0 ? (
              <div className="models-grid">
                {models.map((model, index) => (
                  <div key={model.id} className="model-card-new">
                    <div className="model-header">
                      {selectedSource?.name === 'AI Validated' && (
                        <div className="validation-badge">
                          <span className="validation-icon">✓</span>
                          <span className="validation-text">Validated</span>
                        </div>
                      )}
                    </div>

                    <h4 className="model-title">{model.name}</h4>

                    {(model.accuracy || model.metrics?.length > 0) && (
                      <div className="metrics-row">
                        {model.accuracy && (
                          <div className="metric-box">
                            <div className="metric-icon">📊</div>
                            <div className="metric-value">
                              {(model.accuracy * 100).toFixed(1)}%
                            </div>
                            <div className="metric-label">Accuracy (avg)</div>
                          </div>
                        )}
                        <div className="metric-box">
                          <div className="metric-icon">⏱️</div>
                          <div className="metric-value">
                            {(() => {
                              const metricInfo = getSelectedMetricInfo();
                              return getMetricValue(model, metricInfo);
                            })()} ms
                          </div>
                          <div className="metric-label">
                            {getSelectedMetricInfo().displayName}
                          </div>
                        </div>
                      </div>
                    )}

                    {(model.accuracy || model.metrics?.length > 0) && (
                      <>
                        <div className="hardware-section">
                          <div className="hardware-header">
                            <span className="hardware-icon">🖥️</span>
                            <span className="hardware-name">
                              {
                                getHardwareConfigs(model)[
                                  modelMetricIndex[model.id] || 0
                                ].hardwareCount
                              }
                              x
                              {
                                getHardwareConfigs(model)[
                                  modelMetricIndex[model.id] || 0
                                ].hardware
                              }
                            </span>
                            <span className="hardware-type">Hardware</span>
                          </div>
                          <div className="hardware-specs">
                            <div className="spec-item">
                              <div className="spec-value">
                                {
                                  getHardwareConfigs(model)[
                                    modelMetricIndex[model.id] || 0
                                  ].replica
                                }
                              </div>
                              <div className="spec-label">Replica</div>
                            </div>
                            <div className="spec-item">
                              <div className="spec-value">
                                {(() => {
                                  const configs = getHardwareConfigs(model);
                                  const index = modelMetricIndex[model.id] || 0;
                                  const config = configs[index];

                                  return config?.requestsPerSeconds || 'N/A';
                                })()}
                              </div>
                              <div className="spec-label">RPS/rep</div>
                            </div>
                            <div className="spec-item">
                              <div className="spec-value">
                                {
                                  getHardwareConfigs(model)[
                                    modelMetricIndex[model.id] || 0
                                  ].throughput
                                }{' '}
                                tok/s
                              </div>
                              <div className="spec-label">Throughput</div>
                            </div>
                          </div>
                        </div>

                        <div className="performance-section">
                          <span className="performance-link"></span>
                          <div className="performance-nav">
                            <span
                              className="nav-arrow"
                              onClick={() =>
                                handleHardwareNavigation(
                                  model.id,
                                  'prev',
                                  model,
                                )
                              }
                            >
                              ‹
                            </span>
                            <span
                              className="nav-arrow"
                              onClick={() =>
                                handleHardwareNavigation(
                                  model.id,
                                  'next',
                                  model,
                                )
                              }
                            >
                              ›
                            </span>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="tags-section">{renderTags(model)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p>No models found for this source.</p>
            )}
          </div>
        </div>
      ) : (
        // Sources overview mode
        <div>
          {loading ? (
            <p>Loading sources and models...</p>
          ) : (
            <div className="sources-overview">
              {sourcesOverview.map((source) => (
                <div key={source.id} className="source-overview-card">
                  <div className="source-overview-header">
                    <h3>{source.name}</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => onSourceSelect(source)}
                    >
                      view all
                    </button>
                  </div>

                  <div className="source-models-preview">
                    {source.models.length > 0 ? (
                      <div className="models-preview-grid">
                        {source.models.map((model, index) => (
                          <div
                            key={model.id}
                            className="model-card-new model-card-preview"
                          >
                            <div className="model-header">
                              {source.name === 'AI Validated' && (
                                <div className="validation-badge">
                                  <span className="validation-icon">✓</span>
                                  <span className="validation-text">
                                    Validated
                                  </span>
                                </div>
                              )}
                            </div>

                            <h4 className="model-title">{model.name}</h4>

                            {(model.accuracy || model.metrics?.length > 0) && (
                              <div className="metrics-row">
                                {model.accuracy && (
                                  <div className="metric-box">
                                    <div className="metric-icon">📊</div>
                                    <div className="metric-value">
                                      {(model.accuracy * 100).toFixed(1)}%
                                    </div>
                                    <div className="metric-label">
                                      Accuracy (avg)
                                    </div>
                                  </div>
                                )}
                                <div className="metric-box">
                                  <div className="metric-icon">⏱️</div>
                                  <div className="metric-value">
                                    {(() => {
                                      const metricInfo =
                                        getSelectedMetricInfo();
                                      return getMetricValue(model, metricInfo);
                                    })()} ms
                                  </div>
                                  <div className="metric-label">
                                    {getSelectedMetricInfo().displayName}
                                  </div>
                                </div>
                              </div>
                            )}

                            {(model.accuracy || model.metrics?.length > 0) && (
                              <>
                                <div className="hardware-section">
                                  <div className="hardware-header">
                                    <span className="hardware-icon">🖥️</span>
                                    <span className="hardware-name">
                                      {
                                        getHardwareConfigs(model)[
                                          modelMetricIndex[model.id] || 0
                                        ].hardwareCount
                                      }
                                      x
                                      {
                                        getHardwareConfigs(model)[
                                          modelMetricIndex[model.id] || 0
                                        ].hardware
                                      }
                                    </span>
                                    <span className="hardware-type">
                                      Hardware
                                    </span>
                                  </div>
                                  <div className="hardware-specs">
                                    <div className="spec-item">
                                      <div className="spec-value">
                                        {
                                          getHardwareConfigs(model)[
                                            modelMetricIndex[model.id] || 0
                                          ].replica
                                        }
                                      </div>
                                      <div className="spec-label">Replica</div>
                                    </div>
                                    <div className="spec-item">
                                      <div className="spec-value">
                                        {(() => {
                                          const configs =
                                            getHardwareConfigs(model);
                                          const index =
                                            modelMetricIndex[model.id] || 0;
                                          const config = configs[index];

                                          return (
                                            config?.requestsPerSeconds || 'N/A'
                                          );
                                        })()}
                                      </div>
                                      <div className="spec-label">RPS/rep</div>
                                    </div>
                                    <div className="spec-item">
                                      <div className="spec-value">
                                        {
                                          getHardwareConfigs(model)[
                                            modelMetricIndex[model.id] || 0
                                          ].throughput
                                        }{' '}
                                        tok/s
                                      </div>
                                      <div className="spec-label">
                                        Throughput
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="performance-section">
                                  <span className="performance-link"></span>
                                  <div className="performance-nav">
                                    <span
                                      className="nav-arrow"
                                      onClick={() =>
                                        handleHardwareNavigation(
                                          model.id,
                                          'prev',
                                          model,
                                        )
                                      }
                                    >
                                      ‹
                                    </span>
                                    <span
                                      className="nav-arrow"
                                      onClick={() =>
                                        handleHardwareNavigation(
                                          model.id,
                                          'next',
                                          model,
                                        )
                                      }
                                    >
                                      ›
                                    </span>
                                  </div>
                                </div>
                              </>
                            )}

                            <div className="tags-section">
                              {renderTags(model)}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="no-models">No models available</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Content;
