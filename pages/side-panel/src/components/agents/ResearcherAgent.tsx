import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Researcher Agent - Performs web research, analysis and report generation
const ResearcherAgent = () => {
  // State for Researcher agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [researchQuery, setResearchQuery] = useState('');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [researchType, setResearchType] = useState<string>('company');
  const [researchDepth, setResearchDepth] = useState<number>(3);
  const [sourcesLimit, setSourcesLimit] = useState<number>(5);
  const [researchResults, setResearchResults] = useState<Record<string, any>>({});
  const [savedQueries, setSavedQueries] = useState<string[]>([]);
  
  // Research types
  const researchTypes = [
    { id: 'company', name: 'Company Research', description: 'Research company information, products, and services' },
    { id: 'market', name: 'Market Analysis', description: 'Analyze market trends, competitors, and industry reports' },
    { id: 'person', name: 'Person Research', description: 'Research individuals, backgrounds, and professional history' },
    { id: 'topic', name: 'Topic Research', description: 'Research specific topics, technologies, or concepts' }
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
    
    // Listen for research results
    const resultListener = agentService.on('RESEARCH_RESULTS', (data) => {
      if (data.results) {
        setResearchResults(data.results);
      }
    });
    
    // Listen for agent completion
    const completionListener = agentService.on('AGENT_TASK_COMPLETE', (data) => {
      setAgentStatus('completed');
      setAgentProgress(100);
      setAgentOutput(prev => [...prev, `Task completed: ${data.result || 'Success'}`]);
      
      // Save query to history
      if (researchQuery.trim()) {
        setSavedQueries(prev => {
          if (!prev.includes(researchQuery)) {
            return [...prev, researchQuery];
          }
          return prev;
        });
      }
    });
    
    // Listen for agent errors
    const errorListener = agentService.on('AGENT_ERROR', (data) => {
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error: ${data.error}`]);
    });
    
    // Load saved queries
    const loadSavedQueries = () => {
      // In a real implementation, we would fetch from storage
      // For now, just simulating with example queries
      setSavedQueries([
        'Renewable energy market trends 2023',
        'Tesla company financials',
        'Artificial intelligence in healthcare'
      ]);
    };
    
    loadSavedQueries();
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      resultListener();
      completionListener();
      errorListener();
    };
  }, []);

  // Load a saved query
  const handleLoadQuery = (query: string) => {
    if (agentStatus === 'idle') {
      setResearchQuery(query);
    }
  };
  
  // Start research task
  const handleStartTask = async () => {
    if (!researchQuery.trim()) return;
    
    const researchInfo = researchTypes.find(t => t.id === researchType);
    const taskDescription = `${researchInfo?.name}: ${researchQuery}`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([`Starting ${researchInfo?.name}: ${researchQuery}`]);
    setResearchResults({});
    
    try {
      await agentService.startTask('researcher', JSON.stringify({
        type: researchType,
        query: researchQuery,
        depth: researchDepth,
        sourcesLimit: sourcesLimit
      }));
    } catch (error) {
      console.error('Error starting research task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting task: ${error}`]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('researcher');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('researcher');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('researcher');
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
    setResearchQuery('');
    setResearchResults({});
    setAgentProgress(0);
  };

  // Export research results
  const handleExportResults = () => {
    try {
      const dataStr = JSON.stringify(researchResults, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `research-${researchType}-${new Date().toISOString()}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error('Error exporting results:', error);
      setAgentOutput(prev => [...prev, `Error exporting results: ${error}`]);
    }
  };

  // Render research results based on type
  const renderResearchResults = () => {
    if (!Object.keys(researchResults).length) return null;
    
    return createElement('div', { className: 'research-results' },
      createElement('h3', {}, 'Research Results'),
      
      // Result summary
      createElement('div', { className: 'result-summary' },
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Sources Found:'),
          createElement('span', { className: 'result-value' }, researchResults.sourcesCount || '0')
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Quality Score:'),
          createElement('span', { className: 'result-value' }, `${researchResults.qualityScore || 0}/10`)
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Date:'),
          createElement('span', { className: 'result-value' }, researchResults.date || new Date().toLocaleDateString())
        )
      ),
      
      // Key findings
      researchResults.keyFindings && createElement('div', { className: 'key-findings' },
        createElement('h4', {}, 'Key Findings:'),
        createElement('ul', { className: 'findings-list' },
          ...researchResults.keyFindings.map((finding: string, idx: number) =>
            createElement('li', { key: idx, className: 'finding-item' }, finding)
          )
        )
      ),
      
      // Sources list
      researchResults.sources && createElement('div', { className: 'sources-list' },
        createElement('h4', {}, 'Sources:'),
        createElement('ul', { className: 'sources' },
          ...researchResults.sources.map((source: any, idx: number) =>
            createElement('li', { key: idx, className: 'source-item' },
              createElement('div', { className: 'source-url' },
                createElement('a', { href: source.url, target: '_blank', rel: 'noopener' }, source.title || source.url)
              ),
              source.relevance && createElement('div', { className: 'source-relevance' },
                `Relevance: ${source.relevance}/10`
              )
            )
          )
        )
      ),
      
      // Export button
      createElement('button', {
        className: 'export-button',
        onClick: handleExportResults
      }, 'Export Research Results')
    );
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Researcher Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Conducts web research, analyzes information, and generates comprehensive reports.'
    ),
    
    // Research type selection
    createElement('div', { className: 'task-tabs' },
      ...researchTypes.map(type => 
        createElement('div', {
          key: type.id,
          className: `task-tab ${researchType === type.id ? 'task-tab-active' : ''}`,
          onClick: () => {
            if (agentStatus === 'idle') {
              setResearchType(type.id);
              setAgentOutput([]);
            }
          }
        }, type.name)
      )
    ),
    
    // Research type description
    createElement('div', { className: 'task-description' },
      researchTypes.find(t => t.id === researchType)?.description
    ),
    
    // Saved queries dropdown
    agentStatus === 'idle' && savedQueries.length > 0 && createElement('div', { className: 'saved-queries' },
      createElement('label', { htmlFor: 'saved-queries' }, 'Saved Queries:'),
      createElement('div', { className: 'saved-queries-list' },
        ...savedQueries.map((query, idx) =>
          createElement('div', {
            key: idx,
            className: 'saved-query-item',
            onClick: () => handleLoadQuery(query)
          }, query)
        )
      )
    ),
    
    // Research query input
    agentStatus === 'idle' && createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'researcher-query-input' }, 'Research Query:'),
      createElement('textarea', {
        id: 'researcher-query-input',
        className: 'task-input',
        placeholder: `Enter your research query...`,
        value: researchQuery,
        onChange: (e: any) => setResearchQuery(e.target.value),
      })
    ),
    
    // Research parameters
    agentStatus === 'idle' && createElement('div', { className: 'research-parameters' },
      createElement('div', { className: 'parameter-group' },
        createElement('label', { htmlFor: 'research-depth' }, `Research Depth: ${researchDepth}`),
        createElement('input', {
          id: 'research-depth',
          type: 'range',
          min: 1,
          max: 5,
          value: researchDepth,
          onChange: (e: any) => setResearchDepth(parseInt(e.target.value)),
          className: 'parameter-slider'
        })
      ),
      createElement('div', { className: 'parameter-group' },
        createElement('label', { htmlFor: 'sources-limit' }, `Sources Limit: ${sourcesLimit}`),
        createElement('input', {
          id: 'sources-limit',
          type: 'range',
          min: 3,
          max: 20,
          value: sourcesLimit,
          onChange: (e: any) => setSourcesLimit(parseInt(e.target.value)),
          className: 'parameter-slider'
        })
      ),
      createElement('div', { className: 'task-controls' },
        createElement('button', {
          className: 'task-button start',
          onClick: handleStartTask,
          disabled: !researchQuery.trim()
        }, 'Start Research')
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
        }, 'New Research')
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
    
    // Research results
    agentStatus === 'completed' && renderResearchResults(),
    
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

export default ResearcherAgent;