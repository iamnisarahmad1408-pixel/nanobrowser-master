/**
 * This file integrates the side panel UI with the background agent system
 */

// Define agent message types
export interface AgentMessage {
  type: string;
  agent?: string;
  task?: string;
  data?: any;
}

// Background message handler class for agent communication
export class BackgroundMessageHandler {
  constructor() {
    this.setupMessageListeners();
  }

  // Set up chrome runtime message listeners
  private setupMessageListeners() {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
    }
  }

  // Handle incoming messages from UI
  private handleMessage(message: AgentMessage, sender: chrome.runtime.MessageSender, sendResponse: (response: any) => void) {
    console.log('Background received message:', message);
    
    switch (message.type) {
      case 'AGENT_EXECUTE_TASK':
        this.handleExecuteTask(message, sendResponse);
        break;
        
      case 'AGENT_PAUSE_TASK':
        this.handlePauseTask(message, sendResponse);
        break;
        
      case 'AGENT_RESUME_TASK':
        this.handleResumeTask(message, sendResponse);
        break;
        
      case 'AGENT_STOP_TASK':
        this.handleStopTask(message, sendResponse);
        break;
        
      default:
        sendResponse({ success: false, error: 'Unknown message type' });
        break;
    }
    
    // Return true to indicate async response
    return true;
  }

  // Handle task execution request
  private handleExecuteTask(message: AgentMessage, sendResponse: (response: any) => void) {
    const { agent, task } = message;
    
    if (!agent || !task) {
      sendResponse({ success: false, error: 'Missing agent or task' });
      return;
    }
    
    // In a real implementation, this would call the background agent system
    // For now, we'll just simulate with a success response and progress updates
    sendResponse({ success: true, message: 'Task started' });
    
    // Simulate progress updates
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += 10;
      
      // Send progress update
      chrome.runtime.sendMessage({
        type: 'AGENT_STATUS_UPDATE',
        agent,
        status: 'running',
        progress
      });
      
      // Send output messages at certain intervals
      if (progress % 20 === 0) {
        chrome.runtime.sendMessage({
          type: 'AGENT_OUTPUT',
          agent,
          message: `${agent} agent progress: ${progress}% complete`
        });
      }
      
      // Complete the task when progress reaches 100%
      if (progress >= 100) {
        clearInterval(progressInterval);
        
        chrome.runtime.sendMessage({
          type: 'AGENT_TASK_COMPLETE',
          agent,
          result: 'Task completed successfully'
        });
      }
    }, 1000);
  }

  // Handle pause task request
  private handlePauseTask(message: AgentMessage, sendResponse: (response: any) => void) {
    const { agent } = message;
    
    if (!agent) {
      sendResponse({ success: false, error: 'Missing agent' });
      return;
    }
    
    // In a real implementation, this would call the background agent system to pause
    sendResponse({ success: true, message: 'Task paused' });
    
    // Send status update
    chrome.runtime.sendMessage({
      type: 'AGENT_STATUS_UPDATE',
      agent,
      status: 'paused'
    });
  }

  // Handle resume task request
  private handleResumeTask(message: AgentMessage, sendResponse: (response: any) => void) {
    const { agent } = message;
    
    if (!agent) {
      sendResponse({ success: false, error: 'Missing agent' });
      return;
    }
    
    // In a real implementation, this would call the background agent system to resume
    sendResponse({ success: true, message: 'Task resumed' });
    
    // Send status update
    chrome.runtime.sendMessage({
      type: 'AGENT_STATUS_UPDATE',
      agent,
      status: 'running'
    });
  }

  // Handle stop task request
  private handleStopTask(message: AgentMessage, sendResponse: (response: any) => void) {
    const { agent } = message;
    
    if (!agent) {
      sendResponse({ success: false, error: 'Missing agent' });
      return;
    }
    
    // In a real implementation, this would call the background agent system to stop
    sendResponse({ success: true, message: 'Task stopped' });
    
    // Send status update
    chrome.runtime.sendMessage({
      type: 'AGENT_STATUS_UPDATE',
      agent,
      status: 'idle',
      progress: 0
    });
  }
}

// Export singleton instance
export const backgroundMessageHandler = new BackgroundMessageHandler();