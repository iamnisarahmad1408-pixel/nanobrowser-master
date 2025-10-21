/**
 * Agent service for communicating with the background script
 */

// Interface for agent message types
export interface AgentMessage {
  type: string;
  agent?: string;
  task?: string;
  data?: any;
}

// Agent status types
export type AgentStatus = 'idle' | 'running' | 'paused' | 'completed' | 'error';

/**
 * Agent service for handling communication with background script
 */
export class AgentService {
  // Event listeners for agent responses
  private listeners: Map<string, ((data: any) => void)[]> = new Map();

  constructor() {
    // Set up chrome runtime message listener
    this.initMessageListener();
  }

  /**
   * Initialize the chrome runtime message listener
   */
  private initMessageListener() {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.onMessage.addListener((message: AgentMessage, sender, sendResponse) => {
        console.log('Received message from background:', message);
        
        // Get all listeners for this message type
        const handlers = this.listeners.get(message.type) || [];
        
        // Call each handler with the message data
        handlers.forEach(handler => handler(message));
        
        // Return true to indicate async response
        return true;
      });
    } else {
      console.warn('Chrome runtime not available, agent communication will be simulated');
    }
  }

  /**
   * Start a task with the specified agent
   */
  public startTask(agent: string, task: string): Promise<boolean> {
    return this.sendMessage({
      type: 'AGENT_EXECUTE_TASK',
      agent,
      task
    });
  }

  /**
   * Pause the current agent task
   */
  public pauseTask(agent: string): Promise<boolean> {
    return this.sendMessage({
      type: 'AGENT_PAUSE_TASK',
      agent
    });
  }

  /**
   * Resume the current agent task
   */
  public resumeTask(agent: string): Promise<boolean> {
    return this.sendMessage({
      type: 'AGENT_RESUME_TASK',
      agent
    });
  }

  /**
   * Stop the current agent task
   */
  public stopTask(agent: string): Promise<boolean> {
    return this.sendMessage({
      type: 'AGENT_STOP_TASK',
      agent
    });
  }
  
  /**
   * Start recording user interactions for automation
   */
  public startRecording(): Promise<boolean> {
    return this.sendMessage({
      type: 'AGENT_RECORDING_START'
    });
  }

  /**
   * Stop recording user interactions
   */
  public stopRecording(): Promise<boolean> {
    return this.sendMessage({
      type: 'AGENT_RECORDING_STOP'
    });
  }

  /**
   * Listen for a specific message type from the background script
   */
  public on(messageType: string, callback: (data: any) => void): () => void {
    // Get existing listeners for this message type or create new array
    const handlers = this.listeners.get(messageType) || [];
    
    // Add the new callback
    handlers.push(callback);
    
    // Update the listeners map
    this.listeners.set(messageType, handlers);
    
    // Return function to remove this listener
    return () => {
      const currentHandlers = this.listeners.get(messageType) || [];
      this.listeners.set(
        messageType,
        currentHandlers.filter(handler => handler !== callback)
      );
    };
  }

  /**
   * Send a message to the background script
   */
  private sendMessage(message: AgentMessage): Promise<boolean> {
    console.log('[AgentService] Sending message:', message);
    
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        try {
          chrome.runtime.sendMessage(message, (response) => {
            console.log('[AgentService] Response from background:', response);
            
            // Check for chrome runtime errors
            if (chrome.runtime.lastError) {
              console.error('[AgentService] Runtime error:', chrome.runtime.lastError);
              resolve(false);
              return;
            }
            
            resolve(response?.success || false);
          });
        } catch (error) {
          console.error('[AgentService] Error sending message:', error);
          resolve(false);
        }
      } else {
        // Simulate successful message for development
        console.log('[AgentService] Chrome runtime not available. Simulating message:', message);
        
        // Simulate background processing and response
        setTimeout(() => {
          // Simulate status updates
          if (message.type === 'AGENT_EXECUTE_TASK') {
            this.simulateAgentExecution(message.agent || '', message.task || '');
          }
          
          resolve(true);
        }, 300);
      }
    });
  }
  
  /**
   * Simulate agent execution for development environment
   */
  private simulateAgentExecution(agent: string, task: string): void {
    console.log('[AgentService] Simulating agent execution:', agent, task);
    
    // Dispatch initial status
    this.dispatchEvent('AGENT_STATUS_UPDATE', { 
      status: 'running',
      progress: 0,
      agent
    });
    
    // Add initial message
    this.dispatchEvent('AGENT_OUTPUT', {
      message: `Starting task: ${task}`,
      agent
    });
    
    // Simulate progress updates
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += 10;
      
      // Dispatch progress update
      this.dispatchEvent('AGENT_STATUS_UPDATE', {
        status: 'running',
        progress,
        agent
      });
      
      // Add status message periodically
      if (progress % 30 === 0) {
        this.dispatchEvent('AGENT_OUTPUT', {
          message: `${agent} progress: ${progress}%`,
          agent
        });
      }
      
      // Complete the task when done
      if (progress >= 100) {
        clearInterval(progressInterval);
        
        this.dispatchEvent('AGENT_STATUS_UPDATE', {
          status: 'completed',
          progress: 100,
          agent
        });
        
        this.dispatchEvent('AGENT_TASK_COMPLETE', {
          result: `Task completed successfully`,
          agent
        });
      }
    }, 1000);
  }
  
  /**
   * Dispatch an event to registered listeners
   */
  private dispatchEvent(eventType: string, data: any): void {
    const handlers = this.listeners.get(eventType) || [];
    handlers.forEach(handler => handler({
      type: eventType,
      ...data
    }));
  }
}

// Create singleton instance
export const agentService = new AgentService();

export default agentService;