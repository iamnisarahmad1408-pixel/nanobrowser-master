import { useState, useEffect } from 'react';
import { Bot, Play, Pause, Square, RotateCcw } from 'lucide-react';
import agentService, { AgentStatus } from '../services/agentService';

// Define agent types
export const agentTypes = [
  { id: 'navigator', name: 'Navigator', description: 'Handles DOM interactions and web navigation' },
  { id: 'planner', name: 'Planner', description: 'High-level task planning and strategy' },
  { id: 'validator', name: 'Validator', description: 'Validates task completion and results' },
  { id: 'extractor', name: 'Extractor', description: 'Extracts and processes information from web pages' },
  { id: 'researcher', name: 'Researcher', description: 'Conducts web research on specific topics' },
  { id: 'automator', name: 'Automator', description: 'Automates repetitive tasks across websites' }
];

const AgentPanel = () => {
  // Agent states
  const [selectedAgent, setSelectedAgent] = useState('');
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [taskInput, setTaskInput] = useState('');
  const [agentOutput, setAgentOutput] = useState<string[]>([]);
  const [currentTask, setCurrentTask] = useState('');
  const [agentProgress, setAgentProgress] = useState(0);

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
    
    // Listen for agent errors
    const errorListener = agentService.on('AGENT_ERROR', (data) => {
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error: ${data.error}`]);
    });
    
    // Clean up listeners on unmount
    return () => {
      statusListener();
      outputListener();
      completionListener();
      errorListener();
    };
  }, []);

  // Agent selection handler
  const handleAgentSelection = (agentId: string) => {
    setSelectedAgent(agentId);
    setAgentStatus('idle');
    setAgentOutput([]);
    setAgentProgress(0);
  };
  
  // Start agent task
  const handleStartTask = async () => {
    if (!taskInput.trim() || !selectedAgent) return;
    
    setCurrentTask(taskInput);
    setAgentStatus('running');
    setAgentOutput([`Starting ${selectedAgent} agent with task: ${taskInput}`]);
    
    try {
      await agentService.startTask(selectedAgent, taskInput);
    } catch (error) {
      console.error('Error starting task:', error);
      setAgentStatus('error');
      setAgentOutput(prev => [...prev, `Error starting task: ${error}`]);
    }
  };
  
  // Pause agent execution
  const handlePauseTask = async () => {
    try {
      await agentService.pauseTask(selectedAgent);
      setAgentStatus('paused');
      setAgentOutput(prev => [...prev, `${selectedAgent} agent paused`]);
    } catch (error) {
      console.error('Error pausing task:', error);
    }
  };
  
  // Resume agent execution
  const handleResumeTask = async () => {
    try {
      await agentService.resumeTask(selectedAgent);
      setAgentStatus('running');
      setAgentOutput(prev => [...prev, `${selectedAgent} agent resumed`]);
    } catch (error) {
      console.error('Error resuming task:', error);
    }
  };
  
  // Stop agent execution
  const handleStopTask = async () => {
    try {
      await agentService.stopTask(selectedAgent);
      setAgentStatus('idle');
      setAgentOutput(prev => [...prev, `${selectedAgent} agent stopped`]);
      setAgentProgress(0);
    } catch (error) {
      console.error('Error stopping task:', error);
    }
  };

  return (
    <div className="flex h-full bg-gray-100 dark:bg-gray-900">
      <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 p-4">
        <h3 className="text-lg font-semibold mb-4">Agents</h3>
        <div className="space-y-2">
          {agentTypes.map(agent => (
            <div
              key={agent.id}
              className={`flex items-center p-2 rounded-lg cursor-pointer transition-colors ${selectedAgent === agent.id ? 'bg-blue-500 text-white' : 'hover:bg-gray-200 dark:hover:bg-gray-800'}`}
              onClick={() => handleAgentSelection(agent.id)}
            >
              <Bot className="size-5 mr-3" />
              <span>{agent.name}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="w-2/3 p-4">
        {selectedAgent ? (
          <div>
            <h2 className="text-2xl font-bold mb-2">{agentTypes.find(a => a.id === selectedAgent)?.name}</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">{agentTypes.find(a => a.id === selectedAgent)?.description}</p>
            
            <div className="mb-4">
              <label htmlFor="task-input" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Task Instructions:</label>
              <textarea
                id="task-input"
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800 focus:ring-blue-500 focus:border-blue-500 transition"
                placeholder="Enter task instructions for the agent..."
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                disabled={agentStatus !== 'idle'}
                rows={4}
              />
            </div>

            <div className="flex items-center space-x-2 mb-6">
              {agentStatus === 'idle' && (
                <button
                  className="flex items-center justify-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-blue-300 transition"
                  onClick={handleStartTask}
                  disabled={!taskInput.trim()}
                >
                  <Play className="size-4 mr-2" />
                  Start Task
                </button>
              )}
              {agentStatus === 'running' && (
                <>
                  <button
                    className="flex items-center justify-center px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition"
                    onClick={handlePauseTask}
                  >
                    <Pause className="size-4 mr-2" />
                    Pause
                  </button>
                  <button
                    className="flex items-center justify-center px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
                    onClick={handleStopTask}
                  >
                    <Square className="size-4 mr-2" />
                    Stop
                  </button>
                </>
              )}
              {agentStatus === 'paused' && (
                <>
                  <button
                    className="flex items-center justify-center px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition"
                    onClick={handleResumeTask}
                  >
                    <Play className="size-4 mr-2" />
                    Resume
                  </button>
                  <button
                    className="flex items-center justify-center px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
                    onClick={handleStopTask}
                  >
                    <Square className="size-4 mr-2" />
                    Stop
                  </button>
                </>
              )}
              {(agentStatus === 'completed' || agentStatus === 'error') && (
                <button
                  className="flex items-center justify-center px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
                  onClick={handleStopTask} // Resets to idle
                >
                  <RotateCcw className="size-4 mr-2" />
                  New Task
                </button>
              )}
            </div>

            {agentStatus !== 'idle' && (
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{currentTask}</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">{agentStatus} - {agentProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full transition-all ${agentStatus === 'paused' ? 'bg-yellow-400' : 'bg-blue-600'}`}
                    style={{ width: `${agentProgress}%` }}
                  />
                </div>
              </div>
            )}

            {agentOutput.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-2">Agent Output:</h3>
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg max-h-60 overflow-y-auto">
                  {agentOutput.map((line, idx) => (
                    <div key={idx} className="text-sm text-gray-700 dark:text-gray-300 font-mono">{line}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Bot className="size-12 mx-auto text-gray-400 mb-4" />
              <h2 className="text-xl font-semibold">Select an Agent</h2>
              <p className="text-gray-500">Choose an agent from the sidebar to get started.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentPanel;