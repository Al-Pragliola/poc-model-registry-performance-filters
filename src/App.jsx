import { useState } from 'react';
import './App.css';
import Header from './Header';
import Sidebar from './Sidebar';
import Content from './Content';

const App = () => {
  const [selectedSource, setSelectedSource] = useState(null);
  const [activeFilters, setActiveFilters] = useState({});

  const handleSourceSelect = (source) => {
    setSelectedSource(source);
  };

  const handleFiltersChange = (filters) => {
    setActiveFilters(filters);
  };

  return (
    <div className="app">
      <Header />
      <div className="app-body">
        <Sidebar
          selectedSource={selectedSource}
          onSourceSelect={handleSourceSelect}
          onFiltersChange={handleFiltersChange}
        />
        <Content
          selectedSource={selectedSource}
          onSourceSelect={handleSourceSelect}
          activeFilters={activeFilters}
        />
      </div>
    </div>
  );
};

export default App;
