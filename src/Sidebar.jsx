import { useState, useEffect } from 'react';

const Sidebar = ({ selectedSource, onSourceSelect, onFiltersChange }) => {
  let [sources, setSources] = useState([]);
  let [filterOptions, setFilterOptions] = useState([]);
  const [expandedFilters, setExpandedFilters] = useState({});
  const [searchTerms, setSearchTerms] = useState({});
  const [selectedFilters, setSelectedFilters] = useState({});
  const [expandedCategories, setExpandedCategories] = useState({});
  const [compositeSelections, setCompositeSelections] = useState({});

  // Helper function to toggle category expansion
  const toggleCategory = (categoryId) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  // Format a numeric value based on filter dataType hints
  const formatValue = (filter, value) => {
    if (value === undefined || value === null || Number.isNaN(Number(value))) {
      return '';
    }
    const n = Number(value);
    if (filter.dataType && filter.dataType.type === 'time') {
      // base unit is ms; if > 9999 ms, show seconds with 1 decimal; else show whole ms
      if (n >= 10000) {
        return `${(n / 1000).toFixed(1)}s`;
      }
      return `${Math.round(n)}${filter.dataType.unit || 'ms'}`;
    }
    if (
      filter.dataType &&
      (filter.dataType.type === 'float' || filter.dataType.type === 'double')
    ) {
      // percent formatting support
      if (filter.dataType.format === 'percent') {
        // assume slider is 0..100; show whole numbers with %
        return `${Math.round(n)}%`;
      }
      if (filter.dataType.round === 'integer') {
        return `${Math.round(n)}`;
      }
      const digits =
        typeof filter.dataType.round === 'number' ? filter.dataType.round : 2;
      return `${n.toFixed(digits)}`;
    }
    // default: trim to 2 decimals, no unit
    return `${Number.isInteger(n) ? n : n.toFixed(2)}`;
  };

  // Compute display range and conversions for sliders (supports percent formatting)
  const getDisplayRange = (filter, rangeData) => {
    const isPercent = filter?.dataType?.format === 'percent';
    if (!isPercent) {
      return {
        min: rangeData.min,
        max: rangeData.max,
        step: rangeData.step || 1,
        toDisplay: (n) => n,
        fromDisplay: (n) => n,
      };
    }
    const usingZeroOne = rangeData.max <= 1.01 && rangeData.max > 0;
    const min = usingZeroOne ? Math.round(rangeData.min * 100) : rangeData.min;
    const max = usingZeroOne ? Math.round(rangeData.max * 100) : rangeData.max;
    return {
      min,
      max,
      step: 1,
      toDisplay: (n) => (usingZeroOne ? n * 100 : n),
      fromDisplay: (n) => (usingZeroOne ? n / 100 : n),
    };
  };

  // Helper function to handle checkbox changes
  const handleFilterChange = (filterName, value, checked) => {
    setSelectedFilters((prev) => {
      const filterKey = `${filterName}-${value}`;
      const newState = { ...prev };

      if (checked) {
        newState[filterKey] = true;
      } else {
        delete newState[filterKey];
      }

      return newState;
    });
  };

  // Helper function to check if a filter value is selected
  const isFilterSelected = (filterName, value) => {
    const filterKey = `${filterName}-${value}`;
    return selectedFilters[filterKey] || false;
  };

  // Helper function to validate and keep only valid selected filters
  const validateSelectedFilters = (
    newFilterOptions,
    currentSelectedFilters,
  ) => {
    const validatedFilters = {};

    // Create a set of all valid filter keys from the new filter options
    const validFilterKeys = new Set();
    newFilterOptions.forEach((category) => {
      Object.entries(category.filters).forEach(([filterName, filter]) => {
        if (filter.valueType === 'string' && filter.possibleValues) {
          // For string filters, add each possible value
          filter.possibleValues.forEach((value) => {
            validFilterKeys.add(`${filterName}-${value}`);
          });
        } else if (
          filter.valueType === 'range' ||
          filter.valueType === 'composite_range'
        ) {
          // For range filters, add the filter name for range selections
          validFilterKeys.add(`${filterName}-range`);
        } else {
          // For non-string filters, add the filter name itself
          validFilterKeys.add(`${filterName}-${filterName}`);
        }
      });
    });

    // Keep only the selected filters that are still valid
    Object.entries(currentSelectedFilters).forEach(([filterKey, value]) => {
      if (validFilterKeys.has(filterKey)) {
        validatedFilters[filterKey] = value;
      }
    });

    return validatedFilters;
  };

  // Helper function to check if a range filter is selected
  const isRangeFilterSelected = (filterName) => {
    const filterKey = `${filterName}-range`;
    return selectedFilters[filterKey] || false;
  };

  // Helper function to handle range filter changes
  const handleRangeFilterChange = (
    filterName,
    rangeValues,
    selectedCompositeKey,
  ) => {
    setSelectedFilters((prev) => {
      const filterKey = `${filterName}-range`;
      const newState = { ...prev };

      if (
        rangeValues &&
        (rangeValues.min !== undefined || rangeValues.max !== undefined)
      ) {
        newState[filterKey] = {
          ...rangeValues,
          selectedKey: selectedCompositeKey || prev[filterKey]?.selectedKey,
        };
      } else {
        delete newState[filterKey];
      }

      return newState;
    });
  };

  // Helper function to get count of selected filters for a category
  const getSelectedFiltersCount = (category) => {
    let count = 0;
    Object.entries(category.filters).forEach(([filterName, filter]) => {
      if (filter.valueType === 'string' && filter.possibleValues) {
        filter.possibleValues.forEach((value) => {
          if (isFilterSelected(filterName, value)) {
            count++;
          }
        });
      } else if (
        filter.valueType === 'range' ||
        filter.valueType === 'composite_range'
      ) {
        if (isRangeFilterSelected(filterName)) {
          count++;
        }
      } else {
        if (isFilterSelected(filterName, filterName)) {
          count++;
        }
      }
    });
    return count;
  };

  // Helper function to clear all filters for a category
  const clearCategoryFilters = (category) => {
    const newSelectedFilters = { ...selectedFilters };
    Object.entries(category.filters).forEach(([filterName, filter]) => {
      if (filter.valueType === 'string' && filter.possibleValues) {
        filter.possibleValues.forEach((value) => {
          const filterKey = `${filterName}-${value}`;
          delete newSelectedFilters[filterKey];
        });
      } else if (
        filter.valueType === 'range' ||
        filter.valueType === 'composite_range'
      ) {
        const filterKey = `${filterName}-range`;
        delete newSelectedFilters[filterKey];
      } else {
        const filterKey = `${filterName}-${filterName}`;
        delete newSelectedFilters[filterKey];
      }
    });
    setSelectedFilters(newSelectedFilters);
  };

  // Helper function to build query parameters from composite selections
  const buildQueryParams = () => {
    const params = new URLSearchParams();

    // Add composite filter selections as query parameters
    Object.entries(compositeSelections).forEach(([filterName, selections]) => {
      if (selections.metric) {
        params.append(`${filterName}_metric`, selections.metric);
      }
      if (selections.percentile) {
        params.append(`${filterName}_percentile`, selections.percentile);
      }
    });

    return params.toString();
  };

  // Helper function to fetch filter options with optional query parameters
  const fetchFilterOptions = (queryParams = '') => {
    // Always fetch sources
    fetch('/api/model_catalog/v1alpha1/sources')
      .then((res) => res.json())
      .then((json) => {
        setSources(json.items);
      });

    // Determine which endpoint to use and fetch filters
    const baseFilterUrl = !selectedSource
      ? '/api/model_catalog/v1alpha1/models/filter_options'
      : `/api/model_catalog/v1alpha1/sources/${selectedSource.id}/models/filter_options`;

    const filterUrl = queryParams
      ? `${baseFilterUrl}?${queryParams}`
      : baseFilterUrl;

    const errorMessage = !selectedSource
      ? 'Error fetching global filter options:'
      : 'Error fetching source-specific filter options:';

    fetch(filterUrl)
      .then((res) => res.json())
      .then(processFilterOptions)
      .catch((error) => {
        console.error(errorMessage, error);
        setFilterOptions([]);
      });
  };

  // Helper function to process filter options response
  const processFilterOptions = (json) => {
    // Filter out categories with empty filters objects
    const categoriesWithFilters = json.filter(
      (category) => Object.keys(category.filters).length > 0,
    );

    setFilterOptions(categoriesWithFilters);

    // Set all categories as expanded by default
    const initialExpandedState = {};
    categoriesWithFilters.forEach((category) => {
      initialExpandedState[category.id] = true;
    });
    setExpandedCategories(initialExpandedState);

    // Initialize composite selections with default values
    const initialCompositeSelections = {};
    categoriesWithFilters.forEach((category) => {
      Object.entries(category.filters).forEach(([filterName, filter]) => {
        if (filter.valueType === 'composite_range' && filter.composite) {
          // Only set if not already set (preserve existing selections)
          if (!compositeSelections[filterName]) {
            initialCompositeSelections[filterName] = {
              metric:
                filter.composite.defaultMetric ||
                filter.composite.metrics?.[0]?.key ||
                '',
              percentile:
                filter.composite.defaultPercentile ||
                filter.composite.percentiles?.[0]?.key ||
                '',
            };
          }
        }
      });
    });

    // Update composite selections with defaults (only for new filters)
    if (Object.keys(initialCompositeSelections).length > 0) {
      setCompositeSelections((prev) => ({
        ...prev,
        ...initialCompositeSelections,
      }));
    }

    // Validate and keep only valid selected filters
    const validatedFilters = validateSelectedFilters(
      categoriesWithFilters,
      selectedFilters,
    );
    setSelectedFilters(validatedFilters);
  };

  // Effect to handle source changes
  useEffect(() => {
    // Clear search terms when source changes (but keep valid filter selections)
    setSearchTerms({});

    // Fetch filter options with current composite selections
    const queryParams = buildQueryParams();
    fetchFilterOptions(queryParams);
  }, [selectedSource]);

  // Helper function to build active filters object for model filtering
  const buildActiveFilters = () => {
    const filters = {};

    // Add composite range filters (like Max Latency)
    Object.entries(compositeSelections).forEach(([filterName, selections]) => {
      if (selections.metric && selections.percentile) {
        const composedMetric = `${selections.metric}${selections.percentile}`;
        const rangeSelection = isRangeFilterSelected(filterName);

        // Always include the metric selection, even without a range value
        filters[filterName] = {
          metric: composedMetric,
          maxLatency: rangeSelection?.max, // Can be undefined if no range is set
        };
      }
    });

    // Add other range filters
    Object.entries(selectedFilters).forEach(([key, value]) => {
      if (key.endsWith('-range')) {
        const filterName = key.slice(0, -6); // Remove '-range'
        if (!filters[filterName]) {
          filters[filterName] = value;
        }
      }
    });

    // Add string filters (checkboxes) as arrays per filterName
    const stringFilterNameToValues = {};
    Object.keys(selectedFilters).forEach((key) => {
      if (!key.endsWith('-range')) {
        const dashIndex = key.indexOf('-');
        if (dashIndex > 0) {
          const filterName = key.substring(0, dashIndex);
          const filterValue = key.substring(dashIndex + 1);
          if (!stringFilterNameToValues[filterName]) {
            stringFilterNameToValues[filterName] = [];
          }
          stringFilterNameToValues[filterName].push(filterValue);
        }
      }
    });
    Object.entries(stringFilterNameToValues).forEach(([filterName, values]) => {
      filters[filterName] = values;
    });

    return filters;
  };

  // Effect to handle composite selection changes
  useEffect(() => {
    // Only refetch if we have composite selections and filter options are already loaded
    if (
      Object.keys(compositeSelections).length > 0 &&
      filterOptions.length > 0
    ) {
      const queryParams = buildQueryParams();

      // Determine which endpoint to use and fetch filters
      const baseFilterUrl = !selectedSource
        ? '/api/model_catalog/v1alpha1/models/filter_options'
        : `/api/model_catalog/v1alpha1/sources/${selectedSource.id}/models/filter_options`;

      const filterUrl = queryParams
        ? `${baseFilterUrl}?${queryParams}`
        : baseFilterUrl;

      const errorMessage = !selectedSource
        ? 'Error fetching global filter options:'
        : 'Error fetching source-specific filter options:';

      fetch(filterUrl)
        .then((res) => res.json())
        .then(processFilterOptions)
        .catch((error) => {
          console.error(errorMessage, error);
          setFilterOptions([]);
        });
    }
  }, [compositeSelections]);

  // Effect to notify parent component when active filters change
  useEffect(() => {
    if (onFiltersChange) {
      const activeFilters = buildActiveFilters();
      console.log('Active filters from Sidebar:', activeFilters);
      onFiltersChange(activeFilters);
    }
  }, [compositeSelections, selectedFilters]);

  const handleSourceClick = (source) => {
    if (selectedSource?.id === source.id) {
      // If clicking the already selected source, deselect it
      onSourceSelect(null);
    } else {
      // Otherwise, select the new source
      onSourceSelect(source);
    }
  };

  return (
    <div className="sidebar">
      {/* Always show sources */}
      <h3>Model Category</h3>
      <ul>
        {sources.map(
          (source) =>
            source.enabled && (
              <li
                key={source.id}
                className={selectedSource?.id === source.id ? 'selected' : ''}
                onClick={() => handleSourceClick(source)}
              >
                {source.name}
              </li>
            ),
        )}
      </ul>

      {/* Show filters when available (both global and source-specific) */}
      {filterOptions.length > 0 && (
        <>
          <div className="filters-header"></div>
          {filterOptions.map((category) => {
            const isCategoryExpanded = expandedCategories[category.id];
            const selectedCount = getSelectedFiltersCount(category);
            return (
              <div key={category.id} className="filter-category">
                <div
                  className={`filter-category-header ${isCategoryExpanded ? 'expanded' : ''}`}
                  onClick={() => toggleCategory(category.id)}
                >
                  <div className="filter-category-title-section">
                    <h3 className="filter-category-name">{category.name}</h3>
                    {selectedCount > 0 && (
                      <span className="filter-count-badge">
                        {selectedCount}
                      </span>
                    )}
                  </div>
                  <span className="filter-category-arrow">
                    {isCategoryExpanded ? '▼' : '▶'}
                  </span>
                </div>

                {isCategoryExpanded && (
                  <div className="filter-category-content">
                    {selectedCount > 0 && (
                      <button
                        className="clear-category-filters"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearCategoryFilters(category);
                        }}
                      >
                        Clear all {category.name.toLowerCase()}
                      </button>
                    )}
                    {Object.entries(category.filters).map(
                      ([filterName, filter]) => (
                        <div key={filterName} className="filter-section">
                          <h4 className="filter-category-title">
                            {filter.displayName || filterName}
                          </h4>
                          {filter.valueType === 'string' &&
                          filter.possibleValues ? (
                            <>
                              {filter.possibleValues.length > 5 && (
                                <div className="filter-search">
                                  <input
                                    type="text"
                                    placeholder={`Search ${filter.displayName || filterName}`}
                                    value={searchTerms[filterName] || ''}
                                    onChange={(e) =>
                                      setSearchTerms({
                                        ...searchTerms,
                                        [filterName]: e.target.value,
                                      })
                                    }
                                    className="filter-search-input"
                                  />
                                </div>
                              )}
                              <div className="filter-options">
                                {(() => {
                                  // Filter based on search term
                                  const searchTerm =
                                    searchTerms[filterName] || '';
                                  const filteredValues =
                                    filter.possibleValues.filter((value) =>
                                      value
                                        .toLowerCase()
                                        .includes(searchTerm.toLowerCase()),
                                    );

                                  // Show limited or all values based on expansion state
                                  const isExpanded =
                                    expandedFilters[filterName];
                                  const showLimit =
                                    !searchTerm && !isExpanded
                                      ? 5
                                      : filteredValues.length;
                                  const valuesToShow = filteredValues.slice(
                                    0,
                                    showLimit,
                                  );

                                  return (
                                    <>
                                      {valuesToShow.map((value) => (
                                        <div
                                          key={value}
                                          className="filter-item"
                                        >
                                          <label className="filter-label">
                                            <input
                                              type="checkbox"
                                              className="filter-checkbox"
                                              checked={isFilterSelected(
                                                filterName,
                                                value,
                                              )}
                                              onChange={(e) =>
                                                handleFilterChange(
                                                  filterName,
                                                  value,
                                                  e.target.checked,
                                                )
                                              }
                                            />
                                            <span className="filter-name">
                                              {value}
                                            </span>
                                          </label>
                                        </div>
                                      ))}
                                      {!searchTerm &&
                                        filteredValues.length > 5 && (
                                          <button
                                            className="see-more-btn"
                                            onClick={() =>
                                              setExpandedFilters({
                                                ...expandedFilters,
                                                [filterName]: !isExpanded,
                                              })
                                            }
                                          >
                                            {isExpanded
                                              ? 'Show less'
                                              : 'See more'}
                                          </button>
                                        )}
                                    </>
                                  );
                                })()}
                              </div>
                            </>
                          ) : filter.valueType === 'range' &&
                            filter.rangeData ? (
                            // For range filters, show configurable range slider
                            <div className="filter-options">
                              <div className="range-filter">
                                <div className="range-slider-container">
                                  {(() => {
                                    const dr = getDisplayRange(
                                      filter,
                                      filter.rangeData,
                                    );
                                    return (
                                      <input
                                        type="range"
                                        className="range-slider"
                                        min={dr.min}
                                        max={dr.max}
                                        step={dr.step}
                                        value={(() => {
                                          const sr =
                                            isRangeFilterSelected(filterName);
                                          const rt =
                                            filter.rangeData.rangeType ||
                                            'minmax';
                                          const raw =
                                            rt === 'min'
                                              ? (sr?.min ??
                                                filter.rangeData.min)
                                              : (sr?.max ??
                                                filter.rangeData.max);
                                          return dr.toDisplay(raw);
                                        })()}
                                        style={{
                                          background: (() => {
                                            const sr =
                                              isRangeFilterSelected(filterName);
                                            const rt =
                                              filter.rangeData.rangeType ||
                                              'minmax';
                                            const raw =
                                              rt === 'min'
                                                ? (sr?.min ??
                                                  filter.rangeData.min)
                                                : (sr?.max ??
                                                  filter.rangeData.max);
                                            const currentValue =
                                              dr.toDisplay(raw);
                                            const percentage =
                                              ((currentValue - dr.min) /
                                                (dr.max - dr.min)) *
                                              100;
                                            return rt === 'min'
                                              ? `linear-gradient(to right, #e5e7eb 0%, #e5e7eb ${percentage}%, #3b82f6 ${percentage}%, #3b82f6 100%)`
                                              : `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${percentage}%, #e5e7eb ${percentage}%, #e5e7eb 100%)`;
                                          })(),
                                        }}
                                        onChange={(e) => {
                                          const currentRange =
                                            isRangeFilterSelected(filterName) ||
                                            {};
                                          const rt =
                                            filter.rangeData.rangeType ||
                                            'minmax';
                                          const displayVal = Number(
                                            e.target.value,
                                          );
                                          const rawVal =
                                            dr.fromDisplay(displayVal);
                                          if (rt === 'min') {
                                            handleRangeFilterChange(
                                              filterName,
                                              { ...currentRange, min: rawVal },
                                            );
                                          } else {
                                            handleRangeFilterChange(
                                              filterName,
                                              { ...currentRange, max: rawVal },
                                            );
                                          }
                                        }}
                                      />
                                    );
                                  })()}
                                  <div className="range-labels">
                                    <span className="range-min">
                                      {(() => {
                                        const dr = getDisplayRange(
                                          filter,
                                          filter.rangeData,
                                        );
                                        return formatValue(
                                          filter,
                                          dr.toDisplay(filter.rangeData.min),
                                        );
                                      })()}
                                    </span>
                                    <span className="range-current">
                                      {(() => {
                                        const dr = getDisplayRange(
                                          filter,
                                          filter.rangeData,
                                        );
                                        const sr =
                                          isRangeFilterSelected(filterName);
                                        const rt =
                                          filter.rangeData.rangeType ||
                                          'minmax';
                                        const raw =
                                          rt === 'min'
                                            ? (sr?.min ?? filter.rangeData.min)
                                            : (sr?.max ?? filter.rangeData.max);
                                        return formatValue(
                                          filter,
                                          dr.toDisplay(raw),
                                        );
                                      })()}
                                    </span>
                                    <span className="range-max">
                                      {(() => {
                                        const dr = getDisplayRange(
                                          filter,
                                          filter.rangeData,
                                        );
                                        return formatValue(
                                          filter,
                                          dr.toDisplay(filter.rangeData.max),
                                        );
                                      })()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : filter.valueType === 'composite_range' &&
                            filter.rangeData &&
                            filter.composite ? (
                            // Composite range: metric + percentile selects, then a slider
                            <div className="filter-options">
                              <div className="range-filter">
                                <div
                                  className="composite-selects"
                                  style={{
                                    display: 'flex',
                                    gap: '0.75rem',
                                    marginBottom: '0.75rem',
                                  }}
                                >
                                  <select
                                    className="composite-select"
                                    value={
                                      compositeSelections[filterName]?.metric ||
                                      filter.composite.defaultMetric ||
                                      filter.composite.metrics?.[0]?.key ||
                                      ''
                                    }
                                    onChange={(e) => {
                                      setCompositeSelections((prev) => ({
                                        ...prev,
                                        [filterName]: {
                                          metric: e.target.value,
                                          percentile:
                                            prev[filterName]?.percentile ||
                                            filter.composite.percentiles?.[0]
                                              ?.key ||
                                            '',
                                        },
                                      }));
                                    }}
                                  >
                                    {(filter.composite.metrics || []).map(
                                      (m) => (
                                        <option
                                          key={m.key}
                                          value={m.key}
                                        >{`Metric: ${m.label}`}</option>
                                      ),
                                    )}
                                  </select>
                                  <select
                                    className="composite-select"
                                    value={
                                      compositeSelections[filterName]
                                        ?.percentile ||
                                      filter.composite.defaultPercentile ||
                                      filter.composite.percentiles?.[0]?.key ||
                                      ''
                                    }
                                    onChange={(e) => {
                                      setCompositeSelections((prev) => ({
                                        ...prev,
                                        [filterName]: {
                                          metric:
                                            prev[filterName]?.metric ||
                                            filter.composite.metrics?.[0]
                                              ?.key ||
                                            '',
                                          percentile: e.target.value,
                                        },
                                      }));
                                    }}
                                  >
                                    {(filter.composite.percentiles || []).map(
                                      (p) => (
                                        <option
                                          key={p.key}
                                          value={p.key}
                                        >{`Percentile: ${p.label}`}</option>
                                      ),
                                    )}
                                  </select>
                                </div>
                                <div className="range-slider-container">
                                  <input
                                    type="range"
                                    className="range-slider"
                                    min={(() => {
                                      const dr = getDisplayRange(
                                        filter,
                                        filter.rangeData,
                                      );
                                      return dr.min;
                                    })()}
                                    max={(() => {
                                      const dr = getDisplayRange(
                                        filter,
                                        filter.rangeData,
                                      );
                                      return dr.max;
                                    })()}
                                    step={(() => {
                                      const dr = getDisplayRange(
                                        filter,
                                        filter.rangeData,
                                      );
                                      return dr.step;
                                    })()}
                                    value={(() => {
                                      const dr = getDisplayRange(
                                        filter,
                                        filter.rangeData,
                                      );
                                      const selectedRange =
                                        isRangeFilterSelected(filterName);
                                      const raw =
                                        selectedRange?.max ??
                                        filter.rangeData.max;
                                      return dr.toDisplay(raw);
                                    })()}
                                    style={{
                                      background: (() => {
                                        const dr = getDisplayRange(
                                          filter,
                                          filter.rangeData,
                                        );
                                        const currentValue = (() => {
                                          const selectedRange =
                                            isRangeFilterSelected(filterName);
                                          const raw =
                                            selectedRange?.max ??
                                            filter.rangeData.max;
                                          return dr.toDisplay(raw);
                                        })();
                                        const percentage =
                                          ((currentValue - dr.min) /
                                            (dr.max - dr.min)) *
                                          100;
                                        return `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${percentage}%, #e5e7eb ${percentage}%, #e5e7eb 100%)`;
                                      })(),
                                    }}
                                    onChange={(e) => {
                                      const dr = getDisplayRange(
                                        filter,
                                        filter.rangeData,
                                      );
                                      const composite = compositeSelections[
                                        filterName
                                      ] || {
                                        metric:
                                          filter.composite.defaultMetric ||
                                          filter.composite.metrics?.[0]?.key ||
                                          '',
                                        percentile:
                                          filter.composite.defaultPercentile ||
                                          filter.composite.percentiles?.[0]
                                            ?.key ||
                                          '',
                                      };
                                      const selectedKey = `${composite.metric}${composite.percentile}`;
                                      const raw = dr.fromDisplay(
                                        Number(e.target.value),
                                      );
                                      handleRangeFilterChange(
                                        filterName,
                                        { max: raw },
                                        selectedKey,
                                      );
                                    }}
                                  />
                                  <div className="range-labels">
                                    <span className="range-min">
                                      {formatValue(
                                        filter,
                                        (() => {
                                          const dr = getDisplayRange(
                                            filter,
                                            filter.rangeData,
                                          );
                                          return dr.toDisplay(
                                            filter.rangeData.min,
                                          );
                                        })(),
                                      )}
                                    </span>
                                    <span className="range-current">
                                      {(() => {
                                        const dr = getDisplayRange(
                                          filter,
                                          filter.rangeData,
                                        );
                                        const selectedRange =
                                          isRangeFilterSelected(filterName);
                                        return formatValue(
                                          filter,
                                          dr.toDisplay(
                                            selectedRange?.max ??
                                              filter.rangeData.max,
                                          ),
                                        );
                                      })()}
                                    </span>
                                    <span className="range-max">
                                      {formatValue(
                                        filter,
                                        (() => {
                                          const dr = getDisplayRange(
                                            filter,
                                            filter.rangeData,
                                          );
                                          return dr.toDisplay(
                                            filter.rangeData.max,
                                          );
                                        })(),
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            // For other non-string filters, show the filter itself
                            <div className="filter-options">
                              <div className="filter-item">
                                <label className="filter-label">
                                  <input
                                    type="checkbox"
                                    className="filter-checkbox"
                                    checked={isFilterSelected(
                                      filterName,
                                      filterName,
                                    )}
                                    onChange={(e) =>
                                      handleFilterChange(
                                        filterName,
                                        filterName,
                                        e.target.checked,
                                      )
                                    }
                                  />
                                  <span className="filter-name">
                                    {filter.displayName || filterName}
                                  </span>
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};

export default Sidebar;
