import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Extractor Agent - Extracts data from websites
const ExtractorAgent = () => {
  // State for Extractor agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [urls, setUrls] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [extractionType, setExtractionType] = useState<string>('contacts');
  const [extractionFormat, setExtractionFormat] = useState<string>('csv');
  const [extractionResults, setExtractionResults] = useState<Record<string, any>>({});
  const [template, setTemplate] = useState<string>('');
  
  // Extraction types
  const extractionTypes = [
    { id: 'contacts', name: 'Contact Info', description: 'Extract contact details like emails, phone numbers, addresses' },
    { id: 'products', name: 'Products', description: 'Extract product details, pricing, and specifications' },
    { id: 'tables', name: 'Tables', description: 'Extract data from HTML tables' },
    { id: 'custom', name: 'Custom', description: 'Extract custom data using a template' }
  ];

  // Extraction formats
  const extractionFormats = [
    { id: 'csv', name: 'CSV', description: 'Export as CSV file' },
    { id: 'json', name: 'JSON', description: 'Export as JSON file' },
    { id: 'excel', name: 'Excel', description: 'Export as Excel file' }
  ];

  // Set up event listeners for agent messages
  useEffect(() => {
    // Listen for agent status updates
    const statusListener = agentService.on('AGENT_STATUS_UPDATE', (data) => {
      setAgentStatus(data.status);
      if (data.progress !== undefined) {
        setAgentProgress(data.progress);
      }
    });
    
    // Listen for agent output
    const outputListener = agentService.on('AGENT_OUTPUT', (data) => {
      setAgentOutput(prev => [...prev, data.message]);
    });
    
    // Listen for extraction results
    const resultListener = agentService.on('EXTRACTION_RESULTS', (data) => {
      if (data.results) {
        setExtractionResults(data.results);
      }
    });
    
    // Listen for agent completion
    const completionListener = agentService.on('AGENT_TASK_COMPLETE', (data) => {
      setAgentStatus('completed');
      setAgentProgress(100);
      setAgentOutput(prev => [...prev, `Task completed: ${data.result || 'Success'}`]);
    });
    
    // Listen for agent errors
    const errorListener = agentService.on('AGENT_ERROR', (data) => {
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error: ${data.error}`]);
    });
    
    // Set up default template based on extraction type
    useEffect(() => {
      if (extractionType === 'contacts') {
        setTemplate('{ "name": "", "email": "", "phone": "", "position": "" }');
      } else if (extractionType === 'products') {
        setTemplate('{ "name": "", "price": "", "description": "", "availability": "" }');
      } else if (extractionType === 'tables') {
        setTemplate('auto');
      } else {
        setTemplate('{ "field1": "", "field2": "" }');
      }
    }, [extractionType]);
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      resultListener();
      completionListener();
      errorListener();
    };
  }, []);

  // Handle adding a URL
  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    setUrls(prev => [...prev, urlInput.trim()]);
    setUrlInput('');
  };

  // Handle removing a URL
  const handleRemoveUrl = (index: number) => {
    setUrls(prev => prev.filter((_, idx) => idx !== index));
  };
  
  // Start extraction task
  const handleStartTask = async () => {
    if (!urls.length) return;
    
    const extractionInfo = extractionTypes.find(t => t.id === extractionType);
    const taskDescription = `${extractionInfo?.name} extraction from ${urls.length} URLs`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([`Starting ${extractionInfo?.name} extraction task`]);
    setExtractionResults({});
    
    try {
      await agentService.startTask('extractor', JSON.stringify({
        type: extractionType,
        format: extractionFormat,
        urls: urls,
        template: extractionType === 'custom' ? template : undefined,
        customInstructions: taskInput
      }));
    } catch (error) {
      console.error('Error starting extraction task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting task: ${error}`]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('extractor');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('extractor');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('extractor');
      setAgentStatus('idle');
      setAgentOutput(prev => [...prev, `Task stopped`]);
      setAgentProgress(0);
    } catch (error) {
      console.error('Error stopping task:', error);
    }
  };

  const handleReset = () => {
    setAgentStatus('idle');
    setAgentOutput([]);
    setTaskInput('');
    setUrls([]);
    setExtractionResults({});
    setAgentProgress(0);
  };

  // Export extraction results
  const handleExportResults = () => {
    try {
      let dataStr = '';
      let mimeType = '';
      let fileExtension = '';
      
      if (extractionFormat === 'json') {
        dataStr = JSON.stringify(extractionResults.data || {}, null, 2);
        mimeType = 'application/json;charset=utf-8';
        fileExtension = 'json';
      } else if (extractionFormat === 'csv') {
        // Simple CSV generation
        const data = extractionResults.data || [];
        if (data.length) {
          const headers = Object.keys(data[0]).join(',');
          const rows = data.map((item: any) => Object.values(item).join(','));
          dataStr = [headers, ...rows].join('\n');
        }
        mimeType = 'text/csv;charset=utf-8';
        fileExtension = 'csv';
      } else {
        // Excel is more complex, in real implementation would use proper library
        // For now just output as CSV
        const data = extractionResults.data || [];
        if (data.length) {
          const headers = Object.keys(data[0]).join(',');
          const rows = data.map((item: any) => Object.values(item).join(','));
          dataStr = [headers, ...rows].join('\n');
        }
        mimeType = 'text/csv;charset=utf-8';
        fileExtension = 'csv'; // would be xlsx in real implementation
      }
      
      const dataUri = `data:${mimeType},${encodeURIComponent(dataStr)}`;
      const exportFileDefaultName = `extracted-data-${new Date().toISOString()}.${fileExtension}`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error('Error exporting results:', error);
      setAgentOutput(prev => [...prev, `Error exporting results: ${error}`]);
    }
  };

  // Render extraction results
  const renderExtractionResults = () => {
    if (!extractionResults.data || !extractionResults.data.length) return null;
    
    const data = extractionResults.data;
    
    return createElement('div', { className: 'extraction-results' },
      createElement('h3', {}, 'Extraction Results'),
      
      // Result summary
      createElement('div', { className: 'result-summary' },
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'URLs Processed:'),
          createElement('span', { className: 'result-value' }, extractionResults.urlsProcessed || urls.length)
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Items Extracted:'),
          createElement('span', { className: 'result-value' }, data.length)
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Success Rate:'),
          createElement('span', { className: 'result-value' }, `${extractionResults.successRate || '100'}%`)
        )
      ),
      
      // Results table preview (first 5 items)
      createElement('div', { className: 'results-table-container' },
        createElement('h4', {}, 'Preview:'),
        createElement('table', { className: 'results-table' },
          createElement('thead', {},
            createElement('tr', {},
              ...Object.keys(data[0]).map((header, idx) =>
                createElement('th', { key: idx }, header)
              )
            )
          ),
          createElement('tbody', {},
            ...data.slice(0, 5).map((item: any, rowIdx: number) =>
              createElement('tr', { key: rowIdx },
                ...Object.values(item).map((value: any, cellIdx: number) =>
                  createElement('td', { key: cellIdx }, String(value))
                )
              )
            ),
            data.length > 5 && createElement('tr', { className: 'more-results' },
              createElement('td', { colSpan: Object.keys(data[0]).length },
                `+ ${data.length - 5} more items...`
              )
            )
          )
        )
      ),
      
      // Export button
      createElement('button', {
        className: 'export-button',
        onClick: handleExportResults
      }, `Export as ${extractionFormat.toUpperCase()}`)
    );
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Extractor Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Extracts structured data from websites, including contacts, products, and tables.'
    ),
    
    // Extraction type selection
    createElement('div', { className: 'task-tabs' },
      ...extractionTypes.map(type => 
        createElement('div', {
          key: type.id,
          className: `task-tab ${extractionType === type.id ? 'task-tab-active' : ''}`,
          onClick: () => {
            if (agentStatus === 'idle') {
              setExtractionType(type.id);
              setAgentOutput([]);
            }
          }
        }, type.name)
      )
    ),
    
    // Extraction format selection
    agentStatus === 'idle' && createElement('div', { className: 'format-selection' },
      createElement('label', {}, 'Export Format:'),
      createElement('div', { className: 'format-options' },
        ...extractionFormats.map(format => 
          createElement('div', {
            key: format.id,
            className: `format-option ${extractionFormat === format.id ? 'format-option-active' : ''}`,
            onClick: () => setExtractionFormat(format.id)
          }, format.name)
        )
      )
    ),
    
    // URL input section
    agentStatus === 'idle' && createElement('div', { className: 'url-input-section' },
      createElement('label', { htmlFor: 'url-input' }, 'Add URLs to Extract From:'),
      createElement('div', { className: 'url-input-container' },
        createElement('input', {
          id: 'url-input',
          type: 'text',
          className: 'url-input',
          placeholder: 'Enter URL (e.g., https://example.com)',
          value: urlInput,
          onChange: (e: any) => setUrlInput(e.target.value),
        }),
        createElement('button', {
          className: 'url-add-button',
          onClick: handleAddUrl,
          disabled: !urlInput.trim()
        }, 'Add')
      ),
      
      // URL list
      urls.length > 0 && createElement('div', { className: 'url-list' },
        createElement('h4', {}, 'URLs to Process:'),
        createElement('ul', { className: 'urls' },
          ...urls.map((url, idx) => 
            createElement('li', { key: idx, className: 'url-item' },
              url,
              createElement('button', {
                className: 'url-remove-button',
                onClick: () => handleRemoveUrl(idx)
              }, '×')
            )
          )
        )
      )
    ),
    
    // Custom template input (for custom extraction)
    agentStatus === 'idle' && extractionType === 'custom' && createElement('div', { className: 'template-input-container' },
      createElement('label', { htmlFor: 'template-input' }, 'Extraction Template (JSON):'),
      createElement('textarea', {
        id: 'template-input',
        className: 'template-input',
        placeholder: '{ "field1": "", "field2": "" }',
        value: template,
        onChange: (e: any) => setTemplate(e.target.value),
      })
    ),
    
    // Custom instructions input
    agentStatus === 'idle' && createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'extractor-task-input' }, 'Custom Instructions (Optional):'),
      createElement('textarea', {
        id: 'extractor-task-input',
        className: 'task-input',
        placeholder: `Any specific extraction instructions...`,
        value: taskInput,
        onChange: (e: any) => setTaskInput(e.target.value),
      }),
      createElement('div', { className: 'task-controls' },
        createElement('button', {
          className: 'task-button start',
          onClick: handleStartTask,
          disabled: !urls.length || (extractionType === 'custom' && !template.trim())
        }, 'Start Extraction')
      )
    ),
    
    // Task controls when running
    agentStatus !== 'idle' && createElement('div', { className: 'task-controls' },
      agentStatus === 'running' ?
        createElement('div', { className: 'task-control-group' },
          createElement('button', {
            className: 'task-button pause',
            onClick: handlePauseTask
          }, 'Pause'),
          createElement('button', {
            className: 'task-button stop',
            onClick: handleStopTask
          }, 'Stop')
        )
      : agentStatus === 'paused' ?
        createElement('div', { className: 'task-control-group' },
          createElement('button', {
            className: 'task-button resume',
            onClick: handleResumeTask
          }, 'Resume'),
          createElement('button', {
            className: 'task-button stop',
            onClick: handleStopTask
          }, 'Stop')
        )
      : // completed or error
        createElement('button', {
          className: 'task-button reset',
          onClick: handleReset
        }, 'New Extraction')
    ),
    
    // Agent progress and status
    agentStatus !== 'idle' && createElement('div', { className: 'agent-progress-container' },
      createElement('div', { className: 'agent-progress-label' },
        `${currentTask} - ${agentStatus} (${agentProgress}%)`
      ),
      createElement('div', { className: 'agent-progress-bar' },
        createElement('div', {
          className: `agent-progress-fill ${agentStatus === 'paused' ? 'paused' : ''}`,
          style: { width: `${agentProgress}%` }
        })
      )
    ),
    
    // Extraction results
    agentStatus === 'completed' && renderExtractionResults(),
    
    // Agent output
    agentOutput.length > 0 && createElement('div', { className: 'agent-output' },
      createElement('h3', {}, 'Agent Output:'),
      createElement('div', { className: 'agent-output-content' },
        ...agentOutput.map((line, idx) =>
          createElement('div', { key: idx, className: 'agent-output-line' }, line)
        )
      )
    )
  );
};

export default ExtractorAgent;