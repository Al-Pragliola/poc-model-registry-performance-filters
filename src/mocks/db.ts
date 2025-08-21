import { createServer, Model, Factory } from 'miragejs';
import { faker } from '@faker-js/faker';
import sources from './fixtures/sources';
import filters from './fixtures/filters';
import filterCategories from './fixtures/filterCategory';

export function makeServer({ environment = 'development' }) {
  let server = createServer({
    models: {
      source: Model,
      model: Model,
      metric: Model,
      accuracy: Model,
      filterCategory: Model,
      filter: Model,
    },

    factories: {
      model: Factory.extend({
        name() {
          return faker.company.name();
        },

        tasks() {
          let tags = [
            'Text generation',
            'Any-to-Any',
            'Image-Text-to-Text',
            'Image-to-Text',
            'Image-to-Image',
            'Audio-to-Text',
            'Text-to-Audio',
          ];

          const numTasks = faker.number.int({ min: 1, max: 3 });
          return faker.helpers.arrayElements(tags, numTasks);
        },

        provider() {
          let companies = [
            'OpenAI',
            'Google',
            'Meta',
            'Anthropic',
            'Cohere',
            'Perplexity',
            'Grok',
            'Gemini',
            'Claude',
            'Qwen',
            'Llama',
            'Mistral',
            'Bloomberg',
            'Amazon',
            'Microsoft',
            'IBM',
            'NVIDIA',
            'AMD',
            'Intel',
            'ARM',
            'Qualcomm',
            'Samsung',
            'Sony',
            'LG',
            'Panasonic',
            'Toshiba',
            'Hitachi',
            'Fujitsu',
            'Dell',
            'HP',
            'Lenovo',
            'Acer',
            'Asus',
            'Toshiba',
            'Panasonic',
            'Hitachi',
            'Fujitsu',
            'Dell',
            'HP',
            'Lenovo',
            'Acer',
            'Asus',
          ];

          return companies[
            faker.number.int({ min: 0, max: companies.length - 1 })
          ];
        },

        license() {
          let licenses = [
            'MIT',
            'Apache-2.0',
            'GPL-3.0',
            'LGPL-3.0',
            'BSD-3-Clause',
            'BSD-2-Clause',
            'ISC',
            'MPL-2.0',
            'EPL-2.0',
            'CPL-1.0',
            'CC0-1.0',
            'CC-BY-4.0',
            'CC-BY-SA-4.0',
            'CC-BY-NC-4.0',
            'CC-BY-NC-SA-4.0',
            'CC-BY-NC-ND-4.0',
            'CC-BY-NC-SA-4.0',
            'CC-BY-NC-ND-4.0',
          ];

          return licenses[
            faker.number.int({ min: 0, max: licenses.length - 1 })
          ];
        },

        language() {
          let languages = [
            'English',
            'Japanase',
            'Spanish',
            'Chinese',
            'Italian',
          ];

          return languages[
            faker.number.int({ min: 0, max: languages.length - 1 })
          ];
        },

        compressionType() {
          let compressionTypes = ['FP16', 'FP8', 'INT8', 'INT4'];
          return compressionTypes[
            faker.number.int({ min: 0, max: compressionTypes.length - 1 })
          ];
        },

        source() {
          return null; // Will be overridden when creating
        },

        metric() {
          return null; // Will be overridden when creating
        },

        accuracy() {
          return null; // Will be overridden when creating
        },
      }),
      accuracy: Factory.extend({
        overall_average() {
          return faker.number.float({ min: 0, max: 1, fractionDigits: 6 });
        },

        model() {
          return null; // Will be overridden when creating
        },
      }),
      metric: Factory.extend({
        ttftMean() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        ttftP90() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        ttftP95() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        ttftP99() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        e2eMean() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        e2eP90() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        e2eP95() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        e2eP99() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        itlMean() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        itlP90() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        itlP95() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        itlP99() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },
        hardware() {
          let hardware = ['H100', 'A100-40', 'A100-80', 'H200', 'L4'];

          return hardware[
            faker.number.int({ min: 0, max: hardware.length - 1 })
          ];
        },
        hardwareCount() {
          let hardwareCount = [1, 2, 4, 8];

          return hardwareCount[
            faker.number.int({ min: 0, max: hardwareCount.length - 1 })
          ];
        },
        requestsPerSecond() {
          return faker.number.int({ min: 1, max: 10 });
        },
        throughput() {
          return faker.number.float({ min: 1, max: 99999, fractionDigits: 15 });
        },

        model() {
          return null; // Will be overridden when creating
        },
      }),
    },

    fixtures: {
      sources: sources,
      filterCategories: filterCategories,
      filters: filters,
    },

    seeds(server) {
      server.loadFixtures();

      server.createList('model', 10, {
        source: server.db.sources[0],
      });

      server.createList('model', 10, {
        source: server.db.sources[1],
      });

      server.createList('model', 10, {
        source: server.db.sources[2],
      });

      server.createList('model', 10, {
        source: server.db.sources[3],
      });

      for (const model of server.db.models) {
        if (model.source.id !== '1') {
          continue;
        }

        server.create('accuracy', {
          model: model,
        });
      }

      for (const model of server.db.models) {
        // Only source '1' models have metrics
        if (model.source.id !== '1') continue;
        server.createList('metric', 10, {
          model: model,
        });
      }
    },
  });

  server.get('/api/model_catalog/v1alpha1/sources', (schema) => {
    const sources = schema.db.sources;

    return {
      items: sources,
      nextPageToken: '',
      pageSize: 20,
      size: sources.length,
    };
  });

  server.get('/api/model_catalog/v1alpha1/sources/:id', (schema, request) => {
    return schema.db.sources.find(request.params.id);
  });

  server.get(
    '/api/model_catalog/v1alpha1/sources/:id/models',
    (schema, request) => {
      let models = schema.db.models.where(
        (model) => model.source.id === request.params.id,
      );

      // Apply filtering based on query parameters
      const {
        metric,
        maxLatency,
        maxRequestsPerSecond,
        hardware,
        compressionType,
        minAccuracy,
        task,
        provider,
        license,
        language,
      } = request.queryParams as any;
      


      // Latency filter (ALL metrics must satisfy)
      if (metric && maxLatency) {
        const metricName = Array.isArray(metric) ? metric[0] : metric;
        const maxLatencyValue = Number(
          Array.isArray(maxLatency) ? maxLatency[0] : maxLatency,
        );

        models = models.filter((model) => {
          if (model.source.id !== '1') return true;
          const metrics = schema.db.metrics.where(
            (m) => m.model.id === model.id,
          );
          return metrics.every((m) => {
            const value = (m as any)[metricName];
            return value != null && Number(value) <= maxLatencyValue;
          });
        });
      }

      // Requests per second filter (ALL metrics must satisfy)
      if (maxRequestsPerSecond) {
        const maxRpsValue = Number(
          Array.isArray(maxRequestsPerSecond)
            ? maxRequestsPerSecond[0]
            : maxRequestsPerSecond,
        );
        models = models.filter((model) => {
          if (model.source.id !== '1') return true;
          const metrics = schema.db.metrics.where(
            (m) => m.model.id === model.id,
          );
          return metrics.every(
            (m) =>
              m.requestsPerSecond != null && m.requestsPerSecond <= maxRpsValue,
          );
        });
      }

      // Hardware filter (ANY metric must match one of the selected values)
      if (hardware) {
        const hardwareValues = Array.isArray(hardware) 
          ? hardware 
          : typeof hardware === 'string' 
            ? hardware.split(',') 
            : [hardware];
        models = models.filter((model) => {
          if (model.source.id !== '1') return true;
          const metrics = schema.db.metrics.where(
            (m) => m.model.id === model.id,
          );
          return metrics.some((m) => hardwareValues.includes(m.hardware));
        });
      }

      // Compression type filter (model-level field)
      if (compressionType) {
        const ctValues = Array.isArray(compressionType)
          ? compressionType
          : typeof compressionType === 'string'
            ? compressionType.split(',')
            : [compressionType];
        models = models.filter((model) => {
          return model.compressionType && ctValues.includes(model.compressionType);
        });
      }

      // Accuracy filter (model-level)
      if (minAccuracy) {
        const minAcc = Number(
          Array.isArray(minAccuracy) ? minAccuracy[0] : minAccuracy,
        );
        models = models.filter((model) => {
          if (model.source.id !== '1') return true;

          // Get the accuracy from the accuracy table
          const accuracy = schema.db.accuracies.findBy(
            (acc) => acc.model.id === model.id,
          );
          const accuracyValue = accuracy ? accuracy.overall_average : null;

          return accuracyValue != null && Number(accuracyValue) >= minAcc;
        });
      }

      // Task filter (model-level field, array - ANY task must match)
      if (task) {
        const taskValues = Array.isArray(task)
          ? task
          : typeof task === 'string'
            ? task.split(',')
            : [task];
        models = models.filter((model) => {
          if (!model.tasks || !Array.isArray(model.tasks)) return false;
          return model.tasks.some((modelTask) => taskValues.includes(modelTask));
        });
      }

      // Provider filter (model-level field)
      if (provider) {
        const providerValues = Array.isArray(provider)
          ? provider
          : typeof provider === 'string'
            ? provider.split(',')
            : [provider];
        models = models.filter((model) => {
          return model.provider && providerValues.includes(model.provider);
        });
      }

      // License filter (model-level field)
      if (license) {
        const licenseValues = Array.isArray(license)
          ? license
          : typeof license === 'string'
            ? license.split(',')
            : [license];
        models = models.filter((model) => {
          return model.license && licenseValues.includes(model.license);
        });
      }

      // Language filter (model-level field)
      if (language) {
        const languageValues = Array.isArray(language)
          ? language
          : typeof language === 'string'
            ? language.split(',')
            : [language];
        models = models.filter((model) => {
          return model.language && languageValues.includes(model.language);
        });
      }

      return models.map((model) => {
        if (model.source.id !== '1') {
          // Non-source-1: no accuracy/metrics
          return {
            ...model,
            accuracy: null,
            metrics: [],
          };
        }

        const accuracy = schema.db.accuracies.findBy(
          (acc) => acc.model.id === model.id,
        );
        const metrics = schema.db.metrics.where(
          (metric) => metric.model.id === model.id,
        );
        return {
          ...model,
          accuracy: accuracy ? accuracy.overall_average : null,
          metrics: metrics,
        };
      });
    },
  );

  // Helper function to build filter categories with their filters and possible values
  const buildFilterCategories = (
    schema,
    categories,
    models,
    queryParams = {},
  ) => {
    return categories.map((category) => {
      // Get all filters for this category (handle string/number ID mismatch)
      const categoryFilters = schema.db.filters.filter(
        (filter) =>
          filter.filterCategory == category.id ||
          filter.filterCategory === parseInt(category.id),
      );

      // Create filters object with filterName as key and include possible values
      const filtersObject = {};
      categoryFilters.forEach((filter) => {
        let possibleValues: string[] = [];
        let rangeData: {
          min: number;
          max: number;
          count: number;
          rangeType?: string;
          step?: number;
        } | null = null;

        if (filter.valueType === 'string') {
          // Extract unique values from the provided models
          const uniqueValues = new Set<string>();
          models.forEach((model) => {
            if (filter.filterName === 'task' && model.tasks) {
              // Tasks is an array, add each task
              model.tasks.forEach((task) => uniqueValues.add(task));
            } else if (filter.filterName === 'hardware') {
              // Check both model-level and metric-level hardware
              if (model.hardware) uniqueValues.add(model.hardware);
              if (model.metrics) {
                model.metrics.forEach((metric) => {
                  if (metric.hardware) uniqueValues.add(metric.hardware);
                });
              }
            } else if (filter.filterName === 'compressionType') {
              // Extract from model level
              if (model.compressionType) {
                uniqueValues.add(model.compressionType);
              }
            } else if (model[filter.filterName]) {
              uniqueValues.add(model[filter.filterName]);
            }
          });
          possibleValues = Array.from(uniqueValues).sort();
        } else if (
          filter.valueType === 'range' ||
          filter.valueType === 'composite_range'
        ) {
          // For range filters, extract values based on dataSource configuration
          const values: number[] = [];
          models.forEach((model) => {
            const extractValues = (source, property) => {
              if (
                source &&
                source[property] !== null &&
                source[property] !== undefined
              ) {
                values.push(Number(source[property]));
              }
            };

            // Determine property to extract
            let propertyName = filter.filterName;
            if (filter.valueType === 'composite_range' && filter.composite) {
              // Check if we have query parameters for this specific composite filter
              const metricParam = queryParams[`${filter.filterName}_metric`];
              const percentileParam =
                queryParams[`${filter.filterName}_percentile`];

              if (metricParam && percentileParam) {
                // Use specific metric+percentile combination from query parameters
                const composedProperty = `${metricParam}${percentileParam}`;
                if (filter.dataSource === 'metrics' && model.metrics) {
                  model.metrics.forEach((metric) => {
                    if (
                      metric[composedProperty] !== undefined &&
                      metric[composedProperty] !== null
                    ) {
                      values.push(Number(metric[composedProperty]));
                    }
                  });
                }
              } else {
                // Fallback: include all possible composed properties to compute range
                const metricKeys = (filter.composite.metrics || []).map(
                  (m) => m.key,
                );
                const percentileKeys = (filter.composite.percentiles || []).map(
                  (p) => p.key,
                );
                const composed = [] as string[];
                metricKeys.forEach((m) => {
                  percentileKeys.forEach((p) => composed.push(`${m}${p}`));
                });
                // push all values for composed properties
                if (filter.dataSource === 'metrics' && model.metrics) {
                  model.metrics.forEach((metric) => {
                    composed.forEach((prop) => {
                      if (metric[prop] !== undefined && metric[prop] !== null) {
                        values.push(Number(metric[prop]));
                      }
                    });
                  });
                }
              }
              return; // skip normal extraction path
            }

            // Extract data based on dataSource configuration
            switch (filter.dataSource) {
              case 'model':
                extractValues(model, propertyName);
                break;
              case 'metrics':
                if (model.metrics) {
                  model.metrics.forEach((metric) => {
                    extractValues(metric, propertyName);
                  });
                }
                break;
              default:
                // Fallback to old behavior for backward compatibility
                if (model[propertyName]) {
                  values.push(Number(model[propertyName]));
                } else if (model.metrics) {
                  model.metrics.forEach((metric) => {
                    if (metric[propertyName]) {
                      values.push(Number(metric[propertyName]));
                    }
                  });
                }
            }
          });

          // Use configured range if provided, otherwise calculate from data
          if (filter.range) {
            rangeData = {
              min:
                filter.range.min !== undefined
                  ? filter.range.min
                  : values.length > 0
                    ? Math.min(...values)
                    : 0,
              max:
                filter.range.max !== undefined
                  ? filter.range.max
                  : values.length > 0
                    ? Math.max(...values)
                    : 100,
              count: values.length,
              rangeType: filter.range.type || filter.rangeType || 'minmax',
              step: filter.range.step,
            };
          } else if (values.length > 0) {
            // Fallback to calculated range when no range config is provided
            rangeData = {
              min: Math.min(...values),
              max: Math.max(...values),
              count: values.length,
              rangeType: filter.rangeType || 'minmax', // default to minmax for backward compatibility
            };
          }
        }

        filtersObject[filter.filterName] = {
          ...filter,
          possibleValues: possibleValues,
          rangeData: rangeData,
        };
      });

      return {
        ...category,
        filters: filtersObject,
      };
    });
  };

  server.get(
    '/api/model_catalog/v1alpha1/sources/:id/models/filter_options',
    (schema, request) => {
      // Get only enabled filter categories that contain this sourceId
      const enabledCategories = schema.db.filterCategories.filter(
        (category) =>
          category.sourceIds.includes(request.params.id) && category.enabled,
      );

      // Get all models for this source and populate them with metrics and accuracy data
      const sourceModels = schema.db.models
        .filter((model) => model.source.id === request.params.id)
        .map((model) => {
          if (model.source.id !== '1') {
            return {
              ...model,
              accuracy: null,
              metrics: [],
            };
          }
          const accuracy = schema.db.accuracies.findBy(
            (acc) => acc.model.id === model.id,
          );
          const metrics = schema.db.metrics.where(
            (metric) => metric.model.id === model.id,
          );
          return {
            ...model,
            accuracy: accuracy ? accuracy.overall_average : null,
            metrics: metrics,
          };
        });

      return buildFilterCategories(
        schema,
        enabledCategories,
        sourceModels,
        request.queryParams,
      );
    },
  );

  server.get(
    '/api/model_catalog/v1alpha1/models/filter_options',
    (schema, request) => {
      // Get only common and enabled filter categories
      const enabledCategories = schema.db.filterCategories.filter(
        (category) => category.common && category.enabled,
      );

      // Get all models and populate them with metrics and accuracy data
      const allModels = schema.db.models.map((model) => {
        if (model.source.id !== '1') {
          return {
            ...model,
            accuracy: null,
            metrics: [],
          };
        }
        // Add metrics and accuracy data to each model (same logic as main models endpoint)
        const accuracy = schema.db.accuracies.findBy(
          (acc) => acc.model.id === model.id,
        );
        const metrics = schema.db.metrics.where(
          (metric) => metric.model.id === model.id,
        );
        return {
          ...model,
          accuracy: accuracy ? accuracy.overall_average : null,
          metrics: metrics,
        };
      });

      return buildFilterCategories(
        schema,
        enabledCategories,
        allModels,
        request.queryParams,
      );
    },
  );

  return server;
}

export default makeServer;
