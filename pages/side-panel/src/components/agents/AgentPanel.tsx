import { useState } from 'react';
import NavigatorAgent from './NavigatorAgent';
import PlannerAgent from './PlannerAgent';
import ValidatorAgent from './ValidatorAgent';
import ExtractorAgent from './ExtractorAgent';
import ResearcherAgent from './ResearcherAgent';
import MessagingAgent from './MessagingAgent';
import AutomatorAgent from './AutomatorAgent';

type AgentType = 'navigator' | 'planner' | 'validator' | 'extractor' | 'researcher' | 'messaging' | 'automator';

interface AgentDefinition {
  id: AgentType;
  name: string;
  description: string;
  icon: string;
}

const AgentPanel = () => {
  const [selectedAgent, setSelectedAgent] = useState<AgentType>('navigator');

  const agents: AgentDefinition[] = [
    {
      id: 'navigator',
      name: 'Navigator',
      description: 'Explores websites and maps structures',
      icon: '🧭'
    },
    {
      id: 'planner',
      name: 'Planner',
      description: 'Creates and executes multi-step plans',
      icon: '📋'
    },
    {
      id: 'validator',
      name: 'Validator',
      description: 'Validates data and contact information',
      icon: '✓'
    },
    {
      id: 'extractor',
      name: 'Extractor',
      description: 'Extracts structured data from websites',
      icon: '📤'
    },
    {
      id: 'researcher',
      name: 'Researcher',
      description: 'Performs web research and analysis',
      icon: '🔍'
    },
    {
      id: 'messaging',
      name: 'Messaging',
      description: 'Sends messages across platforms',
      icon: '✉️'
    },
    {
      id: 'automator',
      name: 'Automator',
      description: 'Automates repetitive browser tasks',
      icon: '⚙️'
    }
  ];

  const getAgentComponent = () => {
    switch (selectedAgent) {
      case 'navigator': return <NavigatorAgent />;
      case 'planner': return <PlannerAgent />;
      case 'validator': return <ValidatorAgent />;
      case 'extractor': return <ExtractorAgent />;
      case 'researcher': return <ResearcherAgent />;
      case 'messaging': return <MessagingAgent />;
      case 'automator': return <AutomatorAgent />;
      default: return <div className="agent-fallback">Select an agent</div>;
    }
  };

  return (
    <div className="agent-panel">
      <div className="agent-selector">
        {agents.map(agent => (
          <div
            key={agent.id}
            className={`agent-item ${selectedAgent === agent.id ? 'agent-selected' : ''}`}
            onClick={() => setSelectedAgent(agent.id)}
            title={agent.description}
          >
            <div className="agent-icon">{agent.icon}</div>
            <div className="agent-name">{agent.name}</div>
          </div>
        ))}
      </div>
      <div className="agent-content" key={`agent-content-${selectedAgent}`}>
        <div className="agent-debug">
          <span>{`Active agent: ${selectedAgent}`}</span>
          <span className="agent-debug-version">v0.1.12</span>
        </div>
        {getAgentComponent()}
      </div>
    </div>
  );
};

export default AgentPanel;