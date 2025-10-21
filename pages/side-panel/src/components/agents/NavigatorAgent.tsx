import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Navigator Agent - Explores and maps websites
const NavigatorAgent = () => {
  // State for Navigator agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [startUrl, setStartUrl] = useState('');
  const [navigationType, setNavigationType] = useState<string>('explore');
  const [maxDepth, setMaxDepth] = useState<number>(3);
  const [maxPages, setMaxPages] = useState<number>(20);
  const [navigationResults, setNavigationResults] = useState<Record<string, any>>({});
  const [followPattern, setFollowPattern] = useState<string>('');
  const [navigationMap, setNavigationMap] = useState<any[]>([]);
  
  // Navigation types
  const navigationTypes = [
    { id: 'explore', name: 'Site Explorer', description: 'Map and explore website structure' },
    { id: 'content', name: 'Content Discovery', description: 'Find specific content types across site' },
    { id: 'checkout', name: 'Checkout Process', description: 'Navigate through e-commerce checkout flow' },
    { id: 'login', name: 'Login Process', description: 'Test login flows and form submissions' }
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
    
    // Listen for navigation results
    const resultListener = agentService.on('NAVIGATION_RESULTS', (data) => {
      if (data.results) {
        setNavigationResults(data.results);
        
        // Create site map from results
        if (data.results.pages) {
          createSiteMap(data.results.pages);
        }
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

  // Create site map visualization from pages data
  const createSiteMap = (pages: any[]) => {
    if (!pages || !pages.length) {
      setNavigationMap([]);
      return;
    }
    
    // Sort pages by depth then by URL
    const sortedPages = [...pages].sort((a, b) => {
      if (a.depth !== b.depth) return a.depth - b.depth;
      return a.url.localeCompare(b.url);
    });
    
    // Create map structure
    const mapData = sortedPages.map(page => ({
      url: page.url,
      title: page.title || getPageNameFromUrl(page.url),
      depth: page.depth,
      status: page.status || 200,
      contentType: page.contentType || 'text/html',
      links: page.links || [],
      parent: page.parent || null
    }));
    
    setNavigationMap(mapData);
  };
  
  // Extract page name from URL for display
  const getPageNameFromUrl = (url: string): string => {
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      if (pathParts.length === 0) return urlObj.hostname;
      
      const lastPart = pathParts[pathParts.length - 1];
      if (lastPart.includes('.')) {
        // Remove file extension
        return lastPart.split('.')[0];
      }
      return lastPart || urlObj.hostname;
    } catch (e) {
      return url;
    }
  };
  
  // Start navigation task
  const handleStartTask = async () => {
    if (!startUrl) {
      setAgentOutput([`Please enter a valid URL to start navigation`]);
      return;
    }
    
    try {
      // Validate URL
      new URL(startUrl);
    } catch (e) {
      setAgentOutput([`Error: Invalid URL format. Please include http:// or https://`]);
      return;
    }
    
    const navigationInfo = navigationTypes.find(t => t.id === navigationType);
    const taskDescription = `${navigationInfo?.name}: ${startUrl}`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([
      `Starting ${navigationInfo?.name} on ${startUrl}`, 
      `Depth: ${maxDepth} pages, Max: ${maxPages} pages`
    ]);
    setNavigationResults({});
    setNavigationMap([]);
    
    try {
      const taskConfig = {
        type: navigationType,
        startUrl: startUrl,
        maxDepth: maxDepth,
        maxPages: maxPages,
        followPattern: followPattern.trim() || undefined,
        customInstructions: taskInput
      };
      
      setAgentOutput(prev => [...prev, `Sending task configuration to background script...`]);
      
      const success = await agentService.startTask('navigator', JSON.stringify(taskConfig));
      
      if (success) {
        setAgentOutput(prev => [...prev, `Task started successfully! Waiting for updates...`]);
        
        // Show immediate feedback while waiting for backend
        const simProgressInterval = setInterval(() => {
          setAgentProgress(prev => {
            const newProgress = prev + 5;
            if (newProgress >= 20) {
              clearInterval(simProgressInterval);
            }
            return newProgress < 20 ? newProgress : prev;
          });
        }, 300);
      } else {
        throw new Error("Failed to start task - background script did not respond");
      }
    } catch (error) {
      console.error('Error starting navigation task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting task: ${error}`]);
      
      // Add helpful troubleshooting info
      setAgentOutput(prev => [...prev, 
        `Troubleshooting tips:`,
        `- Check extension permissions`,
        `- Try reloading the page`,
        `- Check console for errors (F12)`
      ]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('navigator');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('navigator');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('navigator');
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
    setNavigationResults({});
    setNavigationMap([]);
    setAgentProgress(0);
  };

  // Export navigation results
  const handleExportResults = () => {
    try {
      const dataStr = JSON.stringify(navigationResults, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `site-map-${new Date().toISOString()}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error('Error exporting results:', error);
      setAgentOutput(prev => [...prev, `Error exporting results: ${error}`]);
    }
  };

  // Render site map visualization
  const renderSiteMap = () => {
    if (!navigationMap.length) return null;
    
    // Group pages by depth
    const pagesByDepth: Record<number, any[]> = {};
    navigationMap.forEach(page => {
      if (!pagesByDepth[page.depth]) {
        pagesByDepth[page.depth] = [];
      }
      pagesByDepth[page.depth].push(page);
    });
    
    const depths = Object.keys(pagesByDepth).map(Number).sort((a, b) => a - b);
    
    return createElement('div', { className: 'site-map' },
      createElement('h4', {}, 'Site Map'),
      createElement('div', { className: 'site-map-container' },
        ...depths.map(depth => 
          createElement('div', { key: depth, className: 'site-map-level' },
            createElement('div', { className: 'level-label' }, `Level ${depth}`),
            createElement('div', { className: 'level-pages' },
              ...pagesByDepth[depth].map((page, idx) =>
                createElement('div', { 
                  key: idx, 
                  className: 'site-page',
                  title: page.url
                },
                  createElement('div', { className: `page-status status-${Math.floor(page.status / 100)}00` }),
                  createElement('div', { className: 'page-title' }, page.title)
                )
              )
            )
          )
        )
      ),
      
      // Export button
      createElement('button', {
        className: 'export-button',
        onClick: handleExportResults
      }, 'Export Site Map')
    );
  };

  // Render navigation results
  const renderNavigationResults = () => {
    if (!Object.keys(navigationResults).length) return null;
    
    return createElement('div', { className: 'navigation-results' },
      createElement('h3', {}, 'Navigation Results'),
      
      // Result summary
      createElement('div', { className: 'result-summary' },
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Pages Visited:'),
          createElement('span', { className: 'result-value' }, navigationResults.pagesVisited || '0')
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Max Depth:'),
          createElement('span', { className: 'result-value' }, navigationResults.maxDepthReached || '0')
        ),
        createElement('div', { className: 'result-stat' },
          createElement('span', { className: 'result-label' }, 'Forms Found:'),
          createElement('span', { className: 'result-value' }, navigationResults.formsFound || '0')
        )
      ),
      
      // Render site map
      renderSiteMap(),
      
      // Issues found
      navigationResults.issues && navigationResults.issues.length > 0 && 
        createElement('div', { className: 'navigation-issues' },
          createElement('h4', {}, 'Issues Found:'),
          createElement('ul', { className: 'issues-list' },
            ...navigationResults.issues.map((issue: any, idx: number) =>
              createElement('li', { key: idx, className: `issue-item ${issue.severity}` },
                createElement('div', { className: 'issue-title' },
                  `[${issue.severity}] ${issue.title}`
                ),
                createElement('div', { className: 'issue-url' }, issue.url),
                createElement('div', { className: 'issue-description' }, issue.description)
              )
            )
          )
        )
    );
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Navigator Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Maps website structure, discovers content, and tests navigation flows.'
    ),
    
    // Navigation type selection
    createElement('div', { className: 'task-tabs' },
      ...navigationTypes.map(type => 
        createElement('div', {
          key: type.id,
          className: `task-tab ${navigationType === type.id ? 'task-tab-active' : ''}`,
          onClick: () => {
            if (agentStatus === 'idle') {
              setNavigationType(type.id);
              setAgentOutput([]);
            }
          }
        }, type.name)
      )
    ),
    
    // Navigation type description
    createElement('div', { className: 'task-description' },
      navigationTypes.find(t => t.id === navigationType)?.description
    ),
    
    // URL input
    agentStatus === 'idle' && createElement('div', { className: 'url-input-section' },
      createElement('label', { htmlFor: 'start-url-input' }, 'Starting URL:'),
      createElement('input', {
        id: 'start-url-input',
        type: 'text',
        className: 'url-input',
        placeholder: 'https://example.com',
        value: startUrl,
        onChange: (e: any) => setStartUrl(e.target.value),
      })
    ),
    
    // Navigation parameters
    agentStatus === 'idle' && createElement('div', { className: 'navigation-parameters' },
      createElement('div', { className: 'parameter-group' },
        createElement('label', { htmlFor: 'max-depth' }, `Max Depth: ${maxDepth}`),
        createElement('input', {
          id: 'max-depth',
          type: 'range',
          min: 1,
          max: 10,
          value: maxDepth,
          onChange: (e: any) => setMaxDepth(parseInt(e.target.value)),
          className: 'parameter-slider'
        })
      ),
      createElement('div', { className: 'parameter-group' },
        createElement('label', { htmlFor: 'max-pages' }, `Max Pages: ${maxPages}`),
        createElement('input', {
          id: 'max-pages',
          type: 'range',
          min: 5,
          max: 100,
          value: maxPages,
          onChange: (e: any) => setMaxPages(parseInt(e.target.value)),
          className: 'parameter-slider'
        })
      ),
      createElement('div', { className: 'parameter-group' },
        createElement('label', { htmlFor: 'follow-pattern' }, 'URL Pattern Filter (optional):'),
        createElement('input', {
          id: 'follow-pattern',
          type: 'text',
          className: 'parameter-input',
          placeholder: 'e.g., product|category',
          value: followPattern,
          onChange: (e: any) => setFollowPattern(e.target.value),
        })
      )
    ),
    
    // Custom instructions input
    agentStatus === 'idle' && createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'navigator-task-input' }, 'Custom Instructions (Optional):'),
      createElement('textarea', {
        id: 'navigator-task-input',
        className: 'task-input',
        placeholder: `Any specific navigation instructions...`,
        value: taskInput,
        onChange: (e: any) => setTaskInput(e.target.value),
      }),
      createElement('div', { className: 'task-controls' },
        createElement('button', {
          className: 'task-button start',
          onClick: handleStartTask,
          disabled: !startUrl.trim()
        }, 'Start Navigation')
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
        }, 'New Navigation')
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
    
    // Navigation results
    agentStatus === 'completed' && renderNavigationResults(),
    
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

export default NavigatorAgent;