import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Specialized agent for LinkedIn related tasks
const LinkedInAgent = () => {
  // State for LinkedIn agent
  const [taskInput, setTaskInput] = useState('');
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [selectedTask, setSelectedTask] = useState<string>('post');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  
  // LinkedIn agent tasks
  const linkedInTasks = [
    { id: 'post', name: 'Create Post', description: 'Write and schedule LinkedIn posts' },
    { id: 'message', name: 'Send Messages', description: 'Send messages to LinkedIn connections' },
    { id: 'connect', name: 'Connect', description: 'Send connection requests (max 80/week)' },
    { id: 'analyze', name: 'Analyze Network', description: 'Analyze LinkedIn connections and group them' }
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
    });
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      completionListener();
    };
  }, []);

  // Start LinkedIn task
  const handleStartTask = async () => {
    if (!taskInput.trim()) return;
    
    const taskDescription = `LinkedIn ${linkedInTasks.find(t => t.id === selectedTask)?.name}: ${taskInput}`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([`Starting LinkedIn ${selectedTask} task: ${taskInput}`]);
    
    try {
      await agentService.startTask('linkedin', JSON.stringify({
        taskType: selectedTask,
        taskInput
      }));
    } catch (error) {
      console.error('Error starting task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting task: ${error}`]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('linkedin');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('linkedin');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('linkedin');
      setAgentStatus('idle');
      setAgentOutput(prev => [...prev, `Task stopped`]);
      setAgentProgress(0);
    } catch (error) {
      console.error('Error stopping task:', error);
    }
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'LinkedIn Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Control your LinkedIn activities with automated posting, messaging, and network analysis.'
    ),
    
    // Task selection tabs
    createElement('div', { className: 'task-tabs' },
      ...linkedInTasks.map(task => 
        createElement('div', {
          key: task.id,
          className: `task-tab ${selectedTask === task.id ? 'task-tab-active' : ''}`,
          onClick: () => setSelectedTask(task.id)
        }, task.name)
      )
    ),
    
    // Task specific instructions
    createElement('div', { className: 'task-instructions' },
      selectedTask === 'post' && createElement('p', {}, 'Write a LinkedIn post on a professional topic. The agent will create content and wait for your approval before posting.'),
      selectedTask === 'message' && createElement('p', {}, 'Specify connections to message and the message content. The agent will send messages to your LinkedIn connections.'),
      selectedTask === 'connect' && createElement('p', {}, 'Specify people to connect with. The agent will send up to 80 connection requests per week.'),
      selectedTask === 'analyze' && createElement('p', {}, 'The agent will analyze your LinkedIn network and group connections by industry, company, etc.')
    ),
    
    // Task input
    createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'linkedin-task-input' }, 'Task Instructions:'),
      createElement('textarea', {
        id: 'linkedin-task-input',
        className: 'task-input',
        placeholder: `Enter details for ${linkedInTasks.find(t => t.id === selectedTask)?.name}...`,
        value: taskInput,
        onChange: (e: any) => setTaskInput(e.target.value),
        disabled: agentStatus !== 'idle'
      }),
      createElement('div', { className: 'task-controls' },
        agentStatus === 'idle' ?
          createElement('button', {
            className: 'task-button start',
            onClick: handleStartTask,
            disabled: !taskInput.trim()
          }, 'Start Task')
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
          createElement('button', {
            className: 'task-button reset',
            onClick: handleStopTask
          }, 'New Task')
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

export default LinkedInAgent;