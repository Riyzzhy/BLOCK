import React from 'react';
import { Navigate } from 'react-router-dom';

const Riyansh: React.FC = () => {
  // Redirect to home — page removed
  return <Navigate to="/" replace />;
};

export default Riyansh;
