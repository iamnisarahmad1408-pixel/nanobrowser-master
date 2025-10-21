import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Validator Agent - Scrapes websites and validates data quality
const ValidatorAgent = () => {
  // State for Validator agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [urls, setUrls] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [validationType, setValidationType] = useState<string>('contact');
  const [validationResults, setValidationResults] = useState<Record<string, any>>({});
  
  // Validation types
  const validationTypes = [
    { id: 'contact', name: 'Contact Details', description: 'Validate email addresses, phone numbers, contact forms' },
    { id: 'pricing', name: 'Pricing', description: 'Extract and validate pricing information' },
    { id: 'data', name: 'Data Quality', description: 'Check data consistency across pages' },
    { id: 'seo', name: 'SEO Elements', description: 'Validate meta tags, headings, and schema markup' }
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
    
    // Listen for validation results
    const resultListener = agentService.on('VALIDATOR_RESULTS', (data) => {
      if (data.results) {
        setValidationResults(data.results);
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
  
  // Start validation task
  const handleStartTask = async () => {
    if (!urls.length) return;
    
    const validationInfo = validationTypes.find(v => v.id === validationType);
    const taskDescription = `${validationInfo?.name} validation on ${urls.length} URLs`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([`Starting ${validationInfo?.name} validation task`]);
    setValidationResults({});
    
    try {
      await agentService.startTask('validator', JSON.stringify({
        type: validationType,
        urls: urls,
        customInstructions: taskInput
      }));
    } catch (error) {
      console.error('Error starting validation task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting task: ${error}`]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('validator');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('validator');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('validator');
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
    setValidationResults({});
    setAgentProgress(0);
  };

  // Export validation results
  const handleExportResults = () => {
    try {
      const dataStr = JSON.stringify(validationResults, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `validation-results-${new Date().toISOString()}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error('Error exporting results:', error);
      setAgentOutput(prev => [...prev, `Error exporting results: ${error}`]);
    }
  };

  // Render validation results based on type
  const renderValidationResults = () => {
    if (!Object.keys(validationResults).length) return null;
    
    return createElement('div', { className: 'validation-results' },
      createElement('h3', {}, 'Validation Results'),
      
      // Result summary
      createElement('div', { className: 'result-summary' },
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'URLs Checked:'),
          createElement('span', { className: 'result-value' }, validationResults.urlsChecked || urls.length)
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Issues Found:'),
          createElement('span', { className: 'result-value' }, validationResults.issuesCount || '0')
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Score:'),
          createElement('span', { className: 'result-value' }, `${validationResults.score || 0}/100`)
        )
      ),
      
      // Issues list
      validationResults.issues && validationResults.issues.length > 0 && 
        createElement('div', { className: 'issues-list' },
          createElement('h4', {}, 'Issues Found:'),
          createElement('ul', {},
            ...validationResults.issues.map((issue: any, idx: number) =>
              createElement('li', { key: idx, className: `issue-item ${issue.severity}` },
                createElement('div', { className: 'issue-header' },
                  createElement('span', { className: 'issue-severity' }, issue.severity),
                  createElement('span', { className: 'issue-url' }, issue.url)
                ),
                createElement('div', { className: 'issue-description' }, issue.description)
              )
            )
          )
        ),
      
      // Export button
      createElement('button', {
        className: 'export-button',
        onClick: handleExportResults
      }, 'Export Results')
    );
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Validator Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Validates website data quality, checks contact details, pricing information, and more.'
    ),
    
    // Validation type selection
    createElement('div', { className: 'task-tabs' },
      ...validationTypes.map(type => 
        createElement('div', {
          key: type.id,
          className: `task-tab ${validationType === type.id ? 'task-tab-active' : ''}`,
          onClick: () => {
            if (agentStatus === 'idle') {
              setValidationType(type.id);
              setAgentOutput([]);
            }
          }
        }, type.name)
      )
    ),
    
    // Validation type description
    createElement('div', { className: 'task-description' },
      validationTypes.find(t => t.id === validationType)?.description
    ),
    
    // URL input section
    agentStatus === 'idle' && createElement('div', { className: 'url-input-section' },
      createElement('label', { htmlFor: 'url-input' }, 'Add URLs to Validate:'),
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
        createElement('h4', {}, 'URLs to Validate:'),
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
    
    // Custom instructions input
    agentStatus === 'idle' && createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'validator-task-input' }, 'Custom Instructions (Optional):'),
      createElement('textarea', {
        id: 'validator-task-input',
        className: 'task-input',
        placeholder: `Any specific validation instructions...`,
        value: taskInput,
        onChange: (e: any) => setTaskInput(e.target.value),
      }),
      createElement('div', { className: 'task-controls' },
        createElement('button', {
          className: 'task-button start',
          onClick: handleStartTask,
          disabled: !urls.length
        }, 'Start Validation')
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
        }, 'New Validation')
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
    
    // Validation results
    agentStatus === 'completed' && renderValidationResults(),
    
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

export default ValidatorAgent;