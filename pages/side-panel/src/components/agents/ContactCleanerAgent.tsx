import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Specialized agent for cleaning contact lists
const ContactCleanerAgent = () => {
  // State for Contact Cleaner agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [contactData, setContactData] = useState<any[]>([]);
  const [cleanedData, setCleanedData] = useState<any[]>([]);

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
    
    // Listen for agent completion with cleaned data
    const completionListener = agentService.on('AGENT_TASK_COMPLETE', (data) => {
      setAgentStatus('completed');
      setAgentProgress(100);
      setAgentOutput(prev => [...prev, `Contact cleaning complete: ${data.result || 'Success'}`]);
      
      if (data.cleanedData) {
        setCleanedData(data.cleanedData);
      }
    });
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      completionListener();
    };
  }, []);

  // Handle file upload
  const handleFileUpload = (e: any) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploadedFile(file);
    setAgentOutput([`File selected: ${file.name} (${Math.round(file.size / 1024)} KB)`]);
    
    // Read the file content (for CSV or similar)
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        // Parse CSV or other format based on file type
        const content = event.target?.result as string;
        const lines = content.split('\\n');
        const headers = lines[0].split(',');
        
        const parsedData = [];
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          
          const values = lines[i].split(',');
          const entry: Record<string, string> = {};
          
          for (let j = 0; j < headers.length; j++) {
            entry[headers[j].trim()] = values[j]?.trim() || '';
          }
          
          parsedData.push(entry);
        }
        
        setContactData(parsedData);
        setAgentOutput(prev => [...prev, `Parsed ${parsedData.length} contacts from file`]);
      } catch (error) {
        console.error('Error parsing file:', error);
        setAgentOutput(prev => [...prev, `Error parsing file: ${error}`]);
      }
    };
    
    reader.readAsText(file);
  };
  
  // Start contact cleaning task
  const handleStartCleaning = async () => {
    if (!uploadedFile || !contactData.length) return;
    
    setCurrentTask(`Cleaning contact list: ${uploadedFile.name}`);
    setAgentStatus('running');
    setAgentOutput(prev => [...prev, `Starting contact cleaning for ${contactData.length} entries`]);
    
    try {
      await agentService.startTask('contactCleaner', JSON.stringify({
        contactData,
        fileName: uploadedFile.name
      }));
    } catch (error) {
      console.error('Error starting task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting cleaning task: ${error}`]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('contactCleaner');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Cleaning paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('contactCleaner');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Cleaning resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('contactCleaner');
      setAgentStatus('idle');
      setAgentOutput(prev => [...prev, `Cleaning stopped`]);
      setAgentProgress(0);
    } catch (error) {
      console.error('Error stopping task:', error);
    }
  };
  
  // Download cleaned data as CSV
  const handleDownloadCleaned = () => {
    if (!cleanedData.length) return;
    
    const headers = Object.keys(cleanedData[0]);
    const csvRows = [];
    
    // Add headers
    csvRows.push(headers.join(','));
    
    // Add data rows
    for (const row of cleanedData) {
      const values = headers.map(header => {
        const value = row[header];
        // Handle values with commas by wrapping in quotes
        return `"${value}"`;
      });
      csvRows.push(values.join(','));
    }
    
    // Create CSV string
    const csvString = csvRows.join('\\n');
    
    // Create download link
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.setAttribute('href', url);
    link.setAttribute('download', `cleaned_${uploadedFile?.name || 'contacts.csv'}`);
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setAgentOutput(prev => [...prev, `Downloaded cleaned contact data`]);
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Contact Cleaner Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Upload contact lists for cleaning, deduplication, and profile enrichment.'
    ),
    
    // File upload section
    createElement('div', { className: 'file-upload-container' },
      createElement('label', { htmlFor: 'contact-file-upload', className: 'file-upload-label' },
        'Upload Contact List (CSV):',
        createElement('input', {
          id: 'contact-file-upload',
          type: 'file',
          accept: '.csv,.xlsx,.xls',
          onChange: handleFileUpload,
          disabled: agentStatus !== 'idle',
          style: { display: 'none' }
        }),
        createElement('div', { className: 'file-upload-button' },
          uploadedFile ? uploadedFile.name : 'Choose File'
        )
      ),
      uploadedFile && createElement('div', { className: 'file-info' },
        `${contactData.length} contacts loaded`
      )
    ),
    
    // Action buttons
    createElement('div', { className: 'task-controls' },
      agentStatus === 'idle' ?
        createElement('button', {
          className: 'task-button start',
          onClick: handleStartCleaning,
          disabled: !uploadedFile
        }, 'Start Cleaning')
      : agentStatus === 'running' ?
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
        createElement('div', { className: 'task-control-group' },
          createElement('button', {
            className: 'task-button reset',
            onClick: handleStopTask
          }, 'New Upload'),
          cleanedData.length > 0 && createElement('button', {
            className: 'task-button download',
            onClick: handleDownloadCleaned
          }, 'Download Cleaned Data')
        )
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
    
    // Results preview (when completed)
    agentStatus === 'completed' && cleanedData.length > 0 && createElement('div', { className: 'cleaned-data-preview' },
      createElement('h3', {}, 'Cleaned Data Preview:'),
      createElement('div', { className: 'data-table-container' },
        createElement('table', { className: 'data-table' },
          // Table header
          createElement('thead', {},
            createElement('tr', {},
              ...Object.keys(cleanedData[0]).slice(0, 5).map(header => 
                createElement('th', { key: header }, header)
              ),
              Object.keys(cleanedData[0]).length > 5 && createElement('th', {}, '...')
            )
          ),
          // Table body
          createElement('tbody', {},
            ...cleanedData.slice(0, 5).map((row, idx) => 
              createElement('tr', { key: idx },
                ...Object.values(row).slice(0, 5).map((value, colIdx) => 
                  createElement('td', { key: colIdx }, value as string)
                ),
                Object.values(row).length > 5 && createElement('td', {}, '...')
              )
            ),
            cleanedData.length > 5 && createElement('tr', {},
              createElement('td', { colSpan: Math.min(Object.keys(cleanedData[0]).length, 6), className: 'more-data-row' }, 
                `... ${cleanedData.length - 5} more rows`
              )
            )
          )
        )
      )
    ),
    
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

export default ContactCleanerAgent;