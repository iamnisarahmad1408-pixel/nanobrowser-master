import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Automator Agent - Automates repetitive browser tasks
const AutomatorAgent = () => {
  // State for Automator agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [automationType, setAutomationType] = useState<string>('form');
  const [steps, setSteps] = useState<any[]>([]);
  const [currentStepEditor, setCurrentStepEditor] = useState<number | null>(null);
  const [savedAutomations, setSavedAutomations] = useState<any[]>([]);
  const [stepConfig, setStepConfig] = useState({
    selector: '',
    action: 'click',
    value: '',
    delay: 500
  });
  const [recordingMode, setRecordingMode] = useState(false);
  
  // Automation types
  const automationTypes = [
    { id: 'form', name: 'Form Filling', description: 'Automatically fill out web forms' },
    { id: 'navigation', name: 'Navigation', description: 'Navigate through websites and perform actions' },
    { id: 'data', name: 'Data Entry', description: 'Enter data into multiple websites' },
    { id: 'scrape', name: 'Batch Actions', description: 'Perform batch actions across multiple pages' }
  ];

  // Available actions
  const actionTypes = [
    { id: 'click', name: 'Click' },
    { id: 'type', name: 'Type Text' },
    { id: 'select', name: 'Select Option' },
    { id: 'wait', name: 'Wait Time' },
    { id: 'scroll', name: 'Scroll' },
    { id: 'extract', name: 'Extract Data' }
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
    
    // Listen for recording steps
    const recordingListener = agentService.on('RECORDING_STEP', (data) => {
      if (recordingMode && data.step) {
        setSteps(prev => [...prev, data.step]);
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
    
    // Load saved automations
    const loadSavedAutomations = () => {
      // In a real implementation, we would fetch from storage
      // For now, just simulating with example automations
      setSavedAutomations([
        {
          id: 'login-form',
          name: 'Login Form',
          type: 'form',
          steps: [
            { action: 'type', selector: 'input[type="email"]', value: '{{email}}' },
            { action: 'type', selector: 'input[type="password"]', value: '{{password}}' },
            { action: 'click', selector: 'button[type="submit"]' },
            { action: 'wait', delay: 2000 }
          ]
        },
        {
          id: 'data-extraction',
          name: 'Extract Product Info',
          type: 'scrape',
          steps: [
            { action: 'extract', selector: '.product-title', name: 'title' },
            { action: 'extract', selector: '.product-price', name: 'price' },
            { action: 'extract', selector: '.product-description', name: 'description' },
            { action: 'click', selector: '.next-page' },
            { action: 'wait', delay: 1500 }
          ]
        }
      ]);
    };
    
    loadSavedAutomations();
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      recordingListener();
      completionListener();
      errorListener();
    };
  }, [recordingMode]);

  // Load a saved automation
  const handleLoadAutomation = (automation: any) => {
    if (agentStatus === 'idle') {
      setAutomationType(automation.type);
      setSteps(automation.steps);
      setTaskInput(automation.name);
      setAgentOutput([`Loaded "${automation.name}" automation with ${automation.steps.length} steps`]);
    }
  };
  
  // Add a new step
  const handleAddStep = () => {
    setSteps(prev => [
      ...prev, 
      {
        action: stepConfig.action,
        selector: stepConfig.selector,
        value: stepConfig.value,
        delay: parseInt(String(stepConfig.delay))
      }
    ]);
    
    // Reset step config to defaults
    setStepConfig({
      selector: '',
      action: 'click',
      value: '',
      delay: 500
    });
  };
  
  // Edit a step
  const handleEditStep = (index: number) => {
    setCurrentStepEditor(index);
    const step = steps[index];
    setStepConfig({
      selector: step.selector || '',
      action: step.action || 'click',
      value: step.value || '',
      delay: step.delay || 500
    });
  };
  
  // Save edited step
  const handleSaveEditedStep = () => {
    if (currentStepEditor === null) return;
    
    setSteps(prev => {
      const newSteps = [...prev];
      newSteps[currentStepEditor] = {
        action: stepConfig.action,
        selector: stepConfig.selector,
        value: stepConfig.value,
        delay: parseInt(String(stepConfig.delay))
      };
      return newSteps;
    });
    
    // Reset step editor
    setCurrentStepEditor(null);
    setStepConfig({
      selector: '',
      action: 'click',
      value: '',
      delay: 500
    });
  };
  
  // Cancel step editing
  const handleCancelEdit = () => {
    setCurrentStepEditor(null);
    setStepConfig({
      selector: '',
      action: 'click',
      value: '',
      delay: 500
    });
  };
  
  // Remove a step
  const handleRemoveStep = (index: number) => {
    setSteps(prev => prev.filter((_, idx) => idx !== index));
  };
  
  // Move a step up or down
  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) || 
      (direction === 'down' && index === steps.length - 1)
    ) return;
    
    setSteps(prev => {
      const newSteps = [...prev];
      const step = newSteps[index];
      
      if (direction === 'up') {
        newSteps[index] = newSteps[index - 1];
        newSteps[index - 1] = step;
      } else {
        newSteps[index] = newSteps[index + 1];
        newSteps[index + 1] = step;
      }
      
      return newSteps;
    });
  };
  
  // Toggle recording mode
  const handleToggleRecording = async () => {
    try {
      if (!recordingMode) {
        // Start recording
        await agentService.startRecording();
        setRecordingMode(true);
        setAgentOutput(prev => [...prev, 'Recording mode started. Interact with the webpage...']);
      } else {
        // Stop recording
        await agentService.stopRecording();
        setRecordingMode(false);
        setAgentOutput(prev => [...prev, 'Recording completed. Recorded steps have been added.']);
      }
    } catch (error) {
      console.error('Error toggling recording:', error);
      setAgentOutput(prev => [...prev, `Error: ${error}`]);
      setRecordingMode(false);
    }
  };
  
  // Save automation
  const handleSaveAutomation = () => {
    if (!taskInput.trim() || !steps.length) return;
    
    const newAutomation = {
      id: `automation-${Date.now()}`,
      name: taskInput,
      type: automationType,
      steps: steps
    };
    
    setSavedAutomations(prev => [...prev, newAutomation]);
    setAgentOutput(prev => [...prev, `Saved "${taskInput}" automation with ${steps.length} steps`]);
  };
  
  // Start automation task
  const handleStartTask = async () => {
    if (!steps.length) return;
    
    const automationInfo = automationTypes.find(t => t.id === automationType);
    const taskDescription = `${automationInfo?.name}: ${taskInput || 'Unnamed automation'}`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([`Starting ${automationInfo?.name} automation`]);
    
    try {
      await agentService.startTask('automator', JSON.stringify({
        type: automationType,
        steps: steps,
        name: taskInput
      }));
    } catch (error) {
      console.error('Error starting automation task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting task: ${error}`]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('automator');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Task paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('automator');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Task resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('automator');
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
    setSteps([]);
    setAgentProgress(0);
  };

  // Render action icon based on action type
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'click': return '👆';
      case 'type': return '⌨️';
      case 'select': return '📋';
      case 'wait': return '⏱️';
      case 'scroll': return '📜';
      case 'extract': return '📤';
      default: return '❓';
    }
  };

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Automator Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Automates repetitive browser tasks like form filling, navigation, and data entry.'
    ),
    
    // Automation type selection
    createElement('div', { className: 'task-tabs' },
      ...automationTypes.map(type => 
        createElement('div', {
          key: type.id,
          className: `task-tab ${automationType === type.id ? 'task-tab-active' : ''}`,
          onClick: () => {
            if (agentStatus === 'idle') {
              setAutomationType(type.id);
              setAgentOutput([]);
            }
          }
        }, type.name)
      )
    ),
    
    // Automation type description
    createElement('div', { className: 'task-description' },
      automationTypes.find(t => t.id === automationType)?.description
    ),
    
    // Saved automations
    agentStatus === 'idle' && savedAutomations.length > 0 && createElement('div', { className: 'saved-automations' },
      createElement('h3', {}, 'Saved Automations'),
      createElement('div', { className: 'automation-list' },
        ...savedAutomations.map((automation, idx) =>
          createElement('div', {
            key: idx,
            className: 'saved-automation-item',
            onClick: () => handleLoadAutomation(automation)
          },
            createElement('div', { className: 'automation-name' }, automation.name),
            createElement('div', { className: 'automation-type' }, 
              automationTypes.find(t => t.id === automation.type)?.name
            ),
            createElement('div', { className: 'automation-steps' }, 
              `${automation.steps.length} steps`
            )
          )
        )
      )
    ),
    
    // Automation name input
    agentStatus === 'idle' && createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'automation-name-input' }, 'Automation Name:'),
      createElement('input', {
        id: 'automation-name-input',
        type: 'text',
        className: 'task-input',
        placeholder: 'Enter a name for this automation...',
        value: taskInput,
        onChange: (e: any) => setTaskInput(e.target.value),
      })
    ),
    
    // Recording mode toggle
    agentStatus === 'idle' && createElement('div', { className: 'recording-controls' },
      createElement('button', {
        className: `recording-button ${recordingMode ? 'recording-active' : ''}`,
        onClick: handleToggleRecording
      }, recordingMode ? 'Stop Recording' : 'Start Recording')
    ),
    
    // Steps builder
    agentStatus === 'idle' && !recordingMode && createElement('div', { className: 'steps-builder' },
      createElement('h3', {}, 'Automation Steps'),
      
      // Step list
      steps.length > 0 && createElement('div', { className: 'steps-list' },
        ...steps.map((step, idx) =>
          createElement('div', { key: idx, className: 'step-item' },
            createElement('div', { className: 'step-number' }, `${idx + 1}`),
            createElement('div', { className: 'step-icon' }, getActionIcon(step.action)),
            createElement('div', { className: 'step-details' },
              createElement('div', { className: 'step-action' }, 
                actionTypes.find(a => a.id === step.action)?.name || step.action
              ),
              step.selector && createElement('div', { className: 'step-selector' }, 
                `Selector: ${step.selector}`
              ),
              step.value && createElement('div', { className: 'step-value' }, 
                `Value: ${step.value}`
              ),
              step.delay && createElement('div', { className: 'step-delay' }, 
                `Delay: ${step.delay}ms`
              )
            ),
            createElement('div', { className: 'step-controls' },
              createElement('button', {
                className: 'step-move-up',
                onClick: () => handleMoveStep(idx, 'up'),
                disabled: idx === 0
              }, '↑'),
              createElement('button', {
                className: 'step-move-down',
                onClick: () => handleMoveStep(idx, 'down'),
                disabled: idx === steps.length - 1
              }, '↓'),
              createElement('button', {
                className: 'step-edit',
                onClick: () => handleEditStep(idx)
              }, '✏️'),
              createElement('button', {
                className: 'step-delete',
                onClick: () => handleRemoveStep(idx)
              }, '🗑️')
            )
          )
        )
      ),
      
      // Step editor
      currentStepEditor !== null ? 
        // Edit existing step
        createElement('div', { className: 'step-editor edit-mode' },
          createElement('h4', {}, `Edit Step ${currentStepEditor + 1}`),
          createElement('div', { className: 'step-edit-form' },
            createElement('div', { className: 'form-group' },
              createElement('label', { htmlFor: 'step-action' }, 'Action:'),
              createElement('select', {
                id: 'step-action',
                className: 'step-select',
                value: stepConfig.action,
                onChange: (e: any) => setStepConfig(prev => ({ ...prev, action: e.target.value }))
              },
                ...actionTypes.map(action =>
                  createElement('option', { key: action.id, value: action.id }, action.name)
                )
              )
            ),
            
            stepConfig.action !== 'wait' && createElement('div', { className: 'form-group' },
              createElement('label', { htmlFor: 'step-selector' }, 'Selector:'),
              createElement('input', {
                id: 'step-selector',
                type: 'text',
                className: 'step-input',
                placeholder: 'CSS Selector (e.g., #email, .submit-button)',
                value: stepConfig.selector,
                onChange: (e: any) => setStepConfig(prev => ({ ...prev, selector: e.target.value }))
              })
            ),
            
            (stepConfig.action === 'type' || stepConfig.action === 'select' || stepConfig.action === 'extract') && 
              createElement('div', { className: 'form-group' },
                createElement('label', { htmlFor: 'step-value' }, stepConfig.action === 'extract' ? 'Data Name:' : 'Value:'),
                createElement('input', {
                  id: 'step-value',
                  type: 'text',
                  className: 'step-input',
                  placeholder: stepConfig.action === 'extract' ? 'Name for extracted data' : 'Value to input',
                  value: stepConfig.value,
                  onChange: (e: any) => setStepConfig(prev => ({ ...prev, value: e.target.value }))
                })
              ),
            
            createElement('div', { className: 'form-group' },
              createElement('label', { htmlFor: 'step-delay' }, 'Delay (ms):'),
              createElement('input', {
                id: 'step-delay',
                type: 'number',
                min: 0,
                step: 100,
                className: 'step-input',
                value: stepConfig.delay,
                onChange: (e: any) => setStepConfig(prev => ({ ...prev, delay: parseInt(e.target.value) }))
              })
            ),
            
            createElement('div', { className: 'step-edit-controls' },
              createElement('button', {
                className: 'save-step',
                onClick: handleSaveEditedStep
              }, 'Save Changes'),
              createElement('button', {
                className: 'cancel-edit',
                onClick: handleCancelEdit
              }, 'Cancel')
            )
          )
        )
      : 
        // Add new step
        createElement('div', { className: 'step-editor' },
          createElement('h4', {}, 'Add Step'),
          createElement('div', { className: 'step-edit-form' },
            createElement('div', { className: 'form-group' },
              createElement('label', { htmlFor: 'step-action' }, 'Action:'),
              createElement('select', {
                id: 'step-action',
                className: 'step-select',
                value: stepConfig.action,
                onChange: (e: any) => setStepConfig(prev => ({ ...prev, action: e.target.value }))
              },
                ...actionTypes.map(action =>
                  createElement('option', { key: action.id, value: action.id }, action.name)
                )
              )
            ),
            
            stepConfig.action !== 'wait' && createElement('div', { className: 'form-group' },
              createElement('label', { htmlFor: 'step-selector' }, 'Selector:'),
              createElement('input', {
                id: 'step-selector',
                type: 'text',
                className: 'step-input',
                placeholder: 'CSS Selector (e.g., #email, .submit-button)',
                value: stepConfig.selector,
                onChange: (e: any) => setStepConfig(prev => ({ ...prev, selector: e.target.value }))
              })
            ),
            
            (stepConfig.action === 'type' || stepConfig.action === 'select' || stepConfig.action === 'extract') && 
              createElement('div', { className: 'form-group' },
                createElement('label', { htmlFor: 'step-value' }, stepConfig.action === 'extract' ? 'Data Name:' : 'Value:'),
                createElement('input', {
                  id: 'step-value',
                  type: 'text',
                  className: 'step-input',
                  placeholder: stepConfig.action === 'extract' ? 'Name for extracted data' : 'Value to input',
                  value: stepConfig.value,
                  onChange: (e: any) => setStepConfig(prev => ({ ...prev, value: e.target.value }))
                })
              ),
            
            createElement('div', { className: 'form-group' },
              createElement('label', { htmlFor: 'step-delay' }, 'Delay (ms):'),
              createElement('input', {
                id: 'step-delay',
                type: 'number',
                min: 0,
                step: 100,
                className: 'step-input',
                value: stepConfig.delay,
                onChange: (e: any) => setStepConfig(prev => ({ ...prev, delay: parseInt(e.target.value) }))
              })
            ),
            
            createElement('button', {
              className: 'add-step',
              onClick: handleAddStep,
              disabled: (stepConfig.action !== 'wait' && !stepConfig.selector) || 
                      ((stepConfig.action === 'type' || stepConfig.action === 'select' || stepConfig.action === 'extract') && !stepConfig.value)
            }, 'Add Step')
          )
        )
    ),
    
    // Action buttons
    agentStatus === 'idle' && !recordingMode && createElement('div', { className: 'task-controls' },
      createElement('div', { className: 'task-control-group' },
        createElement('button', {
          className: 'task-button save',
          onClick: handleSaveAutomation,
          disabled: !taskInput.trim() || !steps.length
        }, 'Save Automation'),
        createElement('button', {
          className: 'task-button start',
          onClick: handleStartTask,
          disabled: !steps.length
        }, 'Run Automation')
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
        }, 'New Automation')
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

export default AutomatorAgent;