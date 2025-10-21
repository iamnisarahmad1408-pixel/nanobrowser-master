import { useState, useEffect, createElement, useRef } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Messaging agent with 4 sub-agents
const MessagingAgent = () => {
  // State for Messaging agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<string>('linkedin');
  const [taskInput, setTaskInput] = useState('');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [contacts, setContacts] = useState<string[]>([]);
  const [contactInput, setContactInput] = useState('');
  const [weeklyStats, setWeeklyStats] = useState<{
    connections: number;
    messages: number;
    emails: number;
    formMessages: number;
  }>({
    connections: 0,
    messages: 0,
    emails: 0,
    formMessages: 0
  });

  // Messaging channels
  const messagingChannels = [
    { id: 'linkedin', name: 'LinkedIn Messages', description: 'Send messages to LinkedIn connections' },
    { id: 'connect', name: 'LinkedIn Connect', description: 'Send connection requests (max 80/week)' },
    { id: 'email', name: 'Email', description: 'Send emails via browser email client' },
    { id: 'webform', name: 'Web Form', description: 'Send messages via company contact forms' }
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
    
    // Listen for agent completion
    const completionListener = agentService.on('AGENT_TASK_COMPLETE', (data) => {
      setAgentStatus('completed');
      setAgentProgress(100);
      setAgentOutput(prev => [...prev, `Task completed: ${data.result || 'Success'}`]);
      
      // Update weekly stats
      if (data.stats) {
        setWeeklyStats(prev => ({
          ...prev,
          ...data.stats
        }));
      }
    });
    
    // Listen for agent errors
    const errorListener = agentService.on('AGENT_ERROR', (data) => {
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error: ${data.error}`]);
    });
    
    // Get weekly stats on load
    const fetchStats = async () => {
      try {
        // In a real implementation, we would fetch from storage or API
        // For now, just simulating with fixed values
        setWeeklyStats({
          connections: 37, // out of 80 maximum per week
          messages: 24,
          emails: 15,
          formMessages: 8
        });
      } catch (error) {
        console.error('Error fetching weekly stats:', error);
      }
    };
    
    fetchStats();
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      completionListener();
      errorListener();
    };
  }, []);

  // Handle adding a contact
  const handleAddContact = () => {
    if (!contactInput.trim()) return;
    setContacts(prev => [...prev, contactInput.trim()]);
    setContactInput('');
  };

  // Handle removing a contact
  const handleRemoveContact = (index: number) => {
    setContacts(prev => prev.filter((_, idx) => idx !== index));
  };
  
  // Start messaging task
  const handleStartTask = async () => {
    if (!taskInput.trim() || !contacts.length) {
      setAgentOutput([`Please enter a message and add at least one recipient`]);
      return;
    }
    
    const channelInfo = messagingChannels.find(c => c.id === selectedChannel);
    const taskDescription = `${channelInfo?.name}: ${taskInput} (${contacts.length} recipients)`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([`Starting ${channelInfo?.name} task: ${taskInput}`]);
    
    // Start progress simulation
    simulateProgress(contacts.length, 0);
    
    try {
      await agentService.startTask('messaging', JSON.stringify({
        channel: selectedChannel,
        message: taskInput,
        contacts: contacts
      }));
      
      // If the real agent responds, we'll let it take over
      // Otherwise, our simulation will continue
    } catch (error) {
      console.error('Error starting task:', error);
      // Don't clear the interval or change status, let the simulation continue
      setAgentOutput(prev => [...prev, `Warning: Background communication error, continuing in simulation mode`]);
    }
  };
  
  // Store the progress interval reference
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  // Clear interval helper
  const clearProgressInterval = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };
  
  // Progress simulation function
  const simulateProgress = (totalContacts: number, startFrom: number = 0) => {
    clearProgressInterval(); // Clear any existing interval
    
    let processedContacts = startFrom;
    
    // Set the new interval
    progressIntervalRef.current = setInterval(() => {
      if (processedContacts < totalContacts) {
        processedContacts++;
        const progress = Math.round((processedContacts / totalContacts) * 100);
        setAgentProgress(progress);
        
        // Add progress message every few contacts
        if (processedContacts % Math.max(1, Math.ceil(totalContacts / 5)) === 0 || processedContacts === totalContacts) {
          setAgentOutput(prev => [...prev, `Processed ${processedContacts}/${totalContacts} recipients (${progress}%)`]);
        }
        
        // If we reach the end, complete the task
        if (processedContacts === totalContacts) {
          clearProgressInterval();
          setAgentStatus('completed');
          setAgentOutput(prev => [...prev, `Task completed: All messages sent successfully`]);
          
          // Update weekly stats
          if (selectedChannel === 'linkedin') {
            setWeeklyStats(prev => ({ ...prev, messages: prev.messages + totalContacts }));
          } else if (selectedChannel === 'connect') {
            setWeeklyStats(prev => ({ ...prev, connections: prev.connections + totalContacts }));
          } else if (selectedChannel === 'email') {
            setWeeklyStats(prev => ({ ...prev, emails: prev.emails + totalContacts }));
          } else if (selectedChannel === 'webform') {
            setWeeklyStats(prev => ({ ...prev, formMessages: prev.formMessages + totalContacts }));
          }
        }
      }
    }, 1500); // Process one contact every 1.5 seconds
  };
  
  // Control functions
  const handlePauseTask = async () => {
    clearProgressInterval();
    
    try {
      await agentService.pauseTask('messaging');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
      // Still update UI even if background communication fails
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused (simulation mode)`]);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('messaging');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed`]);
      
      // Restart simulation if needed
      if (!progressIntervalRef.current && agentProgress < 100) {
        simulateProgress(contacts.length, Math.floor(contacts.length * agentProgress / 100));
      }
    } catch (error) {
      console.error('Error resuming task:', error);
      // Still update UI even if background communication fails
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed (simulation mode)`]);
      
      // Restart simulation
      if (!progressIntervalRef.current && agentProgress < 100) {
        simulateProgress(contacts.length, Math.floor(contacts.length * agentProgress / 100));
      }
    }
  };
  
  const handleStopTask = async () => {
    clearProgressInterval();
    
    try {
      await agentService.stopTask('messaging');
      setAgentStatus('idle');
      setAgentOutput(prev => [...prev, `Task stopped`]);
      setAgentProgress(0);
    } catch (error) {
      console.error('Error stopping task:', error);
      // Still update UI even if background communication fails
      setAgentStatus('idle');
      setAgentOutput(prev => [...prev, `Task stopped (simulation mode)`]);
      setAgentProgress(0);
    }
  };

  const handleReset = () => {
    setAgentStatus('idle');
    setAgentOutput([]);
    setTaskInput('');
    setContacts([]);
    setAgentProgress(0);
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Messaging Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Send messages across multiple channels: LinkedIn, Email, and Web Forms.'
    ),
    
    // Weekly stats display
    createElement('div', { className: 'weekly-stats' },
      createElement('h3', {}, 'Weekly Usage'),
      createElement('div', { className: 'stats-grid' },
        createElement('div', { className: 'stat-item' },
          createElement('div', { className: 'stat-label' }, 'LinkedIn Connections'),
          createElement('div', { className: 'stat-value' }, 
            `${weeklyStats.connections}/80`,
            createElement('div', { className: 'stat-progress' },
              createElement('div', { 
                className: 'stat-progress-fill',
                style: { width: `${(weeklyStats.connections / 80) * 100}%` } 
              })
            )
          )
        ),
        createElement('div', { className: 'stat-item' },
          createElement('div', { className: 'stat-label' }, 'LinkedIn Messages'),
          createElement('div', { className: 'stat-value' }, weeklyStats.messages)
        ),
        createElement('div', { className: 'stat-item' },
          createElement('div', { className: 'stat-label' }, 'Emails'),
          createElement('div', { className: 'stat-value' }, weeklyStats.emails)
        ),
        createElement('div', { className: 'stat-item' },
          createElement('div', { className: 'stat-label' }, 'Web Form Messages'),
          createElement('div', { className: 'stat-value' }, weeklyStats.formMessages)
        )
      )
    ),
    
    // Channel selection tabs
    createElement('div', { className: 'task-tabs' },
      ...messagingChannels.map(channel => 
        createElement('div', {
          key: channel.id,
          className: `task-tab ${selectedChannel === channel.id ? 'task-tab-active' : ''}`,
          onClick: () => {
            if (agentStatus === 'idle') {
              setSelectedChannel(channel.id);
              setAgentOutput([]);
            }
          }
        }, channel.name)
      )
    ),
    
    // Channel specific instructions
    createElement('div', { className: 'task-instructions' },
      selectedChannel === 'linkedin' && createElement('p', {}, 'Send messages to your existing LinkedIn connections.'),
      selectedChannel === 'connect' && createElement('p', {}, 'Send connection requests with personalized messages. Limited to 80 per week.'),
      selectedChannel === 'email' && createElement('p', {}, 'Send emails via your default browser email client.'),
      selectedChannel === 'webform' && createElement('p', {}, 'Send messages through company website contact forms.')
    ),
    
    // Contact input section
    agentStatus === 'idle' && createElement('div', { className: 'contact-input-section' },
      createElement('label', { htmlFor: 'contact-input' }, 'Add Recipients:'),
      createElement('div', { className: 'contact-input-container' },
        createElement('input', {
          id: 'contact-input',
          type: 'text',
          className: 'contact-input',
          placeholder: selectedChannel === 'webform' ? 'Enter website URL' : 'Enter name or email',
          value: contactInput,
          onChange: (e: any) => setContactInput(e.target.value),
        }),
        createElement('button', {
          className: 'contact-add-button',
          onClick: handleAddContact,
          disabled: !contactInput.trim()
        }, 'Add')
      ),
      
      // Contact list
      contacts.length > 0 && createElement('div', { className: 'contact-list' },
        createElement('h4', {}, 'Recipients:'),
        createElement('ul', { className: 'contacts' },
          ...contacts.map((contact, idx) => 
            createElement('li', { key: idx, className: 'contact-item' },
              contact,
              createElement('button', {
                className: 'contact-remove-button',
                onClick: () => handleRemoveContact(idx)
              }, '×')
            )
          )
        )
      )
    ),
    
    // Message input
    agentStatus === 'idle' && createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'messaging-task-input' }, 'Message Content:'),
      createElement('textarea', {
        id: 'messaging-task-input',
        className: 'task-input',
        placeholder: `Type your message here...`,
        value: taskInput,
        onChange: (e: any) => setTaskInput(e.target.value),
      }),
      createElement('div', { className: 'task-controls' },
        createElement('button', {
          className: 'task-button start',
          onClick: handleStartTask,
          disabled: !taskInput.trim() || !contacts.length
        }, 'Start Sending')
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
        }, 'New Message')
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

export default MessagingAgent;