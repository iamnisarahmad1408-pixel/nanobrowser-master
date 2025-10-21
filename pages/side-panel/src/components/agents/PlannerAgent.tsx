import { useState, useEffect, createElement } from 'react';
import agentService, { AgentStatus } from '../../services/agentService';

// Planner Agent - Creates and executes multi-step plans
const PlannerAgent = () => {
  // State for Planner agent
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [planObjective, setPlanObjective] = useState('');
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);
  const [planType, setPlanType] = useState<string>('research');
  const [planSteps, setPlanSteps] = useState<any[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1);
  const [savedPlans, setSavedPlans] = useState<any[]>([]);
  const [aiSuggestionMode, setAiSuggestionMode] = useState(false);
  
  // Plan types
  const planTypes = [
    { id: 'research', name: 'Research Plan', description: 'Create a research plan with multiple queries and sources' },
    { id: 'workflow', name: 'Workflow Automation', description: 'Create a sequence of browser automation tasks' },
    { id: 'data', name: 'Data Collection', description: 'Plan for collecting specific data from multiple sources' },
    { id: 'content', name: 'Content Creation', description: 'Plan for content research, drafting and publishing' }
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
    
    // Listen for plan updates
    const planListener = agentService.on('PLAN_UPDATE', (data) => {
      if (data.steps) {
        setPlanSteps(data.steps);
      }
      if (data.currentStepIndex !== undefined) {
        setCurrentStepIndex(data.currentStepIndex);
      }
    });
    
    // Listen for AI plan suggestions
    const suggestionListener = agentService.on('PLAN_SUGGESTION', (data) => {
      if (data.suggestedPlan) {
        setPlanSteps(data.suggestedPlan.steps || []);
        setAgentOutput(prev => [...prev, 'AI suggested a plan based on your objective']);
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
    
    // Load saved plans
    const loadSavedPlans = () => {
      // In a real implementation, we would fetch from storage
      // For now, just simulating with example plans
      setSavedPlans([
        {
          id: 'market-research',
          name: 'Market Research Plan',
          type: 'research',
          objective: 'Research competitors in the CRM software space',
          steps: [
            { id: 1, name: 'Identify top 5 CRM products', agent: 'researcher', status: 'completed' },
            { id: 2, name: 'Compare pricing models', agent: 'extractor', status: 'not-started' },
            { id: 3, name: 'Analyze feature sets', agent: 'researcher', status: 'not-started' },
            { id: 4, name: 'Create comparison report', agent: 'researcher', status: 'not-started' }
          ]
        },
        {
          id: 'lead-generation',
          name: 'Lead Generation Workflow',
          type: 'workflow',
          objective: 'Generate and contact sales leads from LinkedIn',
          steps: [
            { id: 1, name: 'Search for relevant professionals', agent: 'navigator', status: 'not-started' },
            { id: 2, name: 'Extract contact information', agent: 'extractor', status: 'not-started' },
            { id: 3, name: 'Send connection requests', agent: 'messaging', status: 'not-started' },
            { id: 4, name: 'Follow up with messages', agent: 'messaging', status: 'not-started' }
          ]
        }
      ]);
    };
    
    loadSavedPlans();
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      planListener();
      suggestionListener();
      completionListener();
      errorListener();
    };
  }, []);

  // Load a saved plan
  const handleLoadPlan = (plan: any) => {
    if (agentStatus === 'idle') {
      setPlanType(plan.type);
      setPlanObjective(plan.objective);
      setPlanSteps(plan.steps);
      setAgentOutput([`Loaded "${plan.name}" plan with ${plan.steps.length} steps`]);
    }
  };
  
  // Add a new step
  const handleAddStep = () => {
    setPlanSteps(prev => [
      ...prev, 
      {
        id: prev.length + 1,
        name: `Step ${prev.length + 1}`,
        agent: 'researcher', // default agent
        status: 'not-started'
      }
    ]);
  };
  
  // Edit a step
  const handleEditStep = (index: number, field: string, value: any) => {
    setPlanSteps(prev => {
      const newSteps = [...prev];
      newSteps[index] = {
        ...newSteps[index],
        [field]: value
      };
      return newSteps;
    });
  };
  
  // Remove a step
  const handleRemoveStep = (index: number) => {
    setPlanSteps(prev => {
      const newSteps = prev.filter((_, idx) => idx !== index);
      // Re-number the steps
      return newSteps.map((step, idx) => ({
        ...step,
        id: idx + 1,
        name: step.name === `Step ${index + 1}` ? `Step ${idx + 1}` : step.name
      }));
    });
  };
  
  // Move a step up or down
  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) || 
      (direction === 'down' && index === planSteps.length - 1)
    ) return;
    
    setPlanSteps(prev => {
      const newSteps = [...prev];
      const step = newSteps[index];
      
      if (direction === 'up') {
        newSteps[index] = newSteps[index - 1];
        newSteps[index - 1] = step;
      } else {
        newSteps[index] = newSteps[index + 1];
        newSteps[index + 1] = step;
      }
      
      // Re-number the steps
      return newSteps.map((step, idx) => ({
        ...step,
        id: idx + 1
      }));
    });
  };
  
  // Toggle AI suggestion mode
  const handleToggleAiSuggestion = async () => {
    try {
      if (!aiSuggestionMode) {
        // Start AI suggestion mode
        setAiSuggestionMode(true);
        
        if (planObjective.trim()) {
          setAgentOutput(prev => [...prev, 'Requesting AI plan suggestions...']);
          
          // Request plan suggestion
          await agentService.startTask('planner', JSON.stringify({
            action: 'suggest',
            type: planType,
            objective: planObjective
          }));
        }
      } else {
        // Stop AI suggestion mode
        setAiSuggestionMode(false);
      }
    } catch (error) {
      console.error('Error toggling AI suggestion mode:', error);
      setAgentOutput(prev => [...prev, `Error: ${error}`]);
      setAiSuggestionMode(false);
    }
  };
  
  // Save plan
  const handleSavePlan = () => {
    if (!planObjective.trim() || !planSteps.length) return;
    
    const newPlan = {
      id: `plan-${Date.now()}`,
      name: planObjective.substring(0, 30) + (planObjective.length > 30 ? '...' : ''),
      type: planType,
      objective: planObjective,
      steps: planSteps
    };
    
    setSavedPlans(prev => [...prev, newPlan]);
    setAgentOutput(prev => [...prev, `Saved plan "${newPlan.name}" with ${planSteps.length} steps`]);
  };
  
  // Start executing the plan
  const handleExecutePlan = async () => {
    if (!planSteps.length) return;
    
    const planInfo = planTypes.find(t => t.id === planType);
    const taskDescription = `${planInfo?.name}: ${planObjective}`;
    setCurrentTask(taskDescription);
    setAgentStatus('running');
    setAgentOutput([`Starting plan execution: ${planObjective}`]);
    setCurrentStepIndex(0);
    
    try {
      await agentService.startTask('planner', JSON.stringify({
        action: 'execute',
        type: planType,
        objective: planObjective,
        steps: planSteps
      }));
    } catch (error) {
      console.error('Error executing plan:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error executing plan: ${error}`]);
    }
  };
  
  // Control functions
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask('planner');
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `Plan execution paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask('planner');
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `Plan execution resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  const handleStopTask = async () => {
    try {
      await agentService.stopTask('planner');
      setAgentStatus('idle');
      setAgentOutput(prev => [...prev, `Plan execution stopped`]);
      setAgentProgress(0);
      setCurrentStepIndex(-1);
    } catch (error) {
      console.error('Error stopping task:', error);
    }
  };

  const handleReset = () => {
    setAgentStatus('idle');
    setAgentOutput([]);
    setPlanObjective('');
    setPlanSteps([]);
    setAgentProgress(0);
    setCurrentStepIndex(-1);
  };

  // Available agent options
  const agentOptions = [
    { id: 'researcher', name: 'Researcher' },
    { id: 'navigator', name: 'Navigator' },
    { id: 'extractor', name: 'Extractor' },
    { id: 'validator', name: 'Validator' },
    { id: 'messaging', name: 'Messaging' },
    { id: 'automator', name: 'Automator' }
  ];

  // Using createElement approach for compatibility
  return createElement('div', { className: 'agent-details' },
    createElement('h2', {}, 'Planner Agent'),
    createElement('p', { className: 'agent-description' }, 
      'Creates and executes multi-step plans using different specialized agents.'
    ),
    
    // Plan type selection
    createElement('div', { className: 'task-tabs' },
      ...planTypes.map(type => 
        createElement('div', {
          key: type.id,
          className: `task-tab ${planType === type.id ? 'task-tab-active' : ''}`,
          onClick: () => {
            if (agentStatus === 'idle') {
              setPlanType(type.id);
              setAgentOutput([]);
            }
          }
        }, type.name)
      )
    ),
    
    // Plan type description
    createElement('div', { className: 'task-description' },
      planTypes.find(t => t.id === planType)?.description
    ),
    
    // Saved plans
    agentStatus === 'idle' && savedPlans.length > 0 && createElement('div', { className: 'saved-plans' },
      createElement('h3', {}, 'Saved Plans'),
      createElement('div', { className: 'plan-list' },
        ...savedPlans.map((plan, idx) =>
          createElement('div', {
            key: idx,
            className: 'saved-plan-item',
            onClick: () => handleLoadPlan(plan)
          },
            createElement('div', { className: 'plan-name' }, plan.name),
            createElement('div', { className: 'plan-type' }, 
              planTypes.find(t => t.id === plan.type)?.name
            ),
            createElement('div', { className: 'plan-steps' }, 
              `${plan.steps.length} steps`
            )
          )
        )
      )
    ),
    
    // Plan objective input
    agentStatus === 'idle' && createElement('div', { className: 'task-input-container' },
      createElement('label', { htmlFor: 'plan-objective-input' }, 'Plan Objective:'),
      createElement('textarea', {
        id: 'plan-objective-input',
        className: 'task-input',
        placeholder: 'Describe what you want to accomplish...',
        value: planObjective,
        onChange: (e: any) => setPlanObjective(e.target.value),
      }),
      
      // AI suggestion toggle
      createElement('div', { className: 'ai-suggestion-toggle' },
        createElement('button', {
          className: `ai-button ${aiSuggestionMode ? 'ai-active' : ''}`,
          onClick: handleToggleAiSuggestion,
          disabled: !planObjective.trim()
        }, aiSuggestionMode ? 'Cancel AI Suggestion' : 'Get AI Plan Suggestion')
      )
    ),
    
    // Steps builder
    agentStatus === 'idle' && !aiSuggestionMode && createElement('div', { className: 'steps-builder' },
      createElement('h3', {}, 'Plan Steps'),
      
      // Step list
      planSteps.length > 0 && createElement('div', { className: 'steps-list' },
        ...planSteps.map((step, idx) =>
          createElement('div', { 
            key: idx, 
            className: 'step-item',
            'data-status': step.status
          },
            createElement('div', { className: 'step-number' }, `${step.id}`),
            createElement('div', { className: 'step-details' },
              createElement('input', {
                type: 'text',
                className: 'step-name-input',
                value: step.name,
                onChange: (e: any) => handleEditStep(idx, 'name', e.target.value),
              }),
              createElement('div', { className: 'step-agent-select' },
                createElement('select', {
                  value: step.agent,
                  onChange: (e: any) => handleEditStep(idx, 'agent', e.target.value),
                },
                  ...agentOptions.map(agent =>
                    createElement('option', { key: agent.id, value: agent.id }, agent.name)
                  )
                )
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
                disabled: idx === planSteps.length - 1
              }, '↓'),
              createElement('button', {
                className: 'step-delete',
                onClick: () => handleRemoveStep(idx)
              }, '🗑️')
            )
          )
        )
      ),
      
      // Add step button
      createElement('button', {
        className: 'add-step-button',
        onClick: handleAddStep
      }, '+ Add Step')
    ),
    
    // Plan execution status
    agentStatus === 'running' && planSteps.length > 0 && createElement('div', { className: 'plan-execution-status' },
      createElement('h3', {}, 'Plan Execution'),
      createElement('div', { className: 'steps-list' },
        ...planSteps.map((step, idx) =>
          createElement('div', { 
            key: idx, 
            className: `step-item ${
              currentStepIndex === idx ? 'current-step' : 
              currentStepIndex > idx ? 'completed-step' : 
              'pending-step'
            }`
          },
            createElement('div', { className: 'step-number' }, `${step.id}`),
            createElement('div', { className: 'step-details' },
              createElement('div', { className: 'step-name' }, step.name),
              createElement('div', { className: 'step-agent' }, 
                `Agent: ${agentOptions.find(a => a.id === step.agent)?.name}`
              )
            ),
            createElement('div', { className: 'step-status' }, 
              currentStepIndex === idx ? 'Running' :
              currentStepIndex > idx ? 'Completed' :
              'Pending'
            )
          )
        )
      )
    ),
    
    // Action buttons
    agentStatus === 'idle' && !aiSuggestionMode && createElement('div', { className: 'task-controls' },
      createElement('div', { className: 'task-control-group' },
        createElement('button', {
          className: 'task-button save',
          onClick: handleSavePlan,
          disabled: !planObjective.trim() || !planSteps.length
        }, 'Save Plan'),
        createElement('button', {
          className: 'task-button start',
          onClick: handleExecutePlan,
          disabled: !planSteps.length
        }, 'Execute Plan')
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
        }, 'New Plan')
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

export default PlannerAgent;